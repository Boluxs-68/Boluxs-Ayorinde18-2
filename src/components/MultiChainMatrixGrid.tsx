import React, { useMemo, useState } from "react";
import {
  Zap,
  Activity,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Search,
  LayoutGrid,
  Table2,
  X,
} from "lucide-react";
import {
  ArbitrageOpportunity,
  Blockchain,
  CloudTraderStatus,
} from "../types";
import { mainnetSocketClient, MainnetSocketState } from "../lib/mainnetSockets";
import {
  buildChainConnectionSnapshots,
  groupChainConnectionsByPerformance,
  PerformanceGroupByMode,
  PerformanceHealthFilter,
  PerformanceTierTone,
  ChainConnectionSnapshot,
} from "../lib/chainPerformanceGrouping";

interface MultiChainMatrixGridProps {
  mainnetSocketState?: MainnetSocketState;
  cloudTraderStatus?: CloudTraderStatus | null;
  isAutoTradeActive?: boolean;
  onToggleAutoTrade?: () => void;
  onTriggerSimultaneousCycle?: () => void;
  onOpenMainnetSecurity?: (tab?: any) => void;
  onOpenMultiChainBlitz?: () => void;
  selectedChainFilters?: Blockchain[];
  onToggleChainFilter?: (chain: Blockchain) => void;
  onSetChainFilters?: (chains: Blockchain[]) => void;
  opportunities?: ArbitrageOpportunity[];
  autoCompound?: boolean;
  autoCompoundGasPercent?: number;
}

const GROUP_MODE_OPTIONS: { id: PerformanceGroupByMode; label: string }[] = [
  { id: "latency", label: "Latency Tier" },
  { id: "gas", label: "Gas Efficiency" },
  { id: "yield", label: "Net Yield" },
  { id: "throughput", label: "Throughput" },
];

const HEALTH_FILTER_OPTIONS: { id: PerformanceHealthFilter; label: string }[] = [
  { id: "all", label: "All Chains" },
  { id: "optimal", label: "Sub-10ms Optimal" },
  { id: "attention", label: "10ms+ / Monitor" },
];

function getTierAccentClasses(tone: PerformanceTierTone) {
  if (tone === "optimal") {
    return {
      text: "text-emerald-400",
      border: "border-emerald-500/25",
      badgeText: "text-emerald-300",
    };
  }
  if (tone === "nominal") {
    return {
      text: "text-cyan-400",
      border: "border-cyan-500/25",
      badgeText: "text-cyan-300",
    };
  }
  return {
    text: "text-amber-400",
    border: "border-amber-500/25",
    badgeText: "text-amber-300",
  };
}

function getPrimaryMetricForMode(
  item: ChainConnectionSnapshot,
  mode: PerformanceGroupByMode
): { label: string; value: string; toneClass: string } {
  if (mode === "gas") {
    return {
      label: "Gas Cost",
      value: `$${item.gasUSD.toFixed(2)}`,
      toneClass:
        item.gasUSD < 0.5
          ? "text-emerald-400"
          : item.gasUSD <= 2.0
          ? "text-cyan-300"
          : "text-amber-300",
    };
  }
  if (mode === "yield") {
    return {
      label: "Est. Net ROI",
      value: `+${item.estNetRoiPct.toFixed(2)}%`,
      toneClass:
        item.estNetRoiPct >= 1.8
          ? "text-emerald-400"
          : item.estNetRoiPct >= 1.68
          ? "text-cyan-300"
          : "text-amber-300",
    };
  }
  if (mode === "throughput") {
    return {
      label: "Stream Rate",
      value: `${item.packetsPerSec} pkt/s`,
      toneClass:
        item.packetsPerSec >= 175
          ? "text-emerald-400"
          : item.packetsPerSec >= 125
          ? "text-cyan-300"
          : "text-amber-300",
    };
  }
  return {
    label: "Socket RTT",
    value: `${item.latencyMs}ms`,
    toneClass:
      item.latencyMs < 10
        ? "text-emerald-400"
        : item.latencyMs <= 12
        ? "text-cyan-300"
        : "text-amber-300",
  };
}

export const MultiChainMatrixGrid: React.FC<MultiChainMatrixGridProps> = ({
  mainnetSocketState,
  cloudTraderStatus,
  isAutoTradeActive = true,
  onToggleAutoTrade,
  onTriggerSimultaneousCycle,
  onOpenMainnetSecurity,
  onOpenMultiChainBlitz,
  selectedChainFilters = [],
  onToggleChainFilter,
  onSetChainFilters,
  opportunities = [],
  autoCompound = true,
  autoCompoundGasPercent = 15,
}) => {
  const coldVaultSplitPct = autoCompound ? Math.max(0, 100 - autoCompoundGasPercent) : 100;
  const hotGasSplitPct = autoCompound ? autoCompoundGasPercent : 0;

  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [isTriggering, setIsTriggering] = useState<boolean>(false);
  const [lastTriggerNotice, setLastTriggerNotice] = useState<string | null>(null);

  // Performance-grouped view state
  const [groupBy, setGroupBy] = useState<PerformanceGroupByMode>("latency");
  const [healthFilter, setHealthFilter] = useState<PerformanceHealthFilter>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const socketMap = mainnetSocketState?.chainSockets || {};
  const gasGweiMap = mainnetSocketState?.chainGasGwei || {};
  const gasUSDMap = mainnetSocketState?.chainGasUSD || {};
  const latency = mainnetSocketState?.latencyMs || 11;
  const isConnected = mainnetSocketState?.connected ?? true;

  const allSnapshots = useMemo(
    () =>
      buildChainConnectionSnapshots({
        socketMap,
        gasGweiMap,
        gasUSDMap,
        opportunities,
      }),
    [socketMap, gasGweiMap, gasUSDMap, opportunities]
  );

  const overallSummary = useMemo(() => {
    const count = allSnapshots.length || 1;
    const latencies = allSnapshots.map((s) => s.latencyMs);
    const connectedCount = allSnapshots.filter((s) => s.status === "CONNECTED").length;
    const optimalCount = allSnapshots.filter((s) => s.isOptimalHealth).length;
    return {
      totalChains: allSnapshots.length,
      connectedCount,
      optimalCount,
      minLatencyMs: Math.min(...latencies),
      maxLatencyMs: Math.max(...latencies),
      avgLatencyMs: Number((latencies.reduce((a, b) => a + b, 0) / count).toFixed(1)),
      totalPacketsPerSec: Math.round(
        allSnapshots.reduce((sum, s) => sum + s.packetsPerSec, 0)
      ),
      totalMempoolTxs: Math.round(
        allSnapshots.reduce((sum, s) => sum + s.mempoolPendingTxs, 0)
      ),
      avgGasUSD: Number(
        (allSnapshots.reduce((sum, s) => sum + s.gasUSD, 0) / count).toFixed(2)
      ),
      avgYieldPct: Number(
        (allSnapshots.reduce((sum, s) => sum + s.estNetRoiPct, 0) / count).toFixed(2)
      ),
    };
  }, [allSnapshots]);

  const filteredSnapshots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSnapshots.filter((item) => {
      if (healthFilter === "optimal" && !item.isOptimalHealth) return false;
      if (healthFilter === "attention" && item.isOptimalHealth) return false;
      if (q) {
        const haystack =
          `${item.chain} ${item.nativeToken} ${item.bestPair} ${item.bestBuyDex} ${item.bestSellDex} ${item.flashProvider} ${item.mevRelay}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allSnapshots, healthFilter, searchQuery]);

  const groupedConnections = useMemo(
    () => groupChainConnectionsByPerformance(filteredSnapshots, groupBy),
    [filteredSnapshots, groupBy]
  );

  const handleManualPulse = async () => {
    setIsTriggering(true);
    try {
      const sentViaWs = mainnetSocketClient.sendAction("TRIGGER_CYCLE");
      if (!sentViaWs) {
        await fetch("/api/cloud-trader/trigger-cycle", { method: "POST" });
      }
      setLastTriggerNotice("Cycle dispatched across all 10 blockchains simultaneously.");
      setTimeout(() => setLastTriggerNotice(null), 4000);
      onTriggerSimultaneousCycle?.();
    } catch (e) {
      console.error("Pulse trigger error:", e);
    } finally {
      setTimeout(() => setIsTriggering(false), 800);
    }
  };

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleToggleGroupChains = (groupChains: Blockchain[]) => {
    if (groupChains.length === 0) return;
    const allInGroupSelected = groupChains.every((c) => selectedChainFilters.includes(c));
    if (onSetChainFilters) {
      if (allInGroupSelected) {
        onSetChainFilters(selectedChainFilters.filter((c) => !groupChains.includes(c)));
      } else {
        const next = new Set<Blockchain>([...selectedChainFilters, ...groupChains]);
        onSetChainFilters(Array.from(next));
      }
      return;
    }
    if (onToggleChainFilter) {
      groupChains.forEach((chain) => {
        const isSelected = selectedChainFilters.includes(chain);
        if (allInGroupSelected && isSelected) onToggleChainFilter(chain);
        if (!allInGroupSelected && !isSelected) onToggleChainFilter(chain);
      });
    }
  };

  const handleResetViewFilters = () => {
    setSearchQuery("");
    setHealthFilter("all");
  };

  return (
    <section
      aria-label="Blockchain connections grouped by performance metrics"
      className="w-full rounded-xl bg-[#060b14] border border-white/10 p-4 sm:p-5 space-y-4"
    >
      {/* Top Bar: Title + Live Unboxed Telemetry + Operational Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-base font-bold text-white tracking-tight">
              Blockchain Connections by Performance
            </h3>
            <span className="text-xs font-mono tabular-nums text-emerald-400 font-semibold">
              {overallSummary.connectedCount}/{overallSummary.totalChains} Connected
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums mt-1">
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isConnected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              WebSocket {isConnected ? "Connected" : "Connecting"} · {latency}ms RTT
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Cycle #{cloudTraderStatus?.currentCycle || 1}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>10 Mainnets Parallel</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {onToggleAutoTrade && (
            <button
              type="button"
              onClick={onToggleAutoTrade}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${
                isAutoTradeActive
                  ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40"
                  : "bg-white/5 hover:bg-white/10 text-slate-300 border-white/10"
              }`}
              title="Toggle hands-free 24/7 multi-chain execution"
            >
              <Zap
                className={`w-3.5 h-3.5 ${
                  isAutoTradeActive ? "text-emerald-400 fill-current" : "text-slate-400"
                }`}
              />
              <span>{isAutoTradeActive ? "Auto Trade: On" : "Auto Trade: Off"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleManualPulse}
            disabled={isTriggering}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs font-mono transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
            title="Trigger an immediate simultaneous cycle across all 10 blockchains"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTriggering ? "animate-spin" : ""}`} />
            <span>{isTriggering ? "Dispatching..." : "Pulse All 10 Chains"}</span>
          </button>

          {onOpenMainnetSecurity && (
            <button
              type="button"
              onClick={() => onOpenMainnetSecurity("sockets-enclave")}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 text-xs font-mono transition-colors cursor-pointer hidden md:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Inspect Sockets & ZK-Enclave Attestation"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Enclave</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-colors cursor-pointer shrink-0"
            title={isExpanded ? "Collapse connections panel" : "Expand connections panel"}
            aria-label={isExpanded ? "Collapse connections panel" : "Expand connections panel"}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {lastTriggerNotice && (
        <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{lastTriggerNotice}</span>
        </div>
      )}

      {/* 4-Column Flat Performance Summary Strip (Single Elevation, Hairline Dividers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        <div className="py-3 pr-4">
          <div className="text-[11px] text-slate-400 font-medium">Socket Connectivity</div>
          <div className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">
            {overallSummary.connectedCount} / {overallSummary.totalChains} Active
          </div>
          <div className="text-[11px] font-mono tabular-nums text-emerald-400 mt-0.5">
            {overallSummary.minLatencyMs}ms – {overallSummary.maxLatencyMs}ms RTT range
          </div>
        </div>

        <div className="py-3 lg:px-4">
          <div className="text-[11px] text-slate-400 font-medium">Mean Network Latency</div>
          <div className="text-lg font-bold font-mono tabular-nums text-cyan-300 mt-0.5">
            {overallSummary.avgLatencyMs}ms Avg
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
            {overallSummary.optimalCount} chains under 10ms
          </div>
        </div>

        <div className="py-3 pr-4 lg:px-4">
          <div className="text-[11px] text-slate-400 font-medium">Aggregate Throughput</div>
          <div className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">
            {overallSummary.totalPacketsPerSec.toLocaleString()} pkt/s
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
            {overallSummary.totalMempoolTxs.toLocaleString()} pending mempool txs
          </div>
        </div>

        <div className="py-3 lg:pl-4">
          <div className="text-[11px] text-slate-400 font-medium">Execution Economics</div>
          <div className="text-lg font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
            +{overallSummary.avgYieldPct.toFixed(2)}% Avg Net
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
            ${overallSummary.avgGasUSD.toFixed(2)} avg gas per tx
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4">
          {/* Performance Grouping & Filter Toolbar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Group By Segmented Control */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
                  Group by:
                </span>
                <div
                  role="tablist"
                  aria-label="Group blockchain connections by performance metric"
                  className="inline-flex items-center p-1 rounded-lg bg-[#03060c] border border-white/10 gap-1 overflow-x-auto"
                >
                  {GROUP_MODE_OPTIONS.map((opt) => {
                    const active = groupBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setGroupBy(opt.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? "bg-white/15 text-white font-semibold"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Health Filter Segmented Control */}
              <div className="inline-flex items-center p-1 rounded-lg bg-[#03060c] border border-white/10 gap-1">
                {HEALTH_FILTER_OPTIONS.map((opt) => {
                  const active = healthFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHealthFilter(opt.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-cyan-500/20 text-cyan-200 font-semibold"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Controls: Search + Active Opportunity Filter Indicator + View Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              {selectedChainFilters.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSetChainFilters?.([])}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/35 text-xs font-mono font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  title="Clear active blockchain opportunity filters"
                >
                  <span>{selectedChainFilters.length} Filtered</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="relative flex-1 sm:flex-initial sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter chain, DEX, relay..."
                  aria-label="Filter blockchain connections"
                  className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[#03060c] border border-white/10 focus:border-cyan-500/50 focus:outline-none text-xs text-slate-200 placeholder:text-slate-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear connection search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center p-1 rounded-lg bg-[#03060c] border border-white/10 gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === "cards"
                      ? "bg-white/15 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                  title="Grouped cards layout"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grouped Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === "table"
                      ? "bg-white/15 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                  title="Dense performance comparison table"
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>Comparison Table</span>
                </button>
              </div>
            </div>
          </div>

          {/* Empty State if Filters Match Nothing */}
          {groupedConnections.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-lg border border-white/10 bg-[#040810] space-y-2.5">
              <div className="text-sm font-semibold text-slate-200">
                No blockchain connections match your current filters
              </div>
              <p className="text-xs text-slate-400">
                Adjust your performance health filter or search term to inspect live socket metrics across all 10 chains.
              </p>
              <button
                type="button"
                onClick={handleResetViewFilters}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            /* Performance-Grouped Sections */
            <div className="space-y-4">
              {groupedConnections.map((group) => {
                const tone = getTierAccentClasses(group.tierTone);
                const isGroupCollapsed = Boolean(collapsedGroups[group.id]);
                const groupChainIds = group.items.map((i) => i.chain);
                const allGroupSelected =
                  groupChainIds.length > 0 &&
                  groupChainIds.every((c) => selectedChainFilters.includes(c));
                const someGroupSelected =
                  !allGroupSelected &&
                  groupChainIds.some((c) => selectedChainFilters.includes(c));

                return (
                  <div
                    key={group.id}
                    className={`rounded-lg border ${tone.border} bg-[#040810] overflow-hidden`}
                  >
                    {/* Group Header Bar */}
                    <div className="px-4 py-3 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-white/[0.02]">
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <span className={`text-xs font-mono font-bold ${tone.text}`}>
                          {group.statusTag}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <h4 className="text-sm font-bold text-white tracking-tight">
                          {group.label}
                        </h4>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          {group.criterion}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                        {/* Group Aggregate Telemetry (Unboxed, Tabular Numerals) */}
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-400">
                          <span className="text-slate-200 font-semibold">
                            {group.summary.chainCount}{" "}
                            {group.summary.chainCount === 1 ? "chain" : "chains"}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>Avg {group.summary.avgLatencyMs}ms</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>{group.summary.totalPacketsPerSec.toLocaleString()} pkt/s</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>Avg Gas ${group.summary.avgGasUSD.toFixed(2)}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="text-emerald-400 font-semibold">
                            +{group.summary.avgNetRoiPct.toFixed(2)}% ROI
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {(onToggleChainFilter || onSetChainFilters) && (
                            <button
                              type="button"
                              onClick={() => handleToggleGroupChains(groupChainIds)}
                              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                allGroupSelected
                                  ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
                                  : someGroupSelected
                                  ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/30"
                                  : "bg-white/5 hover:bg-white/10 text-slate-300 border-white/10"
                              }`}
                              title="Filter live arbitrage opportunities to all chains in this performance tier"
                            >
                              {allGroupSelected ? "Clear Tier Filter" : "Filter Tier"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleGroupCollapse(group.id)}
                            className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
                            aria-label={isGroupCollapsed ? `Expand ${group.label}` : `Collapse ${group.label}`}
                          >
                            {isGroupCollapsed ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronUp className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Group Body */}
                    {!isGroupCollapsed && (
                      viewMode === "cards" ? (
                        <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                          {group.items.map((item) => {
                            const primary = getPrimaryMetricForMode(item, groupBy);
                            const isSelected = selectedChainFilters.includes(item.chain);
                            const isDimmed =
                              selectedChainFilters.length > 0 && !isSelected;

                            return (
                              <div
                                key={item.chain}
                                onClick={
                                  onToggleChainFilter
                                    ? () => onToggleChainFilter(item.chain)
                                    : undefined
                                }
                                className={`rounded-lg border p-3.5 bg-[#080f1c] transition-colors space-y-3 ${
                                  isSelected
                                    ? "border-cyan-400 bg-cyan-950/20"
                                    : "border-white/10 hover:border-white/25"
                                } ${isDimmed ? "opacity-50" : ""} ${
                                  onToggleChainFilter ? "cursor-pointer" : ""
                                }`}
                              >
                                {/* Card Title Row */}
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-bold text-sm text-white truncate">
                                      {item.chain}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-400 mt-0.5 flex items-center gap-1.5">
                                      <span
                                        className={
                                          item.status === "CONNECTED"
                                            ? "text-emerald-400"
                                            : "text-amber-400"
                                        }
                                      >
                                        {item.status === "CONNECTED" ? "Connected" : item.status}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="text-slate-300">{item.bestPair}</span>
                                    </div>
                                  </div>

                                  <div className="text-right shrink-0">
                                    <div
                                      className={`text-sm font-bold font-mono tabular-nums ${primary.toneClass}`}
                                    >
                                      {primary.value}
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono">
                                      {primary.label}
                                    </div>
                                  </div>
                                </div>

                                {/* Hairline 2x2 Tabular Metrics Grid (Zero Nested Cards) */}
                                <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2.5 border-t border-white/10 text-xs font-mono tabular-nums">
                                  <div>
                                    <div className="text-[10px] text-slate-500">RTT / Rate</div>
                                    <div className="text-slate-200 font-semibold">
                                      {item.latencyMs}ms · {item.packetsPerSec} pkt/s
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-[10px] text-slate-500">Gas Fee</div>
                                    <div className="text-amber-300 font-semibold">
                                      ${item.gasUSD.toFixed(2)} · {item.gasGwei} Gwei
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-[10px] text-slate-500">Est. Net ($30k)</div>
                                    <div className="text-emerald-400 font-semibold">
                                      +${item.estNetProfitUSD.toLocaleString()} ({item.estNetRoiPct}%)
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-[10px] text-slate-500">Mempool / Block</div>
                                    <div className="text-slate-300">
                                      {item.mempoolPendingTxs} tx · {item.blockTimeSec}s
                                    </div>
                                  </div>
                                </div>

                                {/* Route & Block Height Footer */}
                                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                                  <div className="flex items-center gap-1 min-w-0 truncate">
                                    <span className="truncate text-slate-300">{item.bestBuyDex}</span>
                                    <ArrowRight className="w-3 h-3 text-cyan-400 shrink-0" />
                                    <span className="truncate text-emerald-300">{item.bestSellDex}</span>
                                  </div>
                                  <span className="text-slate-400 tabular-nums shrink-0">
                                    #{item.blockHeight.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* Dense Comparison Table Mode */
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-white/10 text-[11px] text-slate-400 font-medium bg-white/[0.015]">
                                <th className="py-2.5 px-4">Blockchain</th>
                                <th className="py-2.5 px-3">Status</th>
                                <th className="py-2.5 px-3 text-right">RTT</th>
                                <th className="py-2.5 px-3 text-right">Throughput</th>
                                <th className="py-2.5 px-3 text-right">Mempool</th>
                                <th className="py-2.5 px-3 text-right">Gas Cost</th>
                                <th className="py-2.5 px-3">Primary Route</th>
                                <th className="py-2.5 px-3 text-right">Est. Net ($30k)</th>
                                <th className="py-2.5 px-4 text-right">Block Height</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                              {group.items.map((item) => {
                                const isSelected = selectedChainFilters.includes(item.chain);
                                return (
                                  <tr
                                    key={item.chain}
                                    onClick={
                                      onToggleChainFilter
                                        ? () => onToggleChainFilter(item.chain)
                                        : undefined
                                    }
                                    className={`h-10 transition-colors ${
                                      isSelected
                                        ? "bg-cyan-500/15 text-white"
                                        : "hover:bg-white/[0.04] text-slate-200"
                                    } ${onToggleChainFilter ? "cursor-pointer" : ""}`}
                                  >
                                    <td className="py-2 px-4 font-sans font-semibold text-white whitespace-nowrap">
                                      {item.chain}
                                    </td>
                                    <td className="py-2 px-3 whitespace-nowrap">
                                      <span
                                        className={
                                          item.status === "CONNECTED"
                                            ? "text-emerald-400"
                                            : "text-amber-400"
                                        }
                                      >
                                        {item.status === "CONNECTED" ? "Connected" : item.status}
                                      </span>
                                    </td>
                                    <td
                                      className={`py-2 px-3 text-right font-semibold ${
                                        item.latencyMs < 10
                                          ? "text-emerald-400"
                                          : item.latencyMs <= 12
                                          ? "text-cyan-300"
                                          : "text-amber-300"
                                      }`}
                                    >
                                      {item.latencyMs}ms
                                    </td>
                                    <td className="py-2 px-3 text-right text-slate-300">
                                      {item.packetsPerSec} pkt/s
                                    </td>
                                    <td className="py-2 px-3 text-right text-slate-400">
                                      {item.mempoolPendingTxs} tx
                                    </td>
                                    <td className="py-2 px-3 text-right text-amber-300">
                                      ${item.gasUSD.toFixed(2)}
                                    </td>
                                    <td className="py-2 px-3 font-sans text-slate-300 whitespace-nowrap">
                                      {item.bestPair} · {item.bestBuyDex} &rarr; {item.bestSellDex}
                                    </td>
                                    <td className="py-2 px-3 text-right text-emerald-400 font-semibold whitespace-nowrap">
                                      +${item.estNetProfitUSD.toLocaleString()} ({item.estNetRoiPct}%)
                                    </td>
                                    <td className="py-2 px-4 text-right text-slate-400">
                                      #{item.blockHeight.toLocaleString()}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Summary Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-white/10 text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Unit Floor: <strong className="text-slate-200">$30,000 / chain ($300,000 / 10 chains)</strong> · Target: <strong className="text-emerald-300">1.50% Min Net ($450+)</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 tabular-nums">
          <span>
            Vault Split: <strong className="text-cyan-300">{coldVaultSplitPct}% Cold Vault</strong> /{" "}
            <strong className="text-amber-300">{hotGasSplitPct}% Hot Gas</strong>
          </span>
          {onOpenMultiChainBlitz && (
            <button
              type="button"
              onClick={onOpenMultiChainBlitz}
              className="text-cyan-400 hover:text-cyan-200 underline cursor-pointer ml-1 whitespace-nowrap"
            >
              Configure Blitz
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
