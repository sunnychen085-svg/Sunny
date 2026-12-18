import type {
  BuildingKind,
  Character,
  CharacterAnecdote,
  CharacterGrades,
  CharacterStats,
  CityId,
  CityInfo,
  RarityTier,
  Relationship,
  RelationType,
  SpecialtyKey,
  WikiBuilding,
  WikiItem,
  WikiTreasure,
} from '../types';
import { VI_CHAR_MAP } from './viNamesMap';
import rawWikiRoster from './wikiRoster.json';
import rawWikiTreasures from './wikiTreasures.json';
import rawWikiItems from './wikiItems.json';
import rawWikiCharImages from './wikiCharImages.json';
import rawWikiBuildings from './wikiBuildings.json';
import rawViFullTranslations from './viFullTranslations.json';
import {
  getCategoryVi,
  getItemNameVi,
  hasRemainingCjk,
  translateGameTextVi,
} from '../utils/viTranslator';
import {
  buildTreasureRecommendations,
  getBuildingNameVi,
  getTreasureNameVi,
  resolveProductMetadata,
  toProxiedWikiImage,
  translateBuildingUsageVi,
} from '../utils/wikiEnricher';

interface ViFullTranslations {
  relationQuotes: Record<string, string>;
  charInfo: Record<
    string,
    {
      talentNameVi?: string;
      bioVi?: string;
      entrancePoemVi?: string;
      appearanceVi?: string;
      booksVi?: string;
      quotesVi?: string[];
    }
  >;
  treasures: Record<
    string,
    {
      nameVi?: string;
      talentNameVi?: string;
      descVi?: string;
    }
  >;
  items: Record<
    string,
    {
      nameVi?: string;
      descVi?: string;
    }
  >;
  buildings: Record<
    string,
    {
      nameVi?: string;
      usageVi?: string;
      descVi?: string;
    }
  >;
}

const VI_FULL = rawViFullTranslations as ViFullTranslations;

interface RawWikiEntry {
  title: string;
  nameZh: string;
  rarity: RarityTier;
  stats: CharacterStats;
  initialStats?: Partial<CharacterStats>;
  grades?: CharacterGrades;
  talentName: string;
  talentDesc: string;
  talentTiers?: Record<string, string>;
  books?: string;
  entrancePoem?: string;
  appearance?: string;
  treasure: string;
  bio: string;
  story?: string;
  anecdotes?: CharacterAnecdote[];
  quotes?: string[];
  quote: string;
  relations: Array<{ targetZh: string; quoteZh: string }>;
}

interface RawWikiTreasure {
  nameZh: string;
  rarity: RarityTier;
  ownerZh: string;
  stats50: Partial<CharacterStats>;
  talentNameZh: string;
  talent40Zh: string;
  exclusiveTalent40Zh: string;
  descZh: string;
}

interface RawWikiItem {
  nameZh: string;
  kind: 'product' | 'exploration';
  categoryZh: string;
  rarity: RarityTier;
  obtainZh: string;
  descZh: string;
}

interface RawWikiCharImageEntry {
  portrait?: string;
  chibi?: string;
  avatar?: string;
}

interface RawWikiBuilding {
  nameZh: string;
  kind: BuildingKind;
  rarity: RarityTier;
  size: string;
  prosperity?: number;
  environment?: number;
  productZh: string;
  usageZh: string;
  descZh: string;
  cities: CityId[];
  imageUrl?: string;
}

export const CITIES: CityInfo[] = [
  {
    id: 'yingtian',
    nameVi: 'Ứng Thiên Phủ',
    nameZh: '应天府',
    taglineVi: 'Kinh đô khởi đầu · Tổng hợp sản xuất & Thám hiểm',
    specialtyVi: 'Nông mục cơ bản, công trình tổng hợp, Phủ Đệ và Đào Hoa Thôn.',
    keyIndustries: ['Ruộng lúa & Nông mục', 'Thư cục & Điêu khắc', 'Thám hiểm dịch trạm', 'Phủ đệ & Gia viên'],
    recommendedStats: ['farming', 'adventure', 'construction'],
    strategyVi:
      'Thành khởi đầu có nhịp độ công việc dày đặc nhất. Nên giữ nhóm thám hiểm mạnh (Từ Hà Khách, Lý Bạch), nông mục chủ lực (Lý Thời Trân), nhóm Minh sơ khai quốc (Chu Nguyên Chương, Mã Tú Anh, Lưu Bá Ôn, Từ Đạt) và Dương Gia Tướng.',
    imageUrl: '/src/assets/images/jiangnan_ink_scroll_banner_1797562307646.jpg',
    anchorX: 0.18,
    anchorY: 0.28,
  },
  {
    id: 'suzhou',
    nameVi: 'Tô Châu Phủ',
    nameZh: '苏州府',
    taglineVi: 'Đệ nhất tơ lụa · Tụ hội Tứ Đại Tài Tử Giang Nam',
    specialtyVi: 'Dệt lụa, thêu gấm, sản xuất tơ tằm và xây dựng viên lâm.',
    keyIndustries: ['Tơ tằm & Dệt lụa', 'Thêu gấm Tô Châu', 'Xây dựng viên lâm', 'Chế tác tinh xảo'],
    recommendedStats: ['construction', 'crafting', 'finance'],
    strategyVi:
      'Quê hương của Ngô Môn Tứ Gia và Tứ Đại Tài Tử. Đặt Văn Trưng Minh cùng Ngô Lê, Văn Hán Nho, Văn Thục kết hợp Đường Bá Hổ, Chúc Chi Sơn, Từ Trinh Khanh, Lâm Nô Nhi, Kế Thành và cặp Can Tương – Mạc Tà.',
    imageUrl: '/src/assets/images/jiangnan_suzhou_canal_1797562306985.jpg',
    anchorX: 0.42,
    anchorY: 0.22,
  },
  {
    id: 'hangzhou',
    nameVi: 'Hàng Châu Phủ',
    nameZh: '杭州府',
    taglineVi: 'Thủ phủ Thương Trạm · Lý tài & Tây Hồ yên vũ',
    specialtyVi: 'Hệ thống Thương Trạm (商栈) sinh đồng tiền lớn nhất, trà Long Tỉnh và quạt giấy.',
    keyIndustries: ['Thương Trạm (商栈)', 'Trà lá & Quạt giấy', 'Y quán Tây Hồ', 'Dược liệu & Thủ công'],
    recommendedStats: ['finance', 'crafting'],
    strategyVi:
      'Nguồn thu đồng tiền cốt lõi của toàn bản đồ. Ưu tiên cao thủ Lý tài như Lý Thanh Chiếu, Triệu Minh Thành, Thẩm Chu, Cừu Anh, Trương Trạch Đoan, bộ ba Bạch Xà Truyện, nhà họ Tô (Tô Thức – Tô Triệt – Tô Tiểu Muội) và cặp Triệu Mạnh Phủ – Quản Đạo Thăng.',
    imageUrl: '/src/assets/images/jiangnan_hangzhou_lake_1797562307750.jpg',
    anchorX: 0.67,
    anchorY: 0.24,
  },
  {
    id: 'songjiang',
    nameVi: 'Tùng Giang Phủ',
    nameZh: '松江府',
    taglineVi: 'Hải cảng Diêm Dẫn · Bông Hắc Hạch & Kháng Oa',
    specialtyVi: 'Khai thác muối biển (Diêm Dẫn), bông Hắc Hạch, dệt vải và phòng tuyến chống Oa khấu.',
    keyIndustries: ['Ruộng muối & Thương muối', 'Bông Hắc Hạch', 'Đóng tàu & Hàng hải', 'Phòng tuyến kháng Oa'],
    recommendedStats: ['farming', 'crafting', 'adventure'],
    strategyVi:
      'Thành ven biển có cơ chế muối và kháng Oa đặc thù. Nhất định bố trí Hoàng Đạo Bà, Thích Kế Quang & Vương Như Nhất, Đổng Kỳ Xương & Đổng Phu Nhân, Từ Quang Khải & Lợi Mã Đậu, Lục Thâm và đội hàng hải Chu Đệ – Trịnh Hòa.',
    anchorX: 0.85,
    anchorY: 0.44,
  },
  {
    id: 'huizhou',
    nameVi: 'Huy Châu Phủ',
    nameZh: '徽州府',
    taglineVi: 'Huy Thương độc quyền · Văn Phòng Tứ Bảo',
    specialtyVi: 'Gia tộc Huy Thương, bút mực giấy nghiên, tre trúc, sơn ta và trà núi.',
    keyIndustries: ['Gia tộc Huy Thương', 'Mực Huy & Giấy Tuyên', 'Rừng tre & Sơn ta', 'Nghiên đá & Khắc gỗ'],
    recommendedStats: ['finance', 'crafting', 'farming'],
    strategyVi:
      'Đòi hỏi lực lượng đồng đều cả Lý tài – Chế tác – Nông mục để vận hành gia tộc Huy Thương. Trình Đại Vị là hạt nhân Huy Thương, kết hợp Tống Ứng Tinh – Tống Ứng Thăng, Vương Trinh, Đào Uyên Minh và Tiểu Man.',
    anchorX: 0.18,
    anchorY: 0.72,
  },
  {
    id: 'yangzhou',
    nameVi: 'Dương Châu Phủ',
    nameZh: '扬州府',
    taglineVi: 'Tào vận Đại Vận Hà · Muối mậu dịch & Ngọc điêu',
    specialtyVi: 'Vận chuyển Tào Vận, chế tác ngọc điêu, sơn mài và giao thương Bắc Nam.',
    keyIndustries: ['Tào vận đường thủy', 'Chế tác ngọc & Sơn mài', 'Hội họa & Thi ca', 'Mậu dịch muối'],
    recommendedStats: ['finance', 'adventure', 'crafting'],
    strategyVi:
      'Cửa ngõ giao thương lớn dọc Đại Vận Hà. Phù hợp với cụm Khai Phong Phủ (Bao Chửng, Triển Chiêu, Công Tôn Sách, Bạch Ngọc Đường), Đỗ Mục – Lý Thương Ẩn, Lưu Vũ Tích và Địch Nhân Kiệt.',
    anchorX: 0.42,
    anchorY: 0.56,
  },
  {
    id: 'shaoxing',
    nameVi: 'Thiệu Hưng Phủ',
    nameZh: '绍兴府',
    taglineVi: 'Thủy hương Hoàng Tửu · Lan Đình Thư Pháp & Lương Chúc',
    specialtyVi: 'Ủ rượu Hoàng Tửu, trân châu, giấy lụa và nghệ thuật thư họa – hí khúc.',
    keyIndustries: ['Xưởng rượu Hoàng Tửu', 'Nuôi trai lấy ngọc', 'Thư pháp Lan Đình', 'Nông sản thủy hương'],
    recommendedStats: ['crafting', 'farming', 'finance'],
    strategyVi:
      'Thánh địa thư pháp và giai thoại tình yêu Giang Nam: đặt Vương Hy Chi – Vệ Thước – Tạ Đạo Uẩn, đôi Lương Sơn Bá – Chúc Anh Đài, Kê Khang – Nguyễn Tịch, Nguyên Chẩn và Lục Du – Đường Uyển.',
    anchorX: 0.56,
    anchorY: 0.78,
  },
  {
    id: 'ningbo',
    nameVi: 'Ninh Ba Phủ',
    nameZh: '宁波府',
    taglineVi: 'Hải cảng Đông Hải · Thiên Nhất Các & Long Tộc',
    specialtyVi: 'Cảng biển giao thương, đóng tàu viễn dương, tàng thư Thiên Nhất Các và thủy sản.',
    keyIndustries: ['Thiên Nhất Các tàng thư', 'Cảng biển & Đóng tàu', 'Ngư nghiệp Đông Hải', 'Thương thuyền hải ngoại'],
    recommendedStats: ['adventure', 'construction', 'finance'],
    strategyVi:
      'Đô thị cảng biển phương Đông gắn với Phạm Khâm (Thiên Nhất Các) cùng hệ thống nhân vật Long Tộc – Đông Hải (Long Mẫu, Long Tịch, Long Ly, Long Nữ, Na Tra, Trương Chu Sư).',
    anchorX: 0.82,
    anchorY: 0.76,
  },
];

function getPrimaryStat(stats: CharacterStats): SpecialtyKey {
  const entries: Array<[SpecialtyKey, number]> = [
    ['construction', stats.construction],
    ['farming', stats.farming],
    ['crafting', stats.crafting],
    ['finance', stats.finance],
    ['adventure', stats.adventure],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

function inferDefaultCity(primaryStat: SpecialtyKey, talentDesc: string, bio: string): CityId {
  const text = `${talentDesc} ${bio}`;
  if (/商栈|理财|铜钱|店铺|集市/.test(text)) return 'hangzhou';
  if (/徽商|竹|茶|纸|墨|砚/.test(text)) return 'huizhou';
  if (/盐|棉|布|倭|海|船/.test(text)) return 'songjiang';
  if (/丝|绣|织|园林|苏州/.test(text)) return 'suzhou';
  if (/漕运|玉|扬州/.test(text)) return 'yangzhou';
  if (/酒|珍珠|越|绍兴/.test(text)) return 'shaoxing';
  if (/宁波|天一阁|东海|龙/.test(text)) return 'ningbo';

  switch (primaryStat) {
    case 'finance':
      return 'hangzhou';
    case 'crafting':
      return 'suzhou';
    case 'farming':
      return 'huizhou';
    case 'adventure':
      return 'yingtian';
    case 'construction':
    default:
      return 'yingtian';
  }
}

function inferSecondaryCities(primary: CityId, primaryStat: SpecialtyKey): CityId[] {
  const map: Record<SpecialtyKey, CityId[]> = {
    finance: ['hangzhou', 'huizhou', 'yangzhou'],
    crafting: ['suzhou', 'songjiang', 'shaoxing'],
    farming: ['yingtian', 'huizhou', 'songjiang'],
    construction: ['suzhou', 'yingtian', 'ningbo'],
    adventure: ['yingtian', 'ningbo', 'yangzhou'],
  };
  return map[primaryStat].filter((c) => c !== primary).slice(0, 2);
}

function buildCityReason(
  cityId: CityId,
  primaryStat: SpecialtyKey,
  talentName: string,
  stats: CharacterStats
): string {
  const statVi: Record<SpecialtyKey, string> = {
    construction: 'Xây dựng',
    farming: 'Nông mục',
    crafting: 'Chế tác',
    finance: 'Lý tài',
    adventure: 'Thám hiểm',
  };
  const cityVi: Record<CityId, string> = {
    yingtian: 'Ứng Thiên Phủ',
    suzhou: 'Tô Châu Phủ',
    hangzhou: 'Hàng Châu Phủ',
    songjiang: 'Tùng Giang Phủ',
    huizhou: 'Huy Châu Phủ',
    yangzhou: 'Dương Châu Phủ',
    shaoxing: 'Thiệu Hưng Phủ',
    ningbo: 'Ninh Ba Phủ',
  };
  const peak = stats[primaryStat];
  const talentPart = talentName ? ` cùng thiên phú "${talentName}"` : '';
  return `Sở trường ${statVi[primaryStat]} (đạt ${peak} ở cấp 50)${talentPart}, phù hợp tối ưu dây chuyền sản xuất và cộng hưởng quan hệ tại ${cityVi[cityId]}.`;
}

function classifyRelation(
  quoteA: string,
  quoteB: string,
  nameA: string,
  nameB: string
): { type: RelationType; labelVi: string } {
  const combined = `${quoteA} ${quoteB}`;
  const pair = new Set([nameA, nameB]);

  const knownCouples: Array<[string, string]> = [
    ['文徵明', '吴黎'],
    ['董其昌', '董夫人'],
    ['李清照', '赵明诚'],
    ['白素贞', '许宣'],
    ['唐伯虎', '林奴儿'],
    ['戚继光', '王如一'],
    ['朱元璋', '马秀英'],
    ['朱棣', '徐妙云'],
    ['赵孟頫', '管道昇'],
    ['梁山伯', '祝英台'],
    ['干将', '莫邪'],
    ['穆桂英', '杨宗保'],
  ];
  for (const [x, y] of knownCouples) {
    if (pair.has(x) && pair.has(y)) {
      return { type: 'couple', labelVi: 'Phu thê · Tình duyên' };
    }
  }

  if (/鸳鸯|挚爱|夫人|娘子|夫君|妻子|嫁|娶|爱人|相思|白首|百年好合|爱妻|情深/.test(combined)) {
    return { type: 'couple', labelVi: 'Phu thê · Tình duyên' };
  }
  if (/父|母|兄|弟|姐|妹|堂弟|堂兄|表|侄|女儿|儿子|外孙|孙|太君|娘亲|爹|一家|亲人|孩儿|婆婆/.test(combined)) {
    return { type: 'family', labelVi: 'Thân tộc · Gia đình' };
  }
  if (/师|徒|老师|先生|学生|弟子|教|前辈|后辈|指点|拜师/.test(combined)) {
    return { type: 'mentor', labelVi: 'Sư đồ · Truyền thừa' };
  }
  if (/讨厌|烦|仇|敌|对手|坏|奸|哼|别来|不合|骗|克星|争/.test(combined)) {
    return { type: 'rival', labelVi: 'Đối đầu · Ân oán' };
  }
  if (/陛下|大人|将军|皇|同僚|护卫|共事|朝|军|主公|官|府|合作|生意/.test(combined)) {
    return { type: 'colleague', labelVi: 'Đồng liêu · Cộng sự' };
  }
  return { type: 'friend', labelVi: 'Tri kỷ · Tương giao' };
}

function slugId(nameZh: string, pinyin: string): string {
  const clean = pinyin
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return clean || `char-${encodeURIComponent(nameZh)}`;
}

// 0. Hydrate all 355 official Biligame Wiki buildings (Kiến trúc) & build product -> building lookup
function cleanWikiField(text?: string): string {
  return (text ?? '')
    .replace(/\s*\|\s*$/g, '')
    .replace(/^\s*\|\s*/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

const rawBuildingsList = rawWikiBuildings as RawWikiBuilding[];
const buildingByProduct = new Map<
  string,
  { nameVi: string; nameZh: string; cities: CityId[] }
>();

function resolveItemViName(nameZh: string): string {
  const curated = getItemNameVi(nameZh);
  if (curated && !hasRemainingCjk(curated)) return curated;
  const full = VI_FULL.items[nameZh]?.nameVi;
  if (full && !hasRemainingCjk(full)) return full;
  return curated || nameZh;
}

export const WIKI_BUILDINGS: WikiBuilding[] = rawBuildingsList.map((b, idx) => {
  const bTrans = VI_FULL.buildings[b.nameZh];
  const curatedName = getBuildingNameVi(b.nameZh);
  const nameVi =
    curatedName && !hasRemainingCjk(curatedName)
      ? curatedName
      : bTrans?.nameVi && !hasRemainingCjk(bTrans.nameVi)
      ? bTrans.nameVi
      : curatedName;

  const cleanProductZh = cleanWikiField(b.productZh);
  const productParts = cleanProductZh
    ? Array.from(
        new Set(
          cleanProductZh
            .split(/[、,&，/]/)
            .map((p) => p.trim())
            .filter(Boolean)
        )
      )
    : [];
  const productVi = productParts.map((p) => resolveItemViName(p)).join(' · ');
  const cleanUsageZh = cleanWikiField(b.usageZh);
  const heuristicUsage = translateBuildingUsageVi(cleanUsageZh, productVi, b.kind);
  const usageVi =
    bTrans?.usageVi && !hasRemainingCjk(bTrans.usageVi)
      ? bTrans.usageVi
      : !hasRemainingCjk(heuristicUsage)
      ? heuristicUsage
      : translateBuildingUsageVi('', productVi, b.kind);

  const cleanDescZh = cleanWikiField(b.descZh);
  const translatedDesc = cleanDescZh ? translateGameTextVi(cleanDescZh) : '';
  const descVi =
    bTrans?.descVi && !hasRemainingCjk(bTrans.descVi)
      ? bTrans.descVi
      : translatedDesc && !hasRemainingCjk(translatedDesc)
      ? translatedDesc
      : usageVi;

  for (const prodZh of productParts) {
    if (!buildingByProduct.has(prodZh)) {
      buildingByProduct.set(prodZh, {
        nameVi,
        nameZh: b.nameZh,
        cities: b.cities ?? [],
      });
    }
  }

  return {
    id: `bld-${idx}-${encodeURIComponent(b.nameZh)}`,
    nameZh: b.nameZh,
    nameVi,
    kind: b.kind,
    rarity: b.rarity,
    size: b.size || '',
    prosperity: b.prosperity,
    environment: b.environment,
    productZh: cleanProductZh,
    productVi,
    usageVi,
    descZh: cleanDescZh,
    descVi,
    cities: b.cities ?? [],
    imageUrl: toProxiedWikiImage(b.imageUrl),
  };
});

// 1. Hydrate all 140 official Exclusive Treasures first so we can auto-link them to characters
const rawTreasuresList = rawWikiTreasures as RawWikiTreasure[];
const treasureByOwnerZh = new Map<string, WikiTreasure>();

export const WIKI_TREASURES: WikiTreasure[] = rawTreasuresList.map((tr, idx) => {
  const trTrans = VI_FULL.treasures[tr.nameZh];
  const curatedTrName = getTreasureNameVi(tr.nameZh);
  const nameVi =
    curatedTrName && !hasRemainingCjk(curatedTrName)
      ? curatedTrName
      : trTrans?.nameVi && !hasRemainingCjk(trTrans.nameVi)
      ? trTrans.nameVi
      : curatedTrName;
  const talentNameVi =
    trTrans?.talentNameVi && !hasRemainingCjk(trTrans.talentNameVi)
      ? trTrans.talentNameVi
      : undefined;
  const talent40Vi = translateGameTextVi(tr.talent40Zh);
  const exclusiveTalent40Vi = translateGameTextVi(tr.exclusiveTalent40Zh);
  const translatedDesc = translateGameTextVi(tr.descZh);
  const descVi =
    trTrans?.descVi && !hasRemainingCjk(trTrans.descVi)
      ? trTrans.descVi
      : !hasRemainingCjk(translatedDesc) && translatedDesc
      ? translatedDesc
      : `Trân bảo chuyên thuộc ${nameVi}.`;
  const treasure: WikiTreasure = {
    id: `tr-${idx}-${encodeURIComponent(tr.nameZh)}`,
    nameZh: tr.nameZh,
    nameVi,
    rarity: tr.rarity,
    ownerZh: tr.ownerZh,
    stats50: tr.stats50,
    talentNameZh: tr.talentNameZh,
    talentNameVi,
    talent40Zh: tr.talent40Zh,
    talent40Vi,
    exclusiveTalent40Zh: tr.exclusiveTalent40Zh,
    exclusiveTalent40Vi,
    descZh: tr.descZh,
    descVi,
  };
  if (tr.ownerZh && !treasureByOwnerZh.has(tr.ownerZh)) {
    treasureByOwnerZh.set(tr.ownerZh, treasure);
  }
  return treasure;
});

const charImagesMap = rawWikiCharImages as Record<string, RawWikiCharImageEntry>;

// 2. Hydrate all 258 official Biligame Wiki characters with 100% Vietnamese talents + full Wiki lore
const wikiEntries = rawWikiRoster as RawWikiEntry[];
const wikiCharacters: Character[] = [];
const idByZh = new Map<string, string>();
const usedIds = new Set<string>();

for (const entry of wikiEntries) {
  const viMeta = VI_CHAR_MAP[entry.nameZh];
  const nameVi = viMeta?.vi ?? entry.nameZh;
  const pinyin = viMeta?.pinyin ?? entry.nameZh;
  let id = slugId(entry.nameZh, pinyin);
  if (usedIds.has(id)) {
    id = `${id}-${wikiCharacters.length}`;
  }
  usedIds.add(id);
  idByZh.set(entry.nameZh, id);

  const primaryStat = getPrimaryStat(entry.stats);
  const primaryCity =
    viMeta?.city ?? inferDefaultCity(primaryStat, entry.talentDesc, entry.bio);
  const secondaryCities =
    viMeta?.secondary ?? inferSecondaryCities(primaryCity, primaryStat);

  const cTrans = VI_FULL.charInfo[entry.nameZh];
  const talentNameVi =
    cTrans?.talentNameVi && !hasRemainingCjk(cTrans.talentNameVi)
      ? cTrans.talentNameVi
      : entry.talentName || 'Thiên phú riêng';
  const talentDescVi = entry.talentDesc
    ? translateGameTextVi(entry.talentDesc)
    : 'Chưa có mô tả thiên phú trên Biligame Wiki.';

  const talentTiersVi: Record<string, string> = {};
  if (entry.talentTiers) {
    for (const [tierKey, tierVal] of Object.entries(entry.talentTiers)) {
      if (tierVal) {
        talentTiersVi[tierKey] = translateGameTextVi(tierVal);
      }
    }
  }

  const linkedTreasure = treasureByOwnerZh.get(entry.nameZh);
  if (linkedTreasure) {
    linkedTreasure.ownerId = id;
    linkedTreasure.ownerNameVi = nameVi;
  }

  const cityReasonVi =
    viMeta?.cityReason ??
    buildCityReason(primaryCity, primaryStat, talentNameVi, entry.stats);

  const imgEntry = charImagesMap[entry.nameZh];
  const recommendedTreasures = buildTreasureRecommendations({
    nameVi,
    primaryStat,
    stats: entry.stats,
    exclusiveTreasure: linkedTreasure,
  });

  const entryTreasureTrans = entry.treasure ? VI_FULL.treasures[entry.treasure]?.nameVi : undefined;
  const entryTreasureHeuristic = entry.treasure ? getTreasureNameVi(entry.treasure) : '';
  const resolvedTreasureVi =
    linkedTreasure?.nameVi ||
    (entryTreasureTrans && !hasRemainingCjk(entryTreasureTrans) ? entryTreasureTrans : '') ||
    (entryTreasureHeuristic && !hasRemainingCjk(entryTreasureHeuristic) ? entryTreasureHeuristic : '') ||
    'Trân bảo tương ứng thuộc tính chính';

  const bioVi =
    cTrans?.bioVi && !hasRemainingCjk(cTrans.bioVi)
      ? cTrans.bioVi
      : `Cư dân ${nameVi} trong Giang Nam Bách Cảnh Đồ.`;

  wikiCharacters.push({
    id,
    nameVi,
    nameZh: entry.nameZh,
    pinyin,
    rarity: entry.rarity,
    dynastyVi: viMeta?.dynasty ?? 'Giang Nam',
    roleTitleVi:
      viMeta?.role ??
      (talentNameVi ? `Thiên phú: ${talentNameVi}` : 'Cư dân Giang Nam'),
    primaryCity,
    secondaryCities,
    cityReasonVi,
    talentNameVi,
    talentDescVi,
    talentDescZh: entry.talentDesc || undefined,
    talentTiersVi: Object.keys(talentTiersVi).length > 0 ? talentTiersVi : undefined,
    treasureVi: resolvedTreasureVi,
    exclusiveTreasure: linkedTreasure,
    recommendedTreasures,
    portraitUrl: toProxiedWikiImage(imgEntry?.portrait),
    chibiUrl: toProxiedWikiImage(imgEntry?.chibi),
    avatarUrl: toProxiedWikiImage(imgEntry?.avatar),
    primaryStat,
    stats: entry.stats,
    initialStats: entry.initialStats,
    grades: entry.grades,
    bioVi,
    appearanceZh: entry.appearance || undefined,
    appearanceVi: cTrans?.appearanceVi || undefined,
    entrancePoemZh: entry.entrancePoem || undefined,
    entrancePoemVi: cTrans?.entrancePoemVi || undefined,
    booksZh: entry.books || undefined,
    booksVi: cTrans?.booksVi || undefined,
    storyZh: entry.story || undefined,
    anecdotes:
      entry.anecdotes && entry.anecdotes.length > 0 ? entry.anecdotes : undefined,
    quotesZh: entry.quotes && entry.quotes.length > 0 ? entry.quotes : undefined,
    quotesVi: cTrans?.quotesVi && cTrans.quotesVi.length > 0 ? cTrans.quotesVi : undefined,
    quoteZh: entry.quote || undefined,
    source: 'wiki',
  });
}

// 3. Add 7 classic/legacy residents -> total 265!
const EXTRA_CHARACTERS: Character[] = [
  {
    id: 'qin-nangui',
    nameVi: 'Tần Nam Quy (Tần Cối)',
    nameZh: '秦南归',
    pinyin: 'Qin Nangui',
    rarity: 'khanh',
    dynastyVi: 'Tống · Thu hồi',
    roleTitleVi: 'Cư dân phiên bản đầu (Thu hồi)',
    primaryCity: 'yingtian',
    secondaryCities: ['yangzhou'],
    cityReasonVi: 'Nhân vật phiên bản cũ đã chuyển đổi; chỉ số Lý tài và Xây dựng ở mức trung bình.',
    talentNameVi: 'Quyền Mưu',
    talentDescVi: 'Tăng nhẹ sản lượng đồng tiền khi thực hiện công việc thương mại.',
    treasureVi: 'Ấn Tín Cổ',
    primaryStat: 'finance',
    stats: { construction: 410, farming: 290, crafting: 340, finance: 615, adventure: 260 },
    bioVi: 'Nhân vật thời kỳ đầu của game thuộc nhóm nhân vật thu hồi trên Biligame Wiki.',
    source: 'curated',
  },
  {
    id: 'wang-wufeng',
    nameVi: 'Uông Ngũ Phong (Uông Trực)',
    nameZh: '汪五峰',
    pinyin: 'Wang Wufeng',
    rarity: 'hau',
    dynastyVi: 'Minh · Thu hồi',
    roleTitleVi: 'Hải Thương Minh Triều (Thu hồi)',
    primaryCity: 'songjiang',
    secondaryCities: ['ningbo'],
    cityReasonVi: 'Gắn với giao thương đường biển vùng Tùng Giang và Ninh Ba.',
    talentNameVi: 'Hải Mậu',
    talentDescVi: 'Giảm thời gian giao thương đường thủy và tăng nhẹ thu nhập.',
    treasureVi: 'Hải Đồ Cổ',
    primaryStat: 'adventure',
    stats: { construction: 440, farming: 310, crafting: 420, finance: 590, adventure: 685 },
    bioVi: 'Nhân vật phiên bản đầu thuộc nhóm nhân vật thu hồi trên Biligame Wiki.',
    source: 'curated',
  },
  {
    id: 'wei-jiutian',
    nameVi: 'Ngụy Cửu Thiên (Ngụy Trung Hiền)',
    nameZh: '魏九天',
    pinyin: 'Wei Jiutian',
    rarity: 'hau',
    dynastyVi: 'Minh · Thu hồi',
    roleTitleVi: 'Quyền Thần Xây Dựng Sinh Tiền (Thu hồi)',
    primaryCity: 'yingtian',
    secondaryCities: ['yangzhou'],
    cityReasonVi: 'Nổi tiếng với lối chơi xây dựng kiếm đồng tiền cực nhanh ở Ứng Thiên Phủ.',
    talentNameVi: 'Tham Tài Kiến Tạo',
    talentDescVi: 'Khi xây dựng công trình mới, nhận ngay lượng đồng tiền thay vì tiêu tốn.',
    treasureVi: 'Thẻ Bài Cũ',
    primaryStat: 'finance',
    stats: { construction: 620, farming: 250, crafting: 380, finance: 725, adventure: 310 },
    bioVi: 'Nhân vật đặc biệt thuộc nhóm nhân vật thu hồi trên Biligame Wiki, đối lập quan trường với Đổng Kỳ Xương.',
    source: 'curated',
  },
  {
    id: 'xi-shi',
    nameVi: 'Tây Thi',
    nameZh: '西施',
    pinyin: 'Xi Shi',
    rarity: 'thien',
    dynastyVi: 'Xuân Thu',
    roleTitleVi: 'Trầm Ngư Mỹ Nhân',
    primaryCity: 'shaoxing',
    secondaryCities: ['suzhou'],
    cityReasonVi: 'Quê gốc Chư Kỵ (Thiệu Hưng), hợp chuỗi tơ lụa – trân châu tại Thiệu Hưng Phủ cùng Phạm Lãi.',
    talentNameVi: 'Hoán Sa Khê Ca',
    talentDescVi: 'Tăng đồng tiền và sản lượng khi chế tác lụa và kinh doanh cửa tiệm.',
    treasureVi: 'Lụa Hoán Sa',
    primaryStat: 'finance',
    stats: { construction: 455, farming: 515, crafting: 725, finance: 792, adventure: 550 },
    bioVi: 'Đệ nhất mỹ nhân nước Việt bên dòng suối Hoán Sa, gắn với giai thoại Ngũ Hồ cùng Phạm Lãi.',
    source: 'curated',
  },
  {
    id: 'fan-li',
    nameVi: 'Phạm Lãi',
    nameZh: '范蠡',
    pinyin: 'Fan Li',
    rarity: 'thien',
    dynastyVi: 'Xuân Thu',
    roleTitleVi: 'Đào Chu Công · Thương Thánh',
    primaryCity: 'shaoxing',
    secondaryCities: ['hangzhou', 'yangzhou'],
    cityReasonVi: 'Bậc thầy thương đạo có Lý tài cao; đặt cùng Tây Thi ở Thiệu Hưng hoặc sang Thương Trạm Hàng Châu.',
    talentNameVi: 'Tam Tụ Tam Tán',
    talentDescVi: 'Tăng doanh thu thương mại và rút ngắn thời gian hoàn tất giao dịch lớn.',
    treasureVi: 'Thuyền Ngũ Hồ',
    primaryStat: 'finance',
    stats: { construction: 610, farming: 550, crafting: 605, finance: 832, adventure: 680 },
    bioVi: 'Mưu thần nước Việt và ông tổ thương nhân Trung Hoa, cùng Tây Thi dạo thuyền Ngũ Hồ.',
    source: 'curated',
  },
  {
    id: 'lu-you',
    nameVi: 'Lục Du',
    nameZh: '陆游',
    pinyin: 'Lu You',
    rarity: 'thien',
    dynastyVi: 'Tống',
    roleTitleVi: 'Phóng Ông · Ái Quốc Thi Nhân',
    primaryCity: 'shaoxing',
    secondaryCities: ['hangzhou'],
    cityReasonVi: 'Người Sơn Âm (Thiệu Hưng), mạnh chế tác rượu Hoàng Tửu và văn thư; nên ở cùng Đường Uyển.',
    talentNameVi: 'Thẩm Viên Đề Bích',
    talentDescVi: 'Tăng sản lượng khi chế tác rượu Hoàng Tửu hoặc làm việc tại nhà in.',
    treasureVi: 'Chén Rượu Hoàng Đằng',
    primaryStat: 'crafting',
    stats: { construction: 545, farming: 615, crafting: 792, finance: 560, adventure: 695 },
    bioVi: 'Nhà thơ yêu nước vĩ đại đời Nam Tống quê Thiệu Hưng, gắn với khúc Thoa Đầu Phượng và Đường Uyển.',
    source: 'curated',
  },
  {
    id: 'tang-wan',
    nameVi: 'Đường Uyển',
    nameZh: '唐婉',
    pinyin: 'Tang Wan',
    rarity: 'khanh',
    dynastyVi: 'Tống',
    roleTitleVi: 'Tài Nữ Sơn Âm',
    primaryCity: 'shaoxing',
    secondaryCities: ['hangzhou'],
    cityReasonVi: 'Đặt cùng Lục Du tại Thiệu Hưng Phủ để đôi uyên ương Thẩm Viên đoàn tụ.',
    talentNameVi: 'Thoa Đầu Phượng Họa',
    talentDescVi: 'Rút ngắn thời gian hoàn thành công việc tại xưởng giấy và tiệm tranh.',
    treasureVi: 'Trâm Phượng Ngọc',
    primaryStat: 'crafting',
    stats: { construction: 435, farming: 470, crafting: 682, finance: 550, adventure: 425 },
    bioVi: 'Nữ thi nhân tài hoa đất Thiệu Hưng, tri kỷ và mối tình khắc cốt ghi tâm của Lục Du.',
    source: 'curated',
  },
];

for (const extra of EXTRA_CHARACTERS) {
  extra.recommendedTreasures = buildTreasureRecommendations(extra);
  if (!idByZh.has(extra.nameZh)) {
    idByZh.set(extra.nameZh, extra.id);
  }
}

export const CHARACTERS: Character[] = [...wikiCharacters, ...EXTRA_CHARACTERS];

// 4. Hydrate all 380 official Production Goods & Exploration Items (including 莲藕 Ngó Sen!)
const rawItemsList = rawWikiItems as RawWikiItem[];
export const WIKI_ITEMS: WikiItem[] = rawItemsList.map((item, idx) => {
  const itemTrans = VI_FULL.items[item.nameZh];
  const nameVi = resolveItemViName(item.nameZh);
  const categoryVi = getCategoryVi(item.categoryZh || (item.kind === 'product' ? '产品' : '探险'));
  const obtainVi = item.obtainZh
    ? getCategoryVi(item.obtainZh)
    : item.kind === 'product'
    ? 'Sản xuất tại công trình'
    : 'Thu thập / Thám hiểm';
  const translatedDesc = item.descZh ? translateGameTextVi(item.descZh) : '';
  const descVi =
    translatedDesc && !hasRemainingCjk(translatedDesc)
      ? translatedDesc
      : itemTrans?.descVi && !hasRemainingCjk(itemTrans.descVi)
      ? itemTrans.descVi
      : 'Vật phẩm chính thức trong Giang Nam Bách Cảnh Đồ.';

  const originMeta = resolveProductMetadata(
    item.nameZh,
    nameVi,
    item.kind,
    obtainVi,
    buildingByProduct
  );

  return {
    id: `item-${idx}-${encodeURIComponent(item.nameZh)}`,
    nameZh: item.nameZh,
    nameVi,
    kind: item.kind,
    categoryZh: item.categoryZh,
    categoryVi,
    rarity: item.rarity,
    obtainZh: item.obtainZh,
    obtainVi,
    whatIsItVi: originMeta.whatIsItVi,
    producedAtVi: originMeta.producedAtVi,
    producedCities: originMeta.producedCities,
    descZh: item.descZh,
    descVi,
  };
});

const charByIdMap = new Map(CHARACTERS.map((c) => [c.id, c]));

// 5. Build deduplicated undirected relationships from ALL 432 official BWIKI 人物关系 entries
interface EdgeAccumulator {
  sourceZh: string;
  targetZh: string;
  sourceId: string;
  targetId: string;
  quoteFromSource?: string;
  quoteFromTarget?: string;
}

const edgeAccMap = new Map<string, EdgeAccumulator>();

for (const entry of wikiEntries) {
  const srcId = idByZh.get(entry.nameZh);
  if (!srcId) continue;

  for (const rel of entry.relations) {
    const tgtId = idByZh.get(rel.targetZh);
    if (!tgtId || tgtId === srcId) continue;

    const sorted: string[] = [srcId, tgtId].sort();
    const key: string = `${sorted[0]}::${sorted[1]}`;

    const existing = edgeAccMap.get(key);
    if (!existing) {
      edgeAccMap.set(key, {
        sourceZh: entry.nameZh,
        targetZh: rel.targetZh,
        sourceId: srcId,
        targetId: tgtId,
        quoteFromSource: rel.quoteZh || undefined,
      });
    } else {
      if (existing.sourceId === srcId) {
        if (!existing.quoteFromSource && rel.quoteZh) {
          existing.quoteFromSource = rel.quoteZh;
        }
      } else {
        if (!existing.quoteFromTarget && rel.quoteZh) {
          existing.quoteFromTarget = rel.quoteZh;
        }
      }
    }
  }
}

const wikiRelationships: Relationship[] = [];
for (const [key, acc] of edgeAccMap.entries()) {
  const charA = charByIdMap.get(acc.sourceId);
  const charB = charByIdMap.get(acc.targetId);
  if (!charA || !charB) continue;

  const { type, labelVi } = classifyRelation(
    acc.quoteFromSource ?? '',
    acc.quoteFromTarget ?? '',
    acc.sourceZh,
    acc.targetZh
  );

  const sameCityBonus =
    charA.primaryCity === charB.primaryCity ||
    type === 'couple' ||
    type === 'family';

  const noteVi =
    charA.primaryCity === charB.primaryCity
      ? `Liên kết chính thức từ Biligame Wiki; cả hai cùng phù hợp bố trí tại thành phố đề xuất chung.`
      : `Liên kết nhân vật chính thức từ Biligame Wiki (${charA.nameVi} ↔ ${charB.nameVi}).`;

  const cleanedSrcQuote = cleanWikiField(acc.quoteFromSource);
  const cleanedTgtQuote = cleanWikiField(acc.quoteFromTarget);
  const quoteVi = cleanedSrcQuote
    ? VI_FULL.relationQuotes[cleanedSrcQuote]
    : undefined;
  const quoteReverseVi = cleanedTgtQuote
    ? VI_FULL.relationQuotes[cleanedTgtQuote]
    : undefined;

  wikiRelationships.push({
    id: `wrel-${key}`,
    source: acc.sourceId,
    target: acc.targetId,
    type,
    labelVi,
    sameCityBonus,
    noteVi,
    quoteZh: acc.quoteFromSource,
    quoteVi,
    quoteReverseZh: acc.quoteFromTarget,
    quoteReverseVi,
  });
}

// 6. Links for the 7 extra characters
const extraLinksSpec: Array<{
  aZh: string;
  bZh: string;
  type: RelationType;
  labelVi: string;
  sameCityBonus: boolean;
  noteVi: string;
  quoteZh?: string;
  quoteVi?: string;
}> = [
  {
    aZh: '西施',
    bZh: '范蠡',
    type: 'couple',
    labelVi: 'Tình duyên Ngũ Hồ',
    sameCityBonus: true,
    noteVi: 'Cặp đôi Lý tài tuyệt đẹp tại Thiệu Hưng Phủ.',
    quoteZh: '功成身退，泛舟五湖。',
    quoteVi: 'Công thành thân thoái, dạo thuyền Ngũ Hồ.',
  },
  {
    aZh: '西施',
    bZh: '王昭君',
    type: 'friend',
    labelVi: 'Tứ Đại Mỹ Nhân · Tri âm',
    sameCityBonus: false,
    noteVi: 'Hai bậc tuyệt sắc giai nhân đều mang nghĩa lớn vì non sông.',
  },
  {
    aZh: '西施',
    bZh: '貂蝉',
    type: 'friend',
    labelVi: 'Tứ Đại Mỹ Nhân',
    sameCityBonus: false,
    noteVi: 'Cùng nằm trong Tứ Đại Mỹ Nhân lịch sử Trung Hoa.',
  },
  {
    aZh: '范蠡',
    bZh: '程大位',
    type: 'colleague',
    labelVi: 'Thương Thánh & Huy Thương',
    sameCityBonus: false,
    noteVi: 'Hai biểu tượng thương đạo lớn trong thế giới Giang Nam.',
  },
  {
    aZh: '陆游',
    bZh: '唐婉',
    type: 'couple',
    labelVi: 'Tình duyên Thẩm Viên',
    sameCityBonus: true,
    noteVi: 'Đôi uyên ương Thẩm Viên nên xếp chung tại Thiệu Hưng Phủ.',
    quoteZh: '红酥手，黄縢酒，满城春色宫墙柳。',
    quoteVi: 'Tay hồng phấn, rượu Hoàng Đằng, khắp thành xuân sắc liễu cung tường.',
  },
  {
    aZh: '陆游',
    bZh: '李清照',
    type: 'mentor',
    labelVi: 'Cùng thời Nam Tống',
    sameCityBonus: false,
    noteVi: 'Lục Du kính trọng khí tiết và tài hoa từ chương của Lý Thanh Chiếu.',
  },
  {
    aZh: '魏九天',
    bZh: '董其昌',
    type: 'rival',
    labelVi: 'Đối lập quan trường',
    sameCityBonus: false,
    noteVi: 'Văn nhân Tùng Giang đối lập hoàn toàn với quyền hoạn cuối Minh.',
  },
  {
    aZh: '魏九天',
    bZh: '包拯',
    type: 'rival',
    labelVi: 'Chính tà đối lập',
    sameCityBonus: false,
    noteVi: 'Bao Thanh Thiên là khắc tinh của gian thần.',
  },
  {
    aZh: '汪五峰',
    bZh: '戚继光',
    type: 'rival',
    labelVi: 'Kháng Oa đối đầu',
    sameCityBonus: false,
    noteVi: 'Xung đột trên vùng biển Đông Nam thời Minh.',
  },
  {
    aZh: '秦南归',
    bZh: '包拯',
    type: 'rival',
    labelVi: 'Trung gian phân minh',
    sameCityBonus: false,
    noteVi: 'Sự đối lập giữa trung thần thanh liêm và quyền thần.',
  },
];

const extraRelationships: Relationship[] = [];
for (const spec of extraLinksSpec) {
  const sId = idByZh.get(spec.aZh);
  const tId = idByZh.get(spec.bZh);
  if (!sId || !tId) continue;
  const sorted = [sId, tId].sort();
  const key = `${sorted[0]}::${sorted[1]}`;
  if (edgeAccMap.has(key)) continue;
  extraRelationships.push({
    id: `erel-${key}`,
    source: sId,
    target: tId,
    type: spec.type,
    labelVi: spec.labelVi,
    sameCityBonus: spec.sameCityBonus,
    noteVi: spec.noteVi,
    quoteZh: spec.quoteZh,
    quoteVi: spec.quoteVi,
  });
}

export const RELATIONSHIPS: Relationship[] = [
  ...wikiRelationships,
  ...extraRelationships,
];
