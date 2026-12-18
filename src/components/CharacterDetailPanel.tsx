import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Gem,
  GitFork,
  Languages,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {
  Character,
  CityId,
  CityInfo,
  Relationship,
  SpecialtyKey,
  WikiCharacterDetail,
} from '../types';
import {
  buildBiligameWikiUrl,
  getCharacterRelations,
  RARITY_META,
  RELATION_META,
  STAT_LABELS,
} from '../utils/graphHelpers';
import { hasRemainingCjk } from '../utils/viTranslator';

interface CharacterDetailPanelProps {
  character: Character | null;
  allCharacters: Character[];
  relationships: Relationship[];
  citiesById: Record<CityId, CityInfo>;
  isOwned: boolean;
  onToggleOwned: (id: string) => void;
  onSelectCharacter: (id: string) => void;
  onStartPathFrom: (id: string) => void;
}

const STAT_ORDER: SpecialtyKey[] = [
  'construction',
  'farming',
  'crafting',
  'finance',
  'adventure',
];

export const CharacterDetailPanel: React.FC<CharacterDetailPanelProps> = ({
  character,
  allCharacters,
  relationships,
  citiesById,
  isOwned,
  onToggleOwned,
  onSelectCharacter,
  onStartPathFrom,
}) => {
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiData, setWikiData] = useState<WikiCharacterDetail | null>(null);
  const [wikiError, setWikiError] = useState<string | null>(null);

  const [showStarTiers, setShowStarTiers] = useState(false);
  const [showFullLore, setShowFullLore] = useState(false);
  const [artMode, setArtMode] = useState<'portrait' | 'chibi'>('portrait');
  const [imgFailed, setImgFailed] = useState(false);

  // On-demand AI lore translation for full anecdotes/stories/bio/quotes
  const [loreTranslating, setLoreTranslating] = useState(false);
  const [loreError, setLoreError] = useState<string | null>(null);
  const [translatedLore, setTranslatedLore] = useState<Record<string, string>>({});

  useEffect(() => {
    setWikiData(null);
    setWikiError(null);
    setWikiLoading(false);
    setShowStarTiers(false);
    setShowFullLore(false);
    setArtMode('portrait');
    setImgFailed(false);
    setLoreTranslating(false);
    setLoreError(null);
    setTranslatedLore({});
  }, [character?.id]);

  if (!character) {
    return (
      <aside className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-6 flex flex-col justify-center items-center text-center min-h-[420px]">
        <p className="font-editorial text-2xl text-[#1E1C1A]">
          Chọn một nhân vật trên sơ đồ
        </p>
        <p className="mt-2 text-sm text-[#57524B] max-w-xs leading-relaxed">
          Nhấn vào bất kỳ nút nhân vật nào để xem chi tiết thiên phú tiếng Việt, trân bảo chuyên thuộc, mối quan hệ, cốt truyện và dật sự Biligame Wiki.
        </p>
      </aside>
    );
  }

  const rarity = RARITY_META[character.rarity];
  const primaryCity = citiesById[character.primaryCity];
  const secondaryCityInfos = character.secondaryCities
    .map((id) => citiesById[id])
    .filter(Boolean);

  const charById = new Map(allCharacters.map((c) => [c.id, c]));
  const connections = getCharacterRelations(character.id, relationships)
    .map((item) => ({
      peer: charById.get(item.peerId),
      rel: item.relationship,
    }))
    .filter((item): item is { peer: Character; rel: Relationship } => Boolean(item.peer));

  const tierEntries = character.talentTiersVi
    ? Object.entries(character.talentTiersVi).sort(
        (a, b) => Number(a[0]) - Number(b[0])
      )
    : [];

  const hasRichLore = Boolean(
    character.appearanceVi ||
      character.appearanceZh ||
      character.entrancePoemVi ||
      character.entrancePoemZh ||
      character.booksVi ||
      character.booksZh ||
      character.storyZh ||
      (character.anecdotes && character.anecdotes.length > 0) ||
      (character.quotesVi && character.quotesVi.length > 0) ||
      (character.quotesZh && character.quotesZh.length > 0) ||
      hasRemainingCjk(character.bioVi)
  );

  const hasUntranslatedLongStory = Boolean(
    character.storyZh ||
      (character.anecdotes && character.anecdotes.length > 0)
  );

  const fetchLiveWiki = async () => {
    setWikiLoading(true);
    setWikiError(null);
    try {
      const res = await fetch(
        `/api/wiki/character?title=${encodeURIComponent(character.nameZh)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setWikiError(data.error || 'Không thể tải dữ liệu Wiki.');
      } else {
        setWikiData(data.detail);
      }
    } catch {
      setWikiError('Mất kết nối đến máy chủ tra cứu Wiki.');
    } finally {
      setWikiLoading(false);
    }
  };

  const translateFullCharacterLore = async () => {
    const sections: Array<{ key: string; label: string; textZh: string }> = [];
    if (character.bioVi && hasRemainingCjk(character.bioVi)) {
      sections.push({ key: 'bio', label: 'Tính cách & Tiểu sử', textZh: character.bioVi });
    }
    if (character.appearanceZh && !character.appearanceVi) {
      sections.push({ key: 'appearance', label: 'Ngoại hình', textZh: character.appearanceZh });
    }
    if (character.entrancePoemZh && !character.entrancePoemVi) {
      sections.push({ key: 'poem', label: 'Thơ đăng tràng', textZh: character.entrancePoemZh });
    }
    if (character.booksZh && !character.booksVi) {
      sections.push({ key: 'books', label: 'Sách yêu thích', textZh: character.booksZh });
    }
    if (character.quotesZh && character.quotesZh.length > 0 && !character.quotesVi?.length) {
      sections.push({
        key: 'quotes',
        label: 'Ngữ lục',
        textZh: character.quotesZh.join(' | '),
      });
    }
    if (character.anecdotes) {
      character.anecdotes.slice(0, 3).forEach((anec, idx) => {
        sections.push({
          key: `anec-${idx}`,
          label: `Dật sự: ${anec.titleZh}`,
          textZh: `${anec.titleZh}: ${anec.contentZh}`,
        });
      });
    }
    if (character.storyZh) {
      sections.push({
        key: 'story',
        label: 'Câu chuyện nhân vật',
        textZh: character.storyZh.slice(0, 1500),
      });
    }
    if (character.exclusiveTreasure?.descZh && !character.exclusiveTreasure.descVi) {
      sections.push({
        key: 'treasureDesc',
        label: `Mô tả trân bảo ${character.exclusiveTreasure.nameVi}`,
        textZh: character.exclusiveTreasure.descZh,
      });
    }

    if (sections.length === 0) return;

    setLoreTranslating(true);
    setLoreError(null);
    setShowFullLore(true);

    try {
      const res = await fetch('/api/ai/translate-lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: `${character.nameVi} (${character.nameZh})`,
          sections,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoreError(data.error || 'Không thể dịch hồ sơ bằng AI.');
      } else if (Array.isArray(data.translations)) {
        const nextMap: Record<string, string> = {};
        for (const item of data.translations as Array<{ key: string; textVi: string }>) {
          if (item.key && item.textVi) {
            nextMap[item.key] = item.textVi;
          }
        }
        setTranslatedLore(nextMap);
      }
    } catch {
      setLoreError('Mất kết nối đến máy chủ dịch AI.');
    } finally {
      setLoreTranslating(false);
    }
  };

  const exTreasure = character.exclusiveTreasure;
  const activeArtUrl =
    artMode === 'chibi'
      ? character.chibiUrl || character.portraitUrl || character.avatarUrl
      : character.portraitUrl || character.chibiUrl || character.avatarUrl;
  const hasChibi = Boolean(character.chibiUrl);
  const hasPortrait = Boolean(character.portraitUrl);

  return (
    <aside className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden flex flex-col h-full">
      {/* Header Dossier with Official Portrait / Chibi Showcase */}
      <div className="p-5 border-b border-[#DCD4C6] bg-[#F8F5EE]">
        <div className="flex gap-4 items-start">
          {/* Portrait / Chibi Frame */}
          <div className="w-[104px] shrink-0 flex flex-col items-center gap-1.5">
            <div className="w-[104px] h-[126px] rounded-md border border-[#DCD4C6] bg-[#FAF7F0] overflow-hidden flex items-center justify-center relative">
              {activeArtUrl && !imgFailed ? (
                <img
                  key={`${character.id}-${artMode}`}
                  src={activeArtUrl}
                  alt={
                    artMode === 'chibi'
                      ? `Ảnh Chibi ${character.nameVi}`
                      : `Chân dung ${character.nameVi}`
                  }
                  onError={() => setImgFailed(true)}
                  loading="lazy"
                  className={`w-full h-full ${
                    artMode === 'chibi' ? 'object-contain p-1.5' : 'object-contain object-bottom p-1'
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-2">
                  <span
                    className="font-cjk text-2xl font-bold"
                    style={{ color: rarity.color }}
                  >
                    {character.nameZh.slice(0, 2)}
                  </span>
                  <span className="mt-1 text-[10px] text-[#7C756B]">
                    {rarity.fullLabel}
                  </span>
                </div>
              )}
            </div>

            {(hasPortrait || hasChibi) && (
              <div className="w-full grid grid-cols-2 p-0.5 bg-[#EBE5D9] rounded text-[10px] font-medium">
                <button
                  type="button"
                  disabled={!hasPortrait}
                  onClick={() => {
                    setArtMode('portrait');
                    setImgFailed(false);
                  }}
                  className={`py-0.5 rounded transition-colors cursor-pointer disabled:opacity-40 ${
                    artMode === 'portrait'
                      ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                      : 'text-[#57524B] hover:text-[#1E1C1A]'
                  }`}
                >
                  Chân dung
                </button>
                <button
                  type="button"
                  disabled={!hasChibi}
                  onClick={() => {
                    setArtMode('chibi');
                    setImgFailed(false);
                  }}
                  className={`py-0.5 rounded transition-colors cursor-pointer disabled:opacity-40 ${
                    artMode === 'chibi'
                      ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                      : 'text-[#57524B] hover:text-[#1E1C1A]'
                  }`}
                >
                  Chibi
                </button>
              </div>
            )}
          </div>

          {/* Character Identity */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#57524B]">
              <span className="font-semibold" style={{ color: rarity.color }}>
                {rarity.fullLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{character.dynastyVi}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{connections.length} liên kết</span>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1E1C1A] leading-tight truncate">
                {character.nameVi}
              </h2>
              <span className="font-cjk text-base text-[#57524B] shrink-0">
                {character.nameZh}
              </span>
            </div>

            <p className="mt-1 text-xs text-[#7C756B] leading-snug">
              {character.roleTitleVi} · {STAT_LABELS[character.primaryStat].vi} chủ lực
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleOwned(character.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  isOwned
                    ? 'bg-[#266554] text-white border-[#266554]'
                    : 'bg-[#FDFBF7] text-[#1E1C1A] border-[#DCD4C6] hover:bg-[#EFEAE0]'
                }`}
              >
                {isOwned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {isOwned ? 'Đã có' : 'Đã sở hữu'}
              </button>

              <button
                type="button"
                onClick={() => onStartPathFrom(character.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap cursor-pointer"
              >
                <GitFork className="w-3.5 h-3.5" />
                Tra kết nối
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#EAE2D3]">
        {/* City Placement Section */}
        <section className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-[#57524B]">
              Thành phố đề xuất
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A83226]">
              <MapPin className="w-3.5 h-3.5" />
              {primaryCity.nameVi} ({primaryCity.nameZh})
            </span>
          </div>
          <p className="mt-2 text-sm text-[#3D3934] leading-relaxed">
            {character.cityReasonVi}
          </p>
          {secondaryCityInfos.length > 0 && (
            <p className="mt-2 text-xs text-[#7C756B]">
              Thành phố thay thế:{' '}
              <span className="text-[#3D3934] font-medium">
                {secondaryCityInfos.map((c) => `${c.nameVi} (${c.nameZh})`).join(' · ')}
              </span>
            </p>
          )}
        </section>

        {/* Five Core Attributes + 100% Vietnamese Talent & Star Tiers */}
        <section className="p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-[#57524B]">
              Chỉ số cấp 50 & Thiên phú
            </h3>
            <span className="text-[11px] text-[#7C756B]">Số liệu Biligame Wiki</span>
          </div>
          <div className="mt-3 space-y-2">
            {STAT_ORDER.map((statKey) => {
              const val = character.stats[statKey];
              const grade = character.grades?.[statKey];
              const pct = Math.min(100, Math.round((val / 860) * 100));
              const isPeak = statKey === character.primaryStat;
              return (
                <div
                  key={statKey}
                  className="grid grid-cols-[106px_1fr_40px] items-center gap-2 text-xs"
                >
                  <span className={isPeak ? 'font-semibold text-[#1E1C1A]' : 'text-[#57524B]'}>
                    {STAT_LABELS[statKey].vi}{' '}
                    <span className="font-cjk text-[11px] text-[#7C756B]">
                      {grade ? `(${grade})` : STAT_LABELS[statKey].zh}
                    </span>
                  </span>
                  <div className="h-1.5 bg-[#ECE6DA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isPeak ? '#A83226' : '#8E8577',
                      }}
                    />
                  </div>
                  <span
                    className={`text-right font-mono tabular-nums ${
                      isPeak ? 'font-semibold text-[#A83226]' : 'text-[#57524B]'
                    }`}
                  >
                    {val}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#EFEAE0] space-y-2 text-xs">
            <p className="text-[#1E1C1A] leading-relaxed">
              <span className="font-semibold text-[#A83226]">
                Thiên phú ({character.talentNameVi}):
              </span>{' '}
              <span className="text-[#1E1C1A]">{character.talentDescVi}</span>
            </p>

            {tierEntries.length > 1 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowStarTiers((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57524B] hover:text-[#A83226] cursor-pointer"
                >
                  {showStarTiers ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  {showStarTiers
                    ? 'Ẩn chi tiết từng bậc sao'
                    : `Xem tiến cấp thiên phú (${tierEntries.length} bậc sao)`}
                </button>

                {showStarTiers && (
                  <ul className="mt-2 space-y-1.5 pl-2.5 border-l border-[#DCD4C6] text-[11px] text-[#3D3934]">
                    {tierEntries.map(([tier, desc]) => (
                      <li key={tier} className="leading-relaxed">
                        <span className="font-mono font-semibold text-[#A83226]">
                          Bậc {tier}★:
                        </span>{' '}
                        {desc}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Exclusive Treasure + Recommended Universal Treasures */}
        <section className="p-5 bg-[#FAF7F0]/70 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#57524B]">
              <Gem className="w-3.5 h-3.5 text-[#A83226]" />
              Trân bảo chuyên thuộc & Gợi ý trang bị
            </h3>
            <span className="text-[11px] text-[#7C756B]">
              {exTreasure ? 'Có trân bảo riêng' : 'Gợi ý theo chỉ số đỉnh'}
            </span>
          </div>

          {character.recommendedTreasures && character.recommendedTreasures.length > 0 ? (
            <div className="space-y-2.5">
              {character.recommendedTreasures.map((rec, idx) => {
                const trMeta = RARITY_META[rec.rarity];
                return (
                  <div
                    key={`${rec.nameZh}-${idx}`}
                    className={`p-3 rounded-md border text-xs space-y-1.5 ${
                      rec.isExclusive
                        ? 'bg-[#FDFBF7] border-[#A83226]/50'
                        : 'bg-[#FDFBF7]/80 border-[#EAE2D3]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1E1C1A]">{rec.nameVi}</span>{' '}
                        {rec.nameVi !== rec.nameZh && (
                          <span className="font-cjk text-[11px] text-[#7C756B]">
                            ({rec.nameZh})
                          </span>
                        )}
                      </div>
                      <span
                        className="text-[11px] font-semibold shrink-0"
                        style={{ color: rec.isExclusive ? '#A83226' : trMeta.color }}
                      >
                        {rec.isExclusive
                          ? `Dành riêng cho ${character.nameVi}`
                          : `Gợi ý · ${trMeta.labelVi}`}
                      </span>
                    </div>

                    <p className="text-[11px] font-mono text-[#57524B] tabular-nums">
                      {rec.primaryBonusVi}
                    </p>

                    <p className="text-[#1E1C1A] leading-relaxed">
                      <span className="font-semibold text-[#266554]">Hiệu ứng: </span>
                      {rec.effectVi}
                    </p>

                    <p className="text-[11px] text-[#7C756B] leading-relaxed flex items-start gap-1">
                      <Sparkles className="w-3 h-3 shrink-0 mt-0.5 text-[#A83226]" />
                      <span>{rec.reasonVi}</span>
                    </p>

                    {rec.isExclusive &&
                      exTreasure &&
                      (translatedLore.treasureDesc || exTreasure.descVi || exTreasure.descZh) && (
                        <p
                          className={`pt-1.5 border-t border-[#EFEAE0] text-[11px] leading-relaxed ${
                            translatedLore.treasureDesc || exTreasure.descVi
                              ? 'text-[#57524B]'
                              : 'font-cjk text-[#7C756B]'
                          }`}
                        >
                          {translatedLore.treasureDesc ||
                            exTreasure.descVi ||
                            `「${exTreasure.descZh}」`}
                        </p>
                      )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#57524B]">
              Gợi ý trân bảo: <strong className="text-[#1E1C1A]">{character.treasureVi}</strong>
            </p>
          )}
        </section>

        {/* Direct Relationships List */}
        <section className="p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-[#57524B]">
              Mạng lưới liên kết trực tiếp
            </h3>
            <span className="text-xs font-mono tabular-nums text-[#7C756B]">
              {connections.length} người
            </span>
          </div>

          {connections.length === 0 ? (
            <p className="mt-2.5 text-xs text-[#7C756B]">
              Nhân vật này hiện chưa có mục Quan hệ nhân vật công khai trên Biligame Wiki.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#EFEAE0]">
              {connections.map(({ peer, rel }) => {
                const relMeta = RELATION_META[rel.type];
                const peerCity = citiesById[peer.primaryCity];
                const samePrimaryCity = peer.primaryCity === character.primaryCity;

                const myQuoteVi =
                  rel.source === character.id
                    ? rel.quoteVi || rel.quoteZh
                    : rel.quoteReverseVi || rel.quoteReverseZh;
                const peerQuoteVi =
                  rel.source === character.id
                    ? rel.quoteReverseVi || rel.quoteReverseZh
                    : rel.quoteVi || rel.quoteZh;

                return (
                  <li key={rel.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onSelectCharacter(peer.id)}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-sm font-semibold text-[#1E1C1A] group-hover:text-[#A83226] transition-colors truncate">
                            {peer.nameVi}
                          </span>
                          <span className="font-cjk text-xs text-[#7C756B]">
                            {peer.nameZh}
                          </span>
                          <span
                            className="text-[11px] font-medium"
                            style={{ color: RARITY_META[peer.rarity].color }}
                          >
                            · {RARITY_META[peer.rarity].labelVi}
                          </span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#9B9284] group-hover:text-[#A83226] group-hover:translate-x-0.5 transition-transform shrink-0" />
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-[#57524B]">
                        <span className="font-medium" style={{ color: relMeta.color }}>
                          {rel.labelVi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{peerCity.nameVi}</span>
                        {rel.sameCityBonus && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#266554] font-medium">
                              {samePrimaryCity ? 'Cùng thành đề xuất' : 'Nên xếp chung thành'}
                            </span>
                          </>
                        )}
                      </div>

                      {myQuoteVi && (
                        <p className="mt-1.5 text-xs text-[#3D3934] leading-relaxed">
                          <span className="text-[11px] font-medium text-[#7C756B]">
                            {character.nameVi} nói:{' '}
                          </span>
                          “{myQuoteVi}”
                        </p>
                      )}
                      {peerQuoteVi && (
                        <p className="mt-1 text-xs text-[#57524B] leading-relaxed">
                          <span className="text-[11px] font-medium text-[#7C756B]">
                            {peer.nameVi} nói:{' '}
                          </span>
                          “{peerQuoteVi}”
                        </p>
                      )}
                      {!myQuoteVi && !peerQuoteVi && (
                        <p className="mt-1 text-xs text-[#57524B] leading-relaxed">
                          {rel.noteVi}
                        </p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Full Biligame Wiki Archival Lore (Anecdotes, Stories, Books, Quotes) + AI Translate */}
        <section className="p-5 bg-[#FAF7F0] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-[#57524B]">
              Toàn bộ hồ sơ & Dật sự Biligame Wiki
            </h3>
            <a
              href={buildBiligameWikiUrl(character.nameZh)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A83226] hover:underline"
            >
              Mở trang gốc
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <p
            className={`text-xs leading-relaxed ${
              translatedLore.bio || !hasRemainingCjk(character.bioVi)
                ? 'text-[#3D3934]'
                : 'font-cjk text-[#57524B]'
            }`}
          >
            {translatedLore.bio || character.bioVi}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {hasUntranslatedLongStory && (
              <button
                type="button"
                onClick={translateFullCharacterLore}
                disabled={loreTranslating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#266554] bg-[#266554] text-white hover:bg-[#1E5244] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loreTranslating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Languages className="w-3.5 h-3.5" />
                )}
                {loreTranslating
                  ? 'Đang dịch truyện dài...'
                  : Object.keys(translatedLore).length > 0
                  ? 'Đã dịch truyện dài'
                  : 'Dịch truyện dài & dật sự bằng AI'}
              </button>
            )}

            {hasRichLore && (
              <button
                type="button"
                onClick={() => setShowFullLore((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#1E1C1A] hover:bg-[#EFEAE0] cursor-pointer"
              >
                {showFullLore ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                {showFullLore ? 'Thu gọn hồ sơ chi tiết' : 'Mở thơ, ngoại hình & dật sự'}
              </button>
            )}

            <button
              type="button"
              onClick={fetchLiveWiki}
              disabled={wikiLoading}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {wikiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : wikiData ? (
                <RefreshCw className="w-3.5 h-3.5" />
              ) : (
                <BookOpen className="w-3.5 h-3.5" />
              )}
              Kiểm tra bản trực tiếp
            </button>
          </div>

          {loreError && (
            <p className="text-xs text-[#A83226] leading-relaxed">{loreError}</p>
          )}

          {showFullLore && hasRichLore && (
            <div className="pt-3 border-t border-[#DCD4C6] space-y-3 text-xs">
              {(translatedLore.poem || character.entrancePoemVi || character.entrancePoemZh) && (
                <div>
                  <p className="font-semibold text-[#57524B]">Thơ đăng tràng</p>
                  <p className="mt-0.5 leading-relaxed italic text-[#3D3934]">
                    {translatedLore.poem || character.entrancePoemVi || character.entrancePoemZh}
                  </p>
                </div>
              )}

              {(translatedLore.appearance || character.appearanceVi || character.appearanceZh) && (
                <div>
                  <p className="font-semibold text-[#57524B]">Ngoại hình đặc trưng</p>
                  <p className="mt-0.5 leading-relaxed text-[#3D3934]">
                    {translatedLore.appearance || character.appearanceVi || character.appearanceZh}
                  </p>
                </div>
              )}

              {(translatedLore.books || character.booksVi || character.booksZh) && (
                <div>
                  <p className="font-semibold text-[#57524B]">Sách yêu thích</p>
                  <p className="mt-0.5 leading-relaxed text-[#3D3934]">
                    {translatedLore.books || character.booksVi || character.booksZh}
                  </p>
                </div>
              )}

              {(translatedLore.quotes || (character.quotesVi && character.quotesVi.length > 0)) && (
                <div>
                  <p className="font-semibold text-[#57524B]">Ngữ lục nhân vật</p>
                  {translatedLore.quotes ? (
                    <p className="mt-0.5 text-[#3D3934] leading-relaxed">
                      {translatedLore.quotes}
                    </p>
                  ) : (
                    <ul className="mt-1 space-y-1 text-[#3D3934]">
                      {character.quotesVi?.map((q, i) => (
                        <li key={i}>“{q}”</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {character.anecdotes && character.anecdotes.length > 0 && (
                <div className="space-y-2">
                  <p className="font-semibold text-[#57524B]">
                    Dật sự nhân vật ({character.anecdotes.length})
                  </p>
                  {character.anecdotes.map((anec, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded bg-[#FDFBF7] border border-[#EAE2D3]"
                    >
                      {translatedLore[`anec-${idx}`] ? (
                        <p className="text-[#3D3934] leading-relaxed">
                          {translatedLore[`anec-${idx}`]}
                        </p>
                      ) : (
                        <>
                          <p className="font-cjk font-semibold text-[#1E1C1A]">
                            {anec.titleZh}
                          </p>
                          <p className="mt-1 font-cjk text-[#57524B] leading-relaxed">
                            {anec.contentZh}
                          </p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {character.storyZh && (
                <div>
                  <p className="font-semibold text-[#57524B]">Câu chuyện riêng</p>
                  <p
                    className={`mt-1 leading-relaxed whitespace-pre-line ${
                      translatedLore.story ? 'text-[#3D3934]' : 'font-cjk text-[#57524B]'
                    }`}
                  >
                    {translatedLore.story || character.storyZh}
                  </p>
                </div>
              )}
            </div>
          )}

          {wikiError && (
            <p className="text-xs text-[#A83226] leading-relaxed">{wikiError}</p>
          )}

          {wikiData && (
            <div className="pt-3 border-t border-[#DCD4C6] space-y-2 text-xs">
              {wikiData.extract && (
                <p className="text-[#3D3934] font-cjk leading-relaxed">
                  {wikiData.extract}
                </p>
              )}
              {wikiData.relations.length > 0 && (
                <div>
                  <p className="font-semibold text-[#57524B] mb-1">
                    Bản trực tiếp mục Quan hệ nhân vật ({wikiData.relations.length}):
                  </p>
                  <ul className="space-y-1">
                    {wikiData.relations.map((item, idx) => (
                      <li key={idx} className="text-[#3D3934]">
                        <span className="font-cjk font-semibold">{item.targetNameZh}</span>
                        {item.quoteZh && (
                          <span className="font-cjk text-[#57524B]"> — 「{item.quoteZh}」</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
