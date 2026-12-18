import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Search, Sun, X } from 'lucide-react';
import {
  CHARACTERS,
  CITIES,
  RELATIONSHIPS,
  WIKI_BUILDINGS,
  WIKI_ITEMS,
  WIKI_TREASURES,
} from './data/jiangnanData';
import type { Character, CityId, CityInfo, RarityTier, Relationship, RelationType } from './types';
import {
  matchesCharacterQuery,
  RARITY_META,
  RELATION_META,
} from './utils/graphHelpers';
import {
  type EgoDepthMode,
  type GraphLayoutMode,
  RelationshipGraph,
} from './components/RelationshipGraph';
import { CharacterDetailPanel } from './components/CharacterDetailPanel';
import { ConnectionFinderView } from './components/ConnectionFinderView';
import { CityPlannerView } from './components/CityPlannerView';
import { CommerceCalculatorView } from './components/CommerceCalculatorView';
import { BuildingsView } from './components/BuildingsView';
import { EncyclopediaView } from './components/EncyclopediaView';

type ActiveView = 'graph' | 'path' | 'cities' | 'commerce' | 'buildings' | 'encyclopedia';

const STORAGE_OWNED_KEY = 'jiangnan_owned_characters_v1';
const STORAGE_CUSTOM_CHARS_KEY = 'jiangnan_custom_wiki_chars_v1';
const STORAGE_CUSTOM_RELS_KEY = 'jiangnan_custom_wiki_rels_v1';
const STORAGE_THEME_KEY = 'jiangnan_theme_v1';

function loadJsonFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('graph');

  // Dark / Light mode persisted in localStorage
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persisted personal roster & custom imported Wiki characters
  const [ownedIdsArray, setOwnedIdsArray] = useState<string[]>(() =>
    loadJsonFromStorage<string[]>(STORAGE_OWNED_KEY, [
      'wen-zhengming',
      'wu-li',
      'li-bai',
      'li-shizhen',
      'li-qingzhao',
    ])
  );
  const [customCharacters, setCustomCharacters] = useState<Character[]>(() =>
    loadJsonFromStorage<Character[]>(STORAGE_CUSTOM_CHARS_KEY, [])
  );
  const [customRelationships, setCustomRelationships] = useState<Relationship[]>(() =>
    loadJsonFromStorage<Relationship[]>(STORAGE_CUSTOM_RELS_KEY, [])
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_OWNED_KEY, JSON.stringify(ownedIdsArray));
    } catch {
      // ignore storage quota failures
    }
  }, [ownedIdsArray]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_CHARS_KEY, JSON.stringify(customCharacters));
      window.localStorage.setItem(STORAGE_CUSTOM_RELS_KEY, JSON.stringify(customRelationships));
    } catch {
      // ignore storage quota failures
    }
  }, [customCharacters, customRelationships]);

  const ownedIds = useMemo(() => new Set(ownedIdsArray), [ownedIdsArray]);
  const allCharacters = useMemo(
    () => [...CHARACTERS, ...customCharacters],
    [customCharacters]
  );
  const allRelationships = useMemo(
    () => [...RELATIONSHIPS, ...customRelationships],
    [customRelationships]
  );

  const citiesById = useMemo(() => {
    const map = {} as Record<CityId, CityInfo>;
    for (const c of CITIES) {
      map[c.id as CityId] = c;
    }
    return map;
  }, []);

  // Graph search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'all'>('all');
  const [cityFilter, setCityFilter] = useState<CityId | 'all'>('all');
  const [relationFilter, setRelationFilter] = useState<RelationType | 'all'>('all');
  const [ownedOnly, setOwnedOnly] = useState(false);

  // Graph interaction state
  const [layoutMode, setLayoutMode] = useState<GraphLayoutMode>('network');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>('wen-zhengming');
  const [egoMode, setEgoMode] = useState<EgoDepthMode>('all');
  const [showAllDirectory, setShowAllDirectory] = useState(false);

  // Path finder state
  const [pathSourceId, setPathSourceId] = useState<string>('wen-zhengming');
  const [pathTargetId, setPathTargetId] = useState<string>('dong-qichang');
  const [highlightedPathIds, setHighlightedPathIds] = useState<string[]>([]);
  const [highlightedEdgeIds, setHighlightedEdgeIds] = useState<string[]>([]);

  const toggleOwned = (id: string) => {
    setOwnedIdsArray((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredGraph = useMemo(() => {
    const matchedChars = allCharacters.filter((c) => {
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (cityFilter !== 'all' && c.primaryCity !== cityFilter) return false;
      if (ownedOnly && !ownedIds.has(c.id)) return false;
      if (!matchesCharacterQuery(c, searchQuery, citiesById)) return false;
      return true;
    });

    const visibleIds = new Set(matchedChars.map((c) => c.id));

    const matchedRels = allRelationships.filter((r) => {
      if (!visibleIds.has(r.source) || !visibleIds.has(r.target)) return false;
      if (relationFilter !== 'all' && r.type !== relationFilter) return false;
      return true;
    });

    if (relationFilter !== 'all') {
      const participating = new Set<string>();
      for (const r of matchedRels) {
        participating.add(r.source);
        participating.add(r.target);
      }
      return {
        characters: matchedChars.filter((c) => participating.has(c.id)),
        relationships: matchedRels,
      };
    }

    return {
      characters: matchedChars,
      relationships: matchedRels,
    };
  }, [
    allCharacters,
    allRelationships,
    rarityFilter,
    cityFilter,
    relationFilter,
    ownedOnly,
    ownedIds,
    searchQuery,
    citiesById,
  ]);

  const selectedCharacter = useMemo(
    () => allCharacters.find((c) => c.id === selectedCharacterId) ?? null,
    [allCharacters, selectedCharacterId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    rarityFilter !== 'all' ||
    cityFilter !== 'all' ||
    relationFilter !== 'all' ||
    ownedOnly ||
    highlightedPathIds.length > 0;

  const resetAllFilters = () => {
    setSearchQuery('');
    setRarityFilter('all');
    setCityFilter('all');
    setRelationFilter('all');
    setOwnedOnly(false);
    setEgoMode('all');
    setHighlightedPathIds([]);
    setHighlightedEdgeIds([]);
  };

  const handleSelectCharacter = (id: string) => {
    setSelectedCharacterId(id);
    if (highlightedPathIds.length > 0 && !highlightedPathIds.includes(id)) {
      setHighlightedPathIds([]);
      setHighlightedEdgeIds([]);
    }
  };

  const handleHighlightPathOnGraph = (nodeIds: string[], edgeIds: string[]) => {
    resetAllFilters();
    setHighlightedPathIds(nodeIds);
    setHighlightedEdgeIds(edgeIds);
    setSelectedCharacterId(nodeIds[0] ?? null);
    setLayoutMode('network');
    setActiveView('graph');
  };

  const handleInspectCharacterOnGraph = (id: string) => {
    resetAllFilters();
    setSelectedCharacterId(id);
    setActiveView('graph');
  };

  const handleViewCityOnGraph = (cityId: CityId) => {
    resetAllFilters();
    setCityFilter(cityId);
    setLayoutMode('city');
    const firstInCity = allCharacters.find((c) => c.primaryCity === cityId);
    if (firstInCity) setSelectedCharacterId(firstInCity.id);
    setActiveView('graph');
  };

  const handleStartPathFrom = (id: string) => {
    setPathSourceId(id);
    if (pathTargetId === id) {
      const other = allCharacters.find((c) => c.id !== id);
      if (other) setPathTargetId(other.id);
    }
    setActiveView('path');
  };

  const handleImportFromWiki = (newChar: Character, newRels: Relationship[]) => {
    setCustomCharacters((prev) => [...prev, newChar]);
    if (newRels.length > 0) {
      setCustomRelationships((prev) => [...prev, ...newRels]);
    }
    setSelectedCharacterId(newChar.id);
  };

  const navItems = [
    { id: 'graph', label: 'Mạng lưới' },
    { id: 'cities', label: 'Địa lý & Thành' },
    { id: 'commerce', label: 'Thương Trạm' },
    { id: 'buildings', label: 'Kiến trúc' },
    { id: 'encyclopedia', label: 'Bách khoa' },
  ] as const;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EE] text-[#1E1C1A] transition-colors duration-200">
      {/* Strict 3-Zone Top Bar Contract (Max 5 Nav Links) */}
      <header className="sticky top-0 z-40 bg-[#F8F5EE]/95 backdrop-blur-xs border-b border-[#DCD4C6]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('graph')}
            className="font-editorial text-2xl font-bold tracking-tight text-[#1E1C1A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Giang Nam Đồ Lục
          </button>

          {/* Zone 2: 5 Single-Line Navigation Links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  activeView === item.id
                    ? 'text-[#1E1C1A] border-[#A83226]'
                    : 'text-[#57524B] border-transparent hover:text-[#1E1C1A] hover:border-[#C7BEB0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Theme Toggle + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              title={isDark ? 'Chuyển sang giao diện Sáng (Giấy Tuyên)' : 'Chuyển sang giao diện Tối (Mực Đêm)'}
              aria-label={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              className="p-2 rounded-md border border-[#DCD4C6] bg-[#FDFBF7] text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveView(activeView === 'path' ? 'graph' : 'path')}
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#A83226] text-white hover:bg-[#8C271D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeView === 'path' ? 'Xem sơ đồ mạng' : 'Tra kết nối A ↔ B'}
            </button>
          </div>
        </div>

        {/* Mobile Compact Nav Row */}
        <nav
          aria-label="Điều hướng di động"
          className="md:hidden flex items-center justify-around border-t border-[#EAE2D3] px-2 py-1.5 text-xs font-medium bg-[#F8F5EE] overflow-x-auto"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`px-2 py-1 rounded whitespace-nowrap cursor-pointer ${
                activeView === item.id
                  ? 'text-[#A83226] font-semibold'
                  : 'text-[#57524B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeView === 'graph' && (
          <div className="space-y-5">
            {/* Compact Archival Header + Search & Multi-Facet Filter Bar */}
            <section className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#7C756B]">
                    江南百景圖 · 265 nhân vật kèm ảnh chân dung, Chibi & trân bảo chuyên thuộc đồng bộ từ Biligame Wiki
                  </p>
                  <h1 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
                    Sơ đồ mạng lưới quan hệ cư dân Giang Nam
                  </h1>
                </div>

                {/* Unboxed quiet summary metrics */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57524B] tabular-nums">
                  <span>
                    Hiển thị <strong className="text-[#1E1C1A]">{filteredGraph.characters.length}</strong> /{' '}
                    {allCharacters.length} nhân vật
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#1E1C1A]">{filteredGraph.relationships.length}</strong> liên kết
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Đội hình của bạn: <strong className="text-[#266554]">{ownedIds.size}</strong>
                  </span>
                </div>
              </div>

              {/* Search + Interactive Filter Strip */}
              <div className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg p-3.5 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  {/* Search Input */}
                  <div className="md:col-span-4 relative">
                    <Search className="w-4 h-4 text-[#7C756B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm tên Việt, chữ Hán (文徵明), Pinyin, thành phố..."
                      className="w-full pl-9 pr-8 py-2 text-sm bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] placeholder:text-[#9B9284] focus:outline-none focus:border-[#A83226]"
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

                  {/* Rarity Segmented Filter */}
                  <div className="md:col-span-4 flex items-center gap-1 p-0.5 bg-[#EBE5D9] rounded-md overflow-x-auto">
                    {(['all', 'thien', 'hau', 'khanh', 'si'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setRarityFilter(tier)}
                        className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          rarityFilter === tier
                            ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                            : 'text-[#57524B] hover:text-[#1E1C1A]'
                        }`}
                      >
                        {tier === 'all' ? 'Mọi cấp' : RARITY_META[tier].fullLabel}
                      </button>
                    ))}
                  </div>

                  {/* City & Relation Selects */}
                  <div className="md:col-span-4 flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <select
                      aria-label="Lọc theo thành phố đề xuất"
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value as CityId | 'all')}
                      className="flex-1 min-w-[130px] px-2.5 py-2 text-xs bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] focus:outline-none focus:border-[#A83226]"
                    >
                      <option value="all">Tất cả 8 thành phố</option>
                      {CITIES.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.nameVi} ({city.nameZh})
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Lọc theo loại quan hệ"
                      value={relationFilter}
                      onChange={(e) =>
                        setRelationFilter(e.target.value as RelationType | 'all')
                      }
                      className="flex-1 min-w-[130px] px-2.5 py-2 text-xs bg-[#FAF7F0] border border-[#DCD4C6] rounded-md text-[#1E1C1A] focus:outline-none focus:border-[#A83226]"
                    >
                      <option value="all">Mọi loại quan hệ</option>
                      {(Object.keys(RELATION_META) as RelationType[]).map((relType) => (
                        <option key={relType} value={relType}>
                          {RELATION_META[relType].labelVi}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Secondary Quick Filter Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFEAE0] text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setOwnedOnly((v) => !v)}
                      className={`px-2.5 py-1 rounded border font-medium transition-colors cursor-pointer ${
                        ownedOnly
                          ? 'bg-[#266554] text-white border-[#266554]'
                          : 'bg-[#FAF7F0] text-[#57524B] border-[#DCD4C6] hover:text-[#1E1C1A]'
                      }`}
                    >
                      {ownedOnly ? 'Đang lọc: Nhân vật đã sở hữu' : 'Chỉ xem nhân vật đã sở hữu'}
                    </button>

                    {highlightedPathIds.length >= 2 && (
                      <span className="text-[#A83226] font-medium">
                        Đang chiếu lộ trình:{' '}
                        {highlightedPathIds
                          .map((id) => allCharacters.find((c) => c.id === id)?.nameVi)
                          .join(' → ')}
                      </span>
                    )}
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-[#A83226] hover:underline font-medium cursor-pointer"
                    >
                      Xóa toàn bộ bộ lọc
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Primary Workspace: 8-col Interactive Graph + 4-col Character Dossier */}
            <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
              <div className="xl:col-span-8 flex flex-col">
                <RelationshipGraph
                  characters={filteredGraph.characters}
                  relationships={filteredGraph.relationships}
                  cities={CITIES}
                  citiesById={citiesById}
                  selectedCharacterId={selectedCharacterId}
                  onSelectCharacter={handleSelectCharacter}
                  layoutMode={layoutMode}
                  onChangeLayoutMode={setLayoutMode}
                  highlightedPathIds={highlightedPathIds}
                  highlightedEdgeIds={highlightedEdgeIds}
                  ownedIds={ownedIds}
                  egoMode={egoMode}
                  onChangeEgoMode={setEgoMode}
                  isDark={isDark}
                />
              </div>

              <div className="xl:col-span-4 xl:max-h-[740px] flex flex-col">
                <CharacterDetailPanel
                  character={selectedCharacter}
                  allCharacters={allCharacters}
                  relationships={allRelationships}
                  citiesById={citiesById}
                  isOwned={selectedCharacter ? ownedIds.has(selectedCharacter.id) : false}
                  onToggleOwned={toggleOwned}
                  onSelectCharacter={handleSelectCharacter}
                  onStartPathFrom={handleStartPathFrom}
                />
              </div>
            </section>

            {/* Fast Scannable Directory Below Graph (with mini avatars) */}
            <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#DCD4C6] bg-[#F8F5EE] flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-xl font-semibold text-[#1E1C1A]">
                  Danh mục nhanh nhân vật đang hiển thị ({filteredGraph.characters.length})
                </h2>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[#7C756B]">
                    Nhấn vào nhân vật để xem chân dung, Chibi và mạng lưới quan hệ
                  </span>
                  {filteredGraph.characters.length > 36 && (
                    <button
                      type="button"
                      onClick={() => setShowAllDirectory((v) => !v)}
                      className="font-medium text-[#A83226] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {showAllDirectory
                        ? 'Thu gọn (36 nhân vật)'
                        : `Xem toàn bộ ${filteredGraph.characters.length} nhân vật`}
                    </button>
                  )}
                </div>
              </div>

              {filteredGraph.characters.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#7C756B]">
                  Không có nhân vật nào khớp điều kiện tìm kiếm.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 divide-x divide-y divide-[#EFEAE0]">
                  {(showAllDirectory
                    ? filteredGraph.characters
                    : filteredGraph.characters.slice(0, 36)
                  ).map((char) => {
                    const isSelected = selectedCharacterId === char.id;
                    const rMeta = RARITY_META[char.rarity];
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => handleSelectCharacter(char.id)}
                        className={`p-3 text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-[#F3EDE0]'
                            : 'bg-[#FDFBF7] hover:bg-[#FAF7F0]'
                        }`}
                      >
                        {char.avatarUrl ? (
                          <img
                            src={char.avatarUrl}
                            alt=""
                            loading="lazy"
                            className="w-8 h-8 rounded-full object-cover border border-[#DCD4C6] shrink-0"
                          />
                        ) : (
                          <span
                            className="w-8 h-8 rounded-full border border-[#DCD4C6] bg-[#FAF7F0] flex items-center justify-center font-cjk text-[11px] font-semibold shrink-0"
                            style={{ color: rMeta.color }}
                          >
                            {char.nameZh.slice(0, 1)}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-xs font-semibold text-[#1E1C1A] truncate">
                              {char.nameVi}
                            </span>
                            <span
                              className="font-cjk text-[11px] font-semibold shrink-0"
                              style={{ color: rMeta.color }}
                            >
                              {rMeta.labelZh}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#7C756B] truncate">
                            <span className="font-cjk">{char.nameZh}</span> ·{' '}
                            {citiesById[char.primaryCity]?.nameVi.replace(' Phủ', '')}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeView === 'path' && (
          <ConnectionFinderView
            characters={allCharacters}
            relationships={allRelationships}
            citiesById={citiesById}
            sourceId={pathSourceId}
            targetId={pathTargetId}
            onChangeSource={setPathSourceId}
            onChangeTarget={setPathTargetId}
            onHighlightPathOnGraph={handleHighlightPathOnGraph}
            onSelectCharacterOnGraph={handleInspectCharacterOnGraph}
          />
        )}

        {activeView === 'cities' && (
          <CityPlannerView
            cities={CITIES}
            characters={allCharacters}
            relationships={allRelationships}
            ownedIds={ownedIds}
            onToggleOwned={toggleOwned}
            onInspectCharacter={handleInspectCharacterOnGraph}
            onViewCityOnGraph={handleViewCityOnGraph}
          />
        )}

        {activeView === 'commerce' && (
          <CommerceCalculatorView
            characters={allCharacters}
            onInspectCharacter={handleInspectCharacterOnGraph}
          />
        )}

        {activeView === 'buildings' && (
          <BuildingsView
            buildings={WIKI_BUILDINGS}
            cities={CITIES}
            citiesById={citiesById}
          />
        )}

        {activeView === 'encyclopedia' && (
          <EncyclopediaView
            treasures={WIKI_TREASURES}
            items={WIKI_ITEMS}
            characters={allCharacters}
            cities={CITIES}
            citiesById={citiesById}
            onInspectCharacter={handleInspectCharacterOnGraph}
            onImportFromWiki={handleImportFromWiki}
          />
        )}
      </main>

      {/* Quiet Archival Footer */}
      <footer className="mt-10 border-t border-[#DCD4C6] bg-[#F3EEE4]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7C756B]">
          <p>
            Giang Nam Đồ Lục · Tài liệu tiếng Việt toàn diện cho 江南百景圖 (Giang Nam Bách Cảnh Đồ)
          </p>
          <a
            href="https://wiki.biligame.com/jiangnan/%E9%A6%96%E9%A1%B5"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#A83226] transition-colors"
          >
            Nguồn tham khảo mở: wiki.biligame.com/jiangnan
          </a>
        </div>
      </footer>
    </div>
  );
}
