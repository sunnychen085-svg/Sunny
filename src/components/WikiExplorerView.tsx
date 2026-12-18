import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Loader2,
  Plus,
  Search,
} from 'lucide-react';
import type {
  Character,
  CityId,
  CityInfo,
  RarityTier,
  Relationship,
  WikiCharacterDetail,
  WikiSearchResult,
} from '../types';
import { RARITY_META, STAT_LABELS } from '../utils/graphHelpers';

interface WikiExplorerViewProps {
  cities: CityInfo[];
  existingCharacters: Character[];
  onImportFromWiki: (character: Character, newRelations: Relationship[]) => void;
  onInspectExisting: (id: string) => void;
}

const QUICK_WIKI_QUERIES = [
  { zh: '文徵明', vi: 'Văn Trưng Minh' },
  { zh: '董其昌', vi: 'Đổng Kỳ Xương' },
  { zh: '龙母', vi: 'Long Mẫu' },
  { zh: '秋禾', vi: 'Thu Hòa' },
  { zh: '刘禹锡', vi: 'Lưu Vũ Tích' },
  { zh: '仇英', vi: 'Cừu Anh' },
  { zh: '李清照', vi: 'Lý Thanh Chiếu' },
  { zh: '苏轼', vi: 'Tô Thức' },
];

export const WikiExplorerView: React.FC<WikiExplorerViewProps> = ({
  cities,
  existingCharacters,
  onImportFromWiki,
  onInspectExisting,
}) => {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<WikiSearchResult[]>([]);

  const [loadingTitle, setLoadingTitle] = useState<string | null>(null);
  const [detail, setDetail] = useState<WikiCharacterDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Import form fields for adding a new wiki character to the interactive graph
  const [importNameVi, setImportNameVi] = useState('');
  const [importRarity, setImportRarity] = useState<RarityTier>('thien');
  const [importCity, setImportCity] = useState<CityId>('yingtian');
  const [importedNotice, setImportedNotice] = useState<string | null>(null);

  const runSearch = async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setSearching(true);
    setSearchError(null);
    setImportedNotice(null);

    try {
      const res = await fetch(`/api/wiki/search?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error || 'Không thể tìm kiếm trên Biligame Wiki.');
        setResults([]);
      } else {
        setResults(data.results || []);
        if ((data.results || []).length === 0) {
          setSearchError(`Không có kết quả nào cho "${trimmed}" trên Biligame Wiki.`);
        }
      }
    } catch {
      setSearchError('Lỗi kết nối tới máy chủ tra cứu Wiki.');
    } finally {
      setSearching(false);
    }
  };

  const loadCharacterPage = async (title: string) => {
    setLoadingTitle(title);
    setDetailError(null);
    setImportedNotice(null);

    try {
      const res = await fetch(`/api/wiki/character?title=${encodeURIComponent(title)}`);
      const data = await res.json();
      if (!res.ok) {
        setDetailError(data.error || 'Không thể đọc trang Wiki này.');
        setDetail(null);
      } else {
        const fetched: WikiCharacterDetail = data.detail;
        setDetail(fetched);
        setImportNameVi(fetched.title);
        setImportRarity(fetched.rarity ?? 'hau');
      }
    } catch {
      setDetailError('Không thể tải chi tiết nhân vật từ Biligame Wiki.');
    } finally {
      setLoadingTitle(null);
    }
  };

  const existingMatch = detail
    ? existingCharacters.find(
        (c) => c.nameZh === detail.title || c.nameVi.toLowerCase() === detail.title.toLowerCase()
      )
    : undefined;

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const cleanVi = importNameVi.trim() || detail.title;
    const id = `wiki-${detail.title}-${Date.now().toString(36)}`;

    const stats = {
      construction: detail.stats?.construction ?? 520,
      farming: detail.stats?.farming ?? 520,
      crafting: detail.stats?.crafting ?? 520,
      finance: detail.stats?.finance ?? 520,
      adventure: detail.stats?.adventure ?? 520,
    };

    const statEntries = Object.entries(stats) as Array<[keyof typeof stats, number]>;
    statEntries.sort((a, b) => b[1] - a[1]);
    const primaryStat = statEntries[0][0];

    const newChar: Character = {
      id,
      nameVi: cleanVi,
      nameZh: detail.title,
      pinyin: detail.title,
      rarity: importRarity,
      dynastyVi: 'Wiki Biligame',
      roleTitleVi: detail.talent ? `Thiên phú: ${detail.talent}` : 'Cư dân nhập từ Biligame Wiki',
      primaryCity: importCity,
      secondaryCities: [],
      cityReasonVi: `Được bổ sung từ Biligame Wiki; ưu tiên bố trí theo chỉ số cao nhất (${STAT_LABELS[primaryStat].vi}).`,
      talentNameVi: detail.talent || 'Xem trên Wiki gốc',
      talentDescVi: detail.extract || 'Xem chi tiết thiên phú tại trang Biligame Wiki.',
      treasureVi: detail.treasure || 'Chưa cập nhật',
      primaryStat,
      stats,
      bioVi: detail.extract || `Hồ sơ cư dân ${detail.title} được trích xuất từ Biligame Wiki.`,
      source: 'wiki',
    };

    // Automatically link any parsed 人物关系 targets that match existing characters in our graph
    const newRelations: Relationship[] = [];
    for (const rel of detail.relations) {
      const targetChar = existingCharacters.find((c) => c.nameZh === rel.targetNameZh);
      if (targetChar) {
        newRelations.push({
          id: `rel-wiki-${id}-${targetChar.id}`,
          source: id,
          target: targetChar.id,
          type: 'friend',
          labelVi: 'Liên kết từ Wiki',
          sameCityBonus: targetChar.primaryCity === importCity,
          noteVi: rel.quoteZh
            ? `Ghi nhận từ mục 人物关系 trên Biligame Wiki.`
            : `Liên kết nhân vật được trích xuất từ Biligame Wiki.`,
          quoteZh: rel.quoteZh || undefined,
          quoteVi: rel.quoteZh || undefined,
        });
      }
    }

    onImportFromWiki(newChar, newRelations);
    setImportedNotice(
      `Đã thêm ${cleanVi} (${detail.title}) vào sơ đồ mạng lưới cùng ${newRelations.length} liên kết tự động!`
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-[#DCD4C6] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7C756B]">
            Khai thác trực tiếp API nguồn mở wiki.biligame.com/jiangnan
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
            Tra cứu trực tiếp từ Biligame Wiki
          </h1>
          <p className="mt-2 text-sm text-[#57524B] max-w-2xl leading-relaxed">
            Tìm bất kỳ cư dân mới hoặc cũ nào bằng chữ Hán (ví dụ: 龙母, 董其昌, 秋禾, 文徵明), tự động bóc tách mục 人物关系 (quan hệ nhân vật) và thêm thẳng vào sơ đồ mạng lưới của bạn.
          </p>
        </div>

        <a
          href="https://wiki.biligame.com/jiangnan/%E9%A6%96%E9%A1%B5"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A83226] hover:underline whitespace-nowrap shrink-0"
        >
          Mở trang chủ BWIKI Giang Nam
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Search Form */}
      <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C756B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên nhân vật bằng tiếng Trung (ví dụ: 文徵明, 龙母, 董其昌, 沈周)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] placeholder:text-[#9B9284] focus:outline-none focus:border-[#A83226]"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#A83226] text-white hover:bg-[#8C271D] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Tìm trên Wiki
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-[#EFEAE0] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="text-[#7C756B] font-medium">Tra nhanh trang nhân vật:</span>
          {QUICK_WIKI_QUERIES.map((item) => (
            <button
              key={item.zh}
              type="button"
              onClick={() => {
                setQuery(item.zh);
                loadCharacterPage(item.zh);
              }}
              className="text-[#57524B] hover:text-[#A83226] underline decoration-[#DCD4C6] underline-offset-4 cursor-pointer"
            >
              <span className="font-cjk">{item.zh}</span> ({item.vi})
            </button>
          ))}
        </div>
      </div>

      {/* Results & Live Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Search Result List */}
        <div className="lg:col-span-5 bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#DCD4C6] bg-[#F8F5EE] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1E1C1A]">Kết quả từ Biligame Wiki</span>
            <span className="font-mono tabular-nums text-[#7C756B]">{results.length} trang</span>
          </div>

          {searchError && (
            <div className="p-5 text-xs text-[#A83226] leading-relaxed">{searchError}</div>
          )}

          {!searchError && results.length === 0 && !searching && (
            <div className="p-6 text-xs text-[#7C756B] leading-relaxed">
              Nhập tên nhân vật bằng tiếng Trung ở thanh tìm kiếm trên hoặc bấm một gợi ý tra nhanh để xem dữ liệu bóc tách trực tiếp từ MediaWiki API của Biligame.
            </div>
          )}

          {results.length > 0 && (
            <ul className="divide-y divide-[#EFEAE0]">
              {results.map((item) => (
                <li key={item.title}>
                  <button
                    type="button"
                    onClick={() => loadCharacterPage(item.title)}
                    className={`w-full px-4 py-3 text-left hover:bg-[#F8F5EE] transition-colors cursor-pointer ${
                      detail?.title === item.title ? 'bg-[#F3EDE0]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-cjk text-sm font-semibold text-[#1E1C1A]">
                        {item.title}
                      </span>
                      {loadingTitle === item.title && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A83226]" />
                      )}
                    </div>
                    {item.snippet && (
                      <p className="mt-1 text-xs text-[#57524B] line-clamp-2 font-cjk">
                        {item.snippet}
                      </p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: Parsed Wiki Character Sheet & Import to Graph */}
        <div className="lg:col-span-7 bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-6">
          {loadingTitle && (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-sm text-[#57524B]">
              <Loader2 className="w-5 h-5 animate-spin text-[#A83226]" />
              <span>Đang tải và phân tích Wikitext của “{loadingTitle}”...</span>
            </div>
          )}

          {!loadingTitle && detailError && (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#A83226]">{detailError}</p>
              <a
                href={`https://wiki.biligame.com/jiangnan/${encodeURIComponent(query || '首页')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#57524B] underline"
              >
                Mở trực tiếp trên trình duyệt
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {!loadingTitle && !detail && !detailError && (
            <div className="py-10 text-center space-y-2">
              <p className="font-editorial text-2xl text-[#1E1C1A]">
                Chưa chọn trang Wiki nào
              </p>
              <p className="text-xs text-[#7C756B] max-w-md mx-auto">
                Chọn một trang kết quả ở cột trái hoặc bấm gợi ý tra nhanh để xem cấp độ, chỉ số, thiên phú và danh sách 人物关系 được trích xuất trực tiếp.
              </p>
            </div>
          )}

          {!loadingTitle && detail && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#EFEAE0]">
                <div>
                  <div className="text-xs text-[#57524B]">
                    {detail.rarity ? (
                      <span
                        className="font-semibold"
                        style={{ color: RARITY_META[detail.rarity].color }}
                      >
                        Phát hiện cấp độ: {RARITY_META[detail.rarity].fullLabel}
                      </span>
                    ) : (
                      <span>Trang dữ liệu Biligame Wiki</span>
                    )}
                    {' · '}
                    <span className="tabular-nums">
                      {detail.relations.length} mối quan hệ trích xuất được
                    </span>
                  </div>
                  <h2 className="mt-1 font-cjk text-2xl font-bold text-[#1E1C1A]">
                    {detail.title}
                  </h2>
                </div>

                <a
                  href={detail.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#A83226] hover:underline"
                >
                  Xem bài viết đầy đủ
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {detail.extract && (
                <p className="text-sm text-[#3D3934] font-cjk leading-relaxed">
                  {detail.extract}
                </p>
              )}

              {(detail.talent || detail.treasure) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#FAF7F0] border border-[#EAE2D3] rounded-md p-3.5">
                  {detail.talent && (
                    <div>
                      <span className="font-semibold text-[#57524B]">Thiên phú (天赋): </span>
                      <span className="font-cjk text-[#1E1C1A]">{detail.talent}</span>
                    </div>
                  )}
                  {detail.treasure && (
                    <div>
                      <span className="font-semibold text-[#57524B]">Trân bảo (珍宝): </span>
                      <span className="font-cjk text-[#1E1C1A]">{detail.treasure}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Parsed Relationships */}
              <div>
                <h3 className="text-xs font-semibold text-[#57524B]">
                  Quan hệ nhân vật (人物关系) trích xuất từ Wikitext
                </h3>
                {detail.relations.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#7C756B]">
                    Trang Wiki này chưa có mục 人物关系 theo mẫu chuẩn hoặc là trang sự kiện/vật phẩm.
                  </p>
                ) : (
                  <ul className="mt-2.5 divide-y divide-[#EFEAE0]">
                    {detail.relations.map((rel, i) => {
                      const matched = existingCharacters.find((c) => c.nameZh === rel.targetNameZh);
                      return (
                        <li
                          key={`${rel.targetNameZh}-${i}`}
                          className="py-2 flex items-baseline justify-between gap-3 text-xs"
                        >
                          <div>
                            <span className="font-cjk font-semibold text-sm text-[#1E1C1A]">
                              {rel.targetNameZh}
                            </span>
                            {matched && (
                              <button
                                type="button"
                                onClick={() => onInspectExisting(matched.id)}
                                className="ml-2 text-[#A83226] hover:underline cursor-pointer"
                              >
                                ({matched.nameVi} · Đã có trên sơ đồ)
                              </button>
                            )}
                            {rel.quoteZh && (
                              <p className="mt-0.5 font-cjk text-[#57524B]">
                                「{rel.quoteZh}」
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Action: Already in Graph OR Import Form */}
              <div className="pt-4 border-t border-[#DCD4C6]">
                {existingMatch ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#266554] font-medium inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" />
                      Nhân vật này đã có sẵn trong sơ đồ dưới tên “{existingMatch.nameVi}”.
                    </p>
                    <button
                      type="button"
                      onClick={() => onInspectExisting(existingMatch.id)}
                      className="px-3.5 py-2 text-xs font-medium rounded bg-[#1E1C1A] text-white hover:bg-[#3A3530] transition-colors cursor-pointer"
                    >
                      Mở trên sơ đồ mạng lưới
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleImport} className="space-y-3">
                    <p className="text-xs font-semibold text-[#1E1C1A]">
                      Bổ sung nhân vật này vào sơ đồ mạng lưới của bạn
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#7C756B] mb-1">
                          Tên tiếng Việt hiển thị
                        </label>
                        <input
                          type="text"
                          value={importNameVi}
                          onChange={(e) => setImportNameVi(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F0] border border-[#DCD4C6] rounded focus:outline-none focus:border-[#A83226]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#7C756B] mb-1">Cấp độ</label>
                        <select
                          value={importRarity}
                          onChange={(e) => setImportRarity(e.target.value as RarityTier)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F0] border border-[#DCD4C6] rounded focus:outline-none focus:border-[#A83226]"
                        >
                          <option value="thien">Thiên (天)</option>
                          <option value="hau">Hầu (侯)</option>
                          <option value="khanh">Khanh (卿)</option>
                          <option value="si">Sĩ (士)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#7C756B] mb-1">
                          Thành phố đề xuất
                        </label>
                        <select
                          value={importCity}
                          onChange={(e) => setImportCity(e.target.value as CityId)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F0] border border-[#DCD4C6] rounded focus:outline-none focus:border-[#A83226]"
                        >
                          {cities.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nameVi} ({c.nameZh})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded bg-[#A83226] text-white hover:bg-[#8C271D] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Thêm vào sơ đồ & tự động nối quan hệ
                      </button>

                      {importedNotice && (
                        <span className="text-xs font-medium text-[#266554]">
                          {importedNotice}
                        </span>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
