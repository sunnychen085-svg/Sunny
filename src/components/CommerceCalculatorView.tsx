import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calculator,
  Check,
  Edit3,
  Plus,
  RotateCcw,
  Store,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { Character, CommerceTradeRoute } from '../types';
import {
  COMMERCE_SHOP_ROWS,
  COMMERCE_STATIONS,
  COMMERCE_TRADE_ROUTES,
} from '../data/commerceData';
import { RARITY_META } from '../utils/graphHelpers';

interface CommerceCalculatorViewProps {
  characters: Character[];
  onInspectCharacter?: (id: string) => void;
}

type SortKey = 'default' | 'profitDesc' | 'depletionAsc' | 'grossDesc' | 'hoursAsc';

const STORAGE_ROUTES_KEY = 'jiangnan_commerce_custom_routes_v1';

function formatNum(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value.toLocaleString('vi-VN', {
    minimumFractionDigits: digits === 0 ? 0 : Number.isInteger(value) ? 0 : digits,
    maximumFractionDigits: digits,
  });
}

function formatHours(hours: number): string {
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  if (mins === 0) return `${whole} giờ`;
  if (whole === 0) return `${mins} phút`;
  return `${whole}g ${mins}p`;
}

/**
 * Estimate commerce buffs automatically when user picks a resident from the 265 roster.
 */
function inferCharacterCommerceBuffs(char: Character): {
  incomeBonusPct: number;
  timeReducePct: number;
  workerReduce: number;
  noteVi: string;
} {
  const text = `${char.talentDescVi} ${char.talentDescZh ?? ''}`;
  let incomeBonusPct = 0;
  let timeReducePct = 0;
  let workerReduce = 0;

  // Detect coin / income percentage boost
  const incomeMatch =
    text.match(/(?:đồng tiền|thu nhập|tiền đồng|sản lượng|doanh thu)[^0-9]{0,20}(?:tăng|thêm|\+)\s*(\d+)%/i) ||
    text.match(/tăng\s*(\d+)%\s*(?:đồng tiền|thu nhập|sản lượng)/i);
  if (incomeMatch) {
    incomeBonusPct = Math.min(200, Number(incomeMatch[1]) || 0);
  }

  // Detect time reduction percentage
  const timeMatch = text.match(/(?:giảm|rút ngắn)[^0-9]{0,18}(\d+)%\s*(?:thời gian|giờ)/i);
  if (timeMatch) {
    timeReducePct = Math.min(75, Number(timeMatch[1]) || 0);
  }

  // Detect worker reduction
  const workerMatch = text.match(/(?:giảm|ít đi)\s*(\d+)\s*(?:nhân công|người|cư dân)/i);
  if (workerMatch) {
    workerReduce = Math.min(3, Number(workerMatch[1]) || 0);
  }

  // Finance stat baseline contribution if no explicit commerce % matched
  if (incomeBonusPct === 0 && char.stats.finance >= 600) {
    incomeBonusPct = Math.round((char.stats.finance - 300) / 14);
  }

  const parts: string[] = [];
  if (incomeBonusPct > 0) parts.push(`+${incomeBonusPct}% thu nhập`);
  if (timeReducePct > 0) parts.push(`-${timeReducePct}% thời gian`);
  if (workerReduce > 0) parts.push(`-${workerReduce} nhân công`);

  return {
    incomeBonusPct,
    timeReducePct,
    workerReduce,
    noteVi:
      parts.length > 0
        ? `Ước tính từ chỉ số Lý tài (${char.stats.finance}) & thiên phú ${char.nameVi}: ${parts.join(' · ')}`
        : `Lý tài cấp 50: ${char.stats.finance}. Bạn có thể tự chỉnh % thưởng trân bảo bên dưới.`,
  };
}

export const CommerceCalculatorView: React.FC<CommerceCalculatorViewProps> = ({
  characters,
  onInspectCharacter,
}) => {
  // Persisted editable trade routes (initialized with exact user CSV rows)
  const [routes, setRoutes] = useState<CommerceTradeRoute[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ROUTES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CommerceTradeRoute[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return COMMERCE_TRADE_ROUTES;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ROUTES_KEY, JSON.stringify(routes));
    } catch {
      // ignore
    }
  }, [routes]);

  const [selectedStation, setSelectedStation] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [editNetVal, setEditNetVal] = useState<string>('');
  const [editDepletionVal, setEditDepletionVal] = useState<string>('');
  const [editMaterialName, setEditMaterialName] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add custom route form state
  const [newStationId, setNewStationId] = useState('vanhoa');
  const [newMaterialName, setNewMaterialName] = useState('');
  const [newMaterialQty, setNewMaterialQty] = useState(1000);
  const [newHours, setNewHours] = useState(8);
  const [newWorkers, setNewWorkers] = useState(5);
  const [newCapital, setNewCapital] = useState(3300);
  const [newGross, setNewGross] = useState(16000);
  const [newUnitCost, setNewUnitCost] = useState(3.5);
  const [newSupplyCity, setNewSupplyCity] = useState('Hàng Châu');

  // Interactive Calculator State
  const [calcRouteId, setCalcRouteId] = useState<string>('ds-2'); // #1 Tranh thêu default
  const [calcHours, setCalcHours] = useState<number>(8);
  const [calcWorkers, setCalcWorkers] = useState<number>(5);
  const [calcCapital, setCalcCapital] = useState<number>(3300);
  const [calcGross, setCalcGross] = useState<number>(15450);
  const [calcMaterialName, setCalcMaterialName] = useState<string>('Tranh thêu (Đồ thêu)');
  const [calcMaterialQty, setCalcMaterialQty] = useState<number>(660);
  const [calcMaterialUnitCost, setCalcMaterialUnitCost] = useState<number>(3.55);
  const [calcSupplyCity, setCalcSupplyCity] = useState<string>('Tô Châu');

  const [selectedCharId, setSelectedCharId] = useState<string>('');
  const [incomeBonusPct, setIncomeBonusPct] = useState<number>(0);
  const [capitalReducePct, setCapitalReducePct] = useState<number>(0);
  const [timeReducePct, setTimeReducePct] = useState<number>(0);
  const [workerReduce, setWorkerReduce] = useState<number>(0);
  const [tripsPerDay, setTripsPerDay] = useState<number>(2);
  const [stationCount, setStationCount] = useState<number>(1);

  const financeCharacters = useMemo(() => {
    return [...characters]
      .sort((a, b) => b.stats.finance - a.stats.finance)
      .slice(0, 60);
  }, [characters]);

  const selectedChar = useMemo(
    () => characters.find((c) => c.id === selectedCharId) ?? null,
    [characters, selectedCharId]
  );

  const loadRouteIntoCalculator = (route: CommerceTradeRoute) => {
    setCalcRouteId(route.id);
    setCalcHours(route.hours);
    setCalcWorkers(route.workers);
    setCalcCapital(route.capitalCoins);
    setCalcGross(route.grossProfit);
    setCalcMaterialName(route.materialName);
    setCalcMaterialQty(route.materialQty);
    setCalcSupplyCity(route.supplyCity);

    // Derive implied unit material cost from netCostExcluded when available
    if (route.netCostExcluded !== null && route.materialQty > 0) {
      const impliedMaterialCost = Math.max(
        0,
        route.grossProfit - route.capitalCoins - route.netCostExcluded
      );
      setCalcMaterialUnitCost(
        Math.round((impliedMaterialCost / route.materialQty) * 100) / 100
      );
    } else {
      setCalcMaterialUnitCost(0);
    }
  };

  const handleSelectCharacterForCalc = (charId: string) => {
    setSelectedCharId(charId);
    if (!charId) {
      setIncomeBonusPct(0);
      setTimeReducePct(0);
      setWorkerReduce(0);
      return;
    }
    const found = characters.find((c) => c.id === charId);
    if (!found) return;
    const inferred = inferCharacterCommerceBuffs(found);
    setIncomeBonusPct(inferred.incomeBonusPct);
    setTimeReducePct(inferred.timeReducePct);
    setWorkerReduce(inferred.workerReduce);
  };

  const filteredRoutes = useMemo(() => {
    const base =
      selectedStation === 'all'
        ? routes
        : routes.filter((r) => r.stationId === selectedStation);

    const copy = [...base];
    switch (sortBy) {
      case 'profitDesc':
        copy.sort((a, b) => (b.profitPerHourWorker ?? -1) - (a.profitPerHourWorker ?? -1));
        break;
      case 'depletionAsc':
        copy.sort((a, b) => (a.depletionRate ?? 9999) - (b.depletionRate ?? 9999));
        break;
      case 'grossDesc':
        copy.sort((a, b) => b.grossProfit - a.grossProfit);
        break;
      case 'hoursAsc':
        copy.sort((a, b) => a.hours - b.hours);
        break;
      default:
        break;
    }
    return copy;
  }, [routes, selectedStation, sortBy]);

  const filteredShops = useMemo(() => {
    if (selectedStation === 'all') return COMMERCE_SHOP_ROWS;
    return COMMERCE_SHOP_ROWS.filter((s) => s.stationId === selectedStation);
  }, [selectedStation]);

  // Live Calculator Math
  const calcResult = useMemo(() => {
    const effectiveHours = Math.max(0.25, calcHours * (1 - timeReducePct / 100));
    const effectiveWorkers = Math.max(1, calcWorkers - workerReduce);
    const effectiveCapital = Math.max(0, calcCapital * (1 - capitalReducePct / 100));
    const effectiveGross = calcGross * (1 + incomeBonusPct / 100);
    const materialCost = calcMaterialQty * calcMaterialUnitCost;
    const netProfit = effectiveGross - effectiveCapital - materialCost;
    const profitPerHourWorker = netProfit / (effectiveHours * effectiveWorkers);

    // Base unbuffed for comparison
    const baseNet = calcGross - calcCapital - materialCost;
    const basePerHourWorker = baseNet / (Math.max(0.25, calcHours) * Math.max(1, calcWorkers));
    const deltaPct =
      basePerHourWorker > 0
        ? ((profitPerHourWorker - basePerHourWorker) / basePerHourWorker) * 100
        : 0;

    const dailyNetProfit = netProfit * tripsPerDay * stationCount;
    const weeklyNetProfit = dailyNetProfit * 7;
    const dailyMaterialNeed = calcMaterialQty * tripsPerDay * stationCount;
    const dailyCapitalNeed = effectiveCapital * tripsPerDay * stationCount;

    return {
      effectiveHours,
      effectiveWorkers,
      effectiveCapital,
      effectiveGross,
      materialCost,
      netProfit,
      profitPerHourWorker,
      basePerHourWorker,
      deltaPct,
      dailyNetProfit,
      weeklyNetProfit,
      dailyMaterialNeed,
      dailyCapitalNeed,
    };
  }, [
    calcHours,
    calcWorkers,
    calcCapital,
    calcGross,
    calcMaterialQty,
    calcMaterialUnitCost,
    incomeBonusPct,
    capitalReducePct,
    timeReducePct,
    workerReduce,
    tripsPerDay,
    stationCount,
  ]);

  const startEditingRoute = (route: CommerceTradeRoute) => {
    setEditingRouteId(route.id);
    setEditMaterialName(route.materialName);
    setEditNetVal(
      route.netCostExcluded !== null
        ? String(route.netCostExcluded)
        : String(Math.max(0, route.grossProfit - route.capitalCoins))
    );
    setEditDepletionVal(route.depletionRate !== null ? String(route.depletionRate) : '');
  };

  const saveEditedRoute = (route: CommerceTradeRoute) => {
    const parsedNet = Number(editNetVal.replace(',', '.'));
    const parsedDep = editDepletionVal.trim() === '' ? null : Number(editDepletionVal.replace(',', '.'));
    const validNet = Number.isFinite(parsedNet) ? parsedNet : route.netCostExcluded;
    const computedRate =
      validNet !== null && route.hours > 0 && route.workers > 0
        ? Math.round((validNet / (route.hours * route.workers)) * 100) / 100
        : route.profitPerHourWorker;

    setRoutes((prev) =>
      prev.map((item) =>
        item.id === route.id
          ? {
              ...item,
              materialName: editMaterialName.trim() || item.materialName,
              netCostExcluded: validNet,
              profitPerHourWorker: computedRate,
              depletionRate: Number.isFinite(parsedDep as number) ? parsedDep : null,
            }
          : item
      )
    );
    setEditingRouteId(null);
  };

  const handleAddCustomRoute = (e: React.FormEvent) => {
    e.preventDefault();
    const st = COMMERCE_STATIONS.find((s) => s.id === newStationId);
    const matCost = newMaterialQty * newUnitCost;
    const net = Math.round((newGross - newCapital - matCost) * 100) / 100;
    const rate =
      newHours > 0 && newWorkers > 0
        ? Math.round((net / (newHours * newWorkers)) * 100) / 100
        : 0;
    const dep = newGross > 0 ? Math.round(((newCapital + matCost) / newGross) * 100) / 100 : 0;

    const created: CommerceTradeRoute = {
      id: `custom-${Date.now()}`,
      stationId: newStationId,
      stationNameVi: st ? st.nameVi : 'Thương Trạm Tùy Chỉnh',
      hours: newHours,
      workers: newWorkers,
      capitalCoins: newCapital,
      materialName: newMaterialName.trim() || 'Vật tư tùy chỉnh',
      materialQty: newMaterialQty,
      requirementLabel: `Cần ${formatHours(newHours)}, ${newWorkers} nhân công, vốn ${newCapital} xu${
        newMaterialQty > 0 ? `, ${newMaterialQty} ${newMaterialName.trim() || 'vật tư'}` : ''
      }`,
      grossProfit: newGross,
      netCostExcluded: net,
      profitPerHourWorker: rate,
      supplyCity: newSupplyCity.trim() || 'Hàng Châu',
      depletionRate: dep,
    };

    setRoutes((prev) => [...prev, created]);
    setNewMaterialName('');
    setShowAddForm(false);
    loadRouteIntoCalculator(created);
  };

  const removeCustomRoute = (id: string) => {
    setRoutes((prev) => prev.filter((r) => r.id !== id));
  };

  const resetTableToOriginal = () => {
    setRoutes(COMMERCE_TRADE_ROUTES);
    setEditingRouteId(null);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-[#DCD4C6] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7C756B]">
            Hệ thống Thương Trạm Hàng Châu (杭州商栈) · Thiết lập từ bảng tính tiêu hao vật tư của bạn
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-semibold text-[#1E1C1A] text-balance">
            Bảng biểu Thương Trạm & Tính toán Tiêu hao Vật tư
          </h1>
          <p className="mt-2 text-sm text-[#57524B] max-w-2xl leading-relaxed">
            Tra cứu cấu thành 5 loại Thương Trạm, đối chiếu lợi nhuận ròng theo giờ/nhân công, tỷ lệ tiêu hao từng mặt hàng và mô phỏng đội hình nhân vật lý tài để lên kế hoạch vận chuyển vật tư liên thành.
          </p>
        </div>
        <div className="text-xs text-[#57524B] tabular-nums whitespace-nowrap">
          <strong className="text-[#1E1C1A]">5</strong> loại Thương Trạm ·{' '}
          <strong className="text-[#1E1C1A]">{routes.length}</strong> tuyến buôn ·{' '}
          <strong className="text-[#1E1C1A]">{COMMERCE_SHOP_ROWS.length}</strong> cửa hiệu cấp 5
        </div>
      </div>

      {/* SECTION 1: 5 Commerce Station Blueprint Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
            Cấu thành 5 loại Thương Trạm Hàng Châu
          </h2>
          <span className="text-xs text-[#7C756B]">
            Nhấn vào thẻ để lọc nhanh bảng buôn bán và cửa hiệu bên dưới
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {COMMERCE_STATIONS.map((station) => {
            const active = selectedStation === station.id;
            const stationRoutes = routes.filter((r) => r.stationId === station.id);
            const bestRate = Math.max(
              0,
              ...stationRoutes.map((r) => r.profitPerHourWorker ?? 0)
            );
            return (
              <article
                key={station.id}
                onClick={() =>
                  setSelectedStation((prev) => (prev === station.id ? 'all' : station.id))
                }
                className={`p-5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-[#F3EDE0] border-[#A83226]'
                    : 'bg-[#FDFBF7] border-[#DCD4C6] hover:bg-[#FAF7F0]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-[#A83226]">
                        {station.nameVi}
                      </p>
                      <h3 className="mt-0.5 text-sm font-semibold text-[#1E1C1A]">
                        {station.subtitleVi}
                      </h3>
                    </div>
                    {bestRate > 0 && (
                      <span className="text-xs font-mono tabular-nums font-semibold text-[#266554] shrink-0">
                        Đỉnh {formatNum(bestRate)}/g/ng
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#EFEAE0]">
                    <p className="text-[11px] font-semibold text-[#57524B]">
                      Yêu cầu cấu thành trong vùng 4 ô:
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-[#1E1C1A]">
                      {station.compositionLines.map((line, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <Store className="w-3 h-3 text-[#7C756B] shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="text-[11px] text-[#57524B] leading-relaxed pt-2 border-t border-[#EFEAE0]">
                  {station.bestUseVi}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: TABLE 1 — BUÔN BÁN TRONG THƯƠNG TRẠM */}
      <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCD4C6] bg-[#F8F5EE] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
                Bảng 1: Hiệu suất buôn bán trong Thương Trạm
              </h2>
              <p className="text-xs text-[#7C756B]">
                Nhấn vào bất kỳ dòng nào để nạp thẳng vào Máy tính bên dưới · Có thể sửa chi phí Văn Hóa Thương Trạm hoặc thêm tuyến mới
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[#A83226] text-white hover:bg-[#8C271D] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm dòng tính mới
              </button>
              <button
                type="button"
                onClick={resetTableToOriginal}
                title="Khôi phục đúng số liệu gốc từ bảng của bạn"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[#DCD4C6] bg-[#FDFBF7] text-[#57524B] hover:text-[#1E1C1A] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Khôi phục bảng gốc
              </button>
            </div>
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFEAE0]">
            <div className="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#EBE5D9] rounded-md">
              <button
                type="button"
                onClick={() => setSelectedStation('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  selectedStation === 'all'
                    ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                    : 'text-[#57524B] hover:text-[#1E1C1A]'
                }`}
              >
                Tất cả ({routes.length})
              </button>
              {COMMERCE_STATIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStation(st.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    selectedStation === st.id
                      ? 'bg-[#FDFBF7] text-[#1E1C1A] shadow-xs'
                      : 'text-[#57524B] hover:text-[#1E1C1A]'
                  }`}
                >
                  {st.nameVi.replace(' THƯƠNG TRẠM', '')}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-2 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#7C756B]" />
              <select
                aria-label="Sắp xếp bảng Thương Trạm"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="px-2.5 py-1.5 text-xs bg-[#FDFBF7] border border-[#DCD4C6] rounded-md text-[#1E1C1A] focus:outline-none focus:border-[#A83226]"
              >
                <option value="default">Thứ tự bảng gốc</option>
                <option value="profitDesc">Lợi nhuận / giờ / người (Cao → Thấp)</option>
                <option value="depletionAsc">Tỷ lệ tiêu hao (Thấp → Cao)</option>
                <option value="grossDesc">Lợi nhuận tổng (Cao → Thấp)</option>
                <option value="hoursAsc">Thời gian ngắn nhất</option>
              </select>
            </div>
          </div>

          {/* Optional Add Custom Route Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddCustomRoute}
              className="p-4 rounded-lg bg-[#FDFBF7] border border-[#DCD4C6] grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 text-xs"
            >
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Loại Thương Trạm</label>
                <select
                  value={newStationId}
                  onChange={(e) => setNewStationId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A]"
                >
                  {COMMERCE_STATIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameVi}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Mặt hàng / Vật tư</label>
                <input
                  type="text"
                  required
                  value={newMaterialName}
                  onChange={(e) => setNewMaterialName(e.target.value)}
                  placeholder="Vd: Đồ sứ, Ô giấy dầu..."
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Số lượng vật tư</label>
                <input
                  type="number"
                  min={0}
                  value={newMaterialQty}
                  onChange={(e) => setNewMaterialQty(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Thời gian (giờ)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0.5}
                  value={newHours}
                  onChange={(e) => setNewHours(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Nhân công</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newWorkers}
                  onChange={(e) => setNewWorkers(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Vốn xu</label>
                <input
                  type="number"
                  min={0}
                  value={newCapital}
                  onChange={(e) => setNewCapital(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Lợi nhuận tổng (xu)</label>
                <input
                  type="number"
                  min={0}
                  value={newGross}
                  onChange={(e) => setNewGross(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Giá gốc 1 vật tư (xu)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={newUnitCost}
                  onChange={(e) => setNewUnitCost(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Thành nguồn cung</label>
                <input
                  type="text"
                  value={newSupplyCity}
                  onChange={(e) => setNewSupplyCity(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A]"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 rounded bg-[#266554] text-white font-medium hover:bg-[#1E5244] cursor-pointer"
                >
                  Lưu dòng
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded border border-[#DCD4C6] text-[#57524B] hover:text-[#1E1C1A] cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCD4C6] bg-[#FAF7F0] text-[#7C756B]">
                <th className="py-2.5 px-4 font-medium">Thương Trạm</th>
                <th className="py-2.5 px-3 font-medium">Yêu cầu buôn bán</th>
                <th className="py-2.5 px-3 font-medium text-right">LN Tổng</th>
                <th className="py-2.5 px-3 font-medium text-right">LN (Trừ cost)</th>
                <th className="py-2.5 px-3 font-medium text-right">LN / giờ / người</th>
                <th className="py-2.5 px-3 font-medium">Nguồn cung</th>
                <th className="py-2.5 px-3 font-medium text-right">Tỷ lệ tiêu hao</th>
                <th className="py-2.5 px-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {filteredRoutes.map((route) => {
                const isSelectedForCalc = calcRouteId === route.id;
                const isEditing = editingRouteId === route.id;
                const isTopProfit = (route.profitPerHourWorker ?? 0) >= 215;
                const isLowDepletion =
                  route.depletionRate !== null && route.depletionRate <= 0.2;
                const isHighDepletion =
                  route.depletionRate !== null && route.depletionRate >= 60;

                return (
                  <tr
                    key={route.id}
                    onClick={() => {
                      if (!isEditing) loadRouteIntoCalculator(route);
                    }}
                    className={`transition-colors cursor-pointer ${
                      isSelectedForCalc
                        ? 'bg-[#F3EDE0]'
                        : 'bg-[#FDFBF7] hover:bg-[#FAF7F0]'
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-[#1E1C1A]">
                        {route.stationNameVi}
                      </span>
                      <p className="text-[11px] text-[#7C756B] mt-0.5">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editMaterialName}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditMaterialName(e.target.value)}
                            className="w-36 px-1.5 py-0.5 text-xs bg-[#FDFBF7] border border-[#A83226] rounded text-[#1E1C1A]"
                          />
                        ) : (
                          route.materialName
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-[#3D3934] min-w-[230px]">
                      {route.requirementLabel}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#1E1C1A]">
                      {formatNum(route.grossProfit, 0)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#3D3934]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editNetVal}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditNetVal(e.target.value)}
                          className="w-24 px-1.5 py-0.5 text-right bg-[#FDFBF7] border border-[#A83226] rounded text-[#1E1C1A]"
                        />
                      ) : (
                        formatNum(route.netCostExcluded)
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          isTopProfit
                            ? 'font-bold text-[#266554]'
                            : route.profitPerHourWorker === null
                            ? 'text-[#9B9284]'
                            : 'font-semibold text-[#1E1C1A]'
                        }
                      >
                        {formatNum(route.profitPerHourWorker)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#57524B] whitespace-nowrap">
                      {route.supplyCity}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDepletionVal}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditDepletionVal(e.target.value)}
                          placeholder="0.15"
                          className="w-16 px-1.5 py-0.5 text-right bg-[#FDFBF7] border border-[#A83226] rounded text-[#1E1C1A]"
                        />
                      ) : (
                        <span
                          className={
                            isLowDepletion
                              ? 'font-semibold text-[#266554]'
                              : isHighDepletion
                              ? 'font-semibold text-[#A83226]'
                              : 'text-[#3D3934]'
                          }
                        >
                          {formatNum(route.depletionRate)}
                        </span>
                      )}
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={() => saveEditedRoute(route)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#266554] text-white text-[11px] font-medium cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Lưu
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditingRoute(route)}
                            title="Sửa số liệu cost / tiêu hao"
                            className="p-1 text-[#7C756B] hover:text-[#A83226] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {route.id.startsWith('custom-') && (
                            <button
                              type="button"
                              onClick={() => removeCustomRoute(route.id)}
                              title="Xóa dòng tự thêm"
                              className="p-1 text-[#7C756B] hover:text-[#A83226] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE PROFIT & MATERIAL DEPLETION CALCULATOR */}
      <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCD4C6] bg-[#F8F5EE] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#A83226]">
              <Calculator className="w-4 h-4" />
              <span>Máy tính Tiêu hao Vật tư & Lợi nhuận Thương Trạm</span>
            </div>
            <h2 className="mt-0.5 font-editorial text-2xl font-semibold text-[#1E1C1A]">
              Mô phỏng lợi nhuận thực tế & sản lượng cần chuyển hàng ngày
            </h2>
          </div>

          <span className="text-xs text-[#7C756B]">
            Nguồn cung tuyến đang chọn: <strong className="text-[#1E1C1A]">{calcSupplyCity}</strong>
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 7 cols: Controls */}
          <div className="lg:col-span-7 space-y-5">
            {/* Character Auto-Buff Selector */}
            <div className="p-4 rounded-lg bg-[#FAF7F0] border border-[#EAE2D3] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="calc-char-select"
                  className="text-xs font-semibold text-[#1E1C1A]"
                >
                  Chọn nhân vật phụ trách Thương Trạm (tự gợi ý thưởng Lý tài)
                </label>
                {selectedChar && onInspectCharacter && (
                  <button
                    type="button"
                    onClick={() => onInspectCharacter(selectedChar.id)}
                    className="text-[11px] font-medium text-[#A83226] hover:underline cursor-pointer"
                  >
                    Xem hồ sơ {selectedChar.nameVi}
                  </button>
                )}
              </div>
              <select
                id="calc-char-select"
                value={selectedCharId}
                onChange={(e) => handleSelectCharacterForCalc(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FDFBF7] border border-[#DCD4C6] rounded-md text-[#1E1C1A] focus:outline-none focus:border-[#A83226]"
              >
                <option value="">-- Không áp dụng nhân vật (Tính chuẩn gốc) --</option>
                {financeCharacters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameVi} ({c.nameZh}) · {RARITY_META[c.rarity].labelVi} · Lý tài {c.stats.finance}
                  </option>
                ))}
              </select>
              {selectedChar && (
                <p className="text-[11px] text-[#57524B] leading-relaxed">
                  {inferCharacterCommerceBuffs(selectedChar).noteVi}
                </p>
              )}
            </div>

            {/* Route Base Inputs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Mặt hàng</label>
                <input
                  type="text"
                  value={calcMaterialName}
                  onChange={(e) => setCalcMaterialName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Số lượng vật tư/chuyến</label>
                <input
                  type="number"
                  min={0}
                  value={calcMaterialQty}
                  onChange={(e) => setCalcMaterialQty(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Giá gốc 1 vật tư (xu)</label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={calcMaterialUnitCost}
                  onChange={(e) => setCalcMaterialUnitCost(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Thời gian gốc (giờ)</label>
                <input
                  type="number"
                  step="0.2"
                  min={0.5}
                  value={calcHours}
                  onChange={(e) => setCalcHours(Math.max(0.5, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Nhân công gốc</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={calcWorkers}
                  onChange={(e) => setCalcWorkers(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Vốn xu gốc</label>
                <input
                  type="number"
                  min={0}
                  value={calcCapital}
                  onChange={(e) => setCalcCapital(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Lợi nhuận tổng gốc</label>
                <input
                  type="number"
                  min={0}
                  value={calcGross}
                  onChange={(e) => setCalcGross(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Số chuyến / ngày</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={tripsPerDay}
                  onChange={(e) => setTripsPerDay(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">Số Thương Trạm chạy</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={stationCount}
                  onChange={(e) => setStationCount(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
            </div>

            {/* Buff Modifiers */}
            <div className="pt-3 border-t border-[#EFEAE0] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[#57524B] font-medium mb-1">
                  + Thu nhập (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={incomeBonusPct}
                  onChange={(e) => setIncomeBonusPct(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#266554] font-semibold"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">
                  - Thời gian (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={75}
                  value={timeReducePct}
                  onChange={(e) =>
                    setTimeReducePct(Math.min(75, Math.max(0, Number(e.target.value))))
                  }
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#266554] font-semibold"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">
                  - Vốn xu (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={capitalReducePct}
                  onChange={(e) =>
                    setCapitalReducePct(Math.min(100, Math.max(0, Number(e.target.value))))
                  }
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
              <div>
                <label className="block text-[#57524B] font-medium mb-1">
                  - Nhân công (người)
                </label>
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={workerReduce}
                  onChange={(e) => setWorkerReduce(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#DCD4C6] rounded font-mono text-[#1E1C1A]"
                />
              </div>
            </div>
          </div>

          {/* Right 5 cols: Live Result Breakdown */}
          <div className="lg:col-span-5 p-5 rounded-lg bg-[#FAF7F0] border border-[#DCD4C6] flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[#57524B]">
                  Hiệu suất thực tế sau buff
                </span>
                {calcResult.deltaPct > 0.5 && (
                  <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#266554]">
                    <TrendingUp className="w-3.5 h-3.5" />+{formatNum(calcResult.deltaPct, 1)}%
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs text-[#7C756B]">Lợi nhuận ròng / giờ / nhân công</p>
                <p className="mt-1 font-mono text-3xl font-bold text-[#A83226] tabular-nums">
                  {formatNum(calcResult.profitPerHourWorker)}{' '}
                  <span className="text-sm font-sans font-normal text-[#57524B]">xu/g/người</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#7C756B] tabular-nums">
                  Chuẩn chưa buff: {formatNum(calcResult.basePerHourWorker)} xu/g/người · Thời gian thực:{' '}
                  {formatHours(calcResult.effectiveHours)} ({calcResult.effectiveWorkers} người)
                </p>
              </div>

              <dl className="pt-3 border-t border-[#DCD4C6] space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-[#57524B]">Doanh thu gộp / chuyến</dt>
                  <dd className="font-mono font-medium text-[#1E1C1A]">
                    {formatNum(calcResult.effectiveGross, 0)} xu
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#57524B]">Trừ vốn xu + chi phí vật tư</dt>
                  <dd className="font-mono text-[#A83226]">
                    -{formatNum(calcResult.effectiveCapital + calcResult.materialCost, 0)} xu
                  </dd>
                </div>
                <div className="flex justify-between font-semibold">
                  <dt className="text-[#1E1C1A]">Lợi nhuận ròng / chuyến</dt>
                  <dd className="font-mono text-[#266554]">
                    {formatNum(calcResult.netProfit, 0)} xu
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-[#DCD4C6] space-y-2 text-xs tabular-nums">
                <p className="font-semibold text-[#1E1C1A]">
                  Kế hoạch vận hành ({tripsPerDay} chuyến/ngày × {stationCount} trạm)
                </p>
                <div className="flex justify-between">
                  <dt className="text-[#57524B]">
                    Vật tư cần chở ({calcMaterialName})
                  </dt>
                  <dd className="font-mono font-semibold text-[#1E1C1A]">
                    {formatNum(calcResult.dailyMaterialNeed, 0)} / ngày
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#57524B]">Vốn xu lưu động / ngày</dt>
                  <dd className="font-mono text-[#57524B]">
                    {formatNum(calcResult.dailyCapitalNeed, 0)} xu
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#57524B]">Lợi nhuận ròng / ngày</dt>
                  <dd className="font-mono font-bold text-[#266554]">
                    {formatNum(calcResult.dailyNetProfit, 0)} xu
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#57524B]">Ước tính ròng 7 ngày</dt>
                  <dd className="font-mono font-semibold text-[#1E1C1A]">
                    {formatNum(calcResult.weeklyNetProfit, 0)} xu
                  </dd>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#7C756B] leading-relaxed">
              Mẹo: Nên đặt 1–2 đội thuyền vận chuyển định kỳ từ {calcSupplyCity} sang Hàng Châu để luôn đủ{' '}
              {formatNum(calcResult.dailyMaterialNeed, 0)} {calcMaterialName} mỗi ngày.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 4: TABLE 2 — HIỆU SUẤT 13 CỬA HIỆU CẤP 5 */}
      <section className="bg-[#FDFBF7] border border-[#DCD4C6] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCD4C6] bg-[#F8F5EE] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1E1C1A]">
              Bảng 2: Hiệu suất 13 Cửa hiệu cấp 5 kèm Thương Trạm
            </h2>
            <p className="text-xs text-[#7C756B]">
              Số liệu đối chiếu trực tiếp gồm Thông tin buôn bán cao nhất, hệ số Thời gian (T), Chi phí (C) và Tỷ lệ tiêu hao
            </p>
          </div>
          <span className="text-xs text-[#266554] font-medium">
            Nổi bật nhất: Cửa hàng bán trà (197,33) · Hiệu thuốc (144) · Cửa hàng dầu (124) · Tiệm tranh (120)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCD4C6] bg-[#FAF7F0] text-[#7C756B]">
                <th className="py-2.5 px-4 font-medium">Thuộc Thương Trạm</th>
                <th className="py-2.5 px-3 font-medium">Loại cửa hiệu (Cấp 5)</th>
                <th className="py-2.5 px-3 font-medium">Thông tin buôn bán cao nhất</th>
                <th className="py-2.5 px-3 font-medium text-right">LN Tổng</th>
                <th className="py-2.5 px-3 font-medium text-right">LN Ròng</th>
                <th className="py-2.5 px-3 font-medium text-right">LN / giờ / người</th>
                <th className="py-2.5 px-3 font-medium text-right">T</th>
                <th className="py-2.5 px-3 font-medium text-right">C</th>
                <th className="py-2.5 px-4 font-medium text-right">Tỷ lệ tiêu hao</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {filteredShops.map((shop) => {
                const isElite = shop.profitPerHourWorker >= 120;
                return (
                  <tr
                    key={shop.id}
                    className="bg-[#FDFBF7] hover:bg-[#FAF7F0] transition-colors"
                  >
                    <td className="py-3 px-4 text-[#57524B] whitespace-nowrap">
                      {shop.stationNameVi}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#1E1C1A] whitespace-nowrap">
                      {shop.shopNameVi}
                    </td>
                    <td className="py-3 px-3 text-[#3D3934]">{shop.maxTradeLabel}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#3D3934]">
                      {formatNum(shop.grossProfit, 0)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#1E1C1A]">
                      {formatNum(shop.netProfit, 0)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          isElite
                            ? 'font-bold text-[#266554]'
                            : 'font-semibold text-[#1E1C1A]'
                        }
                      >
                        {formatNum(shop.profitPerHourWorker)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57524B]">
                      {formatNum(shop.timeFactorT)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57524B]">
                      {formatNum(shop.costFactorC)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <span
                        className={
                          shop.depletionRate <= 0.1
                            ? 'font-semibold text-[#266554]'
                            : shop.depletionRate >= 0.3
                            ? 'font-semibold text-[#A83226]'
                            : 'text-[#3D3934]'
                        }
                      >
                        {formatNum(shop.depletionRate)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
