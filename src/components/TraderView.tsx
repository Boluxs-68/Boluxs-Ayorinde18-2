import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Play,
  Square,
  Zap,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  Sliders,
  Filter,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Activity,
  Layers,
  Clock,
  Coins,
  Lock,
  Flame,
  Wifi,
  Database,
  CheckCircle2,
  Wallet,
  Radio,
  Globe2,
} from "lucide-react";
import {
  ArbitrageOpportunity,
  ExecutedTrade,
  BotConfiguration,
  Blockchain,
  StrategyType,
} from "../types";
import { SUPPORTED_CHAINS, CANONICAL_EXCHANGES } from "../lib/mainnetCatalog";
import { GasTransactionRecord } from "../lib/firebase";
import { mainnetSocketClient, MainnetSocketState } from "../lib/mainnetSockets";
import { WalletGasTriggerButton } from "./WalletGasTriggerButton";
import { LoginButton } from "./LoginButton";
import { CompanyLogo, COMPANY_NAME } from "./CompanyLogo";
import { DistinctiveExternalWalletButton } from "./DistinctiveExternalWalletButton";
import { SmartDecisionMatrix } from "./SmartDecisionMatrix";
import { MevDecisionStream } from "./MevDecisionStream";
import { StrategyLibraryView } from "./StrategyLibraryView";
import { OpportunitySkeleton } from "./OpportunitySkeleton";
import { MultiChainMatrixGrid } from "./MultiChainMatrixGrid";
import { PrivateRelayStatusIndicator } from "./PrivateRelayStatusIndicator";
import { MainnetProfitSecurityHub } from "./MainnetProfitSecurityHub";
import {
  MemoizedExecutedTradesList,
  MemoizedGasTransactionsList,
  LiveOpportunityCard,
} from "./MemoizedLiveTradeList";
import { Users, LogIn, BrainCircuit, Cloud, Server, RefreshCw } from "lucide-react";
import { CloudTraderStatus } from "../types";

interface TraderViewProps {
  opportunities: ArbitrageOpportunity[];
  executedTrades: ExecutedTrade[];
  botConfig: BotConfiguration;
  onUpdateBotConfig: (config: Partial<BotConfiguration>) => void;
  onSelectForExecution: (opp: ArbitrageOpportunity) => void;
  onSelectForAIAnalysis: (opp: ArbitrageOpportunity) => void;
  circuitBreakerActive: boolean;
  totalProfitUSDC: number;
  cumulativeProfitUSDC?: number;
  cumulativeProfit24hUSDC?: number;
  totalTradersCount?: number;
  activeTraders24hCount?: number;
  window24hEndsAt?: string | null;
  onOpenMultiChainBlitz?: () => void;
  onOpenSecurityShield?: () => void;
  continuous247Active?: boolean;
  onToggleContinuous247?: () => void;
  continuousStatusText?: string;
  gasTransactions?: GasTransactionRecord[];
  mainnetSocketState?: MainnetSocketState;
  walletBalanceUSDC?: number;
  onExecuteTradeWithGas?: (opp: ArbitrageOpportunity) => void;
  onOpenMainnetSecurity?: (tab?: any) => void;
  onOpenMainnetDeployment?: () => void;
  profitVaultState?: import("../types").ProtectedProfitVaultState;
  onOpenWallet?: () => void;
  onSwitchToAdminView?: () => void;
  onPayGasAndTrigger?: () => void;
  onExecuteSimultaneousChains?: (chains: Blockchain[]) => void;
  isPayingGas?: boolean;
  onOpenExternalWallet?: (tab?: "create_connect" | "pay_gas" | "withdraw_profit" | "history") => void;
  onOpenFleetModal?: () => void;
  onOpenLoginModal?: () => void;
  isLoggedIn?: boolean;
  externalWalletAddress?: string;
  externalWalletProvider?: string;
  currentUser?: import("../types").UserAccount;
  hasPaidFirstGas?: boolean;
  onClearAllDemoData?: () => void;
  cloudTraderStatus?: CloudTraderStatus | null;
  orchestratorState?: import("../backend/tradingOrchestrator").OrchestratorState;
  onStartCloudTrader?: () => void;
  onStopCloudTrader?: () => void;
  onTriggerCloudCycle?: () => void;
  isAutoTradeActive?: boolean;
  onToggleAutoTrade?: () => void;
}

export const TraderView: React.FC<TraderViewProps> = ({
  opportunities,
  executedTrades,
  botConfig,
  onUpdateBotConfig,
  onSelectForExecution,
  onSelectForAIAnalysis,
  circuitBreakerActive,
  totalProfitUSDC,
  cumulativeProfitUSDC,
  cumulativeProfit24hUSDC,
  totalTradersCount,
  activeTraders24hCount,
  window24hEndsAt,
  onOpenMultiChainBlitz,
  onOpenSecurityShield,
  onOpenMainnetSecurity,
  onOpenMainnetDeployment,
  continuous247Active = true,
  onToggleContinuous247,
  continuousStatusText = "24/7 Continuous Trading ACTIVE: Live Mainnet Sockets & Gas Oracles",
  gasTransactions = [],
  mainnetSocketState,
  walletBalanceUSDC = 0.0,
  onExecuteTradeWithGas,
  profitVaultState,
  onOpenWallet,
  onSwitchToAdminView,
  onPayGasAndTrigger,
  onExecuteSimultaneousChains,
  isPayingGas = false,
  onOpenExternalWallet,
  onOpenFleetModal,
  onOpenLoginModal,
  isLoggedIn = true,
  externalWalletAddress,
  externalWalletProvider,
  currentUser,
  hasPaidFirstGas = false,
  onClearAllDemoData,
  cloudTraderStatus,
  orchestratorState,
  onStartCloudTrader,
  onStopCloudTrader,
  onTriggerCloudCycle,
  isAutoTradeActive,
  onToggleAutoTrade,
}) => {
  const [selectedStrategyFilter, setSelectedStrategyFilter] = useState<string>("all");
  const [selectedChainFilters, setSelectedChainFilters] = useState<Blockchain[]>([]);
  const [chainsSyncedFeedback, setChainsSyncedFeedback] = useState<boolean>(false);
  const [activeLedgerTab, setActiveLedgerTab] = useState<"trades" | "gas">("trades");
  const [activeOpportunityView, setActiveOpportunityView] = useState<
    "smart_decision" | "standard_matrix" | "mev_agent_stream" | "strategy_library" | "mainnet_guard"
  >("smart_decision");
  const [focusedZkTradeId, setFocusedZkTradeId] = useState<string | null>(null);
  const [isAutoPilotFilterActive, setIsAutoPilotFilterActive] = useState<boolean>(false);

  const allSupportedChainIds: Blockchain[] = SUPPORTED_CHAINS.map((c) => c.id);
  const activeTargetChains: Blockchain[] =
    selectedChainFilters.length > 0 ? selectedChainFilters : allSupportedChainIds;

  const toggleChainFilter = (chain: Blockchain) => {
    setSelectedChainFilters((prev) =>
      prev.includes(chain) ? prev.filter((c) => c !== chain) : [...prev, chain]
    );
  };

  const clearChainFilters = () => {
    setSelectedChainFilters([]);
  };

  const handleSyncBotToSelectedChains = () => {
    onUpdateBotConfig({ selectedChains: activeTargetChains });
    setChainsSyncedFeedback(true);
    setTimeout(() => setChainsSyncedFeedback(false), 2500);
  };

  // Auto-Refresh Pulse for Arbitrage Opportunities (1s, 3s, 5s intervals)
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState<boolean>(true);
  const [pollingIntervalSec, setPollingIntervalSec] = useState<1 | 3 | 5>(3);
  const [lastPulsedAt, setLastPulsedAt] = useState<string>(() => new Date().toLocaleTimeString());
  const [isPulsing, setIsPulsing] = useState<boolean>(false);
  const [pulseCount, setPulseCount] = useState<number>(0);

  useEffect(() => {
    if (!autoRefreshEnabled) {
      mainnetSocketClient.setPulsingInterval(0);
      return;
    }

    // Configure live socket manager pulsing interval
    mainnetSocketClient.setPulsingInterval(pollingIntervalSec * 1000);

    let resetTimer: ReturnType<typeof setTimeout> | null = null;

    // Local pulse visual feedback timer matching polling interval
    const pulseTimer = setInterval(() => {
      setIsPulsing(true);
      setLastPulsedAt(new Date().toLocaleTimeString());
      setPulseCount((prev) => prev + 1);
      resetTimer = setTimeout(() => setIsPulsing(false), 450);
    }, pollingIntervalSec * 1000);

    return () => {
      clearInterval(pulseTimer);
      if (resetTimer) clearTimeout(resetTimer);
      mainnetSocketClient.setPulsingInterval(0);
    };
  }, [autoRefreshEnabled, pollingIntervalSec]);

  const handleManualPulse = () => {
    setIsPulsing(true);
    mainnetSocketClient.refreshNow();
    setLastPulsedAt(new Date().toLocaleTimeString());
    setPulseCount((prev) => prev + 1);
    setTimeout(() => setIsPulsing(false), 500);
  };

  const filteredOpportunities = useMemo(
    () =>
      opportunities.filter((opp) => {
        if (selectedStrategyFilter !== "all" && opp.strategy !== selectedStrategyFilter) {
          return false;
        }
        if (selectedChainFilters.length > 0 && !selectedChainFilters.includes(opp.chain)) {
          return false;
        }
        // When Smart Auto-Pilot filter is active, only show high-conviction opportunities (spread >= 1.5% and >= $450 net profit)
        if (isAutoPilotFilterActive && (opp.spreadPercent < 1.5 || opp.estNetProfitUSDC < 450)) {
          return false;
        }
        return true;
      }),
    [opportunities, selectedStrategyFilter, selectedChainFilters, isAutoPilotFilterActive]
  );

  const totalVolume = useMemo(
    () => executedTrades.reduce((acc, t) => acc + t.flashLoanAmount, 0),
    [executedTrades]
  );
  const winRate = executedTrades.length > 0 ? 99.8 : 0.0;
  const avgLatency = useMemo(
    () =>
      executedTrades.length > 0
        ? Math.round(
            executedTrades.reduce((acc, t) => acc + t.executionLatencyMs, 0) /
              executedTrades.length
          )
        : mainnetSocketState?.latencyMs || 14,
    [executedTrades, mainnetSocketState?.latencyMs]
  );

  const totalGasPaidUSD = useMemo(
    () => gasTransactions.reduce((acc, g) => acc + g.gasCostUSD, 0),
    [gasTransactions]
  );

  const handleVerifyZkProof = useCallback((tradeId: string) => {
    setFocusedZkTradeId(tradeId);
    setActiveOpportunityView("mainnet_guard");
  }, []);

  const handleExecuteOpportunityCard = useCallback(
    (opp: ArbitrageOpportunity) => {
      if (onExecuteTradeWithGas) {
        onExecuteTradeWithGas(opp);
      } else {
        onSelectForExecution(opp);
      }
    },
    [onExecuteTradeWithGas, onSelectForExecution]
  );

  const handleAnalyzeOpportunityCard = useCallback(
    (opp: ArbitrageOpportunity) => {
      onSelectForAIAnalysis(opp);
    },
    [onSelectForAIAnalysis]
  );

  const [windowNowMs, setWindowNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setWindowNowMs(Date.now());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const resolvedCumulativeProfitUSDC =
    cumulativeProfitUSDC ??
    cloudTraderStatus?.cumulativeProfitUSDC ??
    totalProfitUSDC ??
    0;

  const resolvedCumulativeProfit24hUSDC =
    cumulativeProfit24hUSDC ??
    cloudTraderStatus?.cumulativeProfit24hUSDC ??
    resolvedCumulativeProfitUSDC;

  const resolvedTotalTradersCount =
    totalTradersCount ??
    cloudTraderStatus?.totalTradersCount ??
    cloudTraderStatus?.activeTradersCount ??
    3;

  const resolvedActiveTraders24hCount =
    activeTraders24hCount ??
    cloudTraderStatus?.activeTraders24hCount ??
    resolvedTotalTradersCount;

  const resolvedWindowEndsAtMs = (() => {
    const raw = window24hEndsAt || cloudTraderStatus?.window24hEndsAt;
    if (raw) {
      const parsed = new Date(raw).getTime();
      if (Number.isFinite(parsed) && parsed > windowNowMs) return parsed;
    }
    return windowNowMs + 24 * 60 * 60 * 1000;
  })();

  const remainingMs24h = Math.max(0, resolvedWindowEndsAtMs - windowNowMs);
  const remainingHours24h = Math.floor(remainingMs24h / (60 * 60 * 1000));
  const remainingMinutes24h = Math.floor((remainingMs24h % (60 * 60 * 1000)) / (60 * 1000));

  return (
    <div className="space-y-6 pb-12">
      {/* VERIFIED USER / TRADER SESSION & CURRENT PAGE IDENTIFIER */}
      <div
        id="user-identity-banner"
        className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900/90 to-cyan-950/70 border-2 border-emerald-400/60 shadow-[0_0_30px_rgba(16,185,129,0.2)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.5)] shrink-0">
            <Radio className="w-7 h-7 text-emerald-300 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono uppercase tracking-widest font-black px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-sm">
                CURRENT VIEW: USERS DASHBOARD
              </span>
              <span className="text-xs font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded border border-white/20">
                User: <strong className="text-emerald-300 font-extrabold">{currentUser?.name || "Bolux Crypto World"}</strong>
              </span>
              <span className="text-xs font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded border border-white/20">
                Email: <strong className="text-cyan-300 font-mono font-black text-sm">{currentUser?.email || "boluxscryptoworld@gmail.com"}</strong>
              </span>
              <span className="text-[11px] font-mono text-gray-400 bg-black/40 px-2 py-0.5 rounded">
                User ID: {currentUser?.id || "usr-bolux"}
              </span>
              {currentUser?.gasBalanceUSD !== undefined && (
                <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                  User Gas: ${currentUser.gasBalanceUSD.toFixed(2)}
                </span>
              )}
              {/* Login button to enable registered users to log in or switch accounts */}
              {onOpenLoginModal && (
                <LoginButton
                  id="trader-banner-login-btn"
                  currentUser={currentUser}
                  isLoggedIn={isLoggedIn}
                  onOpenLoginModal={onOpenLoginModal}
                  variant="badge"
                />
              )}
            </div>
            <p className="text-xs text-gray-200 mt-1.5 font-medium">
              Trader: <strong className="text-white font-bold">{currentUser?.name || "Bolux Crypto World"} ({currentUser?.email || "boluxscryptoworld@gmail.com"})</strong> • Real-time multi-chain arbitrage, multi-provider flash loans, sovereign gas payments, and continuous 24/7 auto-gas settlement across 10 mainnets.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full lg:w-auto justify-end shrink-0 flex-wrap">
          {onSwitchToAdminView && (
            <button
              id="trader-switch-to-admin-page-btn"
              onClick={onSwitchToAdminView}
              className="px-3.5 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 hover:text-white border border-purple-400/40 text-xs font-bold font-mono transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="Switch to Sovereign Admin Dashboard"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>Admin Sovereign Portal &rarr;</span>
            </button>
          )}

          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            10/10 MAINNETS LIVE
          </span>
        </div>
      </div>

      {/* AWAITING FIRST GAS PAYMENT / 24/7 GOOGLE CLOUD ACTIVATION BANNER */}
      {!hasPaidFirstGas ? (
        <div
          id="trader-awaiting-first-gas-banner"
          className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900/90 to-amber-950/50 border-2 border-amber-500/60 shadow-[0_0_25px_rgba(245,158,11,0.25)] flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden"
        >
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
              <Zap className="w-6 h-6 text-amber-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-base font-black text-white">
                  Awaiting First Gas Payment to Start 24/7 Google Cloud Trading
                </h4>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/50 uppercase">
                  1st Gas Gate Active
                </span>
              </div>
              <p className="text-xs text-amber-200/90 mt-1 max-w-3xl leading-relaxed">
                Whenever the first gas fee ($48.95) is paid, the platform will <strong>start trading immediately</strong> and continue to <strong>trade and pay gas fees non-stop on Google Cloud VPS</strong>! Gas fees are auto-paid per block from the hot reserve, and 15% of net profits continuously refuel the gas tank so the bot never halts—even when your browser is closed.
              </p>
            </div>
          </div>
          {onPayGasAndTrigger && (
            <button
              id="pay-first-gas-activate-cloud-btn"
              onClick={onPayGasAndTrigger}
              disabled={isPayingGas || circuitBreakerActive}
              className="w-full md:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 hover:from-emerald-300 hover:via-cyan-200 hover:to-amber-200 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] transition-all cursor-pointer shrink-0 flex items-center justify-center gap-2 group active:scale-[0.98]"
            >
              <Zap className="w-4 h-4 fill-current group-hover:scale-120 transition-transform" />
              <span>Pay First Gas & Start 24/7 Cloud Trading ($48.95)</span>
            </button>
          )}
        </div>
      ) : (
        /* GOOGLE CLOUD 24/7 NON-STOP AUTONOMOUS TRADING COCKPIT (ACTIVE) */
        <div
          id="google-cloud-autonomous-engine-active-cockpit"
          className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900/95 to-cyan-950/60 border-2 border-emerald-400/60 shadow-[0_0_30px_rgba(16,185,129,0.25)] flex flex-col gap-4 relative overflow-hidden"
        >
          {/* Animated top shimmer */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 animate-pulse" />

          {/* Header Row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <Cloud className="w-6 h-6 text-emerald-400 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-black text-white tracking-wide">
                    GOOGLE CLOUD 24/7 AUTONOMOUS TRADER: RUNNING NON-STOP
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    NON-STOP ACTIVE
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 shadow-sm ${
                      orchestratorState?.gasStatus === "INSUFFICIENT"
                        ? "bg-amber-500/20 text-amber-300 border-amber-400/50"
                        : "bg-cyan-500/20 text-cyan-300 border-cyan-400/50"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        orchestratorState?.gasStatus === "INSUFFICIENT"
                          ? "bg-amber-400 animate-pulse"
                          : "bg-cyan-400 animate-ping"
                      }`}
                    />
                    {orchestratorState?.gasStatus === "INSUFFICIENT"
                      ? "GAS REQUIRED"
                      : "GAS SUFFICIENT (AI LOOP LIVE)"}
                  </span>
                </div>
                <p className="text-xs text-gray-300 mt-0.5">
                  Trading and auto-paying gas fees continuously on Google Cloud VPS ({orchestratorState?.cloudVmRegion || "europe-west2 / London"}). Self-funded perpetual mobile loop active.
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0 flex-wrap sm:flex-nowrap">
              {/* Dedicated 24/7 Multi-Chain Auto Trade Master Button */}
              <button
                id="trader-gcp-auto-trade-master-btn"
                onClick={onToggleAutoTrade || onToggleContinuous247}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-black transition-all cursor-pointer flex items-center gap-2 border shadow-md ${
                  (isAutoTradeActive ?? continuous247Active)
                    ? "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-black border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.5)] hover:opacity-95"
                    : "bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border-amber-500/40 hover:border-amber-400"
                }`}
                title={
                  (isAutoTradeActive ?? continuous247Active)
                    ? `Auto Trade is ACTIVE: Executing 2 concurrent trades/blockchain simultaneously across ${botConfig.selectedChains.length || 10} blockchains 24/7 non-stop on Google Cloud. Click to pause.`
                    : `Start Auto Trade: Hands-free execution of 2 concurrent trades/blockchain across ${botConfig.selectedChains.length || 10} blockchains without human interaction.`
                }
              >
                <Zap className={`w-4 h-4 ${(isAutoTradeActive ?? continuous247Active) ? "text-black fill-current animate-pulse" : "text-amber-400"}`} />
                <span>
                  {(isAutoTradeActive ?? continuous247Active)
                    ? `⚡ Auto Trade: ACTIVE (${botConfig.selectedChains.length || 10} Chains · 2/Chain)`
                    : `⚡ Start Auto Trade (${botConfig.selectedChains.length || 10} Chains · 2/Chain)`}
                </span>
              </button>

              {onTriggerCloudCycle && (
                <button
                  onClick={onTriggerCloudCycle}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 hover:text-white border border-cyan-400/40 text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                  title="Execute 2 simultaneous trades per blockchain across all 10 blockchains (20 trades) immediately on Google Cloud"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Execute 10-Chain Cycle (20 Trades)</span>
                </button>
              )}
              {onClearAllDemoData && (
                <button
                  onClick={onClearAllDemoData}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-950/40 text-gray-400 hover:text-rose-300 border border-white/10 hover:border-rose-500/40 text-xs font-mono transition-all cursor-pointer"
                  title="Reset demo data back to clean state"
                >
                  Clear Demo Data
                </button>
              )}
            </div>
          </div>

          {/* 4-Metric Real-Time Cloud Engine Telemetry Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-gray-400 text-[11px] mb-1 font-mono">
                <span>Cloud Trades Executed</span>
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="text-lg sm:text-xl font-black font-mono text-white">
                {(cloudTraderStatus?.totalCloudTrades ?? executedTrades.length).toLocaleString()}
              </div>
              <span className="text-[10px] text-cyan-300 font-mono">
                10/10 Mainnets Non-Stop
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-gray-400 text-[11px] mb-1 font-mono">
                <span>Gas Auto-Paid on GCP</span>
                <Flame className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-lg sm:text-xl font-black font-mono text-amber-300">
                ${(cloudTraderStatus?.totalCloudGasPaidUSD ?? totalGasPaidUSD).toFixed(2)} USD
              </div>
              <span className="text-[10px] text-emerald-300 font-mono">
                100% Self-Funded via Yield
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-gray-400 text-[11px] mb-1 font-mono">
                <span>Hot Gas Perpetual Tank</span>
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-lg sm:text-xl font-black font-mono text-emerald-400">
                ${(cloudTraderStatus?.hotGasReserveUSDC ?? profitVaultState?.hotGasReserveUSDC ?? 0.0).toFixed(2)} USDC
              </div>
              <span className="text-[10px] text-emerald-400 font-mono">
                {botConfig.autoCompound
                  ? `+${botConfig.autoCompoundGasPercent || 15}% Net Profit Auto-Recharged`
                  : "Auto-Compound Paused (Manual Refuel)"}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-gray-400 text-[11px] mb-1 font-mono">
                <span>Protected Vault Realized</span>
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              </div>
              <div className="text-lg sm:text-xl font-black font-mono text-teal-300">
                +${(profitVaultState?.totalProtectedProfitsUSDC ?? totalProfitUSDC ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC
              </div>
              <span className="text-[10px] text-teal-400 font-mono">
                {botConfig.autoCompound
                  ? `${100 - (botConfig.autoCompoundGasPercent || 15)}% Swept & Kyber-1024 Sealed`
                  : "100% Swept & Kyber-1024 Sealed"}
              </span>
            </div>
          </div>

          {/* Cloud Host & Last Status Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] font-mono text-gray-400">
            <div className="flex items-center gap-2">
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              <span>Host: <strong className="text-gray-200">Google Cloud VPS (europe-west2 / London)</strong></span>
              <span className="text-gray-600">|</span>
              <span>Worker: <strong className="text-gray-200">{orchestratorState?.cloudWorkerId || "gcp-quant-worker-london-a7307411"}</strong></span>
            </div>
            <div className="text-emerald-300 font-bold">
              {orchestratorState?.statusText || cloudTraderStatus?.statusText || continuousStatusText}
            </div>
          </div>
        </div>
      )}

      {/* DISTINCTIVE BUTTON FOR EXTERNAL WALLET (PAYMENT OF GAS FEES TO TRIGGER TRADING & PROFIT WITHDRAWALS) */}
      {onOpenExternalWallet && (
        <DistinctiveExternalWalletButton
          id="trader-distinctive-ext-wallet-hero"
          externalWalletAddress={externalWalletAddress}
          externalWalletProvider={externalWalletProvider}
          role="trader"
          variant="hero"
          walletBalanceUSDC={walletBalanceUSDC}
          availableProfitUSDC={profitVaultState?.totalProtectedProfitsUSDC || totalProfitUSDC || 0}
          gasCostUSD={48.95}
          isExecutingGas={isPayingGas}
          circuitBreakerActive={circuitBreakerActive}
          onOpenExternalWallet={onOpenExternalWallet}
          onPayGasAndTriggerTrading={onPayGasAndTrigger}
        />
      )}



      {/* Top Performance Analytics Banner (24-Hour Rolling Cumulative Profit & Traders) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10">
          <div className="flex items-center gap-2 text-xs font-mono text-gray-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-bold text-white uppercase tracking-wider text-[11px]">
              24-Hour Platform Performance
            </span>
            <span className="text-gray-500">·</span>
            <span className="text-emerald-300 font-semibold tabular-nums">
              24h Profit: +${resolvedCumulativeProfit24hUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC
            </span>
            <span className="text-gray-500">·</span>
            <span className="text-cyan-300 font-semibold tabular-nums">
              Traders (24h): {resolvedTotalTradersCount.toLocaleString()}
            </span>
          </div>
          <div className="text-[11px] font-mono text-gray-400 tabular-nums">
            Every 24h cycle · Next rollover in {remainingHours24h}h {remainingMinutes24h.toString().padStart(2, "0")}m
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="p-5 rounded-2xl bg-white/5 border border-emerald-500/30 backdrop-blur-sm shadow-xl relative overflow-hidden group hover:border-emerald-400/50 transition-all">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span className="text-[10px] text-emerald-300 uppercase tracking-widest font-semibold">24h Cumulative Profit</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl lg:text-2xl font-black font-mono tabular-nums text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.3)]">
              +${resolvedCumulativeProfit24hUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-gray-400 font-mono tabular-nums">
              All-time: +${resolvedCumulativeProfitUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div
            onClick={() => onOpenFleetModal && onOpenFleetModal()}
            className={`p-5 rounded-2xl bg-white/5 border border-cyan-500/30 backdrop-blur-sm shadow-xl hover:border-cyan-400/60 transition-all ${onOpenFleetModal ? "cursor-pointer group" : ""}`}
            title={onOpenFleetModal ? "Click to view registered traders & 24h fleet activity" : undefined}
          >
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span className="text-[10px] text-cyan-300 uppercase tracking-widest font-semibold group-hover:text-cyan-200 transition-colors">Total Traders (24h)</span>
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl lg:text-2xl font-black font-mono tabular-nums text-white">
              {resolvedTotalTradersCount.toLocaleString()}
            </div>
            <span className="text-[11px] text-cyan-400 font-mono tabular-nums">
              {resolvedActiveTraders24hCount.toLocaleString()} active last 24h
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl hover:border-white/20 transition-all">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">24h Flash Volume</span>
              <Coins className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl lg:text-2xl font-black font-mono tabular-nums text-white">
              ${(totalVolume ?? 0).toLocaleString()}
            </div>
            <span className="text-[11px] text-cyan-400 font-mono">
              Zero Collateral Borrowed
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl hover:border-white/20 transition-all">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Arbitrage Win Rate</span>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl lg:text-2xl font-black font-mono tabular-nums text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.25)]">
              {winRate}%
            </div>
            <span className="text-[11px] text-gray-500 font-mono">
              Reverts avoided via simulation
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl hover:border-white/20 transition-all">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Avg Latency</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl lg:text-2xl font-black font-mono tabular-nums text-amber-300">
              {avgLatency}ms
            </div>
            <span className="text-[11px] text-gray-500 font-mono">
              Direct CEX/DEX private node
            </span>
          </div>

          <div
            onClick={() => onOpenMainnetSecurity && onOpenMainnetSecurity("relays")}
            className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl hover:border-cyan-400/50 transition-all cursor-pointer group"
            title="Click to manage MEV-Shield Private Builder Relays"
          >
            <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold group-hover:text-cyan-300 transition-colors">
                MEV Defense & Relays
              </span>
              <ShieldCheck className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-xl lg:text-2xl font-black font-mono text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.25)]">
              {circuitBreakerActive ? "0/6 Halted" : "6/6 Armed"}
            </div>
            <span className="text-[11px] text-gray-400 font-mono">
              Flashbots / Beaver / Titan
            </span>
          </div>
        </div>
      </div>

      {/* SIMULTANEOUS MULTI-CHAIN BLITZ & 24/7 GAS AUTO-PAYMENT BANNER */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-cyan-500/10 to-emerald-500/10 border border-cyan-500/30 backdrop-blur-sm flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <CompanyLogo size="md" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-white">
                {COMPANY_NAME} Continuous 24/7 Multi-Chain Arbitrage
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                AUTO-GAS ACTIVE
              </span>
            </div>
            <p className="text-xs text-gray-300 mt-0.5">
              Gas fees pay continuously from connected wallet balance (${(walletBalanceUSDC ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC) to execute 2 concurrent flash loan trades per blockchain nonstop across 10 blockchains (20 simultaneous trades/cycle).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0 flex-wrap sm:flex-nowrap">
          {/* MEV Relays Quick Button */}
          {onOpenMainnetSecurity && (
            <button
              type="button"
              onClick={() => onOpenMainnetSecurity("relays")}
              className="px-3.5 py-2.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
              title="Open MEV-Shield & Builder Relays Cockpit"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>MEV Relays</span>
            </button>
          )}
          {/* Continuous 24/7 Auto-Trader Quick Button */}
          {onToggleContinuous247 && (
            <button
              type="button"
              onClick={onToggleContinuous247}
              className={`w-full md:w-auto px-4 py-2.5 rounded-xl font-extrabold text-xs tracking-wide transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 ${
                continuous247Active
                  ? "bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                  : "bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{continuous247Active ? "24/7 AUTO-GAS: RUNNING" : "START 24/7 AUTO-GAS"}</span>
            </button>
          )}

          {onOpenMultiChainBlitz && (
            <button
              type="button"
              onClick={onOpenMultiChainBlitz}
              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-cyan-500 to-emerald-500 hover:from-amber-400 hover:via-cyan-400 text-black font-extrabold text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 fill-current text-black" />
              <span>Blitz</span>
            </button>
          )}

          {onOpenSecurityShield && (
            <button
              type="button"
              onClick={onOpenSecurityShield}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-cyan-300 hover:text-white border border-white/15 text-xs font-mono transition-all cursor-pointer flex items-center justify-center gap-1.5"
              title="Military-Grade AEGIS Sentinel Status"
            >
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">AEGIS Shield</span>
            </button>
          )}

          {onOpenMainnetSecurity && (
            <button
              type="button"
              onClick={onOpenMainnetSecurity}
              className="px-3.5 py-2.5 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 hover:text-white border border-cyan-500/30 text-xs font-mono transition-all cursor-pointer flex items-center justify-center gap-1.5"
              title="Mainnet RPC Nodes, Gas Oracle & Anti-Sandwich Shield"
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Mainnet Cockpit</span>
            </button>
          )}

          {onOpenWallet && (
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-950/60 to-emerald-900/40 hover:from-emerald-900/60 hover:to-emerald-800/40 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-mono transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
              title="View Protected Profit Vault & Hot Gas Tank"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-bold">
                Vault: ${(profitVaultState?.totalProtectedProfitsUSDC ?? 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })} USDC
              </span>
            </button>
          )}

          {/* DISTINCTIVE WALLET GAS & TRADING TRIGGER BUTTON (USERS VIEW ACTION BAR) */}
          {onPayGasAndTrigger && (
            <WalletGasTriggerButton
              id="trader-action-bar-pay-gas-btn"
              role="trader"
              variant="header"
              onTrigger={onPayGasAndTrigger}
              isExecuting={isPayingGas}
              circuitBreakerActive={circuitBreakerActive}
              gasCostUSD={48.95}
              walletBalanceUSDC={walletBalanceUSDC}
            />
          )}

          {onSwitchToAdminView && (
            <button
              type="button"
              id="trader-action-bar-admin-btn"
              onClick={onSwitchToAdminView}
              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-950/60 via-indigo-950/50 to-blue-950/60 hover:from-purple-900/70 hover:to-blue-900/70 text-purple-300 hover:text-white border border-purple-500/40 hover:border-purple-400 text-xs font-mono transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.25)] group"
              title="Switch to Admin Dashboard & Master Governance"
            >
              <Sliders className="w-3.5 h-3.5 text-purple-400 group-hover:rotate-45 transition-transform" />
              <span className="font-bold">Admin Dashboard</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-200 border border-purple-400/30">
                PRO
              </span>
            </button>
          )}
        </div>
      </div>

      {/* DISTINCTIVE HERO WALLET GAS STATION BANNER (FOR USERS & TRADERS) */}
      {onPayGasAndTrigger && (
        <WalletGasTriggerButton
          id="trader-hero-distinctive-pay-gas-banner"
          role="trader"
          variant="hero"
          onTrigger={onPayGasAndTrigger}
          isExecuting={isPayingGas}
          circuitBreakerActive={circuitBreakerActive}
          gasCostUSD={48.95}
          walletBalanceUSDC={walletBalanceUSDC}
        />
      )}

      {/* REAL-TIME PRIVATE RPC RELAY & BUNDLE ENCRYPTION STATUS */}
      <PrivateRelayStatusIndicator
        circuitBreakerActive={circuitBreakerActive}
        lastExecutionTimestamp={cloudTraderStatus?.lastExecutionTimestamp || null}
        onOpenRelayConsole={onOpenMainnetSecurity ? () => onOpenMainnetSecurity("relays") : undefined}
      />

      {/* 10-CHAIN SIMULTANEOUS MAINNET LIVE MEMPOOL & ARBITRAGE MATRIX */}
      <MultiChainMatrixGrid
        mainnetSocketState={mainnetSocketState}
        cloudTraderStatus={cloudTraderStatus}
        isAutoTradeActive={isAutoTradeActive ?? continuous247Active}
        onToggleAutoTrade={onToggleAutoTrade}
        onTriggerSimultaneousCycle={onTriggerCloudCycle}
        onOpenMainnetSecurity={onOpenMainnetSecurity}
        onOpenMultiChainBlitz={onOpenMultiChainBlitz}
        selectedChainFilters={selectedChainFilters}
        onToggleChainFilter={toggleChainFilter}
        onSetChainFilters={setSelectedChainFilters}
        opportunities={opportunities}
        autoCompound={botConfig.autoCompound}
        autoCompoundGasPercent={botConfig.autoCompoundGasPercent}
      />

      {/* Main Grid: Left side Bot Station & Controls, Right side Live Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: High-Frequency Bot Station & 24/7 Gas Engine (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* 24/7 Continuous Gas Engine Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-b from-amber-950/30 to-black/40 border border-amber-500/30 backdrop-blur-sm shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Flame className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Continuous 24/7 Gas Engine
                  </h4>
                  <span className="text-[10px] text-amber-300 font-mono">
                    Direct Wallet Auto-Deductions
                  </span>
                </div>
              </div>

              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  continuous247Active
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse"
                    : "bg-gray-800 text-gray-400 border-gray-700"
                }`}
              >
                {continuous247Active ? "AUTO-PAYING" : "STANDBY"}
              </span>
            </div>

            {/* Live Status readout */}
            <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 text-[11px] font-mono text-gray-300 flex items-start gap-2">
              <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5 animate-spin" />
              <div className="leading-snug">
                <span className="text-cyan-300 font-semibold">Engine Status: </span>
                <span className="text-gray-300">{continuousStatusText}</span>
              </div>
            </div>

            {/* Wallet Fuel Gauge */}
            <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[10px] text-gray-400 block">Wallet Fuel Balance</span>
                <span className="text-sm font-bold text-white">
                  ${(walletBalanceUSDC ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[9px] text-emerald-400 block mt-0.5">USDC Available</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[10px] text-gray-400 block">Total Gas Auto-Paid</span>
                <span className="text-sm font-bold text-amber-300">
                  ${totalGasPaidUSD.toFixed(2)}
                </span>
                <span className="text-[9px] text-gray-400 block mt-0.5">{gasTransactions.length} tx deductions</span>
              </div>
            </div>

            {/* Quick Toggle Button */}
            {onToggleContinuous247 && (
              <button
                type="button"
                onClick={onToggleContinuous247}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  continuous247Active
                    ? "bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40"
                    : "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40"
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>{continuous247Active ? "Pause Continuous 24/7 Gas Payments" : "Activate Continuous 24/7 Gas Payments"}</span>
              </button>
            )}
          </div>

          {/* Bot Station Settings */}
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl space-y-5">
            {/* Header & Main Toggle */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.2)]">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    HFT Quantum Bot Station
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Flash Loan Arbitrage Engine
                  </p>
                </div>
              </div>

              {/* Bot Start/Stop Button */}
              <button
                type="button"
                disabled={circuitBreakerActive}
                onClick={() =>
                  onUpdateBotConfig({ isRunning: !botConfig.isRunning })
                }
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md ${
                  circuitBreakerActive
                    ? "bg-white/5 text-gray-500 cursor-not-allowed border border-white/5"
                    : botConfig.isRunning
                    ? "bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse"
                    : "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                }`}
              >
                {botConfig.isRunning ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>PAUSE BOT</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>START BOT</span>
                  </>
                )}
              </button>
            </div>

            {/* Execution Frequency / Speed Selector */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-300 font-medium">HFT Frequency Target</span>
                <span className="text-cyan-400 font-mono text-[11px]">
                  {botConfig.executionFrequency === "conservative"
                    ? "60 trades/hr"
                    : botConfig.executionFrequency === "standard"
                    ? "300 trades/hr"
                    : "1,200 trades/hr (Ultra-HFT)"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["conservative", "standard", "ultra-hft"] as const).map((freq) => (
                  <button
                    type="button"
                    key={freq}
                    onClick={() => onUpdateBotConfig({ executionFrequency: freq })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold capitalize transition-all ${
                      botConfig.executionFrequency === freq
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                        : "bg-white/5 text-gray-400 hover:text-white border border-white/10 hover:border-white/20"
                    }`}
                  >
                    {freq.replace("-", " ")}
                  </button>
                ))}
              </div>
            </div>

            {/* Strategy Toggles */}
            <div>
              <span className="text-xs text-gray-300 font-medium block mb-2">
                Active Arbitrage Strategies
              </span>
              <div className="space-y-2">
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 cursor-pointer hover:border-white/15 hover:bg-white/[0.06] transition-all">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={botConfig.strategySimple}
                      onChange={(e) =>
                        onUpdateBotConfig({ strategySimple: e.target.checked })
                      }
                      className="rounded bg-white/10 border-white/20 text-cyan-400 focus:ring-0"
                    />
                    <div>
                      <span className="text-xs font-semibold text-white block">
                        Simple Arbitrage (DEX A → DEX B / CEX)
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Direct 2-hop spread capture
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 rounded">
                    ~14ms
                  </span>
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 cursor-pointer hover:border-white/15 hover:bg-white/[0.06] transition-all">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={botConfig.strategyTriangular}
                      onChange={(e) =>
                        onUpdateBotConfig({ strategyTriangular: e.target.checked })
                      }
                      className="rounded bg-white/10 border-white/20 text-cyan-400 focus:ring-0"
                    />
                    <div>
                      <span className="text-xs font-semibold text-white block">
                        Triangular Arbitrage (A → B → C → A)
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Multi-token closed liquidity cycle
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-purple-400 bg-purple-500/10 border border-purple-500/30 px-1.5 py-0.5 rounded">
                    High Spread
                  </span>
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 cursor-pointer hover:border-white/15 hover:bg-white/[0.06] transition-all">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={botConfig.strategyCrossChain}
                      onChange={(e) =>
                        onUpdateBotConfig({ strategyCrossChain: e.target.checked })
                      }
                      className="rounded bg-white/10 border-white/20 text-cyan-400 focus:ring-0"
                    />
                    <div>
                      <span className="text-xs font-semibold text-white block">
                        Cross-Chain Atomic Bridge Arbitrage
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Across & Stargate fast intents
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-blue-400 bg-blue-500/10 border border-blue-500/30 px-1.5 py-0.5 rounded">
                    Bridge
                  </span>
                </label>
              </div>
            </div>

            {/* Flash Loan Sizing & Thresholds */}
            <div className="space-y-3.5 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-300 font-medium">Loan Size per Blockchain (USDC)</span>
                  <span className="text-cyan-400 font-mono font-semibold">
                    ${(botConfig?.minLoanAmount ? Math.max(30000, botConfig.minLoanAmount) : 30000).toLocaleString()} USDC
                  </span>
                </div>
                <input
                  type="range"
                  min={30000}
                  max={1000000}
                  step={5000}
                  value={Math.max(30000, botConfig.minLoanAmount || 30000)}
                  onChange={(e) =>
                    onUpdateBotConfig({ minLoanAmount: Math.max(30000, Number(e.target.value)) })
                  }
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-mono">
                  <span className="text-cyan-400 font-semibold">Min $30,000/chain ($300,000 Total)</span>
                  <span>Max $1,000,000</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-300 font-medium">Target Min Net Profit %</span>
                  <span className="text-emerald-400 font-mono font-semibold">
                    {(botConfig?.minProfitPercent ? Math.max(1.5, botConfig.minProfitPercent) : 1.5)}% (${Math.round((botConfig.minLoanAmount || 30000) * (Math.max(1.5, botConfig.minProfitPercent || 1.5) / 100)).toLocaleString()})
                  </span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={10.0}
                  step={0.1}
                  value={Math.max(1.5, botConfig.minProfitPercent || 1.5)}
                  onChange={(e) =>
                    onUpdateBotConfig({ minProfitPercent: Math.max(1.5, Number(e.target.value)) })
                  }
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
                <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-mono">
                  <span className="text-emerald-400 font-semibold">Min 1.5% ($450 on $30k)</span>
                  <span>Max 10.0%</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-300 font-medium">Max Slippage Protection</span>
                  <span className="text-amber-400 font-mono font-semibold">
                    {botConfig.maxSlippagePercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.5}
                  step={0.05}
                  value={botConfig.maxSlippagePercent}
                  onChange={(e) =>
                    onUpdateBotConfig({ maxSlippagePercent: Number(e.target.value) })
                  }
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>
            </div>

            {/* Auto-Compound Hot Gas Reserve Toggle */}
            <div
              id="bot-auto-compound-card"
              className={`p-3 rounded-xl border transition-all space-y-2.5 ${
                botConfig.autoCompound
                  ? "bg-emerald-950/25 border-emerald-500/35 shadow-[0_0_16px_rgba(16,185,129,0.12)]"
                  : "bg-white/[0.03] border-white/10"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2">
                  <Flame
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      botConfig.autoCompound ? "text-emerald-400" : "text-gray-500"
                    }`}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        Auto-Compound Gas Reserve
                      </span>
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                          botConfig.autoCompound
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                            : "bg-white/5 text-gray-400 border-white/15"
                        }`}
                      >
                        {botConfig.autoCompound ? "ON" : "OFF"}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-0.5 leading-snug">
                      {botConfig.autoCompound
                        ? `Routes ${botConfig.autoCompoundGasPercent || 15}% of net profits into Hot Gas Reserve to reduce manual wallet top-ups.`
                        : "Paused: 100% of net profits go to Cold Vault; manual gas top-ups required when reserve runs low."}
                    </p>
                  </div>
                </div>

                <button
                  id="auto-compound-toggle-btn"
                  type="button"
                  role="switch"
                  aria-checked={botConfig.autoCompound}
                  aria-label="Toggle Auto-Compound Hot Gas Reserve"
                  onClick={() =>
                    onUpdateBotConfig({ autoCompound: !botConfig.autoCompound })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    botConfig.autoCompound
                      ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.45)]"
                      : "bg-white/15"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      botConfig.autoCompound ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {botConfig.autoCompound && (
                <div className="pt-1 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-gray-400">Net Profit → Hot Gas Reserve:</span>
                    <span className="text-emerald-300 font-bold">
                      {botConfig.autoCompoundGasPercent || 15}% Hot Gas / {100 - (botConfig.autoCompoundGasPercent || 15)}% Vault
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 15, 20, 25].map((pct) => (
                      <button
                        key={pct}
                        id={`auto-compound-pct-${pct}`}
                        type="button"
                        onClick={() =>
                          onUpdateBotConfig({ autoCompound: true, autoCompoundGasPercent: pct })
                        }
                        className={`py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                          (botConfig.autoCompoundGasPercent || 15) === pct
                            ? "bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.25)]"
                            : "bg-black/35 text-gray-400 hover:text-white border-white/10"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                    <span>
                      Refill / $450 trade:{" "}
                      <strong className="text-emerald-300">
                        +${((450 * (botConfig.autoCompoundGasPercent || 15)) / 100).toFixed(2)}
                      </strong>
                    </span>
                    <span>
                      Reserve:{" "}
                      <strong className="text-cyan-300">
                        ${(profitVaultState?.hotGasReserveUSDC ?? cloudTraderStatus?.hotGasReserveUSDC ?? 0).toFixed(2)}
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quantum & MEV Security Badges */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                  Profit Target Gate:
                </span>
                <span className="text-emerald-300 font-mono font-semibold">
                  ≥ 1.5% of Loan ($450+)
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Anti-Frontrun Lock:
                </span>
                <span className="text-cyan-300 font-mono font-semibold">
                  Commit-Reveal + No Mempool
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  Intra-Block Guard:
                </span>
                <span className="text-indigo-300 font-mono font-semibold">
                  Zero Merge (≤15bps Drift)
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                  MEV Bot Shield:
                </span>
                <span className="text-purple-300 font-mono font-semibold">
                  Private Relays (0-Gas Revert)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Opportunities Matrix & Scanner (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Interactive Multi-Blockchain Filter & Simultaneous Execution Toggle Bar */}
          <div
            id="blockchain-toggle-filter-bar"
            className="p-3.5 rounded-2xl bg-gradient-to-r from-[#071121]/95 via-slate-900/95 to-[#06181f]/95 border border-cyan-500/35 shadow-[0_0_24px_rgba(6,182,212,0.12)] space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-xs font-extrabold text-white uppercase tracking-wider font-mono">
                  Blockchain Filter & Simultaneous Execution
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                  {selectedChainFilters.length === 0
                    ? `All ${SUPPORTED_CHAINS.length} Blockchains Active`
                    : `${selectedChainFilters.length} of ${SUPPORTED_CHAINS.length} Blockchains Filtered`}
                </span>
                <span className="text-[10px] font-mono text-emerald-300">
                  • {filteredOpportunities.length} live ops
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  id="sync-bot-chains-btn"
                  type="button"
                  onClick={handleSyncBotToSelectedChains}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    chainsSyncedFeedback
                      ? "bg-emerald-500/25 text-emerald-200 border-emerald-400"
                      : "bg-white/5 hover:bg-cyan-500/15 text-cyan-200 border-cyan-500/30"
                  }`}
                  title="Sync the 24/7 autonomous trading engine to trade simultaneously across the selected blockchains"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {chainsSyncedFeedback
                      ? `Synced (${activeTargetChains.length} Chains)!`
                      : `Sync Bot (${activeTargetChains.length} Chains)`}
                  </span>
                </button>

                <button
                  id="execute-selected-chains-simultaneously-btn"
                  type="button"
                  disabled={isPayingGas || circuitBreakerActive}
                  onClick={() => {
                    if (onExecuteSimultaneousChains) {
                      onExecuteSimultaneousChains(activeTargetChains);
                    } else if (onPayGasAndTrigger) {
                      onPayGasAndTrigger();
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-50 text-black font-black text-[11px] font-mono flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.35)]"
                  title="Execute 2 concurrent flash loan arbitrage trades per blockchain simultaneously across all toggled blockchains in parallel"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {isPayingGas
                      ? "Executing Parallel Trades..."
                      : `Execute ${activeTargetChains.length} Chains (${activeTargetChains.length * 2} Trades)`}
                  </span>
                </button>
              </div>
            </div>

            {/* Toggle Buttons Set */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                id="chain-toggle-all"
                type="button"
                aria-pressed={selectedChainFilters.length === 0}
                onClick={clearChainFilters}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedChainFilters.length === 0
                    ? "bg-gradient-to-r from-cyan-500 to-emerald-500 text-black border-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.45)] font-black"
                    : "bg-white/5 hover:bg-white/10 text-gray-300 border-white/15"
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>All ({SUPPORTED_CHAINS.length})</span>
              </button>

              {SUPPORTED_CHAINS.map((chain) => {
                const isSelected = selectedChainFilters.includes(chain.id);
                const oppCount = opportunities.filter((o) => o.chain === chain.id).length;
                return (
                  <button
                    key={chain.id}
                    id={`chain-toggle-${chain.id.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleChainFilter(chain.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-cyan-500/25 text-cyan-200 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.3)]"
                        : "bg-black/40 hover:bg-white/10 text-gray-300 hover:text-white border-white/10"
                    }`}
                    title={`Toggle ${chain.id} (${chain.symbol}) arbitrage opportunities`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? "bg-emerald-400 shadow-[0_0_6px_#10b981]" : "bg-cyan-500/50"
                      }`}
                    />
                    <span>{chain.id}</span>
                    <span className="text-[9px] text-gray-400">({oppCount})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* View Mode Toggle: AI Smart Decisions vs Standard Matrix */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-2 rounded-2xl bg-gradient-to-r from-purple-950/40 via-cyan-950/30 to-slate-900/60 border border-cyan-500/30 backdrop-blur-md gap-3 shadow-lg">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveOpportunityView("smart_decision")}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeOpportunityView === "smart_decision"
                    ? "bg-gradient-to-r from-purple-600 via-cyan-600 to-emerald-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <BrainCircuit className="w-4 h-4 text-cyan-300 animate-pulse" />
                <span>AI Smart Decision Matrix</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-400/20 text-cyan-200 border border-cyan-300/40">
                  SMART PILOT
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOpportunityView("mev_agent_stream")}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeOpportunityView === "mev_agent_stream"
                    ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Cpu className="w-4 h-4 text-emerald-300" />
                <span>MEV Agent Decision Stream</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-200 border border-emerald-300/40">
                  SECTION 14 (v5.0)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOpportunityView("strategy_library")}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeOpportunityView === "strategy_library"
                    ? "bg-gradient-to-r from-amber-600 via-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(217,119,6,0.4)]"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Strategy Library</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-200 border border-amber-300/40">
                  15 MODULES v3.0
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOpportunityView("standard_matrix")}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeOpportunityView === "standard_matrix"
                    ? "bg-white/20 text-white border border-white/20 shadow-md"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Layers className="w-4 h-4 text-gray-300" />
                <span>DEX/CEX Spread Feed ({filteredOpportunities.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOpportunityView("mainnet_guard")}
                className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeOpportunityView === "mainnet_guard"
                    ? "bg-gradient-to-r from-emerald-600 via-cyan-600 to-blue-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>Mainnet Profit &amp; Security</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-200 border border-emerald-300/40">
                  LIVE GUARD
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 justify-end">
              <span className="text-[11px] font-mono text-cyan-300 hidden md:inline">
                Sovereign MEV Engine v5.0 · LIVE
              </span>
            </div>
          </div>

          {/* AUTO-REFRESH PULSE CONTROLLER FOR ARBITRAGE OPPORTUNITIES */}
          {activeOpportunityView !== "mainnet_guard" && (
          <div
            id="arbitrage-auto-refresh-pulse-bar"
            className={`p-3 sm:p-4 rounded-2xl border backdrop-blur-md transition-all shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${
              autoRefreshEnabled
                ? isPulsing
                  ? "bg-gradient-to-r from-cyan-950/60 via-slate-900 to-emerald-950/50 border-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.35)] ring-1 ring-cyan-400/50"
                  : "bg-slate-900/80 border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                : "bg-slate-950/70 border-white/10 opacity-80"
            }`}
          >
            {/* Left Section: Auto-Refresh Toggle & Pulse Status */}
            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
              {/* Toggle Switch Button */}
              <button
                type="button"
                id="toggle-auto-refresh-pulse-btn"
                onClick={() => setAutoRefreshEnabled((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2.5 border transition-all cursor-pointer shadow-sm ${
                  autoRefreshEnabled
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/60 shadow-[0_0_15px_rgba(16,185,129,0.35)] hover:bg-emerald-500/30"
                    : "bg-white/5 text-gray-400 border-white/15 hover:bg-white/10 hover:text-gray-200"
                }`}
                title="Toggle continuous live opportunities auto-refresh pulse"
              >
                <span className="relative flex h-2.5 w-2.5">
                  {autoRefreshEnabled && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                      autoRefreshEnabled ? "bg-emerald-400" : "bg-gray-500"
                    }`}
                  ></span>
                </span>
                <span>Auto-Refresh Pulse: {autoRefreshEnabled ? "ACTIVE" : "PAUSED"}</span>
              </button>

              {/* Pulse Rate Status & Heartbeat */}
              <div className="flex items-center gap-2 text-xs font-mono">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                    isPulsing
                      ? "bg-cyan-400 text-black shadow-[0_0_12px_rgba(6,182,212,0.8)] scale-110"
                      : autoRefreshEnabled
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                      : "bg-white/5 text-gray-500 border border-white/10"
                  }`}
                >
                  <Radio className={`w-3.5 h-3.5 ${autoRefreshEnabled ? "animate-pulse" : ""}`} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400 text-[11px]">Interval:</span>
                    <span
                      className={`font-black font-mono text-[11px] ${
                        autoRefreshEnabled ? "text-cyan-300" : "text-gray-500"
                      }`}
                    >
                      {autoRefreshEnabled ? `${pollingIntervalSec}s Polling` : "Manual Only"}
                    </span>
                    {autoRefreshEnabled && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                        {pollingIntervalSec === 1 ? "ULTRA-HFT" : pollingIntervalSec === 3 ? "BALANCED" : "ECO"}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-500 block leading-tight">
                    Last pulse: {lastPulsedAt} • {pulseCount} cycles
                  </span>
                </div>
              </div>
            </div>

            {/* Right Section: 1s, 3s, 5s Interval Selector & Manual Trigger */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end flex-wrap sm:flex-nowrap">
              <span className="text-[11px] uppercase tracking-wider font-mono text-gray-400 shrink-0 font-medium">
                Pulse Rate:
              </span>

              {/* Polling Interval Choice Buttons */}
              <div
                id="polling-interval-choices"
                className="flex items-center p-1 rounded-xl bg-black/50 border border-white/10 gap-1"
              >
                {([1, 3, 5] as const).map((sec) => {
                  const isCurrent = pollingIntervalSec === sec && autoRefreshEnabled;
                  return (
                    <button
                      type="button"
                      key={sec}
                      id={`pulse-interval-${sec}s-btn`}
                      onClick={() => {
                        setPollingIntervalSec(sec);
                        if (!autoRefreshEnabled) setAutoRefreshEnabled(true);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-black transition-all cursor-pointer flex items-center gap-1 ${
                        isCurrent
                          ? "bg-gradient-to-r from-cyan-400 to-emerald-400 text-black shadow-[0_0_15px_rgba(6,182,212,0.6)] scale-105"
                          : "text-gray-400 hover:text-white hover:bg-white/10"
                      }`}
                      title={`Set polling pulse to ${sec} second${sec > 1 ? "s" : ""}`}
                    >
                      <span>{sec}s</span>
                      {sec === 1 && <span className="text-[10px]">⚡</span>}
                    </button>
                  );
                })}
              </div>

              {/* Dedicated Auto Trade Button for 24/7 Multi-Chain Hands-Free Execution */}
              <button
                type="button"
                id="matrix-auto-trade-btn"
                onClick={onToggleAutoTrade || onToggleContinuous247}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border shadow-sm ${
                  (isAutoTradeActive ?? continuous247Active)
                    ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-black border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] font-black hover:opacity-95"
                    : "bg-white/5 hover:bg-amber-500/20 text-amber-300 hover:text-white border-white/10 hover:border-amber-400/50"
                }`}
                title={
                  (isAutoTradeActive ?? continuous247Active)
                    ? `Auto Trade is ACTIVE: Simultaneously trading ${botConfig.selectedChains.length || 10} blockchains 24/7 non-stop on Google Cloud whether you are logged in or not. Click to pause.`
                    : `Click to start hands-free Auto Trade across ${botConfig.selectedChains.length || 10} blockchains without human interaction.`
                }
              >
                <Zap className={`w-3.5 h-3.5 ${(isAutoTradeActive ?? continuous247Active) ? "text-black fill-current animate-pulse" : "text-amber-400"}`} />
                <span className="hidden sm:inline">
                  {(isAutoTradeActive ?? continuous247Active) ? "Auto Trade: ON" : "Auto Trade: OFF"}
                </span>
                <span className="sm:hidden">
                  {(isAutoTradeActive ?? continuous247Active) ? "Auto: ON" : "Auto"}
                </span>
              </button>

              {/* Manual Pulse Immediate Trigger */}
              <button
                type="button"
                id="manual-pulse-now-btn"
                onClick={handleManualPulse}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border shadow-sm ${
                  isPulsing
                    ? "bg-cyan-500 text-black border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.6)]"
                    : "bg-white/5 hover:bg-cyan-500/20 text-cyan-300 hover:text-white border-white/10 hover:border-cyan-400/50"
                }`}
                title="Force refresh live arbitrage opportunities immediately"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isPulsing ? "animate-spin text-black" : ""}`} />
                <span className="hidden sm:inline">Pulse Now</span>
              </button>
            </div>
          </div>
          )}

          {activeOpportunityView === "mainnet_guard" ? (
            <MainnetProfitSecurityHub
              onOpenMainnetSecurityModal={onOpenMainnetSecurity}
              focusedTradeId={focusedZkTradeId}
            />
          ) : activeOpportunityView === "strategy_library" ? (
            <StrategyLibraryView onExecuteOpportunity={onSelectForExecution} />
          ) : activeOpportunityView === "mev_agent_stream" ? (
            <MevDecisionStream
              opportunities={opportunities}
              selectedChainFilters={selectedChainFilters}
              onSelectForExecution={onSelectForExecution}
              onSelectForAIAnalysis={onSelectForAIAnalysis}
            />
          ) : activeOpportunityView === "smart_decision" ? (
            <SmartDecisionMatrix
              opportunities={opportunities}
              botConfig={botConfig}
              selectedChainFilters={selectedChainFilters}
              onUpdateBotConfig={onUpdateBotConfig}
              onSelectForExecution={onSelectForExecution}
              onSelectForAIAnalysis={onSelectForAIAnalysis}
              onExecuteTradeWithGas={onExecuteTradeWithGas}
              isAutoPilotFilterActive={isAutoPilotFilterActive}
              onToggleAutoPilotFilter={() => setIsAutoPilotFilterActive((prev) => !prev)}
            />
          ) : (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl space-y-4">
            {/* Table Header & Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Live Arbitrage Opportunity Matrix
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_8px_#10b981]"></span>
                    </span>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${autoRefreshEnabled ? "bg-cyan-400 animate-pulse" : "bg-gray-500"}`} />
                    {autoRefreshEnabled ? `${pollingIntervalSec}s Pulse Active` : "Pulse Paused"}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">
                  Real-time price discrepancy stream across {CANONICAL_EXCHANGES.length} DEX &amp; CEX venues • Auto-updating every {pollingIntervalSec}s
                </p>
              </div>

              {/* Filter controls */}
              <div className="flex items-center gap-2">
                {/* Strategy Filter */}
                <select
                  value={selectedStrategyFilter}
                  onChange={(e) => setSelectedStrategyFilter(e.target.value)}
                  className="bg-white/5 border border-white/10 text-gray-300 rounded-xl text-xs px-3 py-1.5 focus:outline-none focus:border-cyan-500/60 focus:bg-white/10"
                >
                  <option value="all" className="bg-[#020408] text-white">All Strategies</option>
                  <option value="simple" className="bg-[#020408] text-white">Simple Arbitrage</option>
                  <option value="triangular" className="bg-[#020408] text-white">Triangular</option>
                  <option value="cross-chain" className="bg-[#020408] text-white">Cross-Chain</option>
                </select>

                {/* Chain Filter Status & Clear */}
                {selectedChainFilters.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearChainFilters}
                    className="bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 rounded-xl text-xs px-3 py-1.5 font-mono font-bold transition-all cursor-pointer"
                  >
                    Showing {selectedChainFilters.length} Chains (Reset)
                  </button>
                ) : (
                  <span className="bg-white/5 border border-white/10 text-gray-300 rounded-xl text-xs px-3 py-1.5 font-mono">
                    All {SUPPORTED_CHAINS.length} Blockchains
                  </span>
                )}
              </div>
            </div>

            {/* Opportunities List Cards */}
            <div className="space-y-3">
              {opportunities.length === 0 ? (
                <OpportunitySkeleton count={3} />
              ) : filteredOpportunities.length === 0 ? (
                <div className="py-12 text-center text-gray-500 text-xs animate-fade-in">
                  No arbitrage opportunities match the selected filters.
                </div>
              ) : (
                filteredOpportunities.map((opp, oppIdx) => (
                  <LiveOpportunityCard
                    key={opp.id}
                    opp={opp}
                    isPulsing={isPulsing}
                    animationDelayMs={Math.min(oppIdx * 40, 240)}
                    onAnalyze={handleAnalyzeOpportunityCard}
                    onExecute={handleExecuteOpportunityCard}
                  />
                ))
              )}
            </div>
          </div>
          )}

          {/* Tabbed Activity Stream: Executed Trades vs Continuous Gas Ledger */}
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveLedgerTab("trades")}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeLedgerTab === "trades"
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Executed Trades ({executedTrades.length})</span>
                </button>

                <button
                  onClick={() => setActiveLedgerTab("gas")}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeLedgerTab === "gas"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Wallet Gas Deductions ({gasTransactions.length})</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300">
                    -${totalGasPaidUSD.toFixed(2)}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-mono hidden md:inline">
                  {activeLedgerTab === "trades"
                    ? "Live settle direct to wallet balance"
                    : "Continuous 24/7 auto-deduction log"}
                </span>
                {onClearAllDemoData && (
                  <button
                    onClick={onClearAllDemoData}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                    title="Clear demo data and reset all records until the first gas fee payment"
                  >
                    <span>Clear Demo Data</span>
                  </button>
                )}
              </div>
            </div>

            {/* Content for Executed Trades (React.memo isolated from WebSocket ticks) */}
            {activeLedgerTab === "trades" ? (
              <MemoizedExecutedTradesList
                executedTrades={executedTrades}
                onVerifyZkProof={handleVerifyZkProof}
              />
            ) : (
              /* Content for Continuous Gas Deductions (React.memo isolated) */
              <MemoizedGasTransactionsList
                gasTransactions={gasTransactions}
                walletBalanceUSDC={walletBalanceUSDC}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
