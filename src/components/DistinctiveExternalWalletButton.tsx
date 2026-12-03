import React, { useState } from "react";
import {
  Wallet,
  Zap,
  ArrowUpRight,
  Flame,
  CheckCircle,
  Coins,
  ShieldAlert,
  Sparkles,
  ChevronDown,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { UserAccount } from "../types";

export interface DistinctiveExternalWalletButtonProps {
  id?: string;
  externalWalletAddress?: string;
  externalWalletProvider?: string;
  role?: "admin" | "trader";
  variant?: "header" | "hero" | "banner" | "compact" | "capsule";
  walletBalanceUSDC?: number;
  availableProfitUSDC?: number;
  gasCostUSD?: number;
  isExecutingGas?: boolean;
  circuitBreakerActive?: boolean;
  onOpenExternalWallet: (initialTab?: "create_connect" | "pay_gas" | "withdraw_profit" | "history") => void;
  onPayGasAndTriggerTrading?: () => void;
  className?: string;
}

export const DistinctiveExternalWalletButton: React.FC<DistinctiveExternalWalletButtonProps> = ({
  id = "distinctive-external-wallet-btn",
  externalWalletAddress,
  externalWalletProvider = "MetaMask",
  role = "trader",
  variant = "header",
  walletBalanceUSDC = 0,
  availableProfitUSDC = 0,
  gasCostUSD = 48.95,
  isExecutingGas = false,
  circuitBreakerActive = false,
  onOpenExternalWallet,
  onPayGasAndTriggerTrading,
  className = "",
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const isConnected = Boolean(externalWalletAddress);
  const formattedAddress = externalWalletAddress
    ? `${externalWalletAddress.slice(0, 6)}...${externalWalletAddress.slice(-4)}`
    : null;

  // CAPSULE VARIANT: Placed in admin header or compact toolbars
  if (variant === "capsule") {
    return (
      <button
        id={id}
        onClick={() => onOpenExternalWallet("create_connect")}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all cursor-pointer shadow-sm ${
          isConnected
            ? "bg-emerald-950/60 border-emerald-400/50 text-emerald-300 hover:bg-emerald-900/60 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
            : "bg-amber-950/50 border-amber-500/40 text-amber-300 hover:bg-amber-900/50 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
        } ${className}`}
        title={
          isConnected
            ? `${role === "admin" ? "Admin" : "User"} External Wallet: ${externalWalletProvider} (${externalWalletAddress}) - Click to manage or switch`
            : `Connect ${role === "admin" ? "Admin" : "User"} External Wallet via Web3 Pop-Up`
        }
      >
        <div className="relative">
          <Wallet className="w-3.5 h-3.5 text-amber-400" />
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ${
              isConnected ? "bg-emerald-400 shadow-[0_0_6px_#10b981]" : "bg-amber-400 animate-ping"
            }`}
          />
        </div>
        <div className="flex flex-col text-left leading-none">
          <span className="text-[8px] uppercase font-mono font-bold text-gray-400">
            {role === "admin" ? "ADMIN EXT WALLET" : "EXT WALLET"}
          </span>
          <span className="text-[11px] font-mono font-extrabold text-white">
            {isConnected ? `${externalWalletProvider}: ${formattedAddress}` : "+ Connect Pop-Up"}
          </span>
        </div>
      </button>
    );
  }

  // HEADER VARIANT: Placed in top navigation bar
  if (variant === "header") {
    return (
      <div className={`relative inline-flex items-center ${className}`} id={id}>
        {/* Main Distinctive Action Capsule */}
        <div className="flex items-center rounded-xl p-0.5 bg-gradient-to-r from-amber-500/80 via-emerald-400 to-cyan-400 shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:shadow-[0_0_26px_rgba(34,211,238,0.5)] transition-all">
          {/* Section 1: External Wallet Connection Pill */}
          <button
            id={`${id}-wallet-pill`}
            onClick={() => onOpenExternalWallet("create_connect")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-[10px] bg-[#030712] hover:bg-[#080e1e] text-white transition-colors cursor-pointer border-r border-white/15"
            title={
              isConnected
                ? `External Wallet: ${externalWalletProvider} (${externalWalletAddress}) - Click to manage`
                : "Create or Connect External Wallet for Gas & Profit Withdrawals"
            }
          >
            <div className="relative">
              <Wallet className="w-3.5 h-3.5 text-amber-400" />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ${
                  isConnected ? "bg-emerald-400 shadow-[0_0_6px_#10b981]" : "bg-amber-400 animate-ping"
                }`}
              />
            </div>
            <div className="flex flex-col text-left leading-none">
              <span className="text-[8px] uppercase font-mono font-bold text-gray-400">
                {role === "admin" ? "ADMIN EXT WALLET" : "EXT WALLET"}
              </span>
              <span className="text-[11px] font-mono font-extrabold text-amber-300">
                {isConnected ? formattedAddress : "+ Connect"}
              </span>
            </div>
          </button>

          {/* Section 2: Distinctive Trigger: Pay Gas & Trigger Trades */}
          <button
            id={`${id}-pay-gas-btn`}
            onClick={() => {
              if (onPayGasAndTriggerTrading) {
                onPayGasAndTriggerTrading();
              } else {
                onOpenExternalWallet("pay_gas");
              }
            }}
            disabled={isExecutingGas || circuitBreakerActive}
            className={`flex items-center gap-1.5 px-3 py-1.5 bg-[#030712] hover:bg-[#0a1526] transition-colors cursor-pointer border-r border-white/15 ${
              isExecutingGas ? "animate-pulse" : ""
            } disabled:opacity-50`}
            title="Pay gas fees from External Wallet & automatically trigger multi-chain flash loan trades"
          >
            <div className="flex items-center justify-center w-5 h-5 rounded-md bg-amber-400/20 text-amber-300">
              {isExecutingGas ? (
                <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
              ) : (
                <Zap className="w-3 h-3 fill-current text-amber-400" />
              )}
            </div>
            <div className="flex flex-col text-left leading-none">
              <span className="text-[8px] font-mono uppercase tracking-wider text-amber-300 font-black">
                {isExecutingGas ? "PAYING GAS..." : "PAY GAS & TRIGGER"}
              </span>
              <span className="text-[11px] font-mono font-bold text-white flex items-center gap-1">
                <span>${gasCostUSD.toFixed(2)}</span>
                <span className="text-[8px] px-1 rounded bg-amber-500/20 text-amber-300 font-normal">
                  Auto-Trade
                </span>
              </span>
            </div>
          </button>

          {/* Section 3: Distinctive Trigger: Withdraw Profits */}
          <button
            id={`${id}-withdraw-btn`}
            onClick={() => onOpenExternalWallet("withdraw_profit")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-r-[10px] bg-[#030712] hover:bg-[#031c12] text-emerald-300 transition-colors cursor-pointer group"
            title={`Withdraw trading profits ($${availableProfitUSDC.toLocaleString()} USDC) to your external wallet`}
          >
            <div className="flex items-center justify-center w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 group-hover:scale-105 transition-transform">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col text-left leading-none">
              <span className="text-[8px] font-mono uppercase tracking-wider text-emerald-400 font-black">
                WITHDRAW PROFIT
              </span>
              <span className="text-[11px] font-mono font-extrabold text-white">
                ${availableProfitUSDC > 0 ? availableProfitUSDC.toLocaleString(undefined, { maximumFractionDigits: 0 }) : "0"} USDC
              </span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // BANNER / HERO VARIANT: Displayed in TraderView and AdminView dashboards
  if (variant === "banner" || variant === "hero") {
    return (
      <div
        id={id}
        className={`p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-[#071318] to-slate-950 border-2 border-emerald-400/50 shadow-[0_0_35px_rgba(16,185,129,0.25)] relative overflow-hidden transition-all ${className}`}
      >
        {/* Ambient background glow sweep */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-cyan-500/10 via-emerald-500/10 to-transparent blur-2xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          {/* External Wallet Identity Block */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/20 via-emerald-500/20 to-cyan-500/20 border border-emerald-400/60 flex items-center justify-center text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.4)] shrink-0">
              <Wallet className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  EXTERNAL WALLET HUB
                </span>
                <span className="text-xs font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded border border-white/20">
                  {isConnected ? (
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>{externalWalletProvider}:</span>
                      <span className="text-amber-300">{formattedAddress}</span>
                    </span>
                  ) : (
                    <span className="text-amber-300 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                      No External Wallet Linked
                    </span>
                  )}
                </span>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                  Protected Profit: ${availableProfitUSDC.toLocaleString()} USDC
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-1 font-medium">
                Non-custodial external wallet gateway: Pay gas fees to trigger simultaneous flash loan trades & withdraw accumulated net profits directly to your private key.
              </p>
            </div>
          </div>

          {/* Distinctive Dual Action Buttons */}
          <div className="flex items-center gap-2.5 w-full lg:w-auto justify-end flex-wrap shrink-0">
            {/* ACTION 1: PAY GAS & TRIGGER TRADING */}
            <button
              id={`${id}-hero-pay-gas-btn`}
              onClick={() => {
                if (onPayGasAndTriggerTrading) {
                  onPayGasAndTriggerTrading();
                } else {
                  onOpenExternalWallet("pay_gas");
                }
              }}
              disabled={isExecutingGas || circuitBreakerActive}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-black font-extrabold font-mono text-xs cursor-pointer transition-all shadow-[0_0_20px_rgba(245,158,11,0.4)] hover:shadow-[0_0_28px_rgba(245,158,11,0.6)] ${
                isExecutingGas
                  ? "bg-amber-400 opacity-80 animate-pulse"
                  : circuitBreakerActive
                  ? "bg-gray-600 cursor-not-allowed opacity-50"
                  : "bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:from-amber-300 hover:to-yellow-300"
              }`}
              title="Pay gas fees from your external wallet and automatically trigger simultaneous trades across 10 mainnets"
            >
              {isExecutingGas ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Zap className="w-4 h-4 fill-current text-black" />
              )}
              <div className="flex flex-col text-left leading-none">
                <span className="text-[11px] uppercase tracking-wide">
                  {isExecutingGas ? "PAYING GAS..." : "PAY GAS & TRIGGER TRADING"}
                </span>
                <span className="text-[9px] font-sans opacity-80 mt-0.5">
                  Deposit ${gasCostUSD.toFixed(2)} → Auto-Executes Live Arbitrage
                </span>
              </div>
            </button>

            {/* ACTION 2: WITHDRAW PROFITS */}
            <button
              id={`${id}-hero-withdraw-btn`}
              onClick={() => onOpenExternalWallet("withdraw_profit")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-black font-extrabold font-mono text-xs cursor-pointer transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:shadow-[0_0_28px_rgba(16,185,129,0.6)]"
              title="Withdraw all protected arbitrage profits to your external wallet"
            >
              <Coins className="w-4 h-4 text-black" />
              <div className="flex flex-col text-left leading-none">
                <span className="text-[11px] uppercase tracking-wide">
                  WITHDRAW PROFIT
                </span>
                <span className="text-[9px] font-sans opacity-80 mt-0.5">
                  Send to External Address (${availableProfitUSDC.toLocaleString()} USDC)
                </span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-black" />
            </button>

            {/* ACTION 3: WALLET SETTINGS / CREATE */}
            <button
              id={`${id}-hero-settings-btn`}
              onClick={() => onOpenExternalWallet("create_connect")}
              className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 hover:border-white/30 text-xs font-mono text-gray-200 transition-all cursor-pointer flex items-center gap-1.5"
              title="Configure external wallet, change addresses, or generate new cryptographic enclave keypair"
            >
              <Wallet className="w-4 h-4 text-amber-400" />
              <span>{isConnected ? "Wallet Details" : "+ Connect Wallet"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // COMPACT VARIANT: Placed in drawers, mobile navbar, or side panels
  return (
    <div className={`flex flex-col gap-1.5 ${className}`} id={id}>
      <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 px-1">
        <span>EXTERNAL WALLET ACTIONS</span>
        <span className="text-emerald-400 font-bold">${availableProfitUSDC.toLocaleString()} Available</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {/* Button 1: Pay Gas & Trigger Trading */}
        <button
          onClick={() => {
            if (onPayGasAndTriggerTrading) {
              onPayGasAndTriggerTrading();
            } else {
              onOpenExternalWallet("pay_gas");
            }
          }}
          disabled={isExecutingGas || circuitBreakerActive}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 text-black text-xs font-mono font-black shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
          title="Pay Gas Fee & Trigger Trading"
        >
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>Pay Gas & Trade</span>
        </button>

        {/* Button 2: Withdraw Profit */}
        <button
          onClick={() => onOpenExternalWallet("withdraw_profit")}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-300 text-black text-xs font-mono font-black shadow-md hover:shadow-lg transition-all cursor-pointer"
          title="Withdraw Profits to External Wallet"
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>Withdraw Profit</span>
        </button>
      </div>
    </div>
  );
};
