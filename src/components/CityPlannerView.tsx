import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Landmark,
  Loader2,
  MapPin,
  Plus,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import type {
  AiCityAdvice,
  Character,
  CityId,
  CityInfo,
  CityStage,
  RarityTier,
  Relationship,
} from '../types';
import { CITY_GEOGRAPHY_LORE } from '../data/cityGeographyData';
import { RARITY_META, RELATION_META, STAT_LABELS } from '../utils/graphHelpers';

interface CityPlannerViewProps {
  cities: CityInfo[];
  characters: Character[];
  relationships: Relationship[];
  ownedIds: Set<string>;
  onToggleOwned: (id: string) => void;
  onInspectCharacter: (id: string) => void;
  onViewCityOnGraph: (cityId: CityId) => void;
}

const STAGE_OPTIONS: Array<{ id: CityStage; label: string }> = [
  { id: 'early', label: 'Mới mở thành' },
  { id: 'mid', label: 'Trung kỳ phát triển' },
  { id: 'late', label: 'Hậu kỳ tối ưu' },
];

export const CityPlannerView: React.FC<CityPlannerViewProps> = ({
  cities,
  characters,
  relationships,
  ownedIds,
  onToggleOwned,
  onInspectCharacter,
  onViewCityOnGraph,
}) => {
  const [selectedCityId, setSelectedCityId] = useState<CityId>('yingtian');
  const [citySubTab, setCitySubTab] = useState<'strategy' | 'geography' | 'residents'>('geography');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'all'>('all');
  const [ownedOnly, setOwnedOnly] = useState(false);

  // AI City Strategy Advisor state (cached per city + stage)
  const [stage, setStage] = useState<CityStage>('mid');
  const [prioritizeOwned, setPrioritizeOwned] = useState(true);
  const [customQuestion, setCustomQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [adviceByCity, setAdviceByCity] = useState<Partial<Record<CityId, AiCityAdvice>>>({});

  const selectedCity = cities.find((c) => c.id === selectedCityId) ?? cities[0];
  const selectedGeo = CITY_GEOGRAPHY_LORE[selectedCity.id];
  const currentAdvice = adviceByCity[selectedCity.id] ?? null;

  const charById = useMemo(
    () => new Map(characters.map((c) => [c.id, c])),
    [characters]
  );

  const allCityPrimaryResidents = useMemo(
    () =>
      characters
        .filter((c) => c.primaryCity === selectedCity.id)
        .sort((a, b) => {
          const tierDiff = RARITY_META[a.rarity].order - RARITY_META[b.rarity].order;
          if (tierDiff !== 0) return tierDiff;
          return b.stats[b.primaryStat] - a.stats[a.primaryStat];
        }),
    [characters, selectedCity.id]
  );

  const cityResidents = useMemo(() => {
    return allCityPrimaryResidents
      .filter((c) => (rarityFilter === 'all' ? true : c.rarity === rarityFilter))
      .filter((c) => (ownedOnly ? ownedIds.has(c.id) : true));
  }, [allCityPrimaryResidents, rarityFilter, ownedOnly, ownedIds]);

  const secondaryResidents = useMemo(() => {
    return characters
      .filter((c) => c.secondaryCities.includes(selectedCity.id as CityId))
      .filter((c) => (ownedOnly ? ownedIds.has(c.id) : true))
      .slice(0, 8);
  }, [characters, selectedCity.id, ownedOnly, ownedIds]);

  // Intra-city synergy relationships (both characters recommended for this city)
  const inCitySynergies = useMemo(() => {
    const citySet = new Set(allCityPrimaryResidents.map((c) => c.id));
    return relationships.filter(
      (r) => citySet.has(r.source) && citySet.has(r.target)
    );
  }, [allCityPrimaryResidents, relationships]);

  const requestAiCityAdvice = async () => {
    setAiLoading(true);
    setAiError(null);

    const ownedResidentsPayload = characters
      .filter((c) => ownedIds.has(c.id))
      .slice(0, 26)
      .map(
        (c) =>
          `${c.nameVi} (${RARITY_META[c.rarity].labelVi}, ${STAT_LABELS[c.primaryStat].vi} ${c.stats[c.primaryStat]})`
      );

    const recommendedPayload = allCityPrimaryResidents
      .slice(0, 24)
      .map(
        (c) =>
          `${c.nameVi} (${RARITY_META[c.rarity].labelVi}, ${STAT_LABELS[c.primaryStat].vi} ${c.stats[c.primaryStat]}): ${c.talentDescVi.slice(0, 95)}`
      );

    const synergyPayload = inCitySynergies.slice(0, 12).map((rel) => {
      const a = charById.get(rel.source);
      const b = charById.get(rel.target);
      return a && b ? `${a.nameVi} ↔ ${b.nameVi} (${rel.labelVi})` : '';
    }).filter(Boolean);

    try {
      const res = await fetch('/api/ai/city-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cityId: selectedCity.id,
          cityNameVi: selectedCity.nameVi,
          cityNameZh: selectedCity.nameZh,
          cityTagline: selectedCity.taglineVi,
          keyIndustries: selectedCity.keyIndustries,
          stage,
          prioritizeOwned,
          ownedResidents: ownedResidentsPayload,
          recommendedResidents: recommendedPayload,
          synergyPairs: synergyPayload,
          customQuestion: customQuestion.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Không thể nhận đề xuất từ AI lúc này.');
      } else if (data.advice) {
        setAdviceByCity((prev) => ({
          ...prev,
          [selectedCity.id]: data.advice as AiCityAdvice,
        }));
      }
    } catch {
      setAiError('Không thể kết nối đến máy chủ tư vấn AI.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-[#DCD4C6] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7C756B]">
            Địa lý, lịch sử, câu chuyện thám hiểm Dịch Trạm & cố vấn AI quy hoạch 8 phủ Giang Nam
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
            Địa lý 8 Phủ · Lịch sử, Thám hiểm & Quy hoạch Thành
          </h1>
        </div>
        <div className="text-xs text-[#57524B] tabular-nums">
          Đội hình cá nhân của bạn: <strong className="text-[#1E1C1A]">{ownedIds.size}</strong> /{' '}
          {characters.length} nhân vật
        </div>
      </div>

      {/* 8-City Segmented Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EBE5D9] rounded-lg">
        {cities.map((city) => {
          const count = characters.filter((c) => c.primaryCity === city.id).length;
          const ownedInCity = characters.filter(
            (c) => c.primaryCity === city.id && ownedIds.has(c.id)
          ).length;
          const active = city.id === selectedCity.id;
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => {
                setSelectedCityId(city.id as CityId);
                setAiError(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                  : 'text-[#57524B] hover:text-[#1E1C1A]'
              }`}
            >
              <span>{city.nameVi}</span>
              <span className="ml-1.5 font-mono text-[11px] tabular-nums text-[#7C756B]">
                {ownedOnly ? ownedInCity : count}
              </span>
            </button>
          );
        })}
      </div>

      {/* City Editorial Spotlight Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
        <div className="lg:col-span-5 relative min-h-[240px] bg-[#EFEAE0] border-b lg:border-b-0 lg:border-r border-[#DCD4C6] overflow-hidden">
          {selectedCity.imageUrl ? (
            <>
              <img
                src={selectedCity.imageUrl}
                alt={`Tranh thủy mặc ${selectedCity.nameVi}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1C1A]/80 via-[#1E1C1A]/35 to-transparent p-5 text-white">
                <p className="font-cjk text-xs text-white/80">{selectedCity.nameZh}</p>
                <p className="font-editorial text-2xl font-semibold">{selectedCity.nameVi}</p>
              </div>
            </>
          ) : (
            <div className="w-full h-full p-8 flex flex-col justify-between bg-gradient-to-br from-[#F4EFE4] via-[#ECE5D5] to-[#E3D9C5]">
              <div className="flex items-center justify-between text-xs text-[#7C756B]">
                <span>Giang Nam Địa Chí</span>
                <span className="font-mono">Phủ hạt</span>
              </div>
              <div className="py-6">
                <p className="font-cjk text-5xl text-[#1E1C1A]/85 tracking-widest">
                  {selectedCity.nameZh}
                </p>
                <p className="mt-2 font-editorial text-3xl font-semibold text-[#1E1C1A]">
                  {selectedCity.nameVi}
                </p>
              </div>
              <p className="text-xs text-[#57524B]">{selectedCity.taglineVi}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#7C756B]">{selectedCity.taglineVi}</p>
              <button
                type="button"
                onClick={() => onViewCityOnGraph(selectedCity.id as CityId)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#A83226] hover:underline whitespace-nowrap cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Lọc thành này trên sơ đồ
              </button>
            </div>

            <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#1E1C1A]">
              Chiến lược bố trí tại {selectedCity.nameVi}
            </h2>
            <p className="mt-2.5 text-sm text-[#3D3934] leading-relaxed">
              {selectedCity.strategyVi}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#EFEAE0] text-xs">
            <div>
              <dt className="font-semibold text-[#57524B]">Ngành nghề mũi nhọn</dt>
              <dd className="mt-1 text-[#1E1C1A] leading-relaxed">
                {selectedCity.keyIndustries.join(' · ')}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#57524B]">Chỉ số ưu tiên</dt>
              <dd className="mt-1 text-[#1E1C1A]">
                {selectedCity.recommendedStats
                  .map((s) => `${STAT_LABELS[s].vi} (${STAT_LABELS[s].zh})`)
                  .join(' · ')}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 3-Tab City Workspace Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DCD4C6]">
        {(
          [
            {
              id: 'geography',
              label: 'Địa lý, Lịch sử & Thám hiểm',
              count: `${selectedGeo.expeditions.length} chương`,
            },
            {
              id: 'strategy',
              label: 'Chiến lược & Cố vấn AI',
              count: `${inCitySynergies.length} cặp nội thành`,
            },
            {
              id: 'residents',
              label: 'Cư dân đề xuất',
              count: `${allCityPrimaryResidents.length} người`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCitySubTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              citySubTab === tab.id
                ? 'border-[#A83226] text-[#1E1C1A]'
                : 'border-transparent text-[#57524B] hover:text-[#1E1C1A]'
            }`}
          >
            {tab.label}{' '}
            <span className="ml-1 font-mono text-xs tabular-nums text-[#7C756B]">
              ({tab.count})
            </span>
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: GEOGRAPHY, HISTORY & EXPEDITION STORIES */}
      {citySubTab === 'geography' && (
        <div className="space-y-6">
          {/* Geography & Historical Chronicle */}
          <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-6 space-y-5">
            <div className="border-b border-[#EFEAE0] pb-4">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A83226]">
                <ScrollText className="w-3.5 h-3.5" />
                <span>Giang Nam Địa Chí · {selectedCity.nameVi} ({selectedCity.nameZh})</span>
              </p>
              <h3 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-[#1E1C1A]">
                {selectedGeo.eraTitleVi}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm leading-relaxed">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-wide text-[#57524B]">
                  Địa thế & Phong vật
                </h4>
                <p className="text-[#3D3934]">{selectedGeo.geographyVi}</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-wide text-[#57524B]">
                  Bối cảnh lịch sử & Duyên khởi trong game
                </h4>
                <p className="text-[#3D3934]">{selectedGeo.historyVi}</p>
              </div>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#EFEAE0] text-xs">
              <div className="p-3.5 rounded-md bg-[#FAF7F0] border border-[#EAE2D3]">
                <dt className="font-semibold text-[#57524B]">Điều kiện mở khóa</dt>
                <dd className="mt-1 text-[#1E1C1A] leading-relaxed">
                  {selectedGeo.unlockRequirementVi}
                </dd>
              </div>
              <div className="p-3.5 rounded-md bg-[#FAF7F0] border border-[#EAE2D3]">
                <dt className="font-semibold text-[#57524B]">Cơ chế vận hành đặc trưng</dt>
                <dd className="mt-1 text-[#1E1C1A] leading-relaxed">
                  {selectedGeo.signatureMechanicVi}
                </dd>
              </div>
              <div className="p-3.5 rounded-md bg-[#FAF7F0] border border-[#EAE2D3]">
                <dt className="inline-flex items-center gap-1 font-semibold text-[#57524B]">
                  <Landmark className="w-3.5 h-3.5 text-[#A83226]" />
                  <span>Danh thắng & Kỳ quan tiêu biểu</span>
                </dt>
                <dd className="mt-1 text-[#1E1C1A] leading-relaxed">
                  {selectedGeo.landmarksVi.join(' · ')}
                </dd>
              </div>
            </dl>
          </section>

          {/* Official Expedition Stories (驿站探险) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
                  Câu chuyện Thám hiểm Dịch Trạm tại {selectedCity.nameVi}
                </h3>
                <p className="text-xs text-[#7C756B]">
                  Các chương thám hiểm chính thức (驿站探险) kèm nhân vật trung tâm và vật phẩm thu thập nổi bật
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#7C756B]">
                {selectedGeo.expeditions.length} chương thám hiểm
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedGeo.expeditions.map((exp, idx) => (
                <article
                  key={idx}
                  className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#A83226]">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Dịch Trạm</span>
                      </span>
                      <span className="font-cjk text-[#7C756B]">{exp.titleZh}</span>
                    </div>

                    <h4 className="font-editorial text-xl font-semibold text-[#1E1C1A] leading-snug">
                      {exp.titleVi}
                    </h4>

                    <p className="text-xs text-[#266554] font-medium">
                      Nhân vật chính: {exp.protagonistsVi}
                    </p>

                    <p className="text-xs text-[#3D3934] leading-relaxed pt-1">
                      {exp.summaryVi}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EFEAE0] text-[11px] text-[#57524B]">
                    <span className="font-semibold text-[#1E1C1A]">Vật phẩm thu thập: </span>
                    {exp.keyItemsVi.join(' · ')}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: AI CITY STRATEGY ADVISOR PANEL + IN-CITY SYNERGIES */}
      {citySubTab === 'strategy' && (
        <div className="space-y-6">
          <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DCD4C6] bg-[#F8F5EE] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A83226]">
                <Compass className="w-4 h-4" />
                <span>Cố vấn chiến lược AI · {selectedCity.nameVi} ({selectedCity.nameZh})</span>
              </div>
              <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#1E1C1A]">
                Đề xuất từ AI: {selectedCity.nameVi} nên làm gì trước, làm gì sau?
              </h3>
            </div>

            <button
              type="button"
              onClick={requestAiCityAdvice}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-md bg-[#A83226] text-white hover:bg-[#8C271D] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {aiLoading
                ? `AI đang phân tích ${selectedCity.nameVi}...`
                : currentAdvice
                ? `Lập lại kế hoạch cho ${selectedCity.nameVi}`
                : `Hỏi AI: ${selectedCity.nameVi} nên làm gì?`}
            </button>
          </div>

          {/* Controls row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-5 inline-flex items-center p-0.5 bg-[#EBE5D9] rounded-md">
              {STAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStage(opt.id)}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    stage === opt.id
                      ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                      : 'text-[#57524B] hover:text-[#1E1C1A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="lg:col-span-4">
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                maxLength={260}
                placeholder="Câu hỏi thêm (vd: ưu tiên cày đồng tiền hay xây Thương Trạm?)"
                className="w-full px-3 py-1.5 text-xs bg-[#FDFBF7] border border-[#DCD4C6] rounded-md text-[#1E1C1A] placeholder:text-[#9B9284] focus:outline-none focus:border-[#A83226]"
              />
            </div>

            <div className="lg:col-span-3 flex items-center justify-start lg:justify-end">
              <button
                type="button"
                onClick={() => setPrioritizeOwned((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  prioritizeOwned
                    ? 'bg-[#266554] text-white border-[#266554]'
                    : 'bg-[#FDFBF7] text-[#57524B] border-[#DCD4C6] hover:text-[#1E1C1A]'
                }`}
              >
                {prioritizeOwned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                Ưu tiên đội hình đã có ({ownedIds.size})
              </button>
            </div>
          </div>
        </div>

        {/* AI Error Notice */}
        {aiError && (
          <div className="p-5 bg-[#FDF2F0] border-b border-[#A83226]/20 text-xs text-[#A83226]">
            {aiError}
          </div>
        )}

        {/* AI Empty Prompt State */}
        {!currentAdvice && !aiLoading && (
          <div className="p-6 text-sm text-[#57524B] leading-relaxed">
            Chọn giai đoạn phát triển của <strong className="text-[#1E1C1A]">{selectedCity.nameVi}</strong> và nhấn nút <strong className="text-[#A83226]">Hỏi AI</strong> để nhận lộ trình từng bước: nên xây gì trước, đặt nhân vật nào vào công trình nào, kích hoạt cặp đôi cộng hưởng nào và tránh lãng phí tài nguyên ra sao.
          </div>
        )}

        {/* AI Structured Strategy Result */}
        {currentAdvice && (
          <div className="p-6 space-y-6">
            <div className="space-y-1.5">
              <h4 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
                {currentAdvice.headline}
              </h4>
              <p className="text-sm text-[#3D3934] leading-relaxed">
                {currentAdvice.overview}
              </p>
            </div>

            {/* 01..04 Action Priorities */}
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wide text-[#57524B]">
                Thứ tự ưu tiên hành động tại {selectedCity.nameVi}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentAdvice.priorities.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-[#FAF7F0] border border-[#EAE2D3] space-y-1.5"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-[#A83226] tabular-nums">
                        {item.step || `0${idx + 1}`}
                      </span>
                      <h5 className="text-sm font-semibold text-[#1E1C1A]">
                        {item.title}
                      </h5>
                    </div>
                    <p className="text-xs text-[#3D3934] leading-relaxed">{item.action}</p>
                    <p className="text-[11px] text-[#266554] font-medium">
                      Hiệu quả: {item.impact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Roster Allocation */}
            {currentAdvice.rosterAllocation.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-wide text-[#57524B]">
                  Phân công nhân sự đề xuất
                </p>
                <div className="overflow-x-auto border border-[#EAE2D3] rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF7F0] border-b border-[#EAE2D3] text-[#7C756B]">
                        <th className="py-2.5 px-3.5 font-medium">Nhân vật</th>
                        <th className="py-2.5 px-3.5 font-medium">Vai trò</th>
                        <th className="py-2.5 px-3.5 font-medium">Công trình / Nhiệm vụ</th>
                        <th className="py-2.5 px-3.5 font-medium">Lý do tối ưu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {currentAdvice.rosterAllocation.map((row, idx) => (
                        <tr key={idx} className="bg-[#FDFBF7]">
                          <td className="py-2.5 px-3.5 font-semibold text-[#1E1C1A] whitespace-nowrap">
                            {row.characterName}
                          </td>
                          <td className="py-2.5 px-3.5 text-[#A83226] whitespace-nowrap">
                            {row.role}
                          </td>
                          <td className="py-2.5 px-3.5 font-medium text-[#1E1C1A]">
                            {row.buildingOrTask}
                          </td>
                          <td className="py-2.5 px-3.5 text-[#57524B] leading-relaxed">
                            {row.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Synergy Tips & Pitfalls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#EFEAE0] text-xs">
              <div className="space-y-2">
                <p className="font-semibold text-[#266554]">
                  Mẹo ghép cặp, Trân bảo & tiếp tế liên thành
                </p>
                <ul className="space-y-1.5 text-[#3D3934] leading-relaxed list-disc pl-4">
                  {currentAdvice.synergyTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 font-semibold text-[#A83226]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Lưu ý & sai lầm cần tránh
                </p>
                <ul className="space-y-1.5 text-[#3D3934] leading-relaxed list-disc pl-4">
                  {currentAdvice.pitfalls.map((pitfall, idx) => (
                    <li key={idx}>{pitfall}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Recommended Pairs/Clusters Inside This City */}
      {inCitySynergies.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
              Các cặp & nhóm nên xếp ở chung tại {selectedCity.nameVi}
            </h3>
            <span className="text-xs font-mono tabular-nums text-[#7C756B]">
              {inCitySynergies.length} mối liên kết nội thành
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inCitySynergies.map((rel) => {
              const a = charById.get(rel.source);
              const b = charById.get(rel.target);
              if (!a || !b) return null;
              const relMeta = RELATION_META[rel.type];
              return (
                <div
                  key={rel.id}
                  className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-4 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold" style={{ color: relMeta.color }}>
                        {rel.labelVi}
                      </span>
                      <span className="text-[#7C756B]">
                        {RARITY_META[a.rarity].labelVi} + {RARITY_META[b.rarity].labelVi}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#1E1C1A]">
                      <button
                        type="button"
                        onClick={() => onInspectCharacter(a.id)}
                        className="hover:text-[#A83226] transition-colors cursor-pointer"
                      >
                        {a.nameVi}
                      </button>
                      <span className="text-[#9B9284]">↔</span>
                      <button
                        type="button"
                        onClick={() => onInspectCharacter(b.id)}
                        className="hover:text-[#A83226] transition-colors cursor-pointer"
                      >
                        {b.nameVi}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-[#57524B] leading-relaxed">
                      {rel.noteVi}
                    </p>
                  </div>
                  {(rel.quoteVi || rel.quoteReverseVi || rel.quoteZh) && (
                    <div className="text-xs text-[#57524B] pt-2 border-t border-[#EFEAE0] space-y-1 leading-relaxed">
                      {(rel.quoteVi || rel.quoteZh) && (
                        <p>
                          <span className="font-medium text-[#1E1C1A]">{a.nameVi}: </span>
                          “{rel.quoteVi || rel.quoteZh}”
                        </p>
                      )}
                      {rel.quoteReverseVi && (
                        <p>
                          <span className="font-medium text-[#1E1C1A]">{b.nameVi}: </span>
                          “{rel.quoteReverseVi}”
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
        </div>
      )}

      {/* SUB-TAB 3: FULL RESIDENT TABLE FOR SELECTED CITY */}
      {citySubTab === 'residents' && (
      <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCD4C6] bg-[#F8F5EE] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#1E1C1A]">
              Danh sách cư dân đề xuất cho {selectedCity.nameVi}
            </h3>
            <p className="text-xs text-[#7C756B]">
              Đánh dấu những nhân vật bạn đã sở hữu để AI tối ưu đúng đội hình hiện tại của bạn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-0.5 bg-[#EBE5D9] rounded-md">
              {(['all', 'thien', 'hau', 'khanh', 'si'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setRarityFilter(tier)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    rarityFilter === tier
                      ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                      : 'text-[#57524B] hover:text-[#1E1C1A]'
                  }`}
                >
                  {tier === 'all' ? 'Tất cả' : RARITY_META[tier].labelVi}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOwnedOnly((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                ownedOnly
                  ? 'bg-[#266554] text-white border-[#266554]'
                  : 'bg-[#FDFBF7] text-[#1E1C1A] border-[#DCD4C6] hover:bg-[#EFEAE0]'
              }`}
            >
              Chỉ xem đã sở hữu
            </button>
          </div>
        </div>

        {cityResidents.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#7C756B]">
            Không có cư dân nào khớp bộ lọc tại {selectedCity.nameVi}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCD4C6] text-xs text-[#7C756B] bg-[#FAF7F0]">
                  <th className="py-2.5 px-4 font-medium">Nhân vật</th>
                  <th className="py-2.5 px-3 font-medium">Cấp độ</th>
                  <th className="py-2.5 px-3 font-medium">Sở trường</th>
                  <th className="py-2.5 px-3 font-medium text-right">Điểm đỉnh</th>
                  <th className="py-2.5 px-4 font-medium">Thiên phú (Tiếng Việt)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Đội hình</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0] text-sm">
                {cityResidents.map((char) => {
                  const owned = ownedIds.has(char.id);
                  const rMeta = RARITY_META[char.rarity];
                  return (
                    <tr
                      key={char.id}
                      className="hover:bg-[#F8F5EE] transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspectCharacter(char.id)}
                          className="text-left group cursor-pointer"
                        >
                          <span className="font-semibold text-[#1E1C1A] group-hover:text-[#A83226]">
                            {char.nameVi}
                          </span>{' '}
                          <span className="font-cjk text-xs text-[#7C756B]">
                            {char.nameZh}
                          </span>
                        </button>
                      </td>
                      <td
                        className="py-3 px-3 whitespace-nowrap text-xs font-semibold"
                        style={{ color: rMeta.color }}
                      >
                        {rMeta.fullLabel}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs text-[#3D3934]">
                        {STAT_LABELS[char.primaryStat].vi}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-right font-mono text-xs tabular-nums font-medium text-[#1E1C1A]">
                        {char.stats[char.primaryStat]}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57524B] max-w-md leading-relaxed">
                        {char.talentDescVi}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleOwned(char.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                              owned
                                ? 'bg-[#266554] text-white border-[#266554]'
                                : 'bg-[#FDFBF7] text-[#57524B] border-[#DCD4C6] hover:text-[#1E1C1A]'
                            }`}
                          >
                            {owned ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                            {owned ? 'Đã có' : 'Thêm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectCharacter(char.id)}
                            title="Xem trên sơ đồ"
                            className="p-1 text-[#7C756B] hover:text-[#A83226] cursor-pointer"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {secondaryResidents.length > 0 && (
          <div className="px-5 py-3.5 border-t border-[#DCD4C6] bg-[#FAF7F0] text-xs text-[#57524B] flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="font-semibold text-[#1E1C1A]">
              Nhân vật có thể điều động dự phòng sang {selectedCity.nameVi}:
            </span>
            {secondaryResidents.map((char) => (
              <button
                key={char.id}
                type="button"
                onClick={() => onInspectCharacter(char.id)}
                className="hover:text-[#A83226] underline decoration-[#DCD4C6] underline-offset-4 cursor-pointer"
              >
                {char.nameVi} ({RARITY_META[char.rarity].labelVi})
              </button>
            ))}
          </div>
        )}
      </section>
      )}
    </div>
  );
};
