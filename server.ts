import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type {
  AiCityAdvice,
  CityStage,
  RarityTier,
  WikiCharacterDetail,
  WikiParsedRelation,
  WikiSearchResult,
} from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WIKI_API_BASE = 'https://wiki.biligame.com/jiangnan/api.php';
const WIKI_PAGE_BASE = 'https://wiki.biligame.com/jiangnan/';
const WIKI_USER_AGENT = 'JiangnanGraphExplorer/1.0';
const GEMINI_MODEL = 'gemini-4-hydrogen';

const cache = new Map<string, { expiresAt: number; data: unknown }>();
const CACHE_TTL_MS = 1000 * 60 * 20;

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return geminiClient;
}

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown): void {
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

function sanitizeWikiQuery(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>"{}|\\^`]/g, '')
    .trim();
  if (!cleaned || cleaned.length > 60) return null;
  return cleaned;
}

function sanitizeShortString(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeStringList(raw: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw.slice(0, maxItems)) {
    const s = sanitizeShortString(item, maxItemLen);
    if (s) out.push(s);
  }
  return out;
}

function stripWikiMarkup(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, ' ')
    .replace(/''+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseTemplateParams(wikitext: string): Record<string, string> {
  const cleaned = wikitext.replace(/<!--[\s\S]*?-->/g, '');
  const startIdx = cleaned.indexOf('{{角色');
  const body = startIdx >= 0 ? cleaned.slice(startIdx) : cleaned;
  const map: Record<string, string> = {};
  const regex = /\|\s*([^=\n|{}]+?)\s*=\s*([\s\S]*?)(?=\n?\s*\|\s*[^=\n|{}]+?\s*=|\}\}|$)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(body)) !== null) {
    const key = m[1].trim();
    const val = stripWikiMarkup(m[2]);
    if (key && !(key in map)) {
      map[key] = val;
    }
  }
  return map;
}

function detectRarity(params: Record<string, string>, wikitext: string): RarityTier | undefined {
  const probe = params['稀有度'] || params['品阶'] || wikitext.slice(0, 400);
  if (/天/.test(probe)) return 'thien';
  if (/侯/.test(probe)) return 'hau';
  if (/卿/.test(probe)) return 'khanh';
  if (/士/.test(probe)) return 'si';
  return undefined;
}

function parseStatNum(val?: string): number | undefined {
  if (!val) return undefined;
  const n = Number.parseInt(val.replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) && n > 0 && n <= 1500 ? n : undefined;
}

function extractRelations(params: Record<string, string>): WikiParsedRelation[] {
  const relations: WikiParsedRelation[] = [];
  const seen = new Set<string>();

  for (let i = 1; i <= 15; i++) {
    const targetNameZh =
      params[`人物关系${i}`] || params[`关系人物${i}`] || params[`关联人物${i}`] || '';
    const quoteZh =
      params[`人物关系${i}评价`] ||
      params[`关系内容${i}`] ||
      params[`关系评价${i}`] ||
      '';
    if (targetNameZh && targetNameZh.length <= 16 && !seen.has(targetNameZh)) {
      seen.add(targetNameZh);
      relations.push({ targetNameZh, quoteZh });
    }
  }
  return relations;
}

async function fetchBiligameApi(params: Record<string, string>): Promise<Record<string, unknown>> {
  const url = new URL(WIKI_API_BASE);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'User-Agent': WIKI_USER_AGENT,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(9000),
  });

  const text = await response.text();
  if (!response.ok || text.trim().startsWith('<')) {
    throw new Error(`BWIKI HTTP ${response.status}`);
  }

  return JSON.parse(text) as Record<string, unknown>;
}

const CITY_ADVICE_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    overview: { type: 'string' },
    priorities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step: { type: 'string' },
          title: { type: 'string' },
          action: { type: 'string' },
          impact: { type: 'string' },
        },
        required: ['step', 'title', 'action', 'impact'],
      },
    },
    rosterAllocation: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          characterName: { type: 'string' },
          role: { type: 'string' },
          buildingOrTask: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['characterName', 'role', 'buildingOrTask', 'reason'],
      },
    },
    synergyTips: {
      type: 'array',
      items: { type: 'string' },
    },
    pitfalls: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['headline', 'overview', 'priorities', 'rosterAllocation', 'synergyTips', 'pitfalls'],
};

const LORE_TRANSLATE_SCHEMA = {
  type: 'object',
  properties: {
    translations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          textVi: { type: 'string' },
        },
        required: ['key', 'textVi'],
      },
    },
  },
  required: ['translations'],
};

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Strictly whitelisted proxy for official Biligame Wiki CDN images (portraits / chibi / avatars)
  app.get('/api/wiki/img', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const ALLOWED_PREFIX = 'https://patchwiki.biligame.com/images/jiangnan/';
    if (!rawUrl || !rawUrl.startsWith(ALLOWED_PREFIX) || rawUrl.length > 260) {
      res.status(400).end();
      return;
    }

    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'patchwiki.biligame.com') {
        res.status(400).end();
        return;
      }

      const upstream = await fetch(parsed.toString(), {
        headers: {
          'User-Agent': WIKI_USER_AGENT,
          Referer: 'https://wiki.biligame.com/',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/png';
      if (!contentType.startsWith('image/')) {
        res.status(415).end();
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  // === Biligame Wiki Proxy Routes ===
  app.get('/api/wiki/search', async (req, res) => {
    const query = sanitizeWikiQuery(req.query.q);
    if (!query) {
      res.status(400).json({ error: 'Vui lòng nhập từ khóa tìm kiếm hợp lệ (tối đa 60 ký tự).' });
      return;
    }

    const cacheKey = `search:${query}`;
    const cached = getCached<WikiSearchResult[]>(cacheKey);
    if (cached) {
      res.json({ results: cached, cached: true });
      return;
    }

    try {
      const data = await fetchBiligameApi({
        action: 'query',
        list: 'search',
        srsearch: query,
        srlimit: '12',
        srnamespace: '0',
      });

      const queryObj = (data.query ?? {}) as {
        search?: Array<{ title?: string; snippet?: string }>;
      };
      const rawItems = Array.isArray(queryObj.search) ? queryObj.search : [];

      const results: WikiSearchResult[] = rawItems
        .filter((item) => typeof item.title === 'string' && item.title.length > 0)
        .map((item) => ({
          title: item.title!,
          snippet: stripWikiMarkup(item.snippet ?? ''),
          url: `${WIKI_PAGE_BASE}${encodeURIComponent(item.title!)}`,
        }));

      setCached(cacheKey, results);
      res.json({ results, cached: false });
    } catch {
      res.status(502).json({
        error:
          'Biligame Wiki đang giới hạn tốc độ hoặc tạm gián đoạn. Bạn có thể thử lại sau vài giây hoặc xem trực tiếp 265 nhân vật đã đồng bộ sẵn.',
        results: [],
      });
    }
  });

  app.get('/api/wiki/character', async (req, res) => {
    const title = sanitizeWikiQuery(req.query.title);
    if (!title) {
      res.status(400).json({ error: 'Tên trang Wiki không hợp lệ.' });
      return;
    }

    const cacheKey = `char:${title}`;
    const cached = getCached<WikiCharacterDetail>(cacheKey);
    if (cached) {
      res.json({ detail: cached, cached: true });
      return;
    }

    try {
      const data = await fetchBiligameApi({
        action: 'query',
        prop: 'revisions',
        rvprop: 'content',
        rvslots: 'main',
        redirects: '1',
        titles: title,
      });

      const queryObj = (data.query ?? {}) as {
        pages?: Record<
          string,
          {
            missing?: unknown;
            title?: string;
            revisions?: Array<{
              slots?: { main?: { '*'?: string } };
              '*'?: string;
            }>;
          }
        >;
      };

      const pages = queryObj.pages ?? {};
      const firstPage = Object.values(pages)[0];
      if (!firstPage || 'missing' in firstPage) {
        res.status(404).json({
          error: `Không tìm thấy trang "${title}" trên Biligame Wiki.`,
        });
        return;
      }

      const rev = firstPage.revisions?.[0];
      const wikitext = rev?.slots?.main?.['*'] ?? rev?.['*'] ?? '';
      const resolvedTitle = firstPage.title ?? title;
      const params = parseTemplateParams(wikitext);

      const talentName = params['天赋名'] || '';
      const talentDesc =
        params['天赋4'] || params['天赋3'] || params['天赋2'] || params['天赋1'] || params['天赋0'] || '';

      const detail: WikiCharacterDetail = {
        title: resolvedTitle,
        url: `${WIKI_PAGE_BASE}${encodeURIComponent(resolvedTitle)}`,
        rarity: detectRarity(params, wikitext),
        extract: (params['性格及经历'] || params['外形特征'] || params['登场'] || '').slice(0, 320),
        talent: talentName
          ? talentDesc
            ? `${talentName} — ${talentDesc}`
            : talentName
          : talentDesc || undefined,
        treasure: params['专属珍宝'] || params['珍宝'] || undefined,
        stats: {
          construction: parseStatNum(params['满级建造'] || params['初始建造']),
          farming: parseStatNum(params['满级农牧'] || params['初始农牧']),
          crafting: parseStatNum(params['满级制作'] || params['初始制作']),
          finance: parseStatNum(params['满级理财'] || params['初始理财']),
          adventure: parseStatNum(params['满级探险'] || params['初始探险']),
        },
        relations: extractRelations(params),
        fetchedAt: new Date().toISOString(),
      };

      setCached(cacheKey, detail);
      res.json({ detail, cached: false });
    } catch {
      res.status(502).json({
        error: 'Biligame Wiki tạm thời giới hạn truy cập, vui lòng thử lại sau vài giây.',
      });
    }
  });

  // === Server-Side Gemini AI City Strategy Advisor ===
  app.post('/api/ai/city-advisor', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thêm khóa Gemini trong phần Secrets của AI Studio.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const cityNameVi = sanitizeShortString(body.cityNameVi, 60);
    const cityNameZh = sanitizeShortString(body.cityNameZh, 30);
    const cityTagline = sanitizeShortString(body.cityTagline, 180);
    const keyIndustries = sanitizeStringList(body.keyIndustries, 8, 80);
    const stageRaw = sanitizeShortString(body.stage, 12);
    const stage: CityStage =
      stageRaw === 'early' || stageRaw === 'mid' || stageRaw === 'late' ? stageRaw : 'mid';
    const prioritizeOwned = Boolean(body.prioritizeOwned);
    const ownedResidents = sanitizeStringList(body.ownedResidents, 28, 120);
    const recommendedResidents = sanitizeStringList(body.recommendedResidents, 28, 160);
    const synergyPairs = sanitizeStringList(body.synergyPairs, 16, 120);
    const customQuestion = sanitizeShortString(body.customQuestion, 280);

    if (!cityNameVi || !cityNameZh) {
      res.status(400).json({ error: 'Thiếu thông tin thành phố cần tư vấn.' });
      return;
    }

    const stageLabelVi =
      stage === 'early'
        ? 'Mới mở thành (tập trung khai hoang, dân cư, chuỗi sản xuất nền tảng)'
        : stage === 'mid'
        ? 'Trung kỳ phát triển (mở rộng công nghiệp mũi nhọn, Thương Trạm / Huy Thương / Tào Vận)'
        : 'Hậu kỳ tối ưu (cày đồng tiền tối đa, nâng cấp kiến trúc đặc thù, ghép cặp & trân bảo chuẩn)';

    const promptText = [
      `Thành phố cần lập kế hoạch hành động: ${cityNameVi} (${cityNameZh})`,
      `Đặc trưng: ${cityTagline}`,
      `Ngành nghề mũi nhọn: ${keyIndustries.join(', ')}`,
      `Giai đoạn chơi hiện tại: ${stageLabelVi}`,
      `Ưu tiên nhân vật người chơi đã sở hữu: ${prioritizeOwned ? 'CÓ' : 'KHÔNG (tư vấn đội hình lý tưởng toàn game)'}`,
      ownedResidents.length > 0
        ? `Nhân vật người chơi đang sở hữu: ${ownedResidents.join('; ')}`
        : 'Người chơi chưa đánh dấu nhân vật sở hữu cụ thể.',
      recommendedResidents.length > 0
        ? `Cư dân tiêu biểu của ${cityNameVi} (kèm thiên phú): ${recommendedResidents.join(' | ')}`
        : '',
      synergyPairs.length > 0
        ? `Các cặp quan hệ nội thành nổi bật: ${synergyPairs.join('; ')}`
        : '',
      customQuestion ? `Câu hỏi bổ sung của người chơi: "${customQuestion}"` : '',
      '',
      'Hãy trả về kế hoạch hành động CỤ THỂ bằng tiếng Việt cho câu hỏi "Thành này nên làm gì trước, làm gì sau, xếp ai vào công trình nào, dùng trân bảo/cặp đôi nào và cần tránh sai lầm gì?".',
      'Trả về đúng JSON schema gồm: headline (ngắn gọn), overview (2-3 câu), priorities (4 bước 01..04 rất thực chiến), rosterAllocation (4-6 nhân vật cụ thể kèm công trình/nhiệm vụ), synergyTips (3-4 mẹo ghép cặp/trân bảo/chuyển hàng từ thành khác), pitfalls (2-3 sai lầm hay gặp cần tránh).',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          'Bạn là chuyên gia chiến lược kỳ cựu của tựa game Giang Nam Bách Cảnh Đồ (江南百景圖). Bạn nắm rõ cơ chế từng thành (Ứng Thiên, Tô Châu, Hàng Châu Thương Trạm, Tùng Giang Ruộng Muối & Bông Hắc Hạch, Huy Châu Gia Tộc Huy Thương, Dương Châu Tào Vận, Thiệu Hưng Hoàng Tửu & Thương Hành, Ninh Ba Thiên Nhất Các & Thương Thuyền), chỉ số nhân vật, thiên phú, trân bảo chuyên thuộc và cách tối ưu đồng tiền/tài nguyên. Luôn trả lời bằng tiếng Việt tự nhiên, thực chiến, ngắn gọn, dễ áp dụng ngay trong game.',
        input: promptText,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CITY_ADVICE_SCHEMA,
        },
      });

      const rawText = interaction.output_text;
      if (!rawText) {
        throw new Error('Empty AI output');
      }

      const advice = JSON.parse(rawText) as AiCityAdvice;
      res.json({ advice });
    } catch (err) {
      console.error('[AI city-advisor error]', err);
      res.status(502).json({
        error: 'Không thể lấy đề xuất từ AI lúc này. Vui lòng thử lại sau vài giây.',
      });
    }
  });

  // === Server-Side Gemini AI Lore & Wiki Description Translator ===
  app.post('/api/ai/translate-lore', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ để dịch tự động bằng AI.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const subjectName = sanitizeShortString(body.subjectName, 80);
    const rawSections = Array.isArray(body.sections) ? body.sections : [];

    const sections: Array<{ key: string; label: string; textZh: string }> = [];
    let totalChars = 0;

    for (const item of rawSections.slice(0, 10)) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const key = sanitizeShortString(rec.key, 40);
      const label = sanitizeShortString(rec.label, 60);
      const textZh = sanitizeShortString(rec.textZh, 1800);
      if (!key || !textZh) continue;
      totalChars += textZh.length;
      if (totalChars > 6500) break;
      sections.push({ key, label, textZh });
    }

    if (sections.length === 0) {
      res.status(400).json({ error: 'Không có nội dung tiếng Trung hợp lệ để dịch.' });
      return;
    }

    const cacheKey = `lore:${subjectName}:${sections.map((s) => `${s.key}:${s.textZh.slice(0, 40)}`).join('|')}`;
    const cached = getCached<Array<{ key: string; textVi: string }>>(cacheKey);
    if (cached) {
      res.json({ translations: cached, cached: true });
      return;
    }

    const inputText = [
      `Đối tượng trong Giang Nam Bách Cảnh Đồ (江南百景圖): ${subjectName}`,
      'Hãy dịch mượt mà, giữ đúng văn phong cổ phong Giang Nam và tên riêng Hán-Việt chuẩn cho từng mục sau:',
      JSON.stringify(sections),
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'Bạn là dịch giả chuyên dịch tư liệu game cổ phong Giang Nam Bách Cảnh Đồ (江南百景圖) từ tiếng Trung sang tiếng Việt. Dịch trọn vẹn, giàu sắc thái văn học cổ điển nhưng dễ hiểu, giữ nguyên tên riêng Hán-Việt chính xác (Ứng Thiên Phủ, Tô Châu Phủ, Văn Trưng Minh, Lý Thanh Chiếu, Ngó Sen...). Không bỏ sót câu chữ nào.',
        input: inputText,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LORE_TRANSLATE_SCHEMA,
        },
      });

      const rawText = interaction.output_text;
      if (!rawText) {
        throw new Error('Empty translation output');
      }

      const parsed = JSON.parse(rawText) as {
        translations: Array<{ key: string; textVi: string }>;
      };
      const translations = Array.isArray(parsed.translations) ? parsed.translations : [];
      setCached(cacheKey, translations);
      res.json({ translations, cached: false });
    } catch (err) {
      console.error('[AI translate-lore error]', err);
      res.status(502).json({
        error: 'Không thể dịch nội dung bằng AI lúc này. Vui lòng thử lại sau vài giây.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Giang Nam Do Luc server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
