import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Eye, MapPin, Search } from 'lucide-react';
import type { Character, CityId, CityInfo, Relationship } from '../types';
import {
  findConnectionPaths,
  getCityRecommendationForPair,
  matchesCharacterQuery,
  RARITY_META,
  RELATION_META,
} from '../utils/graphHelpers';

interface ConnectionFinderViewProps {
  characters: Character[];
  relationships: Relationship[];
  citiesById: Record<CityId, CityInfo>;
  sourceId: string;
  targetId: string;
  onChangeSource: (id: string) => void;
  onChangeTarget: (id: string) => void;
  onHighlightPathOnGraph: (nodeIds: string[], edgeIds: string[]) => void;
  onSelectCharacterOnGraph: (id: string) => void;
}

const PRESET_PAIRS: Array<{ a: string; b: string; caption: string }> = [
  { a: 'wen-zhengming', b: 'dong-qichang', caption: 'Văn Trưng Minh ↔ Đổng Kỳ Xương' },
  { a: 'tang-bohu', b: 'qiu-ying', caption: 'Đường Bá Hổ ↔ Cừu Anh' },
  { a: 'zhu-yuanzhang', b: 'xu-miaoyun', caption: 'Chu Nguyên Chương ↔ Từ Diệu Vân' },
  { a: 'bai-suzhen', b: 'xiao-qing', caption: 'Bạch Tố Trinh ↔ Tiểu Thanh' },
  { a: 'long-mu', b: 'long-xi', caption: 'Long Mẫu ↔ Long Tịch' },
  { a: 'liang-shanbo', b: 'ma-wencai', caption: 'Lương Sơn Bá ↔ Mã Văn Tài' },
];

interface CharacterPickerProps {
  label: string;
  value: string;
  onChange: (id: string) => void;
  characters: Character[];
  citiesById: Record<CityId, CityInfo>;
}

const CharacterPicker: React.FC<CharacterPickerProps> = ({
  label,
  value,
  onChange,
  characters,
  citiesById,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selected = characters.find((c) => c.id === value);

  const filtered = useMemo(() => {
    return characters
      .filter((c) => matchesCharacterQuery(c, query, citiesById))
      .slice(0, 14);
  }, [characters, query, citiesById]);

  return (
    <div className="relative">
      <label className="block text-xs font-semibold text-[#57524B] mb-1.5">
        {label}
      </label>
      <div className="relative">
        <Search className="w-4 h-4 text-[#7C756B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={open ? query : selected ? `${selected.nameVi} (${selected.nameZh})` : ''}
          onFocus={() => {
            setQuery('');
            setOpen(true);
          }}
          onBlur={() => {
            setTimeout(() => setOpen(false), 160);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Nhập tên tiếng Việt, chữ Hán hoặc Pinyin..."
          className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FDFBF7] border border-[#DCD4C6] rounded-md text-[#1E1C1A] placeholder:text-[#9B9284] focus:outline-none focus:border-[#A83226]"
        />
      </div>

      {selected && !open && (
        <p className="mt-1.5 text-xs text-[#7C756B]">
          <span
            className="font-semibold"
            style={{ color: RARITY_META[selected.rarity].color }}
          >
            {RARITY_META[selected.rarity].fullLabel}
          </span>
          {' · '}
          {citiesById[selected.primaryCity]?.nameVi}
          {' · '}
          {selected.roleTitleVi}
        </p>
      )}

      {open && (
        <div className="absolute z-30 mt-1 w-full max-h-64 overflow-y-auto bg-[#FDFBF7] border border-[#DCD4C6] rounded-md shadow-md divide-y divide-[#EFEAE0]">
          {filtered.length === 0 ? (
            <div className="px-3 py-4 text-xs text-[#7C756B] text-center">
              Không tìm thấy nhân vật nào khớp từ khóa.
            </div>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(c.id);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 text-left hover:bg-[#F3EDE0] flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="text-sm font-medium text-[#1E1C1A]">{c.nameVi}</span>{' '}
                  <span className="font-cjk text-xs text-[#7C756B]">{c.nameZh}</span>
                </div>
                <span
                  className="text-xs font-medium shrink-0"
                  style={{ color: RARITY_META[c.rarity].color }}
                >
                  {RARITY_META[c.rarity].labelVi} · {citiesById[c.primaryCity]?.nameVi}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export const ConnectionFinderView: React.FC<ConnectionFinderViewProps> = ({
  characters,
  relationships,
  citiesById,
  sourceId,
  targetId,
  onChangeSource,
  onChangeTarget,
  onHighlightPathOnGraph,
  onSelectCharacterOnGraph,
}) => {
  const charMap = useMemo(
    () => new Map(characters.map((c) => [c.id, c])),
    [characters]
  );

  const charA = charMap.get(sourceId) ?? null;
  const charB = charMap.get(targetId) ?? null;

  const paths = useMemo(
    () => findConnectionPaths(sourceId, targetId, relationships, 3),
    [sourceId, targetId, relationships]
  );

  const cityAdvice = useMemo(() => {
    if (!charA || !charB) return null;
    return getCityRecommendationForPair(charA, charB, citiesById);
  }, [charA, charB, citiesById]);

  const swapPair = () => {
    const a = sourceId;
    const b = targetId;
    onChangeSource(b);
    onChangeTarget(a);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Editorial Intro */}
      <div className="border-b border-[#DCD4C6] pb-6">
        <p className="text-xs font-medium text-[#7C756B]">
          Tra cứu mối liên hệ & chuỗi kết nối ngắn nhất
        </p>
        <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
          Hai nhân vật này quen nhau như thế nào và nên ở chung thành nào?
        </h1>
        <p className="mt-2 text-sm text-[#57524B] max-w-2xl leading-relaxed">
          Chọn bất kỳ hai cư dân nào trong Giang Nam Bách Cảnh Đồ để kiểm tra quan hệ trực tiếp, truy vết cầu nối trung gian qua nhiều bậc và nhận gợi ý bố trí thành phố tối ưu.
        </p>
      </div>

      {/* Selector Bar */}
      <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-start gap-4">
          <CharacterPicker
            label="Nhân vật thứ nhất"
            value={sourceId}
            onChange={onChangeSource}
            characters={characters}
            citiesById={citiesById}
          />

          <div className="flex md:pt-7 justify-center">
            <button
              type="button"
              onClick={swapPair}
              title="Đổi vị trí hai nhân vật"
              className="p-2.5 rounded-md border border-[#DCD4C6] bg-[#F8F5EE] text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          <CharacterPicker
            label="Nhân vật thứ hai"
            value={targetId}
            onChange={onChangeTarget}
            characters={characters}
            citiesById={citiesById}
          />
        </div>

        {/* Quick Preset Pairs */}
        <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="text-[#7C756B] font-medium">Gợi ý tra nhanh:</span>
          {PRESET_PAIRS.map((p) => (
            <button
              key={p.caption}
              type="button"
              onClick={() => {
                onChangeSource(p.a);
                onChangeTarget(p.b);
              }}
              className="text-[#57524B] hover:text-[#A83226] underline decoration-[#DCD4C6] underline-offset-4 hover:decoration-[#A83226] transition-colors cursor-pointer"
            >
              {p.caption}
            </button>
          ))}
        </div>
      </div>

      {/* Result Area */}
      {charA && charB && sourceId === targetId ? (
        <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-8 text-center">
          <p className="font-editorial text-2xl text-[#1E1C1A]">
            Vui lòng chọn hai nhân vật khác nhau
          </p>
          <p className="mt-1.5 text-sm text-[#57524B]">
            Bạn đang chọn cùng một nhân vật ({charA.nameVi}) ở cả hai ô.
          </p>
        </div>
      ) : charA && charB ? (
        <div className="space-y-6">
          {/* City Placement Comparison Summary */}
          {cityAdvice && (
            <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A83226]">
                <MapPin className="w-4 h-4" />
                <span>Gợi ý phân bổ thành phố cho {charA.nameVi} & {charB.nameVi}</span>
              </div>
              <p className="mt-2 text-sm text-[#1E1C1A] leading-relaxed">
                {cityAdvice.recommendationVi}
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#EFEAE0] text-xs">
                {[charA, charB].map((c) => (
                  <div key={c.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => onSelectCharacterOnGraph(c.id)}
                      className="font-semibold text-sm text-[#1E1C1A] hover:text-[#A83226] transition-colors cursor-pointer"
                    >
                      {c.nameVi}{' '}
                      <span className="font-cjk font-normal text-[#7C756B]">{c.nameZh}</span>
                    </button>
                    <p className="text-[#57524B]">
                      Thành chính: <strong className="text-[#1E1C1A]">{citiesById[c.primaryCity].nameVi}</strong>
                      {c.secondaryCities.length > 0 && (
                        <>
                          {' · '}Phụ:{' '}
                          {c.secondaryCities.map((id) => citiesById[id].nameVi).join(', ')}
                        </>
                      )}
                    </p>
                    <p className="text-[#7C756B] leading-relaxed">{c.cityReasonVi}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Connection Paths */}
          {paths.length === 0 ? (
            <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-8 text-center">
              <p className="font-editorial text-2xl text-[#1E1C1A]">
                Chưa tìm thấy chuỗi liên kết giữa {charA.nameVi} và {charB.nameVi}
              </p>
              <p className="mt-2 text-sm text-[#57524B] max-w-lg mx-auto">
                Hai nhân vật này hiện nằm ở hai cụm tách biệt hoặc cách nhau quá 6 bước trong dữ liệu hiện tại. Bạn có thể tra thêm mục Quan hệ nhân vật trên Biligame Wiki để bổ sung nhân vật trung gian.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
                  {paths[0].steps.length === 1
                    ? 'Kết nối trực tiếp (1 bước)'
                    : `Tìm thấy ${paths.length} lộ trình kết nối (ngắn nhất ${paths[0].steps.length} bước)`}
                </h2>
              </div>

              {paths.map((path, idx) => (
                <div
                  key={path.nodeIds.join('-')}
                  className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFEAE0]">
                    <div className="text-xs text-[#57524B]">
                      <span className="font-semibold text-[#1E1C1A]">
                        Lộ trình 0{idx + 1}
                      </span>
                      {' · '}
                      <span className="tabular-nums">{path.steps.length} bậc liên kết</span>
                      {' · '}
                      <span>
                        {path.nodeIds.map((id) => charMap.get(id)?.nameVi).join(' → ')}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onHighlightPathOnGraph(
                          path.nodeIds,
                          path.steps.map((s) => s.relationship.id)
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[#A83226] text-white hover:bg-[#8C271D] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Chiếu lộ trình lên sơ đồ
                    </button>
                  </div>

                  {/* Step-by-step hops */}
                  <ol className="mt-4 divide-y divide-[#EFEAE0]">
                    {path.steps.map((step, stepIdx) => {
                      const fromChar = charMap.get(step.fromId);
                      const toChar = charMap.get(step.toId);
                      const relMeta = RELATION_META[step.relationship.type];
                      if (!fromChar || !toChar) return null;

                      return (
                        <li
                          key={step.relationship.id}
                          className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-mono text-xs tabular-nums text-[#7C756B]">
                                0{stepIdx + 1}.
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectCharacterOnGraph(fromChar.id)}
                                className="font-semibold text-[#1E1C1A] hover:text-[#A83226] cursor-pointer"
                              >
                                {fromChar.nameVi}{' '}
                                <span className="font-cjk font-normal text-xs text-[#7C756B]">
                                  {fromChar.nameZh}
                                </span>
                              </button>
                              <ArrowRight className="w-3.5 h-3.5 text-[#9B9284]" />
                              <button
                                type="button"
                                onClick={() => onSelectCharacterOnGraph(toChar.id)}
                                className="font-semibold text-[#1E1C1A] hover:text-[#A83226] cursor-pointer"
                              >
                                {toChar.nameVi}{' '}
                                <span className="font-cjk font-normal text-xs text-[#7C756B]">
                                  {toChar.nameZh}
                                </span>
                              </button>
                              <span
                                className="text-xs font-semibold"
                                style={{ color: relMeta.color }}
                              >
                                · {step.relationship.labelVi}
                              </span>
                            </div>

                            <p className="text-xs text-[#57524B] leading-relaxed pl-6">
                              {step.relationship.noteVi}
                            </p>

                            {(step.relationship.quoteVi || step.relationship.quoteZh) && (
                              <p className="text-xs text-[#3D3934] pl-6 leading-relaxed">
                                <span className="font-medium text-[#7C756B]">
                                  {charMap.get(step.relationship.source)?.nameVi} nói:{' '}
                                </span>
                                “{step.relationship.quoteVi || step.relationship.quoteZh}”
                              </p>
                            )}
                            {(step.relationship.quoteReverseVi ||
                              step.relationship.quoteReverseZh) && (
                              <p className="text-xs text-[#57524B] pl-6 leading-relaxed">
                                <span className="font-medium text-[#7C756B]">
                                  {charMap.get(step.relationship.target)?.nameVi} đáp:{' '}
                                </span>
                                “{step.relationship.quoteReverseVi || step.relationship.quoteReverseZh}”
                              </p>
                            )}
                          </div>

                          <div className="pl-6 sm:pl-0 shrink-0 text-xs text-right">
                            <span
                              className={
                                step.relationship.sameCityBonus
                                  ? 'text-[#266554] font-medium'
                                  : 'text-[#7C756B]'
                              }
                            >
                              {step.relationship.sameCityBonus
                                ? 'Nên xếp chung thành'
                                : 'Liên kết khác thành'}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
