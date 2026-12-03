import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Zap,
  Flame,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Wallet,
  Sliders,
  Users,
  AlertTriangle,
  Radio,
  Activity,
  Wifi,
  Coins,
  Clock,
  Sparkles,
  RefreshCw,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  TrendingUp,
  X,
  Globe2,
  Home,
  Fuel,
  TrendingDown,
  Cloud,
  Phone,
} from "lucide-react";
import {
  Blockchain,
  ProtectedProfitVaultState,
  ArbitrageOpportunity,
  AppView,
  UserAccount,
} from "../types";
import { MainnetSocketState } from "../lib/mainnetSockets";
import {
  CompanyLogo,
  COMPANY_NAME,
  COMPANY_SHORT_NAME,
  COMPANY_PHONES,
} from "./CompanyLogo";

export interface SidePanelProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  circuitBreakerActive: boolean;
  onToggleCircuitBreaker: () => void;
  continuous247Active: boolean;
  onToggleContinuous247: () => void;
  onOpenMultiChainBlitz: () => void;
  onOpenSecurityShield: () => void;
  onOpenMainnetSecurity: (tab?: string) => void;
  onOpenMainnetDeployment?: () => void;
  onOpenWallet: () => void;
  onExecuteSimultaneousTrades: () => Promise<void>;
  onSimulateAntiSandwich: () => void;
  onQuickRefuelGas: () => void;
  walletBalanceUSDC: number;
  profitVaultState?: ProtectedProfitVaultState;
  mainnetSocketState?: MainnetSocketState;
  isExecutingSimultaneous?: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenExternalWallet?: () => void;
  onOpenFleetModal?: () => void;
  onOpenGasOptimizer?: () => void;
  externalWalletAddress?: string;
  externalWalletProvider?: string;
  onTriggerTestToast?: () => void;
  currentUser?: UserAccount;
}

const PROVIDERS_PREVIEW = [
  { name: "MakerDAO / Spark", fee: "0.00%", cap: "$1.2B" },
  { name: "Aave v3 Multi-Chain", fee: "0.05%", cap: "$840M" },
  { name: "Balancer v2 Vault", fee: "0.00%", cap: "$420M" },
  { name: "Uniswap v3 Flash", fee: "0.05%", cap: "$650M" },
  { name: "Morpho Blue Engine", fee: "0.00%", cap: "$310M" },
  { name: "Solend Liquidity", fee: "0.01%", cap: "$180M" },
];

const CHAINS_SUPPORTED: { chain: Blockchain; symbol: string; gasEstimateUSD: number }[] = [
  { chain: "Ethereum", symbol: "ETH", gasEstimateUSD: 18.5 },
  { chain: "Arbitrum One", symbol: "ARB", gasEstimateUSD: 0.85 },
  { chain: "Optimism", symbol: "OP", gasEstimateUSD: 0.75 },
  { chain: "Polygon PoS", symbol: "POL", gasEstimateUSD: 0.08 },
  { chain: "Base", symbol: "BASE", gasEstimateUSD: 0.65 },
  { chain: "Avalanche C-Chain", symbol: "AVAX", gasEstimateUSD: 0.22 },
  { chain: "Solana", symbol: "SOL", gasEstimateUSD: 0.008 },
  { chain: "BNB Smart Chain", symbol: "BNB", gasEstimateUSD: 0.14 },
  { chain: "zkSync Era", symbol: "ZK", gasEstimateUSD: 0.14 },
  { chain: "Linea", symbol: "LINEA", gasEstimateUSD: 0.18 },
];

export const SidePanel: React.FC<SidePanelProps> = ({
  currentView,
  onViewChange,
  circuitBreakerActive,
  onToggleCircuitBreaker,
  continuous247Active,
  onToggleContinuous247,
  onOpenMultiChainBlitz,
  onOpenSecurityShield,
  onOpenMainnetSecurity,
  onOpenMainnetDeployment,
  onOpenWallet,
  onExecuteSimultaneousTrades,
  onSimulateAntiSandwich,
  onQuickRefuelGas,
  walletBalanceUSDC,
  profitVaultState,
  mainnetSocketState,
  isExecutingSimultaneous = false,
  isOpenMobile,
  onCloseMobile,
  onOpenExternalWallet,
  onOpenFleetModal,
  onOpenGasOptimizer,
  externalWalletAddress,
  onTriggerTestToast,
  currentUser,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<"all" | "trading" | "loans" | "security">("all");

  const totalGasAcross10Chains = CHAINS_SUPPORTED.reduce((acc, c) => acc + c.gasEstimateUSD, 0);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      {/* Main Side Panel Container */}
      <aside
        id="app-unified-side-panel"
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 flex flex-col bg-[#030712]/95 lg:bg-[#030712]/90 backdrop-blur-xl border-r border-white/10 transition-all duration-300 shadow-2xl ${
          isOpenMobile ? "translate-x-0 w-80" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-18" : "lg:w-80"}`}
      >
        {/* Panel Header & Brand Dock */}
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between shrink-0">
          {!isCollapsed ? (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <CompanyLogo size="sm" showStatusDot />
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-[11px] font-bold tracking-tight text-white truncate">
                  {COMPANY_SHORT_NAME}
                </span>
                <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  Nig Ltd • 24/7 Live
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <CompanyLogo size="sm" />
            </div>
          )}

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            title={isCollapsed ? "Expand Side Panel" : "Collapse Side Panel"}
            aria-label="Toggle Side Panel"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex lg:hidden items-center justify-center w-7 h-7 rounded-lg bg-white/5 text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-4 custom-scrollbar">
          {/* USER & ADMIN IDENTITY PROFILE CARD */}
          {!isCollapsed ? (
            <div
              id="side-panel-user-profile-card"
              className={`p-3 rounded-xl border transition-all ${
                currentView === "admin"
                  ? "bg-gradient-to-r from-purple-950/60 to-slate-900/80 border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.15)]"
                  : "bg-gradient-to-r from-emerald-950/60 to-slate-900/80 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                <span className="text-gray-400 uppercase tracking-widest font-bold">
                  {currentView === "admin" ? "ACTIVE ADMIN" : "ACTIVE USER"}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    currentView === "admin"
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  }`}
                >
                  {currentView === "admin" ? "ADMIN DASHBOARD" : "USERS DASHBOARD"}
                </span>
              </div>
              <div className="text-xs font-bold text-white truncate">
                {currentUser?.name ||
                  (currentView === "admin" ? "Platform Admin" : "Trader Session")}
              </div>
              <div
                className={`text-[11px] font-mono font-semibold truncate ${
                  currentView === "admin" ? "text-purple-300" : "text-emerald-300"
                }`}
              >
                {currentUser?.email || "Not signed in"}
              </div>
              <div className="text-[10px] font-mono text-gray-400 mt-1 flex items-center justify-between">
                <span>ID: {currentUser?.id || (currentView === "admin" ? "admin" : "trader")}</span>
                <span className="text-cyan-400">10 Chains Live</span>
              </div>
            </div>
          ) : (
            <div
              className="flex justify-center p-1.5 rounded-lg bg-white/5 border border-white/10"
              title={`${currentView === "admin" ? "Admin" : "User"}: ${currentUser?.name || "Active Session"} (${currentUser?.email || ""})`}
            >
              <div
                className={`w-2.5 h-2.5 rounded-full ${
                  currentView === "admin" ? "bg-purple-400" : "bg-emerald-400"
                } animate-pulse`}
              />
            </div>
          )}

          {/* SECTION 1: NAVIGATION & TERMINAL SWITCHER */}
          <div className="space-y-1.5">
            {!isCollapsed && (
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold">
                  Dashboards
                </span>
                <span className="text-[9px] font-mono text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40">
                  REAL-TIME
                </span>
              </div>
            )}

            <button
              type="button"
              id="side-panel-landing-view-btn"
              onClick={() => onViewChange("landing")}
              title="Return to Protocol Landing Page"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "gap-2 px-3 py-2"
              } rounded-xl text-xs font-semibold transition-all cursor-pointer mb-1.5 ${
                currentView === "landing"
                  ? "bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold shadow-[0_0_15px_rgba(245,158,11,0.35)] ring-1 ring-amber-400/50"
                  : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Landing Page</span>}
            </button>

            <div className={`grid ${isCollapsed ? "grid-cols-1 gap-2" : "grid-cols-2 gap-1.5"}`}>
              <button
                type="button"
                id="side-panel-trader-view-btn"
                onClick={() => onViewChange("trader")}
                title="Users Dashboard"
                className={`flex items-center ${
                  isCollapsed ? "justify-center p-2.5" : "gap-2 px-3 py-2"
                } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  currentView === "trader"
                    ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.35)] ring-1 ring-cyan-400/50"
                    : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span>Users</span>}
              </button>

              <button
                type="button"
                id="side-panel-admin-view-btn"
                onClick={() => onViewChange("admin")}
                title="Admin Dashboard (Master Governance & Fleet Gas)"
                className={`flex items-center ${
                  isCollapsed ? "justify-center p-2.5" : "gap-2 px-3 py-2"
                } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  currentView === "admin"
                    ? "bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)] ring-1 ring-purple-400/50"
                    : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                {!isCollapsed && (
                  <div className="flex items-center gap-1">
                    <span>Admin</span>
                    <span className="text-[9px] bg-black/30 text-cyan-300 px-1 py-0.2 rounded font-mono">
                      PRO
                    </span>
                  </div>
                )}
              </button>
            </div>

            {/* Emergency Circuit Breaker Button */}
            <button
              type="button"
              id="side-panel-circuit-breaker-btn"
              onClick={onToggleCircuitBreaker}
              title={
                circuitBreakerActive
                  ? "EMERGENCY HALT IS ACTIVE: Click to Resume Trading"
                  : "Trigger Emergency Circuit Breaker (Halt all 10 chains)"
              }
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2"
              } rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
                circuitBreakerActive
                  ? "bg-rose-500/20 border-rose-500/60 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse"
                  : "bg-white/5 border-white/10 text-gray-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 ${
                    circuitBreakerActive ? "text-rose-400" : "text-amber-400"
                  }`}
                />
                {!isCollapsed && (
                  <span>
                    {circuitBreakerActive ? "CIRCUIT BREAKER: HALTED" : "Circuit Breaker"}
                  </span>
                )}
              </div>
              {!isCollapsed && (
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                    circuitBreakerActive ? "bg-rose-500/40 text-rose-100" : "bg-white/10 text-gray-400"
                  }`}
                >
                  {circuitBreakerActive ? "ARMED" : "READY"}
                </span>
              )}
            </button>
          </div>

          {/* SECTION 2: SIMULTANEOUS MULTI-CHAIN ARBITRAGE & GAS ENGINE */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            {!isCollapsed && (
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-400 fill-current" />
                  Simultaneous Multi-Chain
                </span>
                <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
                  10 CHAINS
                </span>
              </div>
            )}

            {/* BUTTON: Simultaneous Multi-Chain Blitz Modal ($30k/Chain · $300k Total Engine) */}
            <button
              type="button"
              id="side-panel-multi-chain-blitz-btn"
              onClick={onOpenMultiChainBlitz}
              title="Open Simultaneous Multi-Chain Blitz Console ($30k/Chain · $300k Total & >= 1.5% Profit)"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2.5"
              } rounded-xl bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 border border-amber-500/40 hover:border-amber-400 text-xs font-mono font-bold text-amber-300 transition-all cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.2)] group`}
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400 fill-current group-hover:scale-110 transition-transform shrink-0" />
                {!isCollapsed && (
                  <div className="text-left">
                    <div className="text-white font-bold leading-tight">Multi-Chain Blitz</div>
                    <div className="text-[10px] text-amber-400/80 font-normal">
                      $30k/Chain • $300k (10 Chains)
                    </div>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 font-mono font-bold">
                  SIMUL
                </span>
              )}
            </button>

            {/* BUTTON: Instant Pay Multi-Chain Gas & Execute 10 Trades */}
            <button
              type="button"
              id="side-panel-pay-multi-gas-trade-btn"
              onClick={onExecuteSimultaneousTrades}
              disabled={isExecutingSimultaneous || circuitBreakerActive}
              title="Pay multi-chain gas fee from wallet and execute simultaneous unit trades in parallel"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2.5"
              } rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-mono font-black text-xs transition-all cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.35)] disabled:opacity-50 disabled:cursor-not-allowed group`}
            >
              <div className="flex items-center gap-2">
                {isExecutingSimultaneous ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-black shrink-0" />
                ) : (
                  <Flame className="w-4 h-4 text-black fill-current group-hover:scale-110 transition-transform shrink-0" />
                )}
                {!isCollapsed && (
                  <div className="text-left">
                    <div className="font-black leading-tight text-black">
                      {isExecutingSimultaneous ? "Broadcasting..." : "Pay Gas & Trade 10 Chains"}
                    </div>
                    <div className="text-[10px] text-emerald-950 font-bold">
                      ${totalGasAcross10Chains.toFixed(2)} USD Multi-Gas
                    </div>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/20 text-black font-mono font-bold">
                  1-CLICK
                </span>
              )}
            </button>

            {/* BUTTON: Google Cloud 24/7 Autonomous Multi-Chain Auto-Trader Toggle */}
            <button
              type="button"
              id="side-panel-toggle-247-btn"
              onClick={onToggleContinuous247}
              title={
                continuous247Active
                  ? "Auto Trade is ACTIVE: Simultaneously trading 10 blockchains 24/7 non-stop on Google Cloud whether you are logged in or not. Click to pause."
                  : "Click to ACTIVATE Auto Trade: Autonomous execution across 10 blockchains without human interaction."
              }
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2"
              } rounded-xl border text-xs font-mono font-semibold transition-all cursor-pointer ${
                continuous247Active
                  ? "bg-gradient-to-r from-emerald-950/60 via-cyan-950/50 to-emerald-950/60 border-emerald-500/60 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.3)]"
                  : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:border-amber-400/40"
              }`}
            >
              <div className="flex items-center gap-2">
                <Zap
                  className={`w-4 h-4 shrink-0 ${
                    continuous247Active ? "text-emerald-400 fill-current animate-pulse" : "text-amber-400"
                  }`}
                />
                {!isCollapsed && (
                  <div className="text-left leading-tight">
                    <span className="font-bold text-white block">
                      {continuous247Active ? "Auto Trade: ACTIVE" : "Start Auto Trade"}
                    </span>
                    <span className="text-[10px] text-emerald-400/90 font-normal">
                      10 Blockchains Parallel 24/7
                    </span>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                    continuous247Active
                      ? "bg-emerald-500/30 text-emerald-200 border border-emerald-400/40"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {continuous247Active ? "10 CHAINS" : "ENABLE"}
                </span>
              )}
            </button>

            {/* BUTTON: External Wallet & Profit Withdrawal Modal */}
            {onOpenExternalWallet && (
              <button
                type="button"
                id="side-panel-open-ext-wallet-btn"
                onClick={onOpenExternalWallet}
                title="Create/Connect External Wallet, Pay Gas, and Withdraw Profits"
                className={`w-full flex items-center ${
                  isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2.5"
                } rounded-xl bg-gradient-to-r from-emerald-950/50 via-teal-900/30 to-cyan-950/40 hover:from-emerald-900/50 hover:to-cyan-900/40 border border-emerald-500/40 hover:border-emerald-400 text-xs font-mono font-bold text-emerald-300 transition-all cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.2)] group`}
              >
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                  {!isCollapsed && (
                    <div className="text-left">
                      <div className="text-white font-bold leading-tight">External Wallet</div>
                      <div className="text-[10px] text-emerald-400/80 font-normal">
                        Pay Gas & Withdraw Profit
                      </div>
                    </div>
                  )}
                </div>
                {!isCollapsed && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold border border-emerald-500/30">
                    WALLET
                  </span>
                )}
              </button>
            )}
          </div>

          {/* SECTION 3: MULTI-PROVIDER FLASH LOAN SYNDICATE */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            {!isCollapsed && (
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold flex items-center gap-1">
                  <Coins className="w-3 h-3 text-cyan-400" />
                  Flash Loan Providers
                </span>
                <span className="text-[9px] font-mono text-cyan-300 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40">
                  $3.42B POOL
                </span>
              </div>
            )}

            {!isCollapsed && (
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1 text-[11px] font-mono">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold flex items-center justify-between">
                  <span>Simultaneous Syndicate</span>
                  <span className="text-emerald-400">Zero Collateral</span>
                </div>
                {PROVIDERS_PREVIEW.map((p) => (
                  <div key={p.name} className="flex items-center justify-between text-gray-300 py-0.5">
                    <span className="text-gray-300 truncate max-w-[140px]">{p.name}</span>
                    <div className="flex items-center gap-1 text-[10px]">
                      <span className="text-cyan-400">{p.cap}</span>
                      <span className="text-gray-400">({p.fee})</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 4: SAFE MAINNET TRADING & SECURITY ENCLAVE */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            {!isCollapsed && (
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  Security & Mainnet Readiness
                </span>
                <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
                  DEFCON-1
                </span>
              </div>
            )}

            {/* BUTTON: Mainnet Security Cockpit */}
            <button
              type="button"
              id="side-panel-mainnet-security-btn"
              onClick={() => onOpenMainnetSecurity("nodes")}
              title="Open Mainnet RPC Nodes, WSS Sockets, ZK Enclave & Anti-Sandwich Cockpit"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2"
              } rounded-xl bg-cyan-950/30 hover:bg-cyan-900/40 border border-cyan-500/30 hover:border-cyan-400 text-xs font-mono text-cyan-300 transition-all cursor-pointer`}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                {!isCollapsed && <span>Mainnet Cockpit & MEV Shield</span>}
              </div>
              {!isCollapsed && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                  10/10 RPC
                </span>
              )}
            </button>
          </div>

          {/* SECTION 5: TREASURY, COLD VAULT & HOT GAS TANK */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            {!isCollapsed && (
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-400" />
                  Profit Vault & Gas Tank
                </span>
                <span className="text-[9px] font-mono text-emerald-300 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
                  AIR-GAPPED
                </span>
              </div>
            )}

            {/* Consolidated Vault & Gas Display Card */}
            <div
              id="side-panel-treasury-card"
              onClick={onOpenWallet}
              title="Click to manage Cold Profit Vault & Hot Gas Tank"
              className="p-3 rounded-xl bg-gradient-to-r from-emerald-950/60 to-emerald-900/40 border border-emerald-500/40 text-xs font-mono transition-all cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.2)] hover:border-emerald-400 group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  {!isCollapsed && <span className="text-[10px] text-gray-400 uppercase font-semibold">Protected Vault</span>}
                </div>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  COLD
                </span>
              </div>
              {!isCollapsed && (
                <>
                  <div className="text-base font-black text-emerald-300 font-mono mb-2">
                    ${(profitVaultState?.totalProtectedProfitsUSDC ?? 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    USDC
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px]">
                    <span className="text-gray-400">Hot Gas Reserve</span>
                    <span className="text-white font-bold font-mono">
                      ${(walletBalanceUSDC ?? 0).toFixed(2)} USDC
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* BUTTON: Quick Refuel Gas Tank */}
            <button
              type="button"
              id="side-panel-quick-refuel-btn"
              onClick={onQuickRefuelGas}
              title="Quick Refuel: Inject $500 USDC into Hot Gas Tank"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2.5" : "justify-center gap-1.5 px-3 py-1.5"
              } rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[11px] font-mono text-emerald-300 hover:text-emerald-200 transition-all cursor-pointer`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {!isCollapsed && <span>Quick Refuel Gas +$500</span>}
            </button>
          </div>

          {/* SECTION 6: LIVE MARKET SOCKETS STATUS */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            {!isCollapsed ? (
              <div
                onClick={() => onOpenMainnetSecurity("sockets-enclave")}
                title="Click to inspect all 10 live Blockchain WSS Sockets & ZK-SNARK Enclave"
                className="p-2.5 rounded-xl bg-[#020408] hover:bg-cyan-950/20 border border-white/10 hover:border-cyan-500/40 text-[10px] font-mono space-y-1.5 cursor-pointer transition-all"
              >
                <div className="flex items-center justify-between text-gray-400">
                  <span className="flex items-center gap-1">
                    <Wifi className="w-3 h-3 text-emerald-400" />
                    Mainnet WSS Sockets
                  </span>
                  <span className="text-emerald-400 font-bold">
                    {mainnetSocketState?.connectedChainsCount ?? 10}/10 CONNECTED
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-400">
                  <span>Latency</span>
                  <span className="text-amber-300">
                    {mainnetSocketState?.latencyMs ?? 12}ms
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-400">
                  <span>Crypto Ticks</span>
                  <span className="text-cyan-300">
                    {mainnetSocketState?.activeTickCount ?? 0} ticks
                  </span>
                </div>
                <div className="flex items-center justify-between text-gray-400 pt-1.5 border-t border-white/5">
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <Zap className="w-3 h-3 text-emerald-400 animate-pulse" />
                    Alerts (&gt; $450)
                  </span>
                  {onTriggerTestToast && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerTestToast();
                      }}
                      className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 font-bold border border-emerald-500/40 cursor-pointer transition-all active:scale-95"
                      title="Trigger High-Value Flash Loan Alert Preview"
                    >
                      Test Alert
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                onClick={() => onOpenMainnetSecurity("sockets-enclave")}
                className="flex justify-center p-2 rounded-lg bg-white/5 hover:bg-cyan-950/30 cursor-pointer"
                title={`Sockets 10/10 Live (${mainnetSocketState?.latencyMs ?? 12}ms)`}
              >
                <Wifi className="w-4 h-4 text-emerald-400" />
              </div>
            )}
          </div>
        </div>

        {/* Panel Footer: Corporate Info & System Status */}
        <div className="p-3 border-t border-white/10 bg-black/40 text-[10px] font-mono text-gray-400 shrink-0">
          {!isCollapsed ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-white font-bold truncate">{COMPANY_NAME}</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ONLINE
                </span>
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] tabular-nums">
                {COMPANY_PHONES.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-1 text-gray-400 hover:text-cyan-300 transition-colors"
                  >
                    <Phone className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                    <span>{phone}</span>
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <div className="w-full flex justify-center" title={`${COMPANY_NAME} — ${COMPANY_PHONES.join(" / ")}`}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
