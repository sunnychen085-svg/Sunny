import React, { useMemo, useState } from 'react';
import {
  Building2,
  ExternalLink,
  Languages,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { BuildingKind, CityId, CityInfo, WikiBuilding } from '../types';
import { buildBiligameWikiUrl, normalizeText, RARITY_META } from '../utils/graphHelpers';
import { hasRemainingCjk } from '../utils/viTranslator';

interface BuildingsViewProps {
  buildings: WikiBuilding[];
  cities: CityInfo[];
  citiesById: Record<CityId, CityInfo>;
}

const KIND_META: Record<BuildingKind, { labelVi: string; shortVi: string }> = {
  production: { labelVi: 'Sản xuất', shortVi: 'Sản xuất' },
  commercial: { labelVi: 'Thương nghiệp', shortVi: 'Thương nghiệp' },
  residential: { labelVi: 'Cư trú & Kho', shortVi: 'Cư trú' },
  entertainment: { labelVi: 'Giải trí & Viên lâm', shortVi: 'Giải trí' },
  special: { labelVi: 'Kỳ quan & Địa danh', shortVi: 'Kỳ quan' },
};

export const BuildingsView: React.FC<BuildingsViewProps> = ({
  buildings,
  cities,
  citiesById,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<BuildingKind | 'all'>('all');
  const [cityFilter, setCityFilter] = useState<CityId | 'all' | 'universal' | 'event'>('all');
  const [visibleCount, setVisibleCount] = useState(48);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [aiDescMap, setAiDescMap] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const normQuery = normalizeText(searchQuery);

  const countsByKind = useMemo(() => {
    const counts: Record<BuildingKind, number> = {
      production: 0,
      commercial: 0,
      residential: 0,
      entertainment: 0,
      special: 0,
    };
    for (const b of buildings) {
      counts[b.kind] = (counts[b.kind] ?? 0) + 1;
    }
    return counts;
  }, [buildings]);

  const filteredBuildings = useMemo(() => {
    return buildings.filter((b) => {
      if (kindFilter !== 'all' && b.kind !== kindFilter) return false;
      if (cityFilter === 'universal') {
        if (b.cities.length < 8) return false;
      } else if (cityFilter === 'event') {
        if (b.cities.length > 0) return false;
      } else if (cityFilter !== 'all') {
        if (!b.cities.includes(cityFilter)) return false;
      }

      if (!normQuery) return true;
      const cityNames = b.cities
        .map((cid) => `${citiesById[cid]?.nameVi ?? ''} ${citiesById[cid]?.nameZh ?? ''}`)
        .join(' ');
      const haystack = normalizeText(
        `${b.nameVi} ${b.nameZh} ${KIND_META[b.kind].labelVi} ${b.productVi} ${b.productZh} ${b.usageVi} ${b.descVi} ${cityNames}`
      );
      return haystack.includes(normQuery);
    });
  }, [buildings, kindFilter, cityFilter, normQuery, citiesById]);

  const translateBuildingDesc = async (b: WikiBuilding) => {
    if (!b.descZh) return;
    setTranslatingId(b.id);
    setTranslateError(null);
    try {
      const res = await fetch('/api/ai/translate-lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: `Kiến trúc ${b.nameVi} (${b.nameZh})`,
          sections: [
            {
              key: b.id,
              label: 'Mô tả & câu chuyện kiến trúc',
              textZh: b.descZh.slice(0, 1200),
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTranslateError(data.error || 'Không thể dịch mô tả kiến trúc bằng AI.');
      } else if (Array.isArray(data.translations)) {
        const hit = data.translations.find((t: { key: string; textVi: string }) => t.key === b.id);
        if (hit?.textVi) {
          setAiDescMap((prev) => ({ ...prev, [b.id]: hit.textVi }));
        }
      }
    } catch {
      setTranslateError('Mất kết nối máy chủ dịch AI.');
    } finally {
      setTranslatingId(null);
    }
  };

  const formatCityTags = (cityIds: CityId[]): { text: string; toneClass: string } => {
    if (cityIds.length === 8) {
      return {
        text: 'Cả 8 phủ Giang Nam (Phổ biến)',
        toneClass: 'text-[#266554]',
      };
    }
    if (cityIds.length > 0) {
      return {
        text: cityIds
          .map((cid) => (citiesById[cid]?.nameVi ?? cid).replace(' Phủ', ''))
          .join(' · '),
        toneClass: 'text-[#266554]',
      };
    }
    return {
      text: 'Khu vực đặc biệt / Sự kiện',
      toneClass: 'text-[#9A6B2F]',
    };
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-[#DCD4C6] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7C756B]">
            Đồng bộ trọn bộ {buildings.length} công trình từ Biligame Wiki · Ảnh chính thức & thẻ 8 phủ Giang Nam chuẩn xác
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
            Thư viện Kiến trúc & Công trình Giang Nam
          </h1>
          <p className="mt-2 text-sm text-[#57524B] max-w-2xl leading-relaxed">
            Tra cứu toàn bộ công trình Sản xuất, Thương nghiệp, Cư trú, Giải trí và Kỳ quan đặc thù kèm ảnh minh họa chính thức, kích thước ô đất, Phồn Vinh, sản phẩm tạo ra và thẻ thành phố chính xác.
          </p>
        </div>

        <div className="text-xs text-[#57524B] tabular-nums whitespace-nowrap">
          Tổng số: <strong className="text-[#1E1C1A]">{buildings.length}</strong> kiến trúc ·{' '}
          Hiển thị: <strong className="text-[#A83226]">{filteredBuildings.length}</strong>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Building Kind Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EBE5D9] rounded-md">
            <button
              type="button"
              onClick={() => {
                setKindFilter('all');
                setVisibleCount(48);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                kindFilter === 'all'
                  ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                  : 'text-[#57524B] hover:text-[#1E1C1A]'
              }`}
            >
              Tất cả ({buildings.length})
            </button>
            {(Object.keys(KIND_META) as BuildingKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => {
                  setKindFilter(kind);
                  setVisibleCount(48);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  kindFilter === kind
                    ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                    : 'text-[#57524B] hover:text-[#1E1C1A]'
                }`}
              >
                {KIND_META[kind].shortVi}{' '}
                <span className="font-mono text-[11px] text-[#7C756B] tabular-nums">
                  ({countsByKind[kind]})
                </span>
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="w-4 h-4 text-[#7C756B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(48);
              }}
              placeholder="Tìm tên kiến trúc, sản phẩm (lụa, mực Huy, cầu)..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] placeholder:text-[#9B9284] focus:outline-none focus:border-[#A83226]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7C756B] hover:text-[#1E1C1A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* City Tag Filter Row */}
        <div className="pt-2.5 border-t border-[#EFEAE0] flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1 text-[#7C756B] mr-1">
            <MapPin className="w-3.5 h-3.5" />
            Lọc theo thành:
          </span>
          {(
            [
              { id: 'all', label: 'Mọi thành' },
              ...cities.map((c) => ({ id: c.id, label: c.nameVi.replace(' Phủ', '') })),
              { id: 'universal', label: 'Cả 8 phủ' },
              { id: 'event', label: 'Đặc biệt / Sự kiện' },
            ] as Array<{ id: CityId | 'all' | 'universal' | 'event'; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setCityFilter(opt.id);
                setVisibleCount(48);
              }}
              className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                cityFilter === opt.id
                  ? 'bg-[#A83226] text-white border-[#A83226]'
                  : 'bg-[#FAF7F0] text-[#57524B] border-[#DCD4C6] hover:text-[#1E1C1A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {translateError && (
        <div className="p-3.5 rounded-lg border border-[#A83226]/30 bg-[#FDF2F0] text-xs text-[#A83226]">
          {translateError}
        </div>
      )}

      {/* Buildings Grid */}
      {filteredBuildings.length === 0 ? (
        <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-10 text-center text-sm text-[#7C756B]">
          Không có kiến trúc nào khớp bộ lọc hiện tại. Thử chọn “Mọi thành” hoặc xóa từ khóa tìm kiếm.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredBuildings.slice(0, visibleCount).map((b) => {
            const rMeta = RARITY_META[b.rarity];
            const translated = aiDescMap[b.id] || b.descVi;
            const hasCjkStory = Boolean(
              b.descZh && (!translated || hasRemainingCjk(translated))
            );
            const cityTagInfo = formatCityTags(b.cities);
            const showImg = Boolean(b.imageUrl && !failedImages[b.id]);

            return (
              <article
                key={b.id}
                className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  {/* Top Row: Side-by-Side Official Artwork + Key Metadata */}
                  <div className="flex items-start gap-4">
                    {/* Official Biligame Wiki Building Image */}
                    <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-md border border-[#DCD4C6] bg-[#FAF7F0] flex items-center justify-center overflow-hidden p-1.5">
                      {showImg ? (
                        <img
                          src={b.imageUrl}
                          alt={b.nameVi}
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [b.id]: true }))
                          }
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center px-1">
                          <Building2
                            className="w-6 h-6 opacity-60"
                            style={{ color: rMeta.color }}
                          />
                          <span className="mt-1 font-cjk text-[11px] text-[#7C756B] line-clamp-2">
                            {b.nameZh}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Title, Kind Tag, Size & City Tags */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#7C756B]">
                        <span className="inline-flex items-center gap-1 flex-wrap">
                          <Building2 className="w-3 h-3 text-[#A83226] shrink-0" />
                          <strong className="font-semibold text-[#1E1C1A]">
                            {KIND_META[b.kind].labelVi}
                          </strong>
                          {b.size && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[#57524B]">{b.size}</span>
                            </>
                          )}
                        </span>
                        <span
                          className="font-semibold shrink-0"
                          style={{ color: rMeta.color }}
                        >
                          {rMeta.fullLabel}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-[#1E1C1A] leading-snug">
                          {b.nameVi}
                        </h3>
                        {b.nameVi !== b.nameZh && (
                          <p className="font-cjk text-xs text-[#7C756B] mt-0.5">{b.nameZh}</p>
                        )}
                      </div>

                      {/* Accurate City Tag Line */}
                      <div className="flex items-start gap-1.5 text-xs pt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#A83226] shrink-0 mt-0.5" />
                        <span className="text-[#57524B] leading-snug">
                          <span className="font-medium text-[#1E1C1A]">Thành có công trình: </span>
                          <span className={`font-medium ${cityTagInfo.toneClass}`}>
                            {cityTagInfo.text}
                          </span>
                        </span>
                      </div>

                      {/* Stats & Product */}
                      {(b.productVi ||
                        b.prosperity !== undefined ||
                        b.environment !== undefined) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57524B] tabular-nums pt-1 border-t border-[#EFEAE0]">
                          {b.productVi && (
                            <span>
                              Sản phẩm:{' '}
                              <strong className="text-[#1E1C1A]">{b.productVi}</strong>
                            </span>
                          )}
                          {b.prosperity !== undefined && (
                            <span>
                              Phồn Vinh:{' '}
                              <strong className="font-mono text-[#266554]">
                                +{b.prosperity}
                              </strong>
                            </span>
                          )}
                          {b.environment !== undefined && (
                            <span>
                              Môi trường:{' '}
                              <strong
                                className={`font-mono ${
                                  b.environment >= 0 ? 'text-[#266554]' : 'text-[#A83226]'
                                }`}
                              >
                                {b.environment > 0 ? `+${b.environment}` : b.environment}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Usage & Vietnamese Description */}
                  <div className="text-xs space-y-1.5 pt-2 border-t border-[#EFEAE0]">
                    <p className="text-[#57524B] leading-relaxed">
                      <span className="font-semibold text-[#1E1C1A]">Công dụng: </span>
                      {b.usageVi}
                    </p>
                    {translated && translated !== b.usageVi ? (
                      <p className="text-[#3D3934] leading-relaxed">{translated}</p>
                    ) : hasCjkStory ? (
                      <p className="font-cjk text-[11px] text-[#7C756B] leading-relaxed line-clamp-3">
                        「{b.descZh}」
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-2.5 border-t border-[#EFEAE0] flex items-center justify-between gap-2 text-[11px]">
                  {hasCjkStory ? (
                    <button
                      type="button"
                      disabled={translatingId === b.id}
                      onClick={() => translateBuildingDesc(b)}
                      className="inline-flex items-center gap-1 font-medium text-[#266554] hover:underline disabled:opacity-60 cursor-pointer"
                    >
                      {translatingId === b.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Languages className="w-3 h-3" />
                      )}
                      Dịch câu chuyện kiến trúc bằng AI
                    </button>
                  ) : (
                    <span className="text-[#7C756B]">
                      {aiDescMap[b.id] ? 'Đã dịch bởi AI' : 'Đã dịch tiếng Việt'}
                    </span>
                  )}

                  <a
                    href={buildBiligameWikiUrl(b.nameZh)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#7C756B] hover:text-[#A83226]"
                  >
                    Wiki gốc
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {visibleCount < filteredBuildings.length && (
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + 48)}
            className="px-4 py-2 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#1E1C1A] hover:bg-[#EFEAE0] cursor-pointer"
          >
            Tải thêm ({filteredBuildings.length - visibleCount} kiến trúc nữa)
          </button>
        </div>
      )}
    </div>
  );
};
