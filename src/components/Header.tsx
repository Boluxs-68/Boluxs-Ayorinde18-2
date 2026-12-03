import React from "react";
import {
  Zap,
  ShieldCheck,
  ShieldAlert,
  Wallet,
  Wifi,
  PanelLeftOpen,
  Globe2,
  Sliders,
  Layers,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { LoginButton } from "./LoginButton";
import { DistinctiveExternalWalletButton } from "./DistinctiveExternalWalletButton";
import { CompanyLogo, COMPANY_NAME } from "./CompanyLogo";
import { UserAccount, AppView } from "../types";

interface HeaderProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  botRunning: boolean;
  circuitBreakerActive: boolean;
  onOpenWallet: () => void;
  walletBalanceUSDC: number;
  availableProfitUSDC?: number;
  onOpenSecurityShield: () => void;
  onOpenMultiChainBlitz: () => void;
  onOpenMainnetSecurity?: (tab?: any) => void;
  onOpenMainnetDeployment?: () => void;
  mainnetConnected?: boolean;
  firestoreConnected?: boolean;
  continuous247Active?: boolean;
  onToggleSidePanel?: () => void;
  onPayGasAndTrigger?: () => void;
  isPayingGas?: boolean;
  onOpenExternalWallet?: (tab?: "create_connect" | "pay_gas" | "withdraw_profit" | "history") => void;
  onOpenFleetModal?: () => void;
  onOpenLoginModal?: () => void;
  onOpenAdminLogin?: () => void;
  onOpenRegistration?: () => void;
  onOpenGasOptimizer?: () => void;
  externalWalletAddress?: string;
  externalWalletProvider?: string;
  activeUserName?: string;
  activeUserEmail?: string;
  currentUser?: UserAccount;
  isLoggedIn?: boolean;
  isAutoTradeActive?: boolean;
  onToggleAutoTrade?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
  botRunning,
  circuitBreakerActive,
  onOpenWallet,
  walletBalanceUSDC,
  availableProfitUSDC = 0,
  onOpenSecurityShield,
  onOpenMultiChainBlitz,
  onOpenMainnetSecurity,
  onOpenMainnetDeployment,
  mainnetConnected = true,
  firestoreConnected = true,
  continuous247Active = false,
  onToggleSidePanel,
  onPayGasAndTrigger,
  isPayingGas = false,
  onOpenExternalWallet,
  onOpenFleetModal,
  onOpenLoginModal,
  onOpenAdminLogin,
  onOpenRegistration,
  onOpenGasOptimizer,
  externalWalletAddress,
  externalWalletProvider,
  activeUserName,
  activeUserEmail,
  currentUser,
  isLoggedIn = true,
  isAutoTradeActive,
  onToggleAutoTrade,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#020408]/95 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 py-2.5 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Brand Identity & Primary View Switcher */}
        <div className="flex items-center gap-3 lg:gap-6">
          {onToggleSidePanel && (
            <button
              id="header-toggle-side-panel-btn"
              onClick={onToggleSidePanel}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:text-white transition-all text-xs font-mono font-bold cursor-pointer shadow-sm group"
              title="Toggle Navigation Side Panel"
            >
              <PanelLeftOpen className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          )}

          {/* Logo & Protocol Title */}
          <div
            id="header-brand-link-btn"
            onClick={() => onViewChange("landing")}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
            title={`${COMPANY_NAME} — Click to view Protocol Overview`}
          >
            <CompanyLogo
              size="md"
              showStatusDot
              className="group-hover:scale-105 transition-transform"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black tracking-tight text-white text-sm sm:text-base whitespace-nowrap group-hover:text-cyan-300 transition-colors">
                  {COMPANY_NAME}
                </span>
                <span className="hidden sm:inline-block text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 font-mono whitespace-nowrap shrink-0">
                  $300K HFT
                </span>
              </div>
            </div>
          </div>

          {/* Clean Primary Navigation Tabs (Eliminates redundant view cycling buttons) */}
          <nav className="hidden md:flex items-center p-1 rounded-xl bg-white/[0.03] border border-white/10 gap-1 text-xs font-mono">
            <button
              onClick={() => onViewChange("trader")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                currentView === "trader"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Trader Terminal</span>
            </button>

            <button
              onClick={() => onViewChange("production-dashboard")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                currentView === "production-dashboard"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Multi-Chain Blitz</span>
            </button>

            <button
              onClick={() => onViewChange("admin")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                currentView === "admin"
                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>Admin & Risk</span>
            </button>

            <button
              onClick={() => onViewChange("landing")}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                currentView === "landing"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <span>Overview</span>
            </button>
          </nav>
        </div>

        {/* Center: Single Clean System Status Pill (Eliminates 7 cluttered badges) */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.02] border border-white/10 text-[11px] font-mono text-gray-400">
          <span className="flex items-center gap-1 text-emerald-400 font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            10 Chains Live
          </span>
          <span className="text-gray-600">•</span>
          <button
            onClick={() => onOpenMainnetSecurity?.("relays")}
            className="hover:text-cyan-300 transition-colors cursor-pointer flex items-center gap-1"
            title="Inspect MEV Shield & Private Builder Relays"
          >
            <ShieldCheck className="w-3 h-3 text-cyan-400" />
            <span>MEV Guard: Active</span>
          </button>
          <span className="text-gray-600">•</span>
          <span className="text-gray-300">
            {continuous247Active ? "GCP 24/7 Loop Running" : "Standby"}
          </span>
        </div>

        {/* Right: Unified Wallet & Treasury Button + Trader Profile */}
        <div className="flex items-center gap-2.5">
          {/* Master Autonomous Auto Trade Button (Hands-free 24/7 Multi-Chain) */}
          {onToggleAutoTrade && (
            <button
              id="header-master-auto-trade-btn"
              onClick={onToggleAutoTrade}
              title={
                isAutoTradeActive
                  ? "Auto Trade is ACTIVE: Trading simultaneously across all 10 blockchains 24/7 non-stop on Google Cloud. Click to pause."
                  : "Click to ACTIVATE Auto Trade: Continuous hands-free trading across 10 blockchains simultaneously non-stop on Google Cloud."
              }
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer shadow-sm border ${
                isAutoTradeActive
                  ? "bg-gradient-to-r from-emerald-500/25 via-cyan-500/25 to-blue-500/25 hover:from-emerald-500/35 hover:to-cyan-500/35 text-emerald-300 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.35)]"
                  : "bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border-white/10 hover:border-cyan-400/50"
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Zap className={`w-3.5 h-3.5 ${isAutoTradeActive ? "text-emerald-400 fill-current animate-pulse" : "text-amber-400"}`} />
                {isAutoTradeActive && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>
              <div className="flex flex-col text-left leading-none">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold tracking-wide">
                    {isAutoTradeActive ? "AUTO TRADE" : "AUTO TRADE"}
                  </span>
                  <span className={`text-[9px] px-1 py-0.2 rounded font-bold ${
                    isAutoTradeActive ? "bg-emerald-500/30 text-emerald-300" : "bg-white/10 text-gray-400"
                  }`}>
                    {isAutoTradeActive ? "ON" : "OFF"}
                  </span>
                </div>
                <span className="text-[9px] text-gray-400 font-normal">
                  {isAutoTradeActive ? "10 Chains 24/7 GCP" : "Hands-Free (10 Chains)"}
                </span>
              </div>
            </button>
          )}

          {/* Unified External Wallet & Gas Station */}
          {onOpenExternalWallet && (
            <DistinctiveExternalWalletButton
              id="header-distinctive-ext-wallet-btn"
              externalWalletAddress={externalWalletAddress}
              externalWalletProvider={externalWalletProvider}
              role={currentView === "admin" ? "admin" : "trader"}
              variant="header"
              walletBalanceUSDC={walletBalanceUSDC}
              availableProfitUSDC={availableProfitUSDC}
              gasCostUSD={48.95}
              isExecutingGas={isPayingGas}
              circuitBreakerActive={circuitBreakerActive}
              onOpenExternalWallet={onOpenExternalWallet}
              onPayGasAndTriggerTrading={onPayGasAndTrigger}
            />
          )}

          {/* Unified Trader Account Login / Profile */}
          {onOpenLoginModal && (
            <LoginButton
              id="header-user-login-btn"
              currentUser={currentUser}
              isLoggedIn={isLoggedIn}
              onOpenLoginModal={onOpenLoginModal}
              variant="header"
            />
          )}
        </div>
      </div>
    </header>
  );
};
