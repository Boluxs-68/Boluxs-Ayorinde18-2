import React, { useEffect, useRef, useState } from "react";
import {
  Zap,
  TrendingUp,
  Sparkles,
  X,
  Volume2,
  VolumeX,
  ShieldCheck,
  ArrowRight,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Cloud,
  ShieldAlert,
  Users,
} from "lucide-react";
import { ArbitrageOpportunity, Blockchain, GcpBudgetAlertToastItem } from "../types";

export interface HighValueToastItem extends ArbitrageOpportunity {
  toastId: string;
  detectedAt: number;
  durationMs?: number;
}

interface HighValueOpportunityToastsProps {
  toasts: HighValueToastItem[];
  onDismiss: (toastId: string) => void;
  onDismissAll?: () => void;
  onExecute: (opportunity: ArbitrageOpportunity) => void;
  onAnalyze: (opportunity: ArbitrageOpportunity) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  minProfitThreshold: number;
  onChangeThreshold?: (newThreshold: number) => void;
  budgetAlerts?: GcpBudgetAlertToastItem[];
  onDismissBudgetAlert?: (alertId: string) => void;
  onActivateCircuitBreaker?: () => void;
  onInspectBudget?: () => void;
  cumulativeProfitUSDC?: number;
  tradersCount?: number;
}

const CHAIN_THEMES: Record<
  Blockchain,
  { bg: string; border: string; text: string; glow: string }
> = {
  Ethereum: {
    bg: "bg-blue-500/15",
    border: "border-blue-500/40",
    text: "text-blue-300",
    glow: "shadow-[0_0_20px_rgba(59,130,246,0.35)]",
  },
  "Arbitrum One": {
    bg: "bg-cyan-500/15",
    border: "border-cyan-500/40",
    text: "text-cyan-300",
    glow: "shadow-[0_0_20px_rgba(6,182,212,0.35)]",
  },
  Base: {
    bg: "bg-indigo-500/15",
    border: "border-indigo-500/40",
    text: "text-indigo-300",
    glow: "shadow-[0_0_20px_rgba(99,102,241,0.35)]",
  },
  Optimism: {
    bg: "bg-rose-500/15",
    border: "border-rose-500/40",
    text: "text-rose-300",
    glow: "shadow-[0_0_20px_rgba(244,63,94,0.35)]",
  },
  "Polygon PoS": {
    bg: "bg-purple-500/15",
    border: "border-purple-500/40",
    text: "text-purple-300",
    glow: "shadow-[0_0_20px_rgba(168,85,247,0.35)]",
  },
  Solana: {
    bg: "bg-emerald-500/15",
    border: "border-emerald-500/40",
    text: "text-emerald-300",
    glow: "shadow-[0_0_20px_rgba(16,185,129,0.35)]",
  },
  "Avalanche C-Chain": {
    bg: "bg-red-500/15",
    border: "border-red-500/40",
    text: "text-red-300",
    glow: "shadow-[0_0_20px_rgba(239,68,68,0.35)]",
  },
  "BNB Smart Chain": {
    bg: "bg-amber-500/15",
    border: "border-amber-500/40",
    text: "text-amber-300",
    glow: "shadow-[0_0_20px_rgba(245,158,11,0.35)]",
  },
  "zkSync Era": {
    bg: "bg-teal-500/15",
    border: "border-teal-500/40",
    text: "text-teal-300",
    glow: "shadow-[0_0_20px_rgba(20,184,166,0.35)]",
  },
  Linea: {
    bg: "bg-sky-500/15",
    border: "border-sky-500/40",
    text: "text-sky-300",
    glow: "shadow-[0_0_20px_rgba(56,189,248,0.35)]",
  },
};

export const HighValueOpportunityToasts: React.FC<HighValueOpportunityToastsProps> = ({
  toasts,
  onDismiss,
  onDismissAll,
  onExecute,
  onAnalyze,
  isMuted,
  onToggleMute,
  minProfitThreshold,
  budgetAlerts = [],
  onDismissBudgetAlert,
  onActivateCircuitBreaker,
  onInspectBudget,
  cumulativeProfitUSDC = 0,
  tradersCount = 0,
}) => {
  const hasOpps = toasts && toasts.length > 0;
  const hasBudgetAlerts = budgetAlerts && budgetAlerts.length > 0;

  if (!hasOpps && !hasBudgetAlerts) return null;

  const latestBudget = budgetAlerts[0];
  const latestOpp = toasts[0];
  const latestToastId =
    latestBudget && (!latestOpp || latestBudget.detectedAt >= latestOpp.detectedAt)
      ? latestBudget.toastId
      : latestOpp?.toastId;

  return (
    <aside
      aria-label="High-value opportunity and Google Cloud budget alerts"
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 max-w-md w-full px-3 pointer-events-none"
    >
      {/* Toast Stack Controls Bar */}
      <div className="pointer-events-auto flex items-center justify-between w-full px-3 py-1.5 rounded-lg bg-[#070d17]/90 backdrop-blur-md border border-cyan-500/30 text-[11px] font-mono text-gray-300 shadow-xl">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${hasBudgetAlerts ? "bg-amber-400" : "bg-emerald-400"} opacity-75`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${hasBudgetAlerts ? "bg-amber-500" : "bg-emerald-500"}`}></span>
          </span>
          <span className="font-bold text-white uppercase tracking-wider">
            {hasBudgetAlerts ? "GCP System & Feed Monitor" : "Live High-Value Feed"}
          </span>
          {hasBudgetAlerts && (
            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] border border-amber-500/40 font-bold">
              BUDGET &gt; 80%
            </span>
          )}
          {hasOpps && (
            <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 text-[10px] border border-cyan-500/40">
              &gt; ${minProfitThreshold.toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Mute/Sound Toggle */}
          <button
            onClick={onToggleMute}
            className={`p-1 rounded transition-colors ${
              isMuted
                ? "text-gray-500 hover:text-gray-300"
                : "text-cyan-400 hover:text-cyan-200"
            }`}
            title={isMuted ? "Unmute audio chime" : "Mute audio chime"}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          {/* Dismiss All */}
          {(toasts.length + budgetAlerts.length) > 1 && onDismissAll && (
            <button
              onClick={onDismissAll}
              className="text-gray-400 hover:text-white text-[10px] px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 transition-colors"
            >
              Clear All ({toasts.length + budgetAlerts.length})
            </button>
          )}
        </div>
      </div>

      {/* Stack of Cards: Budget Alerts (Higher Priority) + High-Value Trade Opportunities */}
      <div className="flex flex-col gap-2.5 w-full">
        {/* 1. Google Cloud Budget Alerts (Highest Priority) */}
        {budgetAlerts.map((alert) => (
          <BudgetAlertToastCard
            key={alert.toastId || alert.id}
            alert={alert}
            onDismiss={() => onDismissBudgetAlert?.(alert.id)}
            onActivateCircuitBreaker={onActivateCircuitBreaker}
            onInspectBudget={onInspectBudget}
            isLatest={alert.toastId === latestToastId}
            cumulativeProfitUSDC={cumulativeProfitUSDC}
            tradersCount={tradersCount}
          />
        ))}

        {/* 2. High-Value Arbitrage Opportunities */}
        {toasts.slice(0, 3).map((opp) => (
          <ToastCard
            key={opp.toastId}
            opp={opp}
            onDismiss={() => onDismiss(opp.toastId)}
            onExecute={() => onExecute(opp)}
            onAnalyze={() => onAnalyze(opp)}
            isLatest={opp.toastId === latestToastId}
            cumulativeProfitUSDC={cumulativeProfitUSDC}
            tradersCount={tradersCount}
          />
        ))}
      </div>
    </aside>
  );
};

interface BudgetAlertToastCardProps {
  alert: GcpBudgetAlertToastItem;
  onDismiss: () => void;
  onActivateCircuitBreaker?: () => void;
  onInspectBudget?: () => void;
  isLatest?: boolean;
  cumulativeProfitUSDC?: number;
  tradersCount?: number;
}

const BudgetAlertToastCard: React.FC<BudgetAlertToastCardProps> = ({
  alert,
  onDismiss,
  onActivateCircuitBreaker,
  onInspectBudget,
  isLatest = false,
  cumulativeProfitUSDC = 0,
  tradersCount = 0,
}) => {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(100);
  const durationMs = alert.durationMs || 14000;
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const isCritical = alert.severity === "CRITICAL" || alert.consumptionPercent >= 100;

  useEffect(() => {
    if (isHovered || isCritical) return; // Critical alerts stay sticky

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remainingPct = Math.max(0, 100 - (elapsed / durationMs) * 100);
      setProgress(remainingPct);

      if (elapsed >= durationMs) {
        clearInterval(interval);
        onDismissRef.current();
      }
    }, 100);

    return () => {
      clearInterval(interval);
    };
  }, [isHovered, isCritical, durationMs]);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`pointer-events-auto relative w-full rounded-2xl bg-gradient-to-b from-[#180a0a]/98 via-[#0f0505]/98 to-[#050101]/98 border ${
        isCritical ? "border-rose-500/70 shadow-[0_0_25px_rgba(244,63,94,0.45)]" : "border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
      } backdrop-blur-xl p-4 shadow-2xl transition-all duration-200 animate-in fade-in slide-in-from-bottom-5`}
    >
      {/* Top Banner: GCP Cloud Function Budget Alert Indicator */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className={`flex items-center justify-center w-7 h-7 rounded-lg ${isCritical ? "bg-rose-500/25 border-rose-500/60 text-rose-400" : "bg-amber-500/20 border-amber-500/50 text-amber-300"} border`}>
            <AlertTriangle className="w-4 h-4 fill-current animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`text-[11px] font-mono font-black uppercase tracking-wider ${isCritical ? "text-rose-400" : "text-amber-300"}`}>
                GCP BUDGET {isCritical ? "EXHAUSTED" : "ALERT (>80%)"}
              </span>
              <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold border ${isCritical ? "bg-rose-500/20 text-rose-300 border-rose-500/50" : "bg-amber-500/20 text-amber-300 border-amber-500/50"}`}>
                {alert.consumptionPercent}% SPENT
              </span>
            </div>
            <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
              <Cloud className="w-2.5 h-2.5 text-cyan-400" />
              Firebase Cloud Function Monitor • {alert.projectId}
            </span>
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
          title="Acknowledge and dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Content: Spend Meter & Progress */}
      <div className="py-2.5 space-y-2">
        <div className="flex items-baseline justify-between font-mono">
          <div>
            <span className="text-[10px] text-gray-400 uppercase tracking-wider">Current Daily Spend</span>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black ${isCritical ? "text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,0.4)]" : "text-amber-300 drop-shadow-[0_0_12px_rgba(245,158,11,0.4)]"}`}>
                ${(Number(alert?.costAmount) || 0).toFixed(2)}
              </span>
              <span className="text-xs text-gray-400">/ ${(Number(alert?.budgetAmount) || 0).toFixed(2)} {alert?.currencyCode || "USD"}</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-gray-400 uppercase tracking-wider">Threshold</span>
            <div className="text-sm font-bold text-rose-300">
              80.0% Limit
            </div>
          </div>
        </div>

        {/* Visual Consumption Bar */}
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden relative">
          <div
            className={`h-full transition-all duration-300 ${
              isCritical
                ? "bg-gradient-to-r from-amber-500 to-rose-600"
                : "bg-gradient-to-r from-amber-400 to-orange-500"
            }`}
            style={{ width: `${Math.min(100, alert.consumptionPercent)}%` }}
          />
          {/* 80% threshold notch */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white/70"
            style={{ left: "80%" }}
            title="80% Alert Threshold"
          />
        </div>

        {/* Recommendation / Admin Notice */}
        <p className="text-[11px] text-gray-300 font-sans leading-tight bg-white/[0.03] p-2 rounded-lg border border-white/5">
          {alert.recommendation || `Daily project spend has exceeded 80% of budget limit. Review Cloud Run instances or activate circuit breaker to prevent cost overruns.`}
        </p>

        {isLatest && (
          <LatestNotificationTelemetryStrip
            cumulativeProfitUSDC={cumulativeProfitUSDC}
            tradersCount={tradersCount}
          />
        )}
      </div>

      {/* Action Buttons: Circuit Breaker / Inspect / Dismiss */}
      <div className="pt-2 flex items-center gap-2 border-t border-white/10">
        {onActivateCircuitBreaker && (
          <button
            onClick={onActivateCircuitBreaker}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs font-mono shadow-[0_0_14px_rgba(225,29,72,0.4)] transition-all cursor-pointer active:scale-[0.98]"
            title="Immediately pause high-gas executions"
          >
            <ShieldAlert className="w-3.5 h-3.5 fill-current" />
            <span>Circuit Breaker</span>
          </button>
        )}

        {onInspectBudget && (
          <button
            onClick={onInspectBudget}
            className="flex items-center justify-center gap-1 py-1.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-mono text-xs transition-colors cursor-pointer active:scale-[0.98]"
            title="Open Google Cloud Budget Status"
          >
            <Cloud className="w-3.5 h-3.5 text-cyan-400" />
            <span>Inspect</span>
          </button>
        )}

        <button
          onClick={onDismiss}
          className="py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white font-mono text-xs transition-colors cursor-pointer"
        >
          Acknowledge
        </button>
      </div>

      {/* Auto-Dismiss Progress Bar (if not critical) */}
      {!isCritical && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5 rounded-b-2xl overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

interface ToastCardProps {
  opp: HighValueToastItem;
  onDismiss: () => void;
  onExecute: () => void;
  onAnalyze: () => void;
  isLatest?: boolean;
  cumulativeProfitUSDC?: number;
  tradersCount?: number;
}

const LatestNotificationTelemetryStrip: React.FC<{
  cumulativeProfitUSDC: number;
  tradersCount: number;
}> = ({ cumulativeProfitUSDC, tradersCount }) => (
  <div
    data-testid="latest-notification-metrics"
    className="grid grid-cols-2 gap-2 pt-2 mt-2 border-t border-white/10 font-mono"
  >
    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
      <div className="flex items-center gap-1.5 min-w-0">
        <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />
        <span className="text-[10px] text-gray-300 uppercase tracking-wider truncate">
          Cumulative Profit
        </span>
      </div>
      <span className="text-[11px] font-bold text-emerald-300 tabular-nums shrink-0">
        +${cumulativeProfitUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
    </div>

    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25">
      <div className="flex items-center gap-1.5 min-w-0">
        <Users className="w-3 h-3 text-cyan-400 shrink-0" />
        <span className="text-[10px] text-gray-300 uppercase tracking-wider truncate">
          Traders
        </span>
      </div>
      <span className="text-[11px] font-bold text-cyan-300 tabular-nums shrink-0">
        {tradersCount.toLocaleString()}
      </span>
    </div>
  </div>
);

const ToastCard: React.FC<ToastCardProps> = ({
  opp,
  onDismiss,
  onExecute,
  onAnalyze,
  isLatest = false,
  cumulativeProfitUSDC = 0,
  tradersCount = 0,
}) => {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(100);
  const durationMs = opp.durationMs || 9000;
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const chainTheme = CHAIN_THEMES[opp.chain] || {
    bg: "bg-cyan-500/15",
    border: "border-cyan-500/40",
    text: "text-cyan-300",
    glow: "shadow-[0_0_20px_rgba(6,182,212,0.35)]",
  };

  useEffect(() => {
    if (isHovered) return;

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remainingPct = Math.max(0, 100 - (elapsed / durationMs) * 100);
      setProgress(remainingPct);

      if (elapsed >= durationMs) {
        clearInterval(interval);
        onDismissRef.current();
      }
    }, 100);

    return () => {
      clearInterval(interval);
    };
  }, [isHovered, durationMs]);

  const unitTradeCount = Math.max(1, Math.round((opp.maxLoanCapacity || 30000) / 30000));
  const borrowedAmount = unitTradeCount * 30000;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`pointer-events-auto relative w-full rounded-2xl bg-gradient-to-b from-[#060b13]/98 to-[#03060a]/98 border ${chainTheme.border} ${chainTheme.glow} backdrop-blur-xl p-4 shadow-2xl transition-all duration-200 animate-in fade-in slide-in-from-bottom-5`}
    >
      {/* Top Banner: High-Value Flash Loan Indicator */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-400">
            <Zap className="w-3.5 h-3.5 fill-current animate-pulse" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono font-black uppercase tracking-wider text-emerald-400">
              HIGH-VALUE ARBITRAGE
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold">
              +{opp.roiPercent ? opp.roiPercent.toFixed(2) : "1.75"}% ROI
            </span>
          </div>
        </div>

        {/* Chain badge & Close button */}
        <div className="flex items-center gap-1.5">
          <span
            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${chainTheme.border} ${chainTheme.bg} ${chainTheme.text}`}
          >
            {opp.chain}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
            title="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Content: Profit & Pair Info */}
      <div className="py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase font-mono tracking-wider text-gray-400">
            Est. Net Profit
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black font-mono text-emerald-400 tracking-tight drop-shadow-[0_0_12px_rgba(16,185,129,0.4)]">
              +${(Number(opp?.estNetProfitUSDC) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-mono font-bold text-emerald-200">USDC</span>
          </div>
          <div className="text-[10px] font-mono text-gray-400 flex items-center gap-1 mt-0.5">
            <span>Loan: ${borrowedAmount.toLocaleString()}</span>
            <span>•</span>
            <span className="text-cyan-300">{opp?.recommendedFlashLoanProvider || "Aave v3"}</span>
          </div>
        </div>

        {/* DEX Pair Route */}
        <div className="text-right">
          <div className="text-xs font-mono font-bold text-white tracking-wide">
            {opp?.pair || "ETH/USDC"}
          </div>
          <div className="text-[10px] font-mono text-cyan-300 flex items-center justify-end gap-1 mt-1">
            <span className="truncate max-w-[90px]">{opp?.buyExchange || "Uniswap v3"}</span>
            <ArrowRight className="w-2.5 h-2.5 text-gray-400 shrink-0" />
            <span className="truncate max-w-[90px] text-emerald-300">{opp?.sellExchange || "Curve"}</span>
          </div>
          <div className="text-[9px] font-mono text-gray-400 mt-0.5">
            Gas: ~${(Number(opp?.gasCostUSD) || 0).toFixed(2)} | MEV: {opp?.mevRiskLevel || "LOW"}
          </div>
        </div>
      </div>

      {/* Latest Notification Telemetry: Cumulative Profit & Number of Traders */}
      {isLatest && (
        <div className="pb-2.5">
          <LatestNotificationTelemetryStrip
            cumulativeProfitUSDC={cumulativeProfitUSDC}
            tradersCount={tradersCount}
          />
        </div>
      )}

      {/* Action Buttons: Execute Now & AI Analyze */}
      <div className="pt-2 flex items-center gap-2 border-t border-white/10">
        <button
          onClick={onExecute}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-bold text-xs font-mono shadow-[0_0_16px_rgba(16,185,129,0.4)] transition-all cursor-pointer group active:scale-[0.98]"
        >
          <Zap className="w-3.5 h-3.5 fill-current group-hover:scale-110 transition-transform" />
          <span>Execute Flash Loan</span>
        </button>

        <button
          onClick={onAnalyze}
          className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:text-white font-mono text-xs transition-colors cursor-pointer active:scale-[0.98]"
          title="Run Quantum AI Route Analysis"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">AI Inspect</span>
        </button>
      </div>

      {/* Auto-Dismiss Progress Bar (pauses on hover) */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5 rounded-b-2xl overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
