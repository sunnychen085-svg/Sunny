export type RarityTier = 'thien' | 'hau' | 'khanh' | 'si';

export type CityId =
  | 'yingtian'
  | 'suzhou'
  | 'hangzhou'
  | 'songjiang'
  | 'huizhou'
  | 'yangzhou'
  | 'shaoxing'
  | 'ningbo';

export type RelationType =
  | 'couple'
  | 'family'
  | 'mentor'
  | 'friend'
  | 'colleague'
  | 'rival';

export type SpecialtyKey =
  | 'construction'
  | 'farming'
  | 'crafting'
  | 'finance'
  | 'adventure';

export type BuildingKind =
  | 'production'
  | 'commercial'
  | 'residential'
  | 'entertainment'
  | 'special';

export interface CharacterStats {
  construction: number; // Xây dựng (建造)
  farming: number;      // Nông mục (农牧)
  crafting: number;     // Chế tác (制作)
  finance: number;      // Lý tài (理财)
  adventure: number;    // Thám hiểm (探险)
}

export interface CharacterGrades {
  construction?: string;
  farming?: string;
  crafting?: string;
  finance?: string;
  adventure?: string;
}

export interface CharacterAnecdote {
  titleZh: string;
  contentZh: string;
}

export interface WikiTreasure {
  id: string;
  nameZh: string;
  nameVi: string;
  rarity: RarityTier;
  ownerZh: string;
  ownerId?: string;
  ownerNameVi?: string;
  stats50: Partial<CharacterStats>;
  talentNameZh: string;
  talentNameVi?: string;
  talent40Zh: string;
  talent40Vi: string;
  exclusiveTalent40Zh: string;
  exclusiveTalent40Vi: string;
  descZh: string;
  descVi?: string;
}

export interface TreasureRecommendation {
  nameVi: string;
  nameZh: string;
  rarity: RarityTier;
  isExclusive: boolean;
  primaryBonusVi: string;
  effectVi: string;
  reasonVi: string;
}

export interface WikiItem {
  id: string;
  nameZh: string;
  nameVi: string;
  kind: 'product' | 'exploration';
  categoryZh: string;
  categoryVi: string;
  rarity: RarityTier;
  obtainZh: string;
  obtainVi: string;
  whatIsItVi: string;
  producedAtVi: string;
  producedCities: CityId[];
  descZh: string;
  descVi: string;
}

export interface WikiBuilding {
  id: string;
  nameZh: string;
  nameVi: string;
  kind: BuildingKind;
  rarity: RarityTier;
  size: string;
  prosperity?: number;
  environment?: number;
  productZh: string;
  productVi: string;
  usageVi: string;
  descZh: string;
  descVi: string;
  cities: CityId[]; // empty = khu vực đặc biệt / sự kiện
  imageUrl?: string;
}

export interface Character {
  id: string;
  nameVi: string;
  nameZh: string;
  pinyin: string;
  rarity: RarityTier;
  dynastyVi: string;
  roleTitleVi: string;
  primaryCity: CityId;
  secondaryCities: CityId[];
  cityReasonVi: string;
  talentNameVi: string;
  talentDescVi: string;
  talentDescZh?: string;
  talentTiersVi?: Record<string, string>;
  treasureVi: string;
  exclusiveTreasure?: WikiTreasure;
  recommendedTreasures?: TreasureRecommendation[];
  portraitUrl?: string;
  chibiUrl?: string;
  avatarUrl?: string;
  primaryStat: SpecialtyKey;
  stats: CharacterStats;
  initialStats?: Partial<CharacterStats>;
  grades?: CharacterGrades;
  bioVi: string;
  appearanceZh?: string;
  appearanceVi?: string;
  entrancePoemZh?: string;
  entrancePoemVi?: string;
  booksZh?: string;
  booksVi?: string;
  storyZh?: string;
  anecdotes?: CharacterAnecdote[];
  quotesZh?: string[];
  quotesVi?: string[];
  quoteZh?: string;
  source?: 'curated' | 'wiki';
}

export interface Relationship {
  id: string;
  source: string; // character id
  target: string; // character id
  type: RelationType;
  labelVi: string;
  sameCityBonus: boolean;
  noteVi: string;
  quoteZh?: string;
  quoteVi?: string;
  quoteReverseZh?: string;
  quoteReverseVi?: string;
}

export interface CityInfo {
  id: CityId;
  nameVi: string;
  nameZh: string;
  taglineVi: string;
  specialtyVi: string;
  keyIndustries: string[];
  recommendedStats: SpecialtyKey[];
  strategyVi: string;
  imageUrl?: string;
  anchorX: number; // normalized 0..1 for city cluster layout
  anchorY: number;
}

export interface ExpeditionChapter {
  titleVi: string;
  titleZh: string;
  protagonistsVi: string;
  summaryVi: string;
  keyItemsVi: string[];
}

export interface CityGeographyLore {
  cityId: CityId;
  eraTitleVi: string;
  geographyVi: string;
  historyVi: string;
  unlockRequirementVi: string;
  signatureMechanicVi: string;
  landmarksVi: string[];
  expeditions: ExpeditionChapter[];
}

export interface CommerceTradeRoute {
  id: string;
  stationId: string;
  stationNameVi: string;
  hours: number;
  workers: number;
  capitalCoins: number;
  materialName: string;
  materialQty: number;
  requirementLabel: string;
  grossProfit: number;
  netCostExcluded: number | null;
  profitPerHourWorker: number | null;
  supplyCity: string;
  depletionRate: number | null;
}

export interface CommerceShopRow {
  id: string;
  stationId: string;
  stationNameVi: string;
  shopNameVi: string;
  hours: number;
  workers: number;
  capitalCoins: number;
  maxTradeLabel: string;
  grossProfit: number;
  netProfit: number;
  profitPerHourWorker: number;
  timeFactorT: number;
  costFactorC: number;
  depletionRate: number;
}

export interface CommerceStationInfo {
  id: string;
  nameVi: string;
  subtitleVi: string;
  compositionLines: string[];
  unlockTipVi: string;
  bestUseVi: string;
}

export interface WikiSearchResult {
  title: string;
  snippet: string;
  url: string;
}

export interface WikiParsedRelation {
  targetNameZh: string;
  quoteZh: string;
}

export interface WikiCharacterDetail {
  title: string;
  url: string;
  rarity?: RarityTier;
  extract: string;
  talent?: string;
  treasure?: string;
  stats?: Partial<CharacterStats>;
  relations: WikiParsedRelation[];
  fetchedAt: string;
}

export type CityStage = 'early' | 'mid' | 'late';

export interface AiCityPriority {
  step: string;
  title: string;
  action: string;
  impact: string;
}

export interface AiRosterAssignment {
  characterName: string;
  role: string;
  buildingOrTask: string;
  reason: string;
}

export interface AiCityAdvice {
  headline: string;
  overview: string;
  priorities: AiCityPriority[];
  rosterAllocation: AiRosterAssignment[];
  synergyTips: string[];
  pitfalls: string[];
}
