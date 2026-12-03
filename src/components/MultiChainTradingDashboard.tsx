import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Zap,
  TrendingUp,
  Activity,
  Layers,
  Lock,
  RefreshCw,
  Play,
  Pause,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Code2,
  Cpu,
  BarChart3,
  Sliders,
  FileText,
  Search,
  Sparkles,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import {
  MIN_UNIT_TRADE_SIZE_USD,
  MIN_PROFIT_TARGET_PERCENT,
  MIN_PROFIT_TARGET_ON_UNIT_TRADE_USD,
  SUPPORTED_CHAINS_CONFIG,
  FLASH_LOAN_PROVIDERS,
  SupportedChainId,
} from "../lib/tradingCore/constants";
import {
  ScoredArbitrageOpportunity,
  ActiveConcurrentTrade,
  GlobalCoordinatorTelemetry,
} from "../lib/tradingCore/types";
import { FullTestReport } from "../../tests/testRunner";
import { OpportunitySkeleton } from "./OpportunitySkeleton";
import {
  groupCoordinatorWorkersByPerformance,
  WorkerPerformanceGroupBy,
} from "../lib/chainPerformanceGrouping";
import {
  MemoizedConcurrentTradesList,
  MemoizedSettledTradesTable,
} from "./MemoizedLiveTradeList";

export function MultiChainTradingDashboard() {
  const [activeTab, setActiveTab] = useState<
    "coordinator" | "opportunities" | "trades" | "providers" | "simulation" | "tests" | "security" | "contracts"
  >("coordinator");

  const [telemetry, setTelemetry] = useState<GlobalCoordinatorTelemetry | null>(null);
  const [opportunities, setOpportunities] = useState<ScoredArbitrageOpportunity[]>([]);
  const [activeConcurrentTrades, setActiveConcurrentTrades] = useState<ActiveConcurrentTrade[]>([]);
  const [recentTrades, setRecentTrades] = useState<ActiveConcurrentTrade[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [filterPassedOnly, setFilterPassedOnly] = useState<boolean>(false);
  const [workerGroupBy, setWorkerGroupBy] = useState<WorkerPerformanceGroupBy>("speed");
  const [executionNotice, setExecutionNotice] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Simulation state
  const [simChain, setSimChain] = useState<SupportedChainId>("Ethereum");
  const [simBorrowAmount, setSimBorrowAmount] = useState<number>(30000);
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Test Runner state
  const [testReport, setTestReport] = useState<FullTestReport | null>(null);
  const [isRunningTests, setIsRunningTests] = useState<boolean>(false);

  // AI Deep Analysis Modal state
  const [selectedOppForAI, setSelectedOppForAI] = useState<ScoredArbitrageOpportunity | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<string | null>(null);
  const [isAnalyzingAI, setIsAnalyzingAI] = useState<boolean>(false);

  // Compliance screen state
  const [screenAddress, setScreenAddress] = useState<string>("");
  const [screenResult, setScreenResult] = useState<any>(null);

  // Fetch telemetry and opportunities periodically
  const fetchDashboardData = async () => {
    try {
      const [telemetryRes, oppsRes] = await Promise.all([
        fetch("/api/trading/telemetry").then((r) => r.json()),
        fetch("/api/trading/opportunities").then((r) => r.json()),
      ]);

      if (telemetryRes.success) {
        setTelemetry(telemetryRes.telemetry);
        setActiveConcurrentTrades(telemetryRes.activeConcurrentTrades || []);
        setRecentTrades(telemetryRes.recentTrades || []);
      }

      if (oppsRes.success) {
        setOpportunities(oppsRes.opportunities || []);
      }
    } catch (e) {
      console.error("Dashboard fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 3000);
    return () => clearInterval(interval);
  }, []);

  const [isGcpAutoTrading, setIsGcpAutoTrading] = useState<boolean>(true);

  // Check cloud-trader status on mount
  useEffect(() => {
    fetch("/api/cloud-trader/status")
      .then((r) => r.json())
      .then((d) => {
        if (d?.isActive !== undefined) setIsGcpAutoTrading(Boolean(d.isActive));
      })
      .catch(() => {});
  }, []);

  const handleToggleEmergencyPause = async () => {
    if (!telemetry) return;
    const newPauseState = !telemetry.emergencyPaused;
    try {
      await fetch("/api/trading/emergency-pause", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paused: newPauseState }),
      });
      fetchDashboardData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleTrading = async () => {
    if (!telemetry) return;
    const newRunningState = !telemetry.isRunning;
    try {
      await fetch("/api/trading/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ running: newRunningState }),
      });
      fetchDashboardData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleGcpAutoTrade = async () => {
    const nextState = !isGcpAutoTrading;
    try {
      const res = await fetch("/api/cloud-trader/auto-trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoTrade: nextState, payFirstGas: true }),
      });
      const data = await res.json();
      setIsGcpAutoTrading(Boolean(data.isActive));
      setExecutionNotice({
        message: nextState
          ? "⚡ Google Cloud 24/7 Auto Trade ACTIVATED! Trading simultaneously across all 10 blockchains non-stop without human interaction."
          : "Google Cloud 24/7 Auto Trade paused.",
        type: "success",
      });
      fetchDashboardData();
    } catch (e: any) {
      console.error(e);
    }
  };

  const handleRunTests = async () => {
    setIsRunningTests(true);
    try {
      const res = await fetch("/api/trading/run-tests", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setTestReport(data.report);
      }
    } catch (e) {
      console.error("Test execution failed:", e);
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    try {
      const res = await fetch("/api/trading/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chain: simChain, borrowedAmountUSD: simBorrowAmount }),
      });
      const data = await res.json();
      if (data.success) {
        setSimResult(data.simulation);
      }
    } catch (e) {
      console.error("Simulation error:", e);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleExecuteOpportunity = async (oppId: string) => {
    setIsExecuting(true);
    try {
      const res = await fetch("/api/trading/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: oppId }),
      });
      const data = await res.json();
      if (data.success) {
        setExecutionNotice({ message: `Trade successfully executed! Flash loan repaid atomically.`, type: "success" });
        fetchDashboardData();
        setActiveTab("trades");
      } else {
        setExecutionNotice({ message: `Execution rejected by risk engine: ${data.error}`, type: "error" });
      }
    } catch (e: any) {
      console.error("Execute error:", e);
      setExecutionNotice({ message: `Execution failed: ${e?.message || "Network error"}`, type: "error" });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleDeepAIAnalysis = async (opp: ScoredArbitrageOpportunity) => {
    setSelectedOppForAI(opp);
    setAiAnalysisResult(null);
    setIsAnalyzingAI(true);
    try {
      const res = await fetch("/api/trading/ai-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunity: opp }),
      });
      const data = await res.json();
      if (data.success) {
        setAiAnalysisResult(data.analysis);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzingAI(false);
    }
  };

  const handleScreenCompliance = async () => {
    if (!screenAddress) return;
    try {
      const res = await fetch("/api/trading/compliance/screen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: screenAddress }),
      });
      const data = await res.json();
      if (data.success) {
        setScreenResult(data.result);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const displayedOpps = filterPassedOnly
    ? opportunities.filter((o) => o.passesConstraints)
    : opportunities;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* TOP INVARIANT COMPLIANCE BANNER */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 border-b border-emerald-500/30 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-semibold text-emerald-300 uppercase tracking-wider">
              Autonomous Multi-Chain Arbitrage
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Hard Invariant #1:</span>
              <span className="px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 font-mono font-bold border border-emerald-700/50">
                Unit Size &ge; $30,000/Chain ($300,000 Total)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Hard Invariant #2:</span>
              <span className="px-2 py-0.5 rounded bg-cyan-900/60 text-cyan-300 font-mono font-bold border border-cyan-700/50">
                Min Profit &ge; 1.5% ($450+)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="multichain-gcp-auto-trade-btn"
              onClick={handleToggleGcpAutoTrade}
              className={`px-3 py-1 rounded font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm border ${
                isGcpAutoTrading
                  ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-black border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] font-black hover:opacity-95"
                  : "bg-amber-950/80 hover:bg-amber-900 text-amber-300 border-amber-700/80"
              }`}
              title="Toggle Google Cloud 24/7 autonomous multi-chain trading without human interaction"
            >
              <Zap className={`w-3.5 h-3.5 ${isGcpAutoTrading ? "text-black fill-current animate-pulse" : "text-amber-400"}`} />
              <span>{isGcpAutoTrading ? "⚡ Auto Trade: ON (10 Chains 24/7)" : "⚡ Start Auto Trade"}</span>
            </button>

            <button
              onClick={handleToggleEmergencyPause}
              className={`px-3 py-1 rounded font-bold text-xs transition-colors flex items-center gap-1.5 ${
                telemetry?.emergencyPaused
                  ? "bg-red-600 hover:bg-red-700 text-white animate-pulse"
                  : "bg-red-950 hover:bg-red-900 text-red-300 border border-red-800/80"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {telemetry?.emergencyPaused ? "EMERGENCY PAUSE ENGAGED" : "EMERGENCY KILL SWITCH"}
            </button>
            <button
              onClick={handleToggleTrading}
              className={`px-3 py-1 rounded font-bold text-xs transition-colors flex items-center gap-1.5 ${
                telemetry?.isRunning
                  ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white"
              }`}
            >
              {telemetry?.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {telemetry?.isRunning ? "Pause Trading" : "Resume Trading"}
            </button>
          </div>
        </div>
      </div>

      {/* Execution Feedback Notification */}
      {executionNotice && (
        <div className={`px-4 py-2.5 text-xs font-mono flex items-center justify-between border-b ${
          executionNotice.type === "success"
            ? "bg-emerald-950/80 border-emerald-500/40 text-emerald-200"
            : "bg-rose-950/80 border-rose-500/40 text-rose-200"
        }`}>
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              {executionNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{executionNotice.message}</span>
            </div>
            <button
              onClick={() => setExecutionNotice(null)}
              className="text-slate-400 hover:text-white px-2 py-0.5"
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {/* HEADER WITH REAL-TIME STATS */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  Multi-Chain Flash Loan Arbitrage Platform
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300 border border-indigo-700/50">
                    Production v5.2
                  </span>
                </h1>
                <p className="text-xs text-slate-400">
                  Non-custodial, atomic same-block repayment, 10 blockchains, multi-provider routing &amp; KMS signer
                </p>
              </div>
            </div>
          </div>

          {/* TELEMETRY QUICK NUMBERS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Active Workers</div>
              <div className="text-base font-bold text-emerald-400 font-mono">
                {telemetry?.activeChainsCount || 10} Chains
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Simultaneous Trades</div>
              <div className="text-base font-bold text-cyan-400 font-mono">
                {activeConcurrentTrades.length} Active
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Total Borrowed</div>
              <div className="text-base font-bold text-indigo-300 font-mono">
                ${(telemetry?.totalVolumeExecutedUSD || 0).toLocaleString()}
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-lg">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Realized Net Profit</div>
              <div className="text-base font-bold text-emerald-400 font-mono">
                +${(telemetry?.totalNetProfitUSD || 0).toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="max-w-7xl mx-auto mt-4 flex items-center gap-1 overflow-x-auto pb-1 text-xs">
          {[
            { id: "coordinator", label: "Multi-Chain Coordinator", icon: Layers },
            { id: "opportunities", label: "AI Opportunity Scanner", icon: Zap },
            { id: "trades", label: "Concurrent Trades & PnL", icon: Activity },
            { id: "providers", label: "Multi-Provider Router", icon: RefreshCw },
            { id: "simulation", label: "Simulation & Dry-Run", icon: Sliders },
            { id: "tests", label: "Verification & Tests", icon: CheckCircle2 },
            { id: "security", label: "KMS & Compliance", icon: Lock },
            { id: "contracts", label: "Smart Contracts", icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-2 rounded-md font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* ==================================================================== */}
        {/* TAB 1: MULTI-CHAIN COORDINATOR */}
        {/* ==================================================================== */}
        {activeTab === "coordinator" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">
                    Global Multi-Chain Execution Coordinator
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Per-chain execution workers grouped by live performance tier across 10 blockchains · Max concurrency 80 trades
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Group workers by:</span>
                  <div
                    role="tablist"
                    aria-label="Group coordinator workers by performance metric"
                    className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800 gap-1"
                  >
                    {(
                      [
                        { id: "speed", label: "Block Speed" },
                        { id: "gas", label: "Gas Cost" },
                        { id: "profit", label: "Realized PnL" },
                        { id: "concurrency", label: "Worker Load" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={workerGroupBy === opt.id}
                        onClick={() => setWorkerGroupBy(opt.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          workerGroupBy === opt.id
                            ? "bg-slate-800 text-white font-semibold"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* PERFORMANCE-GROUPED EXECUTION WORKERS */}
              <div className="space-y-4">
                {groupCoordinatorWorkersByPerformance(
                  telemetry?.activeWorkers,
                  workerGroupBy
                ).map((group) => {
                  const toneColor =
                    group.tierTone === "optimal"
                      ? "text-emerald-400"
                      : group.tierTone === "nominal"
                      ? "text-cyan-300"
                      : "text-amber-300";

                  return (
                    <div
                      key={group.id}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 overflow-hidden"
                    >
                      <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`font-mono font-bold ${toneColor}`}>
                            {group.statusTag}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <h3 className="font-bold text-white text-sm">{group.label}</h3>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-mono text-slate-400">{group.criterion}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-400">
                          <span className="text-slate-200 font-semibold">
                            {group.summary.workerCount}{" "}
                            {group.summary.workerCount === 1 ? "worker" : "workers"}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>
                            Slots {group.summary.inFlightTotal}/{group.summary.capacityTotal}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>Avg {group.summary.avgBlockTimeSec}s block</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>Avg ${group.summary.avgGasUSD.toFixed(2)} gas</span>
                          {group.summary.totalNetProfitUSD > 0 && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">
                                ·
                              </span>
                              <span className="text-emerald-400 font-semibold">
                                +${group.summary.totalNetProfitUSD.toLocaleString()} PnL
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        {group.items.map((entry) => {
                          const statusLabel = entry.worker?.status ?? "ACTIVE";
                          return (
                            <div
                              key={entry.chainName}
                              className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-lg p-3.5 transition-colors"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <div className="font-bold text-sm text-slate-100">
                                  {entry.chainName}
                                </div>
                                <span
                                  className={`text-[11px] font-mono font-semibold ${
                                    statusLabel === "ACTIVE"
                                      ? "text-emerald-400"
                                      : statusLabel === "CONGESTED"
                                      ? "text-amber-400"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {statusLabel === "ACTIVE" ? "Active" : statusLabel}
                                </span>
                              </div>

                              <div className="space-y-1.5 text-xs font-mono tabular-nums">
                                <div className="flex justify-between text-slate-400">
                                  <span className="font-sans">Concurrent Slots</span>
                                  <span className="font-semibold text-white">
                                    {entry.inFlight} / {entry.maxConcurrency}
                                  </span>
                                </div>
                                <div className="flex justify-between text-slate-400">
                                  <span className="font-sans">Block Time</span>
                                  <span className="text-slate-200">{entry.config.blockTimeSec}s</span>
                                </div>
                                <div className="flex justify-between text-slate-400">
                                  <span className="font-sans">Base Gas</span>
                                  <span className="text-amber-300">${entry.gasUSD.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-slate-400">
                                  <span className="font-sans">Realized PnL</span>
                                  <span className="text-emerald-400 font-semibold">
                                    +${entry.totalNetProfitUSD.toLocaleString()}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono">
                                <span className="text-slate-400 truncate max-w-[140px]">
                                  {entry.config.mevRelays[0]}
                                </span>
                                <span className="text-emerald-400 font-semibold tabular-nums shrink-0">
                                  &ge; $30k/tx
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* HARD INVARIANTS AUDIT REPORT CARD */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-cyan-400" />
                Hard Trading Invariants Enforcement Status
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-950 border border-emerald-500/30">
                  <div className="flex items-center gap-2 font-bold text-emerald-300 text-sm mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Invariant 1: $30,000/Blockchain ($300,000 Total) Trade Size
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">
                    Every unit trade must borrow at least $30,000 equivalent per blockchain ($300,000 total across all
                    10 chains). Sub-$30,000 opportunities are strictly skipped. Multi-provider loans are combined so
                    that the sum is &ge; $30,000/chain, with fractional allocations rounded up.
                  </p>
                  <div className="flex items-center justify-between text-xs font-mono bg-slate-900 px-3 py-2 rounded border border-slate-800">
                    <span className="text-slate-400">Enforced by:</span>
                    <span className="text-emerald-400 font-semibold">Router.sol + RiskEngine.ts</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-slate-950 border border-cyan-500/30">
                  <div className="flex items-center gap-2 font-bold text-cyan-300 text-sm mb-1">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                    Invariant 2: 1.5% ($450+) Minimum Expected Profit
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">
                    Every unit trade must target a minimum net profit of at least 1.5% of the loan amount ($450 on
                    $30,000/chain, $4,500+ across 10 chains) calculated net of flash-loan fees, gas, slippage, bridge,
                    and MEV protection. Trades below 1.5% are skipped.
                  </p>
                  <div className="flex items-center justify-between text-xs font-mono bg-slate-900 px-3 py-2 rounded border border-slate-800">
                    <span className="text-slate-400">Enforced by:</span>
                    <span className="text-cyan-400 font-semibold">Atomic Revert on Profit &lt; 1.5%</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-slate-950 border border-indigo-500/30">
                  <div className="flex items-center gap-2 font-bold text-indigo-300 text-sm mb-1">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                    Invariant 3: Anti-Frontrun Commit Lock &amp; Zero Public Mempool
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">
                    Arbitrage transactions never touch the public P2P mempool. Calldata is bound to salted
                    commit-reveal hashes, origin locks, and strict single-block deadlines so external front-running bots
                    cannot copy or outbid payloads.
                  </p>
                  <div className="flex items-center justify-between text-xs font-mono bg-slate-900 px-3 py-2 rounded border border-slate-800">
                    <span className="text-slate-400">Enforced by:</span>
                    <span className="text-indigo-400 font-semibold">Router.sol + MevBlockShield.ts</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-slate-950 border border-purple-500/30">
                  <div className="flex items-center gap-2 font-bold text-purple-300 text-sm mb-1">
                    <CheckCircle2 className="w-4 h-4 text-purple-400" />
                    Invariant 4: Intra-Block Isolation &amp; MEV Bot Shield
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">
                    Prohibits builder bundle merging, targets Top-of-Block Exclusive slots, aborts at $0 gas if prior
                    trades in the block shift pool state &gt; 15 bps, checks pre-balance delta, and resets ERC-20
                    allowances to 0 atomically.
                  </p>
                  <div className="flex items-center justify-between text-xs font-mono bg-slate-900 px-3 py-2 rounded border border-slate-800">
                    <span className="text-slate-400">Enforced by:</span>
                    <span className="text-purple-400 font-semibold">MevBlockShield + Private Relays</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 2: AI OPPORTUNITY SCANNER & 8-D SCORING */}
        {/* ==================================================================== */}
        {activeTab === "opportunities" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Algorithmic &amp; AI Opportunity Detection Stream
                </h2>
                <p className="text-xs text-slate-400">
                  Scored across 8 core dimensions: Profitability, Gas, Slippage, Liquidity depth, Bridge cost, MEV risk,
                  Protocol risk, Latency.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterPassedOnly}
                    onChange={(e) => setFilterPassedOnly(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-0"
                  />
                  <span>Show Hard Filters Passed Only</span>
                </label>

                <button
                  onClick={fetchDashboardData}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            </div>

            {/* OPPORTUNITY CARDS */}
            <div className="space-y-3">
              {isLoading && displayedOpps.length === 0 ? (
                <OpportunitySkeleton count={3} variant="multichain" />
              ) : displayedOpps.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs animate-fade-in">
                  No opportunities match the current filter criteria.
                </div>
              ) : (
                displayedOpps.map((opp, idx) => {
                  const passes = opp.passesConstraints;

                  return (
                    <div
                      key={opp.id}
                      className={`p-5 rounded-xl border transition-all duration-300 animate-fade-in ${
                        passes
                          ? "bg-slate-900/90 border-emerald-500/40 hover:border-emerald-500/70"
                          : "bg-slate-900/40 border-slate-800/80 opacity-75"
                      }`}
                      style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
                    >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* LEFT: Route Info */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-base font-mono">{opp.pair}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs font-semibold">
                            {opp.chain}
                          </span>
                          <span className="text-xs text-slate-400">
                            {opp.buyExchange} &rarr; {opp.sellExchange}
                          </span>

                          {passes ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[11px] font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              PASSED HARD FILTERS
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800 text-[11px] font-semibold flex items-center gap-1">
                              <XCircle className="w-3 h-3 text-red-400" />
                              SKIPPED: {opp.scorecard.filterStatus}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                          <div>
                            Unit Size:{" "}
                            <span
                              className={`font-mono font-bold ${
                                opp.candidateUnitSizeUSD >= MIN_UNIT_TRADE_SIZE_USD
                                  ? "text-emerald-400"
                                  : "text-red-400"
                              }`}
                            >
                              ${opp.candidateUnitSizeUSD.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            Spread: <span className="font-mono text-white">{opp.spreadPercent}%</span>
                          </div>
                          <div>
                            Gross:{" "}
                            <span className="font-mono text-slate-300">
                              +${(opp.estimatedNetProfitUSD + Object.values(opp.breakdown).reduce<number>((acc, val) => acc + Number(val), 0)).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            Total Deductions:{" "}
                            <span className="font-mono text-red-300">
                              -${Object.values(opp.breakdown).reduce<number>((acc, val) => acc + Number(val), 0).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            Net Profit:{" "}
                            <span
                              className={`font-mono font-bold ${
                                opp.estimatedNetProfitPct >= MIN_PROFIT_TARGET_PERCENT
                                  ? "text-emerald-400"
                                  : "text-red-400"
                              }`}
                            >
                              +${opp.estimatedNetProfitUSD.toLocaleString()} ({opp.estimatedNetProfitPct}%)
                            </span>
                          </div>
                        </div>

                        {/* SKIP REASON IF NOT PASSING */}
                        {!passes && opp.scorecard.skipReason && (
                          <div className="text-xs text-amber-300/90 bg-amber-950/40 border border-amber-800/40 px-3 py-1.5 rounded mt-2 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{opp.scorecard.skipReason}</span>
                          </div>
                        )}
                      </div>

                      {/* RIGHT: Actions & Score */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        {/* 8-D COMPOSITE SCORE BADGE */}
                        <div className="text-center bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-semibold">AI Risk Score</div>
                          <div className="text-lg font-bold font-mono text-emerald-400">
                            {opp.scorecard.compositeScore}
                            <span className="text-xs text-slate-500">/100</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDeepAIAnalysis(opp)}
                            className="px-3 py-2 rounded bg-indigo-950 hover:bg-indigo-900 text-indigo-300 border border-indigo-800 text-xs font-medium flex items-center gap-1 transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                            AI Audit
                          </button>

                          <button
                            onClick={() => handleExecuteOpportunity(opp.id)}
                            disabled={!passes || isExecuting}
                            className={`px-4 py-2 rounded font-bold text-xs flex items-center gap-1.5 transition-colors ${
                              passes
                                ? "bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-950"
                                : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                            }`}
                          >
                            <Play className="w-3.5 h-3.5" />
                            Execute Unit Trade
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* PROVIDER LEGS MINI STRIP */}
                    <div className="mt-3 pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">Flash Loan Providers ({opp.providers.length}):</span>
                        {opp.providers.map((p, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[11px]"
                          >
                            {p.providerName}: ${p.amountUSD.toLocaleString()} (fee: {p.feePercent}%)
                          </span>
                        ))}
                      </div>

                      <div className="text-[11px] text-slate-500">
                        Private Relay: <span className="text-emerald-400 font-semibold">{opp.chain} Shield Relay</span>
                      </div>
                    </div>
                  </div>
                );
              }))}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 3: CONCURRENT TRADES & REALIZED PNL */}
        {/* ==================================================================== */}
        {activeTab === "trades" && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                Concurrent In-Flight Unit Trades ({activeConcurrentTrades.length})
              </h2>
              <p className="text-xs text-slate-400 mb-4">
                Unit trades executing simultaneously across multiple blockchains ($300,000 total across 10 chains). Each
                chain trade is strictly &ge; $30,000 with atomic same-block repayment.
              </p>

              <MemoizedConcurrentTradesList trades={activeConcurrentTrades} />
            </div>

            {/* RECENT SETTLED TRADES HISTORY (React.memo isolated) */}
            <MemoizedSettledTradesTable recentTrades={recentTrades} />
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 4: MULTI-PROVIDER FLASH LOAN ROUTER */}
        {/* ==================================================================== */}
        {activeTab === "providers" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-emerald-400" />
                Multi-Provider Flash Loan Adapters &amp; Liquidity Pools
              </h2>
              <p className="text-xs text-slate-400 mb-4">
                The router compares availability, fees, limits, and repayment rules across providers. For unit trades
                (&ge; $30,000/chain, $300,000 across 10 chains), it selects or combines providers to optimize capital
                efficiency and minimize borrow fees.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(FLASH_LOAN_PROVIDERS).map(([id, p]) => (
                  <div key={id} className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-sm text-white">{p.name}</div>
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-mono font-bold">
                        {p.feePercent === 0 ? "0.00% ZERO FEE" : `${p.feePercent}% FEE`}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-slate-400">
                      <div className="flex justify-between">
                        <span>Available Liquidity:</span>
                        <span className="font-mono text-white">${p.availableLiquidityUSD.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Repayment Rule:</span>
                        <span className="font-mono text-emerald-300">{p.repaymentRule}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Multi-Combining:</span>
                        <span className="text-slate-200">Supported</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                      Supported Chains:{" "}
                      <span className="text-slate-300 font-semibold">{p.supportedChains.join(", ")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 5: SIMULATION & DRY-RUN INSPECTOR */}
        {/* ==================================================================== */}
        {activeTab === "simulation" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                Pre-Trade Unit Trade Simulation &amp; Dry-Run Inspector
              </h2>
              <p className="text-xs text-slate-400 mb-4">
                Simulate flash loan borrowing and arbitrage execution before broadcasting live transactions. Strictly tests
                the $30,000/blockchain unit trade size ($300,000 across 10 chains) and 1.5% minimum net profit target.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Target Blockchain</label>
                  <select
                    value={simChain}
                    onChange={(e) => setSimChain(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white"
                  >
                    {Object.keys(SUPPORTED_CHAINS_CONFIG).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Borrow Size USD (Constraint: &ge; $30,000/chain • $300,000 Fleet)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={simBorrowAmount}
                      onChange={(e) => setSimBorrowAmount(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white font-mono"
                    />
                    <button
                      onClick={() => setSimBorrowAmount(30000)}
                      className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs rounded text-slate-300 whitespace-nowrap"
                    >
                      $30k Min
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="w-full sm:w-auto px-5 py-2.5 rounded bg-cyan-600 hover:bg-cyan-500 font-bold text-xs text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSimulating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Run Full Dry-Run Simulation
              </button>

              {simResult && (
                <div className="mt-6 p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-white">Simulation Verdict:</span>
                    <span
                      className={`px-3 py-1 rounded text-xs font-bold font-mono ${
                        simResult.economics.meetsProfitTarget && simResult.economics.meetsUnitSize
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                          : "bg-red-950 text-red-300 border border-red-800"
                      }`}
                    >
                      {simResult.verdict}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2 rounded bg-slate-900 border border-slate-800">
                      <div className="text-slate-400">Total Borrowed</div>
                      <div className="font-mono font-bold text-white">
                        ${simResult.borrowPlan.totalBorrowedUSD.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800">
                      <div className="text-slate-400">Total Deductions</div>
                      <div className="font-mono font-bold text-red-400">
                        ${simResult.economics.totalCostsUSD.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800">
                      <div className="text-slate-400">Net Profit</div>
                      <div className="font-mono font-bold text-emerald-400">
                        +${simResult.economics.netProfitUSD.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800">
                      <div className="text-slate-400">Net Margin %</div>
                      <div className="font-mono font-bold text-cyan-300">
                        {simResult.economics.netProfitPercent}%
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 font-mono text-xs text-slate-400 bg-slate-900 p-3 rounded border border-slate-800">
                    <div className="font-bold text-slate-300 mb-1 text-[11px] uppercase tracking-wider">
                      Execution Trace Log:
                    </div>
                    {simResult.dryRunTrace.map((step: string, i: number) => (
                      <div key={i} className="text-slate-300">
                        {step}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 6: AUTOMATED VERIFICATION & TEST RUNNER */}
        {/* ==================================================================== */}
        {activeTab === "tests" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Automated Test Suite (Unit, Integration, Fork &amp; Adversarial)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Execute programmatic assertions verifying the $30k/chain ($300k total) trade size, 1.5% profit
                    target, multi-provider atomicity, and adversarial defenses.
                  </p>
                </div>

                <button
                  onClick={handleRunTests}
                  disabled={isRunningTests}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs text-white rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isRunningTests ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  Execute All Tests
                </button>
              </div>

              {testReport ? (
                <div className="space-y-4">
                  <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-lg text-xs font-semibold text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{testReport.summary}</span>
                  </div>

                  <div className="space-y-2">
                    {testReport.results.map((res, i) => (
                      <div
                        key={i}
                        className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-300">
                              {res.category}
                            </span>
                            <span className="font-semibold text-white">{res.name}</span>
                          </div>
                          <p className="text-slate-400 text-[11px]">{res.details}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-slate-500 font-mono text-[11px]">{res.durationMs}ms</span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              res.passed
                                ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                                : "bg-red-950 text-red-400 border border-red-800"
                            }`}
                          >
                            {res.passed ? "PASSED" : "FAILED"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-slate-500 text-xs border border-dashed border-slate-800 rounded-lg">
                  Click &ldquo;Execute All Tests&rdquo; to run the test suite and verify all acceptance criteria.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 7: KMS KEY MANAGEMENT & COMPLIANCE */}
        {/* ==================================================================== */}
        {activeTab === "security" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* KEY MANAGEMENT (HSM / KMS) */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-400" />
                  Key Management (HSM / KMS Enclave)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The platform operates with zero plaintext private keys. All transaction bundles and flash loan callbacks
                  are signed within an isolated Hardware Security Module (Google Cloud KMS / EAL6+ Enclave).
                </p>

                <div className="space-y-2 text-xs font-mono bg-slate-950 p-3 rounded border border-slate-800">
                  <div className="text-slate-400">
                    KMS Key URI:{" "}
                    <span className="text-slate-200">
                      projects/quantum-flashloan/locations/europe-west2/keyRings/hsm-ring
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Algorithm: <span className="text-emerald-400 font-bold">ECDSA_P256 + Kyber-1024 (PQC)</span>
                  </div>
                  <div className="text-slate-400">
                    Signing Mode: <span className="text-cyan-300">EIP-712 Structured Enclave Signer</span>
                  </div>
                </div>
              </div>

              {/* COMPLIANCE & SANCTIONS SCREENING */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-cyan-400" />
                  Compliance &amp; OFAC Sanctions Screening
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Real-time screening hook against the OFAC Specially Designated Nationals (SDN) list and jurisdictional
                  AML restrictions.
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter wallet address (0x...)"
                    value={screenAddress}
                    onChange={(e) => setScreenAddress(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-white font-mono"
                  />
                  <button
                    onClick={handleScreenCompliance}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 rounded text-xs font-bold text-white transition-colors"
                  >
                    Screen
                  </button>
                </div>

                {screenResult && (
                  <div
                    className={`p-3 rounded text-xs ${
                      screenResult.allowed
                        ? "bg-emerald-950/60 border border-emerald-800 text-emerald-300"
                        : "bg-red-950/60 border border-red-800 text-red-300"
                    }`}
                  >
                    <div className="font-bold mb-1">
                      {screenResult.allowed ? "Screening Clean: Approved" : "Screening Flagged: Prohibited"}
                    </div>
                    <div>{screenResult.reasons.join(", ")}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 8: SMART CONTRACTS & SOURCE CODE */}
        {/* ==================================================================== */}
        {activeTab === "contracts" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                Smart Contract Suite &amp; On-Chain Verification
              </h2>
              <p className="text-xs text-slate-400 mb-4">
                Non-custodial smart contracts located in <code>/contracts</code> enforcing the $30,000/chain unit trade
                size ($300,000 total) and 1.5% minimum profit target on-chain.
              </p>

              <div className="space-y-4">
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                  <div className="font-bold text-sm text-emerald-300 font-mono mb-2">
                    contracts/MultiProviderFlashLoanRouter.sol
                  </div>
                  <pre className="text-[11px] font-mono text-slate-300 bg-slate-900 p-3 rounded overflow-x-auto max-h-72">
{`uint256 public constant MIN_UNIT_TRADE_SIZE_USDC = 30_000 * 1e6; // $30,000 USDC/chain ($300k/10 chains)
uint256 public constant MIN_PROFIT_BPS = 150; // 1.5% = 150 bps ($450 on $30k)
uint256 public constant MAX_INTRA_BLOCK_DRIFT_BPS = 15; // Intra-block isolation ceiling

function commitTradeIntent(bytes32 commitHash) external whenNotPaused { ... }

function executeProtectedUnitTrade(..., uint256 targetBlock, bytes32 salt, uint256 expectedPoolPriceX96, uint256 currentPoolPriceX96)
    external nonReentrant whenNotPaused returns (uint256 netProfit)
{
    require(targetBlock == 0 || block.number <= targetBlock, "STALE_BLOCK_DISPLACEMENT");
    require(tx.origin == msg.sender || isAuthorizedRelayer[msg.sender], "UNAUTHORIZED_ORIGIN_FRONTRUN");
    // 1. Verify unit trade size >= $30,000/chain & intra-block drift <= 15 bps
    require(totalBorrowed >= MIN_UNIT_TRADE_SIZE_USDC, "BELOW_UNIT_TRADE_SIZE: Min $30k/chain required");
    // 2. Wipe DEX allowance to 0 & verify preBalance delta + net profit >= 1.5%
    IERC20(token).approve(targetDex, 0);
    require(netProfit >= requiredNetProfit, "BELOW_MIN_PROFIT_TARGET: Net profit < 1.5%");
}`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL: AI DEEP STRATEGY AUDIT */}
      {selectedOppForAI && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base text-white">Gemini AI Quantitative Strategy Audit</h3>
              </div>
              <button
                onClick={() => setSelectedOppForAI(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="text-xs space-y-2 bg-slate-950 p-3 rounded border border-slate-800 font-mono">
              <div className="text-slate-400">
                Route: <span className="text-white">{selectedOppForAI.pair}</span> ({selectedOppForAI.chain})
              </div>
              <div className="text-slate-400">
                Unit Size:{" "}
                <span className="text-emerald-400 font-bold">
                  ${selectedOppForAI.candidateUnitSizeUSD.toLocaleString()}
                </span>
              </div>
              <div className="text-slate-400">
                Net Profit:{" "}
                <span className="text-cyan-300 font-bold">
                  +${selectedOppForAI.estimatedNetProfitUSD.toLocaleString()} ({selectedOppForAI.estimatedNetProfitPct}%)
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-300 bg-slate-950 p-4 rounded border border-slate-800 min-h-[160px] whitespace-pre-wrap leading-relaxed">
              {isAnalyzingAI ? (
                <div className="flex items-center justify-center py-10 gap-2 text-indigo-400">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Generating deep quantitative risk audit...
                </div>
              ) : (
                aiAnalysisResult || "No analysis available"
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
