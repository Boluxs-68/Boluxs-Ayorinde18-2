import React from "react";
import { Zap, Flame, RefreshCw, ShieldAlert, Sparkles, Fuel } from "lucide-react";

export interface WalletGasTriggerButtonProps {
  role: "admin" | "trader";
  variant?: "header" | "hero" | "compact" | "modal";
  onTrigger: () => void;
  isExecuting?: boolean;
  circuitBreakerActive?: boolean;
  gasCostUSD?: number;
  walletBalanceUSDC?: number;
  className?: string;
  id?: string;
}

export const WalletGasTriggerButton: React.FC<WalletGasTriggerButtonProps> = ({
  role,
  variant = "header",
  onTrigger,
  isExecuting = false,
  circuitBreakerActive = false,
  gasCostUSD = 48.95,
  walletBalanceUSDC,
  className = "",
  id,
}) => {
  const isAdmin = role === "admin";
  const defaultId = id || `wallet-gas-trigger-btn-${variant}-${role}`;

  // HEADER VARIANT (Placed in top navigation bar right next to the wallet)
  if (variant === "header") {
    return (
      <button
        id={defaultId}
        onClick={onTrigger}
        disabled={isExecuting || circuitBreakerActive}
        className={`relative flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl text-xs font-black tracking-wide cursor-pointer transition-all duration-300 group overflow-hidden border shadow-lg ${
          isExecuting
            ? "bg-amber-500/20 text-amber-300 border-amber-500/50 animate-pulse cursor-wait"
            : circuitBreakerActive
            ? "bg-rose-950/40 text-rose-300 border-rose-500/40 opacity-70 cursor-not-allowed"
            : isAdmin
            ? "bg-gradient-to-r from-amber-400 via-amber-300 to-purple-400 hover:from-amber-300 hover:via-amber-200 hover:to-purple-300 text-black border-amber-300/80 shadow-[0_0_20px_rgba(245,158,11,0.5)] hover:shadow-[0_0_28px_rgba(245,158,11,0.7)] active:scale-[0.98]"
            : "bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 hover:from-emerald-300 hover:via-cyan-200 hover:to-amber-200 text-black border-emerald-300/80 shadow-[0_0_20px_rgba(16,185,129,0.5)] hover:shadow-[0_0_28px_rgba(34,211,238,0.7)] active:scale-[0.98]"
        } ${className}`}
        title={
          circuitBreakerActive
            ? "Circuit Breaker Active - Disengage before paying gas"
            : `Pay $${gasCostUSD.toFixed(2)} Gas from Wallet & Trigger Simultaneous Multi-Chain Flash Arbitrage`
        }
      >
        {/* Animated Light Shimmer Sweep */}
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full duration-1000 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform pointer-events-none" />

        {isExecuting ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
            <div className="flex flex-col text-left leading-none font-mono">
              <span className="text-[11px] font-bold">PAYING GAS...</span>
              <span className="text-[9px] text-amber-300/80 mt-0.5">EXECUTING TRADES</span>
            </div>
          </>
        ) : circuitBreakerActive ? (
          <>
            <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
            <div className="flex flex-col text-left leading-none">
              <span className="text-[11px] font-bold uppercase">GAS LOCKED</span>
              <span className="text-[9px] opacity-80 mt-0.5">CIRCUIT ENGAGED</span>
            </div>
          </>
        ) : (
          <>
            {/* Distinctive Icon Badge */}
            <div className="relative flex items-center justify-center w-6 h-6 rounded-lg bg-black/20 border border-black/15 shrink-0 shadow-inner">
              <Zap className="w-3.5 h-3.5 fill-current text-black group-hover:scale-110 transition-transform" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-950 ring-1 ring-emerald-400">
                <span className="block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              </span>
            </div>

            {/* Action Label */}
            <div className="flex flex-col text-left leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-[11px] uppercase tracking-wider text-black">
                  {isAdmin ? "ADMIN: PAY GAS & TRIGGER" : "PAY GAS & TRIGGER TRADES"}
                </span>
                <span className="text-[9px] px-1 py-0.2 rounded font-mono font-bold bg-black/20 text-black border border-black/10">
                  ${gasCostUSD.toFixed(2)}
                </span>
              </div>
              <span className="text-[9px] font-mono text-black/75 mt-0.5 font-medium">
                {isAdmin ? "Fleet Gas Subsidy → 10 Blockchains" : "Wallet Auto-Deduction → Mainnet"}
              </span>
            </div>
          </>
        )}
      </button>
    );
  }

  // COMPACT VARIANT (For side panels, compact cards)
  if (variant === "compact") {
    return (
      <button
        id={defaultId}
        onClick={onTrigger}
        disabled={isExecuting || circuitBreakerActive}
        className={`w-full py-2.5 px-3.5 rounded-xl font-bold text-xs tracking-wide cursor-pointer transition-all duration-300 flex items-center justify-between border shadow-md group ${
          isExecuting
            ? "bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse"
            : circuitBreakerActive
            ? "bg-rose-950/40 text-rose-300 border-rose-500/30 opacity-70 cursor-not-allowed"
            : isAdmin
            ? "bg-gradient-to-r from-amber-500 via-purple-600 to-amber-500 text-white border-amber-400/60 hover:shadow-[0_0_20px_rgba(245,158,11,0.5)]"
            : "bg-gradient-to-r from-emerald-500 via-cyan-500 to-amber-500 text-black font-extrabold border-emerald-400/60 hover:shadow-[0_0_20px_rgba(16,185,129,0.5)]"
        } ${className}`}
      >
        <div className="flex items-center gap-2">
          {isExecuting ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Zap className="w-3.5 h-3.5 fill-current" />
          )}
          <span className="uppercase text-[11px]">
            {isExecuting
              ? "Paying Gas & Dispatching..."
              : circuitBreakerActive
              ? "Gas Circuit Locked"
              : isAdmin
              ? "Pay Admin Gas & Trigger"
              : "Pay Gas & Trigger Trades"}
          </span>
        </div>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/30 text-white font-bold border border-white/10">
          ${gasCostUSD.toFixed(2)}
        </span>
      </button>
    );
  }

  // MODAL VARIANT (Embedded prominently inside WalletModal)
  if (variant === "modal") {
    return (
      <div
        className={`p-3.5 rounded-2xl border transition-all ${
          isAdmin
            ? "bg-gradient-to-r from-amber-950/40 via-purple-950/30 to-black border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
            : "bg-gradient-to-r from-emerald-950/40 via-cyan-950/30 to-black border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
        } ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isAdmin
                  ? "bg-amber-500/20 border-amber-400/50 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                  : "bg-emerald-500/20 border-emerald-400/50 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]"
              }`}
            >
              <Fuel className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  {isAdmin ? "Admin Treasury Gas Station" : "Wallet Gas Fee Trigger Engine"}
                </span>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  LIVE MAINNET
                </span>
              </div>
              <p className="text-[11px] text-gray-300">
                {isAdmin
                  ? "Deduct $48.95 gas from admin wallet to trigger fleet flash loans across 10 chains simultaneously."
                  : "Deduct $48.95 gas from connected wallet balance to trigger instant multi-chain arbitrage trades."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:shrink-0">
            <button
              id={defaultId}
              onClick={onTrigger}
              disabled={isExecuting || circuitBreakerActive}
              className={`w-full sm:w-auto px-4 py-2.5 rounded-xl font-extrabold text-xs tracking-wide cursor-pointer transition-all duration-300 flex items-center justify-center gap-2 border shadow-lg group ${
                isExecuting
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/50 animate-pulse cursor-wait"
                  : circuitBreakerActive
                  ? "bg-rose-950/40 text-rose-300 border-rose-500/40 opacity-70 cursor-not-allowed"
                  : isAdmin
                  ? "bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.5)]"
                  : "bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400 hover:from-emerald-300 hover:via-cyan-300 hover:to-amber-300 text-black border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.5)]"
              }`}
            >
              {isExecuting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>DEDUCTING GAS & EXECUTING...</span>
                </>
              ) : circuitBreakerActive ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-rose-300" />
                  <span>CIRCUIT BREAKER ACTIVE</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-current text-black group-hover:scale-110 transition-transform" />
                  <span>PAY ${gasCostUSD.toFixed(2)} GAS & TRIGGER TRADES</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // HERO VARIANT (Full banner with high-impact visuals for TraderView & AdminView)
  return (
    <div
      className={`p-4 rounded-2xl border backdrop-blur-md relative overflow-hidden transition-all shadow-xl ${
        isAdmin
          ? "bg-gradient-to-br from-amber-950/40 via-purple-950/30 to-black/60 border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.15)]"
          : "bg-gradient-to-br from-emerald-950/30 via-cyan-950/20 to-black/60 border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.15)]"
      } ${className}`}
    >
      {/* Decorative top accent line */}
      <div
        className={`absolute top-0 left-0 right-0 h-[2px] ${
          isAdmin
            ? "bg-gradient-to-r from-amber-400 via-purple-500 to-amber-400"
            : "bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400"
        }`}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left info */}
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              isAdmin
                ? "bg-gradient-to-br from-amber-500/20 to-purple-500/20 border-amber-400/50 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
                : "bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border-cyan-400/50 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
            }`}
          >
            <Zap className="w-6 h-6 fill-current" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-black text-white tracking-tight">
                {isAdmin
                  ? "Admin Fleet Gas Station & Multi-Chain Arbitrage Dispatcher"
                  : "Wallet Gas Station & Live Multi-Chain Trading Trigger"}
              </h3>
              <span
                className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                  isAdmin
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                    : "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                }`}
              >
                {isAdmin ? "Institutional Fleet" : "Zero-Collateral Flash Loans"}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5 max-w-xl">
              {isAdmin
                ? "Subsidize multi-chain gas directly from admin wallet to trigger atomic flash loan arbitrage across all 10 chains concurrently. Realized profits are auto-swept to the Protected Vault."
                : "Deduct estimated protocol gas fee ($48.95 USD) from your connected wallet to trigger simultaneous flash loan execution across Ethereum, Arbitrum, Optimism, Polygon, Base, Avalanche, BNB Chain, Solana, zkSync Era, and Linea."}
            </p>
          </div>
        </div>

        {/* Right action button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] font-mono text-gray-400 uppercase block">Protocol Gas Fee</span>
            <span className="text-sm font-extrabold font-mono text-amber-300">
              ${gasCostUSD.toFixed(2)} USD
            </span>
          </div>

          <button
            id={defaultId}
            onClick={onTrigger}
            disabled={isExecuting || circuitBreakerActive}
            className={`px-5 py-3 rounded-xl font-black text-xs tracking-wide cursor-pointer transition-all duration-300 flex items-center justify-center gap-2.5 border shadow-xl group ${
              isExecuting
                ? "bg-amber-500/20 text-amber-300 border-amber-500/50 animate-pulse cursor-wait"
                : circuitBreakerActive
                ? "bg-rose-950/40 text-rose-300 border-rose-500/40 opacity-70 cursor-not-allowed"
                : isAdmin
                ? "bg-gradient-to-r from-amber-400 via-amber-300 to-purple-400 hover:from-amber-300 hover:via-amber-200 hover:to-purple-300 text-black border-amber-300/80 shadow-[0_0_25px_rgba(245,158,11,0.5)] hover:shadow-[0_0_35px_rgba(245,158,11,0.8)] active:scale-95"
                : "bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 hover:from-amber-300 hover:via-emerald-300 hover:to-cyan-300 text-black border-amber-300/80 shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:shadow-[0_0_35px_rgba(34,211,238,0.8)] active:scale-95"
            }`}
          >
            {isExecuting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
                <span>PAYING GAS & DISPATCHING 10-CHAIN FLASH LOANS...</span>
              </>
            ) : circuitBreakerActive ? (
              <>
                <ShieldAlert className="w-4 h-4 text-rose-300" />
                <span>CIRCUIT BREAKER ENGAGED (DISARM TO TRIGGER)</span>
              </>
            ) : (
              <>
                <div className="w-5 h-5 rounded-lg bg-black/25 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 fill-current text-black group-hover:scale-110 transition-transform" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="font-extrabold text-[12px] uppercase">
                    {isAdmin
                      ? "⚡ PAY ADMIN GAS & TRIGGER FLEET TRADES"
                      : "⚡ PAY GAS FROM WALLET & TRIGGER TRADING"}
                  </span>
                  <span className="text-[9px] font-mono opacity-80">
                    Deduct ${gasCostUSD.toFixed(2)} → Simultaneous Multi-Chain Execution
                  </span>
                </div>
                <Sparkles className="w-3.5 h-3.5 text-black/60 hidden sm:inline" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
