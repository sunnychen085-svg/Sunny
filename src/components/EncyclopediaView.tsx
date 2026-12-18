import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Languages,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  Character,
  CityId,
  CityInfo,
  RarityTier,
  Relationship,
  SpecialtyKey,
  WikiItem,
  WikiTreasure,
} from '../types';
import {
  buildBiligameWikiUrl,
  normalizeText,
  RARITY_META,
  STAT_LABELS,
} from '../utils/graphHelpers';
import { hasRemainingCjk } from '../utils/viTranslator';
import { WikiExplorerView } from './WikiExplorerView';

interface EncyclopediaViewProps {
  treasures: WikiTreasure[];
  items: WikiItem[];
  characters: Character[];
  cities: CityInfo[];
  citiesById: Record<CityId, CityInfo>;
  onInspectCharacter: (id: string) => void;
  onImportFromWiki: (character: Character, newRelations: Relationship[]) => void;
}

type EncyclopediaTab = 'treasures' | 'products' | 'exploration' | 'wiki';

const STAT_KEYS: SpecialtyKey[] = [
  'construction',
  'farming',
  'crafting',
  'finance',
  'adventure',
];

const QUICK_ITEM_LOOKUPS: Array<{ label: string; query: string; tab: EncyclopediaTab }> = [
  { label: 'Ngó sen (莲藕)', query: '莲藕', tab: 'exploration' },
  { label: 'Ngọc trai trắng (白珍珠)', query: '白珍珠', tab: 'exploration' },
  { label: 'Gỗ cổ thụ (百年老木)', query: '百年老木', tab: 'exploration' },
  { label: 'Mực Huy (徽墨)', query: '徽墨', tab: 'products' },
  { label: 'Bông Hắc Hạch (黑核棉)', query: '黑核棉', tab: 'products' },
  { label: 'Đồ thêu (刺绣)', query: '刺绣', tab: 'products' },
];

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({
  treasures,
  items,
  characters,
  cities,
  citiesById,
  onInspectCharacter,
  onImportFromWiki,
}) => {
  const [activeTab, setActiveTab] = useState<EncyclopediaTab>('treasures');
  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(48);

  // Per-entry AI translation cache for literary Chinese descriptions
  const [aiDescMap, setAiDescMap] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const products = useMemo(() => items.filter((i) => i.kind === 'product'), [items]);
  const explorationItems = useMemo(() => items.filter((i) => i.kind === 'exploration'), [items]);

  const charByZh = useMemo(
    () => new Map(characters.map((c) => [c.nameZh, c])),
    [characters]
  );

  // Featured Ngó Sen item (explicitly requested by user!)
  const lotusRootItem = useMemo(
    () => items.find((i) => i.nameZh === '莲藕') ?? null,
    [items]
  );

  const normQuery = normalizeText(searchQuery);

  const filteredTreasures = useMemo(() => {
    return treasures.filter((t) => {
      if (rarityFilter !== 'all' && t.rarity !== rarityFilter) return false;
      if (!normQuery) return true;
      const haystack = normalizeText(
        `${t.nameVi} ${t.nameZh} ${t.ownerZh} ${t.ownerNameVi ?? ''} ${t.talentNameVi ?? ''} ${t.talentNameZh} ${t.talent40Vi} ${t.exclusiveTalent40Vi} ${t.descVi ?? ''} ${t.descZh}`
      );
      return haystack.includes(normQuery);
    });
  }, [treasures, rarityFilter, normQuery]);

  const filteredItems = useMemo(() => {
    const source = activeTab === 'products' ? products : explorationItems;
    return source.filter((item) => {
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;
      if (!normQuery) return true;
      const cityText = item.producedCities
        .map((cid) => citiesById[cid]?.nameVi ?? '')
        .join(' ');
      const haystack = normalizeText(
        `${item.nameVi} ${item.nameZh} ${item.categoryVi} ${item.obtainVi} ${item.whatIsItVi} ${item.producedAtVi} ${cityText} ${item.descVi} ${item.descZh}`
      );
      return haystack.includes(normQuery);
    });
  }, [activeTab, products, explorationItems, rarityFilter, normQuery, citiesById]);

  const handleTabChange = (tab: EncyclopediaTab) => {
    setActiveTab(tab);
    setVisibleCount(48);
    setTranslateError(null);
  };

  const handleQuickLookup = (lookup: { query: string; tab: EncyclopediaTab }) => {
    setActiveTab(lookup.tab);
    setRarityFilter('all');
    setSearchQuery(lookup.query);
    setVisibleCount(48);
  };

  const translateSingleDescription = async (
    id: string,
    subjectName: string,
    textZh: string
  ) => {
    if (!textZh.trim()) return;
    setTranslatingId(id);
    setTranslateError(null);
    try {
      const res = await fetch('/api/ai/translate-lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName,
          sections: [{ key: id, label: 'Mô tả vật phẩm', textZh }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTranslateError(data.error || 'Không thể dịch mô tả bằng AI.');
      } else {
        const match = Array.isArray(data.translations)
          ? data.translations.find((t: { key: string; textVi: string }) => t.key === id)
          : null;
        if (match?.textVi) {
          setAiDescMap((prev) => ({ ...prev, [id]: match.textVi }));
        }
      }
    } catch {
      setTranslateError('Mất kết nối máy chủ dịch AI.');
    } finally {
      setTranslatingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-[#DCD4C6] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7C756B]">
            Đồng bộ trọn bộ tư liệu từ wiki.biligame.com/jiangnan
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
            Bách khoa Trân bảo, Sản vật & Đạo cụ Giang Nam
          </h1>
          <p className="mt-2 text-sm text-[#57524B] max-w-2xl leading-relaxed">
            Tra cứu toàn bộ trân bảo chuyên thuộc (đã dịch 100% thiên phú sang tiếng Việt), sản vật sản xuất và kho đạo cụ thám hiểm — kể cả những chi tiết nhỏ nhất như mô tả của từng củ ngó sen.
          </p>
        </div>

        <div className="text-xs text-[#57524B] tabular-nums whitespace-nowrap">
          <strong className="text-[#1E1C1A]">{treasures.length}</strong> trân bảo ·{' '}
          <strong className="text-[#1E1C1A]">{products.length}</strong> sản vật ·{' '}
          <strong className="text-[#1E1C1A]">{explorationItems.length}</strong> đạo cụ
        </div>
      </div>

      {/* Archival Spotlight: Ngó Sen (莲藕) — Direct Wiki Entry */}
      {lotusRootItem && !searchQuery && (
        <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#7C756B]">
              <span className="font-semibold text-[#266554]">Trích lục Đạo cụ Thám hiểm</span>
              <span aria-hidden="true">·</span>
              <span>Nguồn: {lotusRootItem.obtainVi}</span>
              <span aria-hidden="true">·</span>
              <span>Hạng: {RARITY_META[lotusRootItem.rarity].fullLabel}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <h2 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
                {lotusRootItem.nameVi}
              </h2>
              <span className="font-cjk text-base text-[#57524B]">({lotusRootItem.nameZh})</span>
            </div>
            <p className="text-sm text-[#3D3934]">
              Mô tả gốc Wiki:{' '}
              <span className="font-cjk text-[#1E1C1A]">「{lotusRootItem.descZh}」</span> —{' '}
              <span className="font-medium text-[#A83226]">{lotusRootItem.descVi}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleQuickLookup({ query: '莲藕', tab: 'exploration' })
            }
            className="px-3.5 py-2 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FAF7F0] text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xem trong mục Đạo cụ
          </button>
        </section>
      )}

      {/* Sub-Tabs + Search & Rarity Filter */}
      <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Sub-tabs */}
          <div className="inline-flex flex-wrap items-center p-1 bg-[#EBE5D9] rounded-md">
            {(
              [
                { id: 'treasures', label: 'Trân bảo chuyên thuộc', count: treasures.length },
                { id: 'products', label: 'Sản vật sản xuất', count: products.length },
                { id: 'exploration', label: 'Đạo cụ & Thám hiểm', count: explorationItems.length },
                { id: 'wiki', label: 'Tra Wiki trực tiếp', count: null },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                    : 'text-[#57524B] hover:text-[#1E1C1A]'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="ml-1 font-mono text-[11px] tabular-nums text-[#7C756B]">
                    ({tab.count})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search & Rarity (hidden on live Wiki sub-tab which has its own search) */}
          {activeTab !== 'wiki' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#7C756B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(48);
                  }}
                  placeholder={
                    activeTab === 'treasures'
                      ? 'Tìm tên trân bảo, chủ nhân (Lý Bạch, 武则天), hiệu ứng...'
                      : 'Tìm tên Việt, chữ Hán, công trình sản xuất (ngó sen, mực Huy...)'
                  }
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] placeholder:text-[#9B9284] focus:outline-none focus:border-[#A83226]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7C756B] hover:text-[#1E1C1A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                aria-label="Lọc theo cấp phẩm chất"
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as RarityTier | 'all')}
                className="px-3 py-2 text-xs bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] focus:outline-none focus:border-[#A83226]"
              >
                <option value="all">Mọi phẩm chất</option>
                <option value="thien">Cấp Thiên (天)</option>
                <option value="hau">Cấp Hầu (侯)</option>
                <option value="khanh">Cấp Khanh (卿)</option>
                <option value="si">Cấp Sĩ (士)</option>
              </select>
            </div>
          )}
        </div>

        {/* Quick lookup examples */}
        {activeTab !== 'wiki' && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2.5 border-t border-[#EFEAE0] text-xs text-[#7C756B]">
            <span>Tra nhanh:</span>
            {QUICK_ITEM_LOOKUPS.map((item) => (
              <button
                key={item.query}
                type="button"
                onClick={() => handleQuickLookup(item)}
                className="text-[#3D3934] hover:text-[#A83226] underline decoration-[#DCD4C6] underline-offset-4 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {translateError && (
        <div className="p-3.5 rounded-lg border border-[#A83226]/30 bg-[#FDF2F0] text-xs text-[#A83226]">
          {translateError}
        </div>
      )}

      {/* TAB 1: EXCLUSIVE TREASURES (140) */}
      {activeTab === 'treasures' && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between text-xs text-[#57524B]">
            <span className="tabular-nums">
              Hiển thị <strong className="text-[#1E1C1A]">{Math.min(visibleCount, filteredTreasures.length)}</strong> /{' '}
              {filteredTreasures.length} trân bảo chuyên thuộc
            </span>
            <span>Nhấn tên chủ nhân để mở sơ đồ quan hệ của nhân vật</span>
          </div>

          {filteredTreasures.length === 0 ? (
            <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-8 text-center text-sm text-[#7C756B]">
              Không tìm thấy trân bảo nào khớp với từ khóa “{searchQuery}”.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTreasures.slice(0, visibleCount).map((tr) => {
                const ownerChar = charByZh.get(tr.ownerZh);
                const rMeta = RARITY_META[tr.rarity];
                const statEntries = STAT_KEYS.filter((k) => (tr.stats50[k] ?? 0) > 0);
                const translatedDesc = aiDescMap[tr.id] ?? tr.descVi;
                const needsAiDesc = Boolean(tr.descZh && !translatedDesc);

                return (
                  <article
                    key={tr.id}
                    className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
                          <h3 className="text-base font-semibold text-[#1E1C1A] truncate">
                            {tr.nameVi}
                          </h3>
                          {tr.nameVi !== tr.nameZh && (
                            <span className="font-cjk text-xs text-[#7C756B] shrink-0">
                              ({tr.nameZh})
                            </span>
                          )}
                          <span
                            className="text-xs font-semibold shrink-0"
                            style={{ color: rMeta.color }}
                          >
                            · {rMeta.fullLabel}
                          </span>
                        </div>

                        {ownerChar ? (
                          <button
                            type="button"
                            onClick={() => onInspectCharacter(ownerChar.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A83226] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Chủ: {ownerChar.nameVi}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-xs text-[#7C756B] font-cjk shrink-0">
                            Chủ: {tr.ownerZh || 'Chung'}
                          </span>
                        )}
                      </div>

                      {/* Level 50 Stat Bonuses */}
                      {statEntries.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57524B] tabular-nums">
                          <span className="text-[#7C756B]">Cấp 50:</span>
                          {statEntries.map((k) => (
                            <span key={k}>
                              {STAT_LABELS[k].vi}{' '}
                              <strong className="font-mono text-[#1E1C1A]">+{tr.stats50[k]}</strong>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Translated Exclusive Talent */}
                      <div className="mt-3 pt-3 border-t border-[#EFEAE0] space-y-1.5 text-xs leading-relaxed">
                        <p className="text-[#1E1C1A]">
                          <span className="font-semibold text-[#A83226]">
                            Hiệu ứng chuyên thuộc
                            {tr.talentNameVi || tr.talentNameZh
                              ? ` (${tr.talentNameVi || tr.talentNameZh})`
                              : ''}
                            :
                          </span>{' '}
                          {tr.exclusiveTalent40Vi || tr.talent40Vi}
                        </p>
                        {tr.talent40Vi && tr.talent40Vi !== tr.exclusiveTalent40Vi && (
                          <p className="text-[#57524B]">
                            <span className="font-medium">Khi trang bị cho người khác:</span>{' '}
                            {tr.talent40Vi}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Lore Description + AI Translate Button */}
                    {tr.descZh && (
                      <div className="pt-2.5 border-t border-[#EFEAE0] text-xs space-y-1.5">
                        {translatedDesc ? (
                          <p className="text-[#3D3934] leading-relaxed">{translatedDesc}</p>
                        ) : (
                          <p className="text-[#7C756B] font-cjk leading-relaxed">
                            「{tr.descZh}」
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          {needsAiDesc ? (
                            <button
                              type="button"
                              disabled={translatingId === tr.id}
                              onClick={() =>
                                translateSingleDescription(tr.id, tr.nameZh, tr.descZh)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#266554] hover:underline disabled:opacity-60 cursor-pointer"
                            >
                              {translatingId === tr.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Languages className="w-3 h-3" />
                              )}
                              Dịch mô tả cổ văn bằng AI
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#7C756B]">Đã dịch tiếng Việt</span>
                          )}
                          <a
                            href={buildBiligameWikiUrl(tr.nameZh)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#7C756B] hover:text-[#A83226]"
                          >
                            Wiki gốc
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {visibleCount < filteredTreasures.length && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 48)}
                className="px-4 py-2 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#1E1C1A] hover:bg-[#EFEAE0] cursor-pointer"
              >
                Tải thêm ({filteredTreasures.length - visibleCount} trân bảo nữa)
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 2 & 3: PRODUCTS (96) & EXPLORATION ITEMS (284) */}
      {(activeTab === 'products' || activeTab === 'exploration') && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between text-xs text-[#57524B]">
            <span className="tabular-nums">
              Hiển thị <strong className="text-[#1E1C1A]">{Math.min(visibleCount, filteredItems.length)}</strong> /{' '}
              {filteredItems.length} {activeTab === 'products' ? 'sản vật sản xuất' : 'đạo cụ & vật phẩm thám hiểm'}
            </span>
            <span>Hỗ trợ dịch mô tả văn học từng vật phẩm bằng AI</span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-8 text-center text-sm text-[#7C756B]">
              Không tìm thấy vật phẩm nào khớp với từ khóa “{searchQuery}”.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.slice(0, visibleCount).map((item) => {
                const rMeta = RARITY_META[item.rarity];
                const aiTranslated = aiDescMap[item.id];
                const displayDesc = aiTranslated ?? item.descVi;
                const descStillHasCjk = !aiTranslated && hasRemainingCjk(displayDesc);

                return (
                  <article
                    key={item.id}
                    className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#1E1C1A]">
                          {item.nameVi}{' '}
                          {item.nameVi !== item.nameZh && (
                            <span className="font-cjk font-normal text-xs text-[#7C756B]">
                              ({item.nameZh})
                            </span>
                          )}
                        </h3>
                        <span
                          className="font-cjk text-xs font-semibold shrink-0"
                          style={{ color: rMeta.color }}
                        >
                          {rMeta.labelZh}
                        </span>
                      </div>

                      <p className="mt-1 text-[11px] text-[#7C756B]">
                        {item.categoryVi}
                      </p>

                      {/* Explicit Vietnamese meaning & production source */}
                      <div className="mt-2.5 pt-2 border-t border-[#EFEAE0] space-y-1.5 text-xs">
                        <p className="text-[#1E1C1A] leading-relaxed">
                          <span className="font-semibold text-[#57524B]">Là gì: </span>
                          {item.whatIsItVi}
                        </p>
                        <p className="text-[#3D3934] leading-relaxed">
                          <span className="font-semibold text-[#266554]">
                            {item.kind === 'product' ? 'Sản xuất tại: ' : 'Thu thập tại: '}
                          </span>
                          {item.producedAtVi}
                        </p>
                        {item.producedCities.length > 0 && (
                          <p className="inline-flex items-center gap-1 text-[11px] text-[#A83226] font-medium">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span>
                              {item.producedCities
                                .map((cid) => citiesById[cid]?.nameVi.replace(' Phủ', '') ?? cid)
                                .join(' · ')}
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="mt-2 pt-2 border-t border-[#EFEAE0]">
                        <p
                          className={`text-xs leading-relaxed ${
                            descStillHasCjk ? 'font-cjk text-[#57524B]' : 'text-[#3D3934]'
                          }`}
                        >
                          <span className="font-sans font-semibold text-[#7C756B]">Mô tả Wiki: </span>
                          {displayDesc}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#EFEAE0] flex items-center justify-between gap-2 text-[11px]">
                      {descStillHasCjk && item.descZh ? (
                        <button
                          type="button"
                          disabled={translatingId === item.id}
                          onClick={() =>
                            translateSingleDescription(
                              item.id,
                              `${item.nameVi} (${item.nameZh})`,
                              item.descZh
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium text-[#266554] hover:underline disabled:opacity-60 cursor-pointer"
                        >
                          {translatingId === item.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          Dịch mô tả bằng AI
                        </button>
                      ) : (
                        <span className="text-[#7C756B]">
                          {aiTranslated ? 'Đã dịch bởi AI' : 'Bản dịch sẵn'}
                        </span>
                      )}

                      <a
                        href={buildBiligameWikiUrl(item.nameZh)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#7C756B] hover:text-[#A83226]"
                      >
                        Wiki
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {visibleCount < filteredItems.length && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 48)}
                className="px-4 py-2 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#1E1C1A] hover:bg-[#EFEAE0] cursor-pointer"
              >
                Tải thêm ({filteredItems.length - visibleCount} vật phẩm nữa)
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: LIVE BILIGAME WIKI SEARCH & IMPORT */}
      {activeTab === 'wiki' && (
        <WikiExplorerView
          cities={cities}
          existingCharacters={characters}
          onImportFromWiki={onImportFromWiki}
          onInspectExisting={onInspectCharacter}
        />
      )}
    </div>
  );
};
