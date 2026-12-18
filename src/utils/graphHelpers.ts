import type {
  Character,
  CityId,
  CityInfo,
  RarityTier,
  Relationship,
  RelationType,
  SpecialtyKey,
} from '../types';

export const RARITY_META: Record<
  RarityTier,
  {
    labelVi: string;
    labelZh: string;
    fullLabel: string;
    color: string;
    bgSoft: string;
    ring: string;
    order: number;
  }
> = {
  thien: {
    labelVi: 'Thiên',
    labelZh: '天',
    fullLabel: 'Thiên (天)',
    color: '#A66F15',
    bgSoft: '#F6EBD5',
    ring: '#C8922D',
    order: 0,
  },
  hau: {
    labelVi: 'Hầu',
    labelZh: '侯',
    fullLabel: 'Hầu (侯)',
    color: '#5A4486',
    bgSoft: '#ECE7F5',
    ring: '#7D66AB',
    order: 1,
  },
  khanh: {
    labelVi: 'Khanh',
    labelZh: '卿',
    fullLabel: 'Khanh (卿)',
    color: '#266554',
    bgSoft: '#E3F0EC',
    ring: '#3E8572',
    order: 2,
  },
  si: {
    labelVi: 'Sĩ',
    labelZh: '士',
    fullLabel: 'Sĩ (士)',
    color: '#4F5D66',
    bgSoft: '#E9ECEE',
    ring: '#76858F',
    order: 3,
  },
};

export const RELATION_META: Record<
  RelationType,
  {
    labelVi: string;
    color: string;
    strokeDash?: string;
  }
> = {
  couple: {
    labelVi: 'Phu thê · Tình duyên',
    color: '#A83226',
  },
  family: {
    labelVi: 'Thân tộc · Tỷ muội',
    color: '#B5651D',
  },
  mentor: {
    labelVi: 'Sư đồ · Truyền thừa',
    color: '#2B5B84',
  },
  friend: {
    labelVi: 'Tri kỷ · Hảo hữu',
    color: '#2E6F5E',
  },
  colleague: {
    labelVi: 'Đồng liêu · Cộng sự',
    color: '#635380',
  },
  rival: {
    labelVi: 'Túc địch · Đối lập',
    color: '#57524B',
    strokeDash: '5 4',
  },
};

export const STAT_LABELS: Record<SpecialtyKey, { vi: string; zh: string }> = {
  construction: { vi: 'Xây dựng', zh: '建造' },
  farming: { vi: 'Nông mục', zh: '农牧' },
  crafting: { vi: 'Chế tác', zh: '制作' },
  finance: { vi: 'Lý tài', zh: '理财' },
  adventure: { vi: 'Thám hiểm', zh: '探险' },
};

/**
 * Strip Vietnamese diacritics and lowercase for forgiving instant search
 * e.g. "van trung minh" matches "Văn Trưng Minh"
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesCharacterQuery(
  character: Character,
  query: string,
  citiesById: Record<string, CityInfo>
): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;

  const normQ = normalizeText(trimmed);
  const primaryCity = citiesById[character.primaryCity];
  const haystack = [
    character.nameVi,
    character.nameZh,
    character.pinyin,
    character.roleTitleVi,
    character.dynastyVi,
    character.talentNameVi,
    RARITY_META[character.rarity].labelVi,
    RARITY_META[character.rarity].labelZh,
    primaryCity ? primaryCity.nameVi : '',
    primaryCity ? primaryCity.nameZh : '',
  ]
    .join(' ')
    .toLowerCase();

  if (haystack.includes(trimmed.toLowerCase())) return true;
  return normalizeText(haystack).includes(normQ);
}

export interface ConnectionPathStep {
  fromId: string;
  toId: string;
  relationship: Relationship;
}

export interface ConnectionPathResult {
  nodeIds: string[];
  steps: ConnectionPathStep[];
}

/**
 * BFS shortest-path finder between Character A and Character B.
 * Returns up to `maxPaths` shortest or near-shortest simple paths.
 */
export function findConnectionPaths(
  startId: string,
  endId: string,
  relationships: Relationship[],
  maxPaths = 3
): ConnectionPathResult[] {
  if (!startId || !endId || startId === endId) return [];

  const adjacency = new Map<string, Array<{ nextId: string; rel: Relationship }>>();
  for (const rel of relationships) {
    if (!adjacency.has(rel.source)) adjacency.set(rel.source, []);
    if (!adjacency.has(rel.target)) adjacency.set(rel.target, []);
    adjacency.get(rel.source)!.push({ nextId: rel.target, rel });
    adjacency.get(rel.target)!.push({ nextId: rel.source, rel });
  }

  const results: ConnectionPathResult[] = [];
  const queue: Array<{ nodeIds: string[]; steps: ConnectionPathStep[] }> = [
    { nodeIds: [startId], steps: [] },
  ];

  let shortestLength: number | null = null;
  let iterations = 0;

  while (queue.length > 0 && results.length < maxPaths && iterations < 4000) {
    iterations++;
    const current = queue.shift()!;
    const lastId = current.nodeIds[current.nodeIds.length - 1];

    if (shortestLength !== null && current.steps.length > shortestLength + 1) {
      break;
    }

    if (lastId === endId) {
      if (shortestLength === null) {
        shortestLength = current.steps.length;
      }
      results.push(current);
      continue;
    }

    if (current.steps.length >= 6) continue;

    const neighbors = adjacency.get(lastId) ?? [];
    for (const { nextId, rel } of neighbors) {
      if (current.nodeIds.includes(nextId)) continue;
      queue.push({
        nodeIds: [...current.nodeIds, nextId],
        steps: [
          ...current.steps,
          { fromId: lastId, toId: nextId, relationship: rel },
        ],
      });
    }
  }

  return results;
}

export function getCharacterRelations(
  characterId: string,
  relationships: Relationship[]
): Array<{ peerId: string; relationship: Relationship }> {
  const list: Array<{ peerId: string; relationship: Relationship }> = [];
  for (const rel of relationships) {
    if (rel.source === characterId) {
      list.push({ peerId: rel.target, relationship: rel });
    } else if (rel.target === characterId) {
      list.push({ peerId: rel.source, relationship: rel });
    }
  }
  return list;
}

export function buildBiligameWikiUrl(nameZh: string): string {
  return `https://wiki.biligame.com/jiangnan/${encodeURIComponent(nameZh)}`;
}

export function getCityRecommendationForPair(
  a: Character,
  b: Character,
  citiesById: Record<CityId, CityInfo>
): { sharedCities: CityInfo[]; recommendationVi: string } {
  const aCities: CityId[] = [a.primaryCity, ...a.secondaryCities];
  const bCities: CityId[] = [b.primaryCity, ...b.secondaryCities];
  const sharedIds = aCities.filter((c) => bCities.includes(c));
  const sharedCities = sharedIds.map((id) => citiesById[id]).filter(Boolean);

  if (a.primaryCity === b.primaryCity) {
    const city = citiesById[a.primaryCity];
    return {
      sharedCities,
      recommendationVi: `Cùng đề xuất đóng quân tại ${city.nameVi} (${city.nameZh}) — tối ưu cả công năng thành phố lẫn tương tác cốt truyện.`,
    };
  }

  if (sharedCities.length > 0) {
    const best = sharedCities[0];
    return {
      sharedCities,
      recommendationVi: `Có thể bố trí chung tại ${best.nameVi} (${best.nameZh}), hoặc tách theo sở trường chính: ${a.nameVi} ở ${citiesById[a.primaryCity].nameVi} và ${b.nameVi} ở ${citiesById[b.primaryCity].nameVi}.`,
    };
  }

  return {
    sharedCities: [],
    recommendationVi: `Nên đặt riêng theo thế mạnh kinh tế: ${a.nameVi} tại ${citiesById[a.primaryCity].nameVi} (${STAT_LABELS[a.primaryStat].vi}) và ${b.nameVi} tại ${citiesById[b.primaryCity].nameVi} (${STAT_LABELS[b.primaryStat].vi}).`,
  };
}
