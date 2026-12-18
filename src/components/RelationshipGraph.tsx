import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type { Character, CityId, CityInfo, Relationship } from '../types';
import { RARITY_META, RELATION_META } from '../utils/graphHelpers';

export type GraphLayoutMode = 'network' | 'city' | 'rarity';
export type EgoDepthMode = 'all' | '1hop' | '2hop';
export type SpacingPreset = 'normal' | 'wide' | 'extra';

const SPACING_MULT: Record<SpacingPreset, number> = {
  normal: 1.0,
  wide: 1.38,
  extra: 1.78,
};

interface RelationshipGraphProps {
  characters: Character[];
  relationships: Relationship[];
  cities: CityInfo[];
  citiesById: Record<CityId, CityInfo>;
  selectedCharacterId: string | null;
  onSelectCharacter: (id: string) => void;
  layoutMode: GraphLayoutMode;
  onChangeLayoutMode: (mode: GraphLayoutMode) => void;
  highlightedPathIds: string[];
  highlightedEdgeIds: string[];
  ownedIds: Set<string>;
  egoMode: EgoDepthMode;
  onChangeEgoMode: (mode: EgoDepthMode) => void;
  isDark?: boolean;
}

interface NodePos {
  x: number;
  y: number;
}

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Airy, spacious deterministic constellation layout built so 265+ characters
 * and 315+ edges breathe cleanly without visual crowding or overlapping labels.
 */
function computeLayout(
  characters: Character[],
  relationships: Relationship[],
  citiesById: Record<CityId, CityInfo>,
  mode: GraphLayoutMode,
  canvasW: number,
  canvasH: number,
  spacingFactor: number
): Record<string, NodePos> {
  const positions: Record<string, NodePos> = {};
  if (characters.length === 0) return positions;

  if (mode === 'city') {
    const byCity: Record<string, Character[]> = {};
    for (const c of characters) {
      if (!byCity[c.primaryCity]) byCity[c.primaryCity] = [];
      byCity[c.primaryCity].push(c);
    }

    for (const [cityId, list] of Object.entries(byCity)) {
      const city = citiesById[cityId as CityId];
      const cx = (city?.anchorX ?? 0.5) * canvasW;
      const cy = (city?.anchorY ?? 0.5) * canvasH;

      const sorted = [...list].sort(
        (a, b) => RARITY_META[a.rarity].order - RARITY_META[b.rarity].order
      );

      let idx = 0;
      let ring = 0;
      while (idx < sorted.length) {
        if (ring === 0 && sorted.length === 1) {
          positions[sorted[0].id] = { x: cx, y: cy };
          break;
        }
        const radius = (ring === 0 ? 52 : 52 + ring * 56) * spacingFactor;
        const slotSize = 58 * spacingFactor;
        const capacity = Math.max(5, Math.floor((2 * Math.PI * radius) / slotSize));
        const countInRing = Math.min(capacity, sorted.length - idx);
        for (let k = 0; k < countInRing; k++) {
          const angle = (k / countInRing) * Math.PI * 2 - Math.PI / 2 + ring * 0.44;
          positions[sorted[idx].id] = {
            x: cx + Math.cos(angle) * radius,
            y: cy + Math.sin(angle) * radius,
          };
          idx++;
        }
        ring++;
      }
    }
    return positions;
  }

  if (mode === 'rarity') {
    const cx = canvasW / 2;
    const cy = canvasH / 2;
    const tierConfigs: Array<{ rarity: Character['rarity']; baseR: number; stepR: number }> = [
      { rarity: 'thien', baseR: 160 * spacingFactor, stepR: 78 * spacingFactor },
      { rarity: 'hau', baseR: 540 * spacingFactor, stepR: 82 * spacingFactor },
      { rarity: 'khanh', baseR: 780 * spacingFactor, stepR: 76 * spacingFactor },
      { rarity: 'si', baseR: 920 * spacingFactor, stepR: 72 * spacingFactor },
    ];

    const aspect = canvasH / canvasW;

    for (const cfg of tierConfigs) {
      const list = characters.filter((c) => c.rarity === cfg.rarity);
      let idx = 0;
      let ring = 0;
      while (idx < list.length) {
        const rx = cfg.baseR + ring * cfg.stepR;
        const ry = rx * Math.max(0.68, aspect * 0.94);
        const circumference =
          Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
        const capacity = Math.max(8, Math.floor(circumference / (62 * spacingFactor)));
        const count = Math.min(capacity, list.length - idx);
        for (let k = 0; k < count; k++) {
          const angle = (k / count) * Math.PI * 2 - Math.PI / 2 + ring * 0.25;
          positions[list[idx].id] = {
            x: cx + Math.cos(angle) * rx,
            y: cy + Math.sin(angle) * ry,
          };
          idx++;
        }
        ring++;
      }
    }
    return positions;
  }

  // Default 'network' mode:
  // Connected-component constellation packing with generous inter-node and inter-cluster whitespace
  const charSet = new Set(characters.map((c) => c.id));
  const adj = new Map<string, string[]>();
  for (const c of characters) adj.set(c.id, []);
  const activeEdges = relationships.filter(
    (r) => charSet.has(r.source) && charSet.has(r.target)
  );
  for (const r of activeEdges) {
    adj.get(r.source)!.push(r.target);
    adj.get(r.target)!.push(r.source);
  }

  const visited = new Set<string>();
  const components: string[][] = [];
  for (const c of characters) {
    if (visited.has(c.id)) continue;
    const comp: string[] = [];
    const queue = [c.id];
    visited.add(c.id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      comp.push(curr);
      for (const next of adj.get(curr) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    components.push(comp);
  }

  components.sort((a, b) => b.length - a.length);

  // Small focused subgraph (<= 48 nodes): super spacious force-directed spread
  if (characters.length <= 48) {
    const cx = canvasW / 2;
    const cy = canvasH / 2;
    const idealEdge = 165 * spacingFactor;
    const repulseK = 14500 * spacingFactor * spacingFactor;
    const nodes = characters.map((c, i) => {
      const a = (i / Math.max(1, characters.length)) * Math.PI * 2;
      const r = (130 + seededHash(c.id) * 230) * spacingFactor;
      return { id: c.id, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: 0, vy: 0 };
    });
    const map = new Map(nodes.map((n) => [n.id, n]));
    for (let step = 0; step < 120; step++) {
      const cooling = 1 - step / 120;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x || 0.5;
          const dy = a.y - b.y || 0.5;
          const dSq = dx * dx + dy * dy + 1;
          const d = Math.sqrt(dSq);
          const f = repulseK / dSq;
          a.vx += (dx / d) * f;
          a.vy += (dy / d) * f;
          b.vx -= (dx / d) * f;
          b.vy -= (dy / d) * f;
        }
      }
      for (const e of activeEdges) {
        const a = map.get(e.source)!;
        const b = map.get(e.target)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - idealEdge) * 0.048;
        a.vx += (dx / d) * f;
        a.vy += (dy / d) * f;
        b.vx -= (dx / d) * f;
        b.vy -= (dy / d) * f;
      }
      for (const n of nodes) {
        n.vx += (cx - n.x) * 0.006;
        n.vy += (cy - n.y) * 0.006;
        const speed = Math.sqrt(n.vx * n.vx + n.vy * n.vy) || 1;
        const stepMax = 16 * cooling + 1;
        const s = Math.min(speed, stepMax);
        n.x = Math.max(95, Math.min(canvasW - 95, n.x + (n.vx / speed) * s));
        n.y = Math.max(95, Math.min(canvasH - 95, n.y + (n.vy / speed) * s));
        n.vx *= 0.65;
        n.vy *= 0.65;
      }
    }
    for (const n of nodes) positions[n.id] = { x: n.x, y: n.y };
    return positions;
  }

  // Full-scale spacious constellation packing for 265+ characters
  const compMeta = components.map((ids) => {
    const r =
      ids.length === 1
        ? 44 * spacingFactor
        : Math.max(82, Math.sqrt(ids.length) * 58) * spacingFactor;
    return { ids, r };
  });

  const compCenters: Array<{ x: number; y: number; r: number }> = [];
  const centerX = canvasW / 2;
  const centerY = canvasH / 2;

  for (let i = 0; i < compMeta.length; i++) {
    const radius = compMeta[i].r;
    if (i === 0) {
      compCenters.push({ x: centerX, y: centerY, r: radius });
      continue;
    }

    let placed = { x: centerX, y: centerY };
    for (let step = 1; step < 1200; step++) {
      const angle = step * 2.399963229728653;
      const dist = Math.sqrt(step) * 48 * spacingFactor;
      const candX = centerX + Math.cos(angle) * dist * 1.28;
      const candY = centerY + Math.sin(angle) * dist * 0.92;

      let overlaps = false;
      for (const prev of compCenters) {
        const dx = candX - prev.x;
        const dy = candY - prev.y;
        const minSep = radius + prev.r + 54 * spacingFactor;
        if (dx * dx + dy * dy < minSep * minSep) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        placed = { x: candX, y: candY };
        break;
      }
    }
    compCenters.push({ x: placed.x, y: placed.y, r: radius });
  }

  for (let cIdx = 0; cIdx < compMeta.length; cIdx++) {
    const ids = compMeta[cIdx].ids;
    const center = compCenters[cIdx];

    if (ids.length === 1) {
      positions[ids[0]] = { x: center.x, y: center.y };
      continue;
    }

    const sortedIds = [...ids].sort(
      (a, b) => (adj.get(b)?.length ?? 0) - (adj.get(a)?.length ?? 0)
    );

    const localNodes = sortedIds.map((id, i) => {
      if (i === 0 && ids.length <= 8) {
        return { id, x: center.x, y: center.y, vx: 0, vy: 0 };
      }
      const a = (i / sortedIds.length) * Math.PI * 2 + seededHash(id) * 0.5;
      const r = Math.min(center.r * 0.85, (48 + Math.sqrt(i) * 42) * spacingFactor);
      return {
        id,
        x: center.x + Math.cos(a) * r,
        y: center.y + Math.sin(a) * r,
        vx: 0,
        vy: 0,
      };
    });

    const localMap = new Map(localNodes.map((n) => [n.id, n]));
    const compSet = new Set(ids);
    const compEdges = activeEdges.filter(
      (e) => compSet.has(e.source) && compSet.has(e.target)
    );

    const iters = ids.length > 35 ? 72 : 56;
    const localRepulse = 6800 * spacingFactor * spacingFactor;
    const ideal = (ids.length > 25 ? 115 : 128) * spacingFactor;

    for (let step = 0; step < iters; step++) {
      const cooling = 1 - step / iters;
      for (let i = 0; i < localNodes.length; i++) {
        for (let j = i + 1; j < localNodes.length; j++) {
          const a = localNodes[i];
          const b = localNodes[j];
          const dx = a.x - b.x || 0.4;
          const dy = a.y - b.y || 0.4;
          const dSq = dx * dx + dy * dy + 1;
          const d = Math.sqrt(dSq);
          const f = localRepulse / dSq;
          a.vx += (dx / d) * f;
          a.vy += (dy / d) * f;
          b.vx -= (dx / d) * f;
          b.vy -= (dy / d) * f;
        }
      }
      for (const e of compEdges) {
        const a = localMap.get(e.source)!;
        const b = localMap.get(e.target)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - ideal) * 0.052;
        a.vx += (dx / d) * f;
        a.vy += (dy / d) * f;
        b.vx -= (dx / d) * f;
        b.vy -= (dy / d) * f;
      }
      for (const n of localNodes) {
        n.vx += (center.x - n.x) * 0.01;
        n.vy += (center.y - n.y) * 0.01;
        const speed = Math.sqrt(n.vx * n.vx + n.vy * n.vy) || 1;
        const maxS = 14 * cooling + 1;
        const s = Math.min(speed, maxS);
        n.x += (n.vx / speed) * s;
        n.y += (n.vy / speed) * s;
        n.vx *= 0.6;
        n.vy *= 0.6;
      }
    }

    for (const n of localNodes) {
      positions[n.id] = { x: n.x, y: n.y };
    }
  }

  // Fit smoothly inside our spacious virtual canvas with clean margins
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const p of Object.values(positions)) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const pad = 110;
  const scale = Math.min((canvasW - pad * 2) / spanX, (canvasH - pad * 2) / spanY);
  const offsetX = (canvasW - spanX * scale) / 2 - minX * scale;
  const offsetY = (canvasH - spanY * scale) / 2 - minY * scale;

  for (const id of Object.keys(positions)) {
    positions[id] = {
      x: positions[id].x * scale + offsetX,
      y: positions[id].y * scale + offsetY,
    };
  }

  return positions;
}

export const RelationshipGraph: React.FC<RelationshipGraphProps> = ({
  characters,
  relationships,
  cities,
  citiesById,
  selectedCharacterId,
  onSelectCharacter,
  layoutMode,
  onChangeLayoutMode,
  highlightedPathIds,
  highlightedEdgeIds,
  ownedIds,
  egoMode,
  onChangeEgoMode,
  isDark = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [spacingPreset, setSpacingPreset] = useState<SpacingPreset>('wide');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [manualOverrides, setManualOverrides] = useState<Record<string, NodePos>>({});
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const visibleData = useMemo(() => {
    if (egoMode === 'all' || !selectedCharacterId) {
      return { chars: characters, rels: relationships };
    }
    const hop1 = new Set<string>([selectedCharacterId]);
    for (const rel of relationships) {
      if (rel.source === selectedCharacterId) hop1.add(rel.target);
      if (rel.target === selectedCharacterId) hop1.add(rel.source);
    }
    const allowed = new Set<string>(hop1);
    if (egoMode === '2hop') {
      for (const rel of relationships) {
        if (hop1.has(rel.source)) allowed.add(rel.target);
        if (hop1.has(rel.target)) allowed.add(rel.source);
      }
    }
    const chars = characters.filter((c) => allowed.has(c.id));
    const rels = relationships.filter(
      (r) => allowed.has(r.source) && allowed.has(r.target)
    );
    return { chars, rels };
  }, [characters, relationships, egoMode, selectedCharacterId]);

  const spacingFactor = SPACING_MULT[spacingPreset];
  const isDense = visibleData.chars.length > 75;
  const canvasW = isDense
    ? Math.round(2400 * spacingFactor)
    : Math.round(1360 * spacingFactor);
  const canvasH = isDense
    ? Math.round(1620 * spacingFactor)
    : Math.round(900 * spacingFactor);

  const basePositions = useMemo(
    () =>
      computeLayout(
        visibleData.chars,
        visibleData.rels,
        citiesById,
        layoutMode,
        canvasW,
        canvasH,
        spacingFactor
      ),
    [visibleData.chars, visibleData.rels, citiesById, layoutMode, canvasW, canvasH, spacingFactor]
  );

  useEffect(() => {
    setManualOverrides({});
  }, [layoutMode, egoMode, spacingPreset, characters.length]);

  const positions = useMemo(() => {
    const merged: Record<string, NodePos> = { ...basePositions };
    for (const [id, pos] of Object.entries(manualOverrides)) {
      if (merged[id]) merged[id] = pos;
    }
    return merged;
  }, [basePositions, manualOverrides]);

  const degreeMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of visibleData.rels) {
      counts[r.source] = (counts[r.source] ?? 0) + 1;
      counts[r.target] = (counts[r.target] ?? 0) + 1;
    }
    return counts;
  }, [visibleData.rels]);

  const activeFocusId = hoveredNodeId ?? selectedCharacterId;

  const connectedSet = useMemo(() => {
    if (!activeFocusId) return null;
    const set = new Set<string>([activeFocusId]);
    for (const r of visibleData.rels) {
      if (r.source === activeFocusId) set.add(r.target);
      if (r.target === activeFocusId) set.add(r.source);
    }
    return set;
  }, [activeFocusId, visibleData.rels]);

  const pathNodeSet = useMemo(() => new Set(highlightedPathIds), [highlightedPathIds]);
  const pathEdgeSet = useMemo(() => new Set(highlightedEdgeIds), [highlightedEdgeIds]);
  const hasActivePath = highlightedPathIds.length >= 2;

  const charMap = useMemo(
    () => new Map(visibleData.chars.map((c) => [c.id, c])),
    [visibleData.chars]
  );

  const clientToSvgCoords = (clientX: number, clientY: number): NodePos => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const viewX = ((clientX - rect.left) / rect.width) * canvasW;
    const viewY = ((clientY - rect.top) / rect.height) * canvasH;
    return {
      x: (viewX - pan.x) / zoom,
      y: (viewY - pan.y) / zoom,
    };
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    setZoom((prev) => Math.max(0.4, Math.min(4.5, prev * factor)));
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-node-id]')) return;
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggedNodeId) {
      const pt = clientToSvgCoords(e.clientX, e.clientY);
      setManualOverrides((prev) => ({
        ...prev,
        [draggedNodeId]: {
          x: Math.max(40, Math.min(canvasW - 40, pt.x)),
          y: Math.max(40, Math.min(canvasH - 40, pt.y)),
        },
      }));
      return;
    }

    if (isPanning && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const dx = ((e.clientX - panStartRef.current.x) / rect.width) * canvasW;
      const dy = ((e.clientY - panStartRef.current.y) / rect.height) * canvasH;
      setPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
    }
  };

  const handleSvgPointerUp = () => {
    setIsPanning(false);
    setDraggedNodeId(null);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setManualOverrides({});
  };

  const centerOnSelected = () => {
    if (!selectedCharacterId || !positions[selectedCharacterId]) return;
    const p = positions[selectedCharacterId];
    const targetZoom = isDense ? 2.4 : 1.45;
    setZoom(targetZoom);
    setPan({
      x: canvasW / 2 - p.x * targetZoom,
      y: canvasH / 2 - p.y * targetZoom,
    });
  };

  const hoveredEdge = useMemo(
    () => visibleData.rels.find((r) => r.id === hoveredEdgeId) ?? null,
    [hoveredEdgeId, visibleData.rels]
  );

  const hoveredNode = hoveredNodeId ? charMap.get(hoveredNodeId) ?? null : null;

  // Theme-aware SVG tokens (Light "Giấy Tuyên" vs Dark "Mực Đêm Giang Nam")
  const svgPalette = isDark
    ? {
        bgCanvas: '#191613',
        gridStroke: '#2B2620',
        cityCircleFill: '#24201B',
        cityCircleStroke: '#4A4239',
        cityTitleFill: '#D8CFC2',
        ringStroke: '#3D362E',
        nodeFill: '#26221D',
        nodeSelectedFill: '#332A23',
        textPrimary: '#F2ECE1',
        textSecondary: '#D8CFC2',
        textHalo: '#191613',
        badgeFill: '#24201B',
        badgeStroke: '#4A4239',
      }
    : {
        bgCanvas: '#FAF7F0',
        gridStroke: '#E6DFD1',
        cityCircleFill: '#F3EDE0',
        cityCircleStroke: '#CFC5B4',
        cityTitleFill: '#3D3934',
        ringStroke: '#D5CCBC',
        nodeFill: '#FDFBF7',
        nodeSelectedFill: '#F8EFE6',
        textPrimary: '#1E1C1A',
        textSecondary: '#3D3934',
        textHalo: '#FAF7F0',
        badgeFill: '#FDFBF7',
        badgeStroke: '#DCD4C6',
      };

  return (
    <div className="relative flex flex-col h-full bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
      {/* Compact Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#DCD4C6] bg-[#F8F5EE]">
        {/* Layout Mode Segmented Control */}
        <div
          className="inline-flex items-center p-0.5 bg-[#EBE5D9] rounded-md"
          role="tablist"
          aria-label="Chế độ bố cục sơ đồ"
        >
          {(
            [
              { id: 'network', label: 'Mạng lưới quan hệ' },
              { id: 'city', label: '8 Thành phố' },
              { id: 'rarity', label: '4 Cấp độ' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={layoutMode === mode.id}
              onClick={() => {
                onChangeLayoutMode(mode.id);
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layoutMode === mode.id
                  ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                  : 'text-[#57524B] hover:text-[#1E1C1A]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Spacing, Ego-Network Depth & Zoom Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Airy Spacing Control */}
          <div
            className="inline-flex items-center p-0.5 bg-[#EBE5D9] rounded-md"
            role="group"
            aria-label="Độ giãn khoảng cách giữa các nhân vật"
          >
            {(
              [
                { id: 'normal', label: 'Vừa' },
                { id: 'wide', label: 'Giãn rộng' },
                { id: 'extra', label: 'Rất thoáng' },
              ] as const
            ).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setSpacingPreset(sp.id);
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  spacingPreset === sp.id
                    ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                    : 'text-[#57524B] hover:text-[#1E1C1A]'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          {selectedCharacterId && (
            <div
              className="inline-flex items-center p-0.5 bg-[#EBE5D9] rounded-md"
              role="group"
              aria-label="Phạm vi hiển thị quanh nhân vật đang chọn"
            >
              {(
                [
                  { id: 'all', label: 'Toàn đồ' },
                  { id: '1hop', label: '1 bậc' },
                  { id: '2hop', label: '2 bậc' },
                ] as const
              ).map((depth) => (
                <button
                  key={depth.id}
                  type="button"
                  onClick={() => {
                    onChangeEgoMode(depth.id);
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    egoMode === depth.id
                      ? 'bg-[#A83226] text-white'
                      : 'text-[#57524B] hover:text-[#1E1C1A]'
                  }`}
                >
                  {depth.label}
                </button>
              ))}
            </div>
          )}

          {selectedCharacterId && (
            <button
              type="button"
              onClick={centerOnSelected}
              title="Phóng tới nhân vật đang chọn"
              className="p-1.5 rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          )}
          <div className="inline-flex items-center border border-[#DCD4C6] rounded bg-[#FDFBF7] divide-x divide-[#DCD4C6]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, z * 0.84))}
              title="Thu nhỏ"
              className="p-1.5 text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums text-[#57524B]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(4.5, z * 1.18))}
              title="Phóng to"
              className="p-1.5 text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={resetView}
            title="Đặt lại khung nhìn"
            className="p-1.5 rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Interactive SVG Canvas */}
      <div
        className="relative flex-1 min-h-[560px] lg:min-h-[660px] select-none overflow-hidden"
        style={{ backgroundColor: svgPalette.bgCanvas }}
      >
        {visibleData.chars.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
            <p className="font-editorial text-2xl text-[#1E1C1A]">
              Không tìm thấy nhân vật phù hợp bộ lọc
            </p>
            <p className="mt-2 text-sm text-[#57524B] max-w-md">
              Thử xóa bớt bộ lọc cấp độ, thành phố hoặc loại quan hệ để xem lại toàn bộ 265 nhân vật Giang Nam.
            </p>
          </div>
        ) : (
          <svg
            ref={svgRef}
            viewBox={`0 0 ${canvasW} ${canvasH}`}
            className={`w-full h-full ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
            onWheel={handleWheel}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            role="img"
            aria-label="Sơ đồ mạng lưới quan hệ nhân vật Giang Nam Bách Cảnh Đồ"
          >
            <defs>
              <pattern
                id="xuan-grid"
                width="72"
                height="72"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 72 0 L 0 0 0 72"
                  fill="none"
                  stroke={svgPalette.gridStroke}
                  strokeWidth="0.75"
                />
              </pattern>
              <clipPath id="node-avatar-clip" clipPathUnits="objectBoundingBox">
                <circle cx="0.5" cy="0.5" r="0.48" />
              </clipPath>
            </defs>

            <rect width={canvasW} height={canvasH} fill="url(#xuan-grid)" />

            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Background Guides for City Cluster Mode */}
              {layoutMode === 'city' &&
                cities.map((city) => {
                  const count = visibleData.chars.filter((c) => c.primaryCity === city.id).length;
                  if (count === 0) return null;
                  const cx = city.anchorX * canvasW;
                  const cy = city.anchorY * canvasH;
                  const r =
                    Math.min(340, Math.max(96, 66 + Math.sqrt(count) * 38)) * spacingFactor;
                  return (
                    <g key={city.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill={svgPalette.cityCircleFill}
                        fillOpacity="0.55"
                        stroke={svgPalette.cityCircleStroke}
                        strokeWidth="1.4"
                        strokeDasharray="6 5"
                      />
                      <text
                        x={cx}
                        y={cy - r - 16}
                        textAnchor="middle"
                        fill={svgPalette.cityTitleFill}
                        className="font-semibold"
                        style={{ fontSize: isDense ? '22px' : '15px' }}
                      >
                        {city.nameVi} · {city.nameZh} ({count})
                      </text>
                    </g>
                  );
                })}

              {/* Background Concentric Rings for Rarity Tier Mode */}
              {layoutMode === 'rarity' && (
                <g>
                  {[
                    {
                      rx: 460 * spacingFactor,
                      ry: 320 * spacingFactor,
                      label: 'Thiên (天)',
                      color: RARITY_META.thien.color,
                    },
                    {
                      rx: 700 * spacingFactor,
                      ry: 490 * spacingFactor,
                      label: 'Hầu (侯)',
                      color: RARITY_META.hau.color,
                    },
                    {
                      rx: 870 * spacingFactor,
                      ry: 610 * spacingFactor,
                      label: 'Khanh (卿)',
                      color: RARITY_META.khanh.color,
                    },
                    {
                      rx: 990 * spacingFactor,
                      ry: 695 * spacingFactor,
                      label: 'Sĩ (士)',
                      color: RARITY_META.si.color,
                    },
                  ].map((ring) => (
                    <g key={ring.label}>
                      <ellipse
                        cx={canvasW / 2}
                        cy={canvasH / 2}
                        rx={ring.rx}
                        ry={ring.ry}
                        fill="none"
                        stroke={svgPalette.ringStroke}
                        strokeWidth="1.3"
                        strokeDasharray="6 6"
                      />
                      <text
                        x={canvasW / 2}
                        y={canvasH / 2 - ring.ry + 24}
                        textAnchor="middle"
                        fill={ring.color}
                        className="font-semibold"
                        style={{ fontSize: '18px' }}
                      >
                        {ring.label}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Relationship Edges */}
              {visibleData.rels.map((rel) => {
                const s = positions[rel.source];
                const t = positions[rel.target];
                if (!s || !t) return null;

                const meta = RELATION_META[rel.type];
                const isPathEdge = pathEdgeSet.has(rel.id);
                const isConnectedToFocus =
                  activeFocusId &&
                  (rel.source === activeFocusId || rel.target === activeFocusId);
                const isHovered = hoveredEdgeId === rel.id;

                let opacity = isDense ? 0.36 : 0.48;
                let strokeWidth = isDense ? 1.8 : 2;
                let stroke = meta.color;

                if (hasActivePath) {
                  opacity = isPathEdge ? 1 : 0.08;
                  strokeWidth = isPathEdge ? 4.2 : 1.2;
                  stroke = isPathEdge ? '#C84B3C' : '#8C8377';
                } else if (activeFocusId) {
                  opacity = isConnectedToFocus ? 0.94 : 0.1;
                  strokeWidth = isConnectedToFocus ? 3.2 : 1.2;
                }

                if (isHovered) {
                  opacity = 1;
                  strokeWidth = Math.max(strokeWidth, 3.8);
                }

                const midX = (s.x + t.x) / 2;
                const midY = (s.y + t.y) / 2;
                const dx = t.x - s.x;
                const dy = t.y - s.y;
                const len = Math.sqrt(dx * dx + dy * dy) || 1;
                const curve = Math.min(28, len * 0.08);
                const cx = midX - (dy / len) * curve;
                const cy = midY + (dx / len) * curve;

                const showInlineLabel =
                  isPathEdge || isHovered || (isConnectedToFocus && egoMode === '1hop');

                return (
                  <g
                    key={rel.id}
                    onMouseEnter={() => setHoveredEdgeId(rel.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                    className="cursor-pointer"
                  >
                    <path
                      d={`M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="14"
                    />
                    <path
                      d={`M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeOpacity={opacity}
                      strokeDasharray={isPathEdge ? undefined : meta.strokeDash}
                    />
                    {showInlineLabel && (
                      <g transform={`translate(${cx}, ${cy})`}>
                        <rect
                          x={-68}
                          y={-13}
                          width={136}
                          height={24}
                          rx={4}
                          fill={svgPalette.badgeFill}
                          fillOpacity="0.96"
                          stroke={isPathEdge ? '#A83226' : svgPalette.badgeStroke}
                          strokeWidth="1.1"
                        />
                        <text
                          textAnchor="middle"
                          y={3.5}
                          fill={svgPalette.textPrimary}
                          style={{ fontSize: isDense ? '12.5px' : '11px', fontWeight: 500 }}
                        >
                          {rel.labelVi.length > 20 ? rel.labelVi.slice(0, 19) + '…' : rel.labelVi}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Character Nodes with Circular Wiki Avatars */}
              {visibleData.chars.map((char) => {
                const pos = positions[char.id];
                if (!pos) return null;

                const rarityMeta = RARITY_META[char.rarity];
                const deg = degreeMap[char.id] ?? 0;
                const baseRadius = isDense
                  ? char.rarity === 'thien'
                    ? 22 + Math.min(6, deg * 0.8)
                    : char.rarity === 'hau'
                    ? 19 + Math.min(5, deg * 0.7)
                    : 16.5
                  : char.rarity === 'thien'
                  ? 25 + Math.min(5, deg * 0.7)
                  : char.rarity === 'hau'
                  ? 22 + Math.min(4, deg * 0.6)
                  : 19;

                const isSelected = selectedCharacterId === char.id;
                const isPathNode = pathNodeSet.has(char.id);
                const pathIndex = highlightedPathIds.indexOf(char.id);
                const isOwned = ownedIds.has(char.id);
                const isConnected = connectedSet?.has(char.id) ?? false;

                let nodeOpacity = 1;
                if (hasActivePath) {
                  nodeOpacity = isPathNode ? 1 : 0.16;
                } else if (connectedSet && !isConnected) {
                  nodeOpacity = isDense ? 0.24 : 0.28;
                }

                const showNameLabel =
                  !isDense ||
                  zoom >= 1.2 ||
                  isSelected ||
                  isPathNode ||
                  hoveredNodeId === char.id ||
                  isConnected ||
                  deg >= 3;

                const avatarSrc = char.avatarUrl || char.chibiUrl;
                const showAvatarImg =
                  Boolean(avatarSrc) &&
                  (!isDense ||
                    zoom >= 1.15 ||
                    isSelected ||
                    isPathNode ||
                    isConnected ||
                    deg >= 3);

                return (
                  <g
                    key={char.id}
                    data-node-id={char.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    opacity={nodeOpacity}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredNodeId(char.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDraggedNodeId(char.id);
                      onSelectCharacter(char.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onSelectCharacter(char.id);
                      onChangeEgoMode(egoMode === '1hop' ? 'all' : '1hop');
                    }}
                  >
                    {(isSelected || isPathNode) && (
                      <circle
                        r={baseRadius + 7}
                        fill="none"
                        stroke={isPathNode ? '#A83226' : rarityMeta.color}
                        strokeWidth={isPathNode ? 3.2 : 2.5}
                        strokeDasharray={isPathNode ? undefined : '4 3'}
                      />
                    )}

                    <circle
                      r={baseRadius}
                      fill={isSelected ? svgPalette.nodeSelectedFill : svgPalette.nodeFill}
                      stroke={isPathNode ? '#A83226' : rarityMeta.ring}
                      strokeWidth={isSelected || isPathNode ? 3 : 2}
                    />

                    {showAvatarImg && avatarSrc ? (
                      <image
                        href={avatarSrc}
                        x={-baseRadius + 1.5}
                        y={-baseRadius + 1.5}
                        width={(baseRadius - 1.5) * 2}
                        height={(baseRadius - 1.5) * 2}
                        clipPath="url(#node-avatar-clip)"
                        preserveAspectRatio="xMidYMid slice"
                        className="pointer-events-none"
                      />
                    ) : (
                      <text
                        textAnchor="middle"
                        y={isDense ? 5 : 5}
                        fill={rarityMeta.color}
                        className="font-cjk font-semibold pointer-events-none"
                        style={{
                          fontSize: isDense
                            ? char.nameZh.length <= 2
                              ? '13px'
                              : '11px'
                            : char.nameZh.length <= 2
                            ? '14px'
                            : '12px',
                        }}
                      >
                        {char.nameZh.slice(0, 2)}
                      </text>
                    )}

                    {/* Rarity Seal Crest */}
                    {(!isDense || isSelected || isPathNode || isConnected || zoom >= 1.25) && (
                      <g transform={`translate(${baseRadius * 0.72}, ${-baseRadius * 0.72})`}>
                        <circle
                          r={isDense ? 7.5 : 8.5}
                          fill={rarityMeta.color}
                          stroke={svgPalette.nodeFill}
                          strokeWidth="1.4"
                        />
                        <text
                          textAnchor="middle"
                          y={isDense ? 3 : 3.5}
                          className="font-cjk fill-white font-semibold pointer-events-none"
                          style={{ fontSize: isDense ? '9.5px' : '10px' }}
                        >
                          {rarityMeta.labelZh}
                        </text>
                      </g>
                    )}

                    {isPathNode && pathIndex >= 0 && (
                      <g transform={`translate(${-baseRadius * 0.76}, ${-baseRadius * 0.76})`}>
                        <circle r={10} fill="#A83226" stroke={svgPalette.nodeFill} strokeWidth="1.5" />
                        <text
                          textAnchor="middle"
                          y={3.5}
                          className="fill-white text-[11px] font-mono font-semibold pointer-events-none"
                        >
                          {pathIndex + 1}
                        </text>
                      </g>
                    )}

                    {isOwned && (
                      <g transform={`translate(${baseRadius * 0.72}, ${baseRadius * 0.72})`}>
                        <circle
                          r={isDense ? 6.5 : 7}
                          fill="#266554"
                          stroke={svgPalette.nodeFill}
                          strokeWidth="1.2"
                        />
                        <path
                          d="M -2.4 0 L -0.5 2 L 2.8 -2"
                          fill="none"
                          stroke="#FDFBF7"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    )}

                    {showNameLabel && (
                      <text
                        textAnchor="middle"
                        y={baseRadius + (isDense ? 16 : 16)}
                        fill={
                          isSelected || isPathNode
                            ? svgPalette.textPrimary
                            : svgPalette.textSecondary
                        }
                        className="pointer-events-none"
                        style={{
                          fontSize: isDense ? '13.5px' : '12.5px',
                          fontWeight: isSelected || isPathNode ? 700 : 500,
                          paintOrder: 'stroke',
                          stroke: svgPalette.textHalo,
                          strokeWidth: 4.5,
                          strokeLinejoin: 'round',
                        }}
                      >
                        {char.nameVi}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        )}

        {/* Contextual Hover Card */}
        {(hoveredEdge || hoveredNode) && (
          <div className="pointer-events-none absolute left-4 bottom-4 max-w-sm bg-[#FDFBF7]/95 backdrop-blur-xs border border-[#DCD4C6] rounded-md px-3.5 py-2.5 shadow-sm">
            {hoveredEdge ? (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#57524B]">
                  <span
                    className="font-semibold"
                    style={{ color: RELATION_META[hoveredEdge.type].color }}
                  >
                    {RELATION_META[hoveredEdge.type].labelVi}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {hoveredEdge.sameCityBonus ? 'Nên xếp chung thành' : 'Quan hệ liên thành'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#1E1C1A]">
                  {charMap.get(hoveredEdge.source)?.nameVi} ↔{' '}
                  {charMap.get(hoveredEdge.target)?.nameVi}
                </p>
                {(hoveredEdge.quoteVi || hoveredEdge.quoteZh) && (
                  <p className="mt-1 text-xs text-[#3D3934] leading-relaxed">
                    <span className="font-medium text-[#57524B]">
                      {charMap.get(hoveredEdge.source)?.nameVi}:{' '}
                    </span>
                    “{hoveredEdge.quoteVi || hoveredEdge.quoteZh}”
                  </p>
                )}
                {(hoveredEdge.quoteReverseVi || hoveredEdge.quoteReverseZh) && (
                  <p className="mt-0.5 text-xs text-[#57524B] leading-relaxed">
                    <span className="font-medium">
                      {charMap.get(hoveredEdge.target)?.nameVi}:{' '}
                    </span>
                    “{hoveredEdge.quoteReverseVi || hoveredEdge.quoteReverseZh}”
                  </p>
                )}
              </div>
            ) : hoveredNode ? (
              <div className="flex items-center gap-3">
                {(hoveredNode.chibiUrl || hoveredNode.avatarUrl) && (
                  <img
                    src={hoveredNode.chibiUrl || hoveredNode.avatarUrl}
                    alt={hoveredNode.nameVi}
                    className="w-11 h-11 rounded object-contain bg-[#FAF7F0] border border-[#DCD4C6] shrink-0"
                  />
                )}
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-[#57524B]">
                    <span
                      className="font-semibold"
                      style={{ color: RARITY_META[hoveredNode.rarity].color }}
                    >
                      {RARITY_META[hoveredNode.rarity].fullLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{citiesById[hoveredNode.primaryCity]?.nameVi}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{degreeMap[hoveredNode.id] ?? 0} liên kết</span>
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-[#1E1C1A]">
                    {hoveredNode.nameVi}{' '}
                    <span className="font-cjk font-normal text-[#57524B]">
                      {hoveredNode.nameZh}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#57524B]">
                    Nhấn đúp để cô lập mạng lưới 1 bậc quanh nhân vật
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Quiet Legend Strip */}
        <div className="hidden sm:flex items-center gap-3 absolute right-4 bottom-4 bg-[#FDFBF7]/92 backdrop-blur-xs border border-[#DCD4C6] rounded-md px-3 py-1.5 text-[11px] text-[#57524B]">
          {(Object.keys(RARITY_META) as Array<keyof typeof RARITY_META>).map((key) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/80"
                style={{ backgroundColor: RARITY_META[key].color }}
              />
              <span>{RARITY_META[key].fullLabel}</span>
            </span>
          ))}
          <span aria-hidden="true" className="text-[#DCD4C6]">
            |
          </span>
          <span className="inline-flex items-center gap-1 text-[#7C756B]">
            <Maximize2 className="w-3 h-3" />
            Cuộn phóng to · Kéo thả tự do
          </span>
        </div>
      </div>
    </div>
  );
};
