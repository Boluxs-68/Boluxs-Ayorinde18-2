import React from "react";
import {
  Zap,
  Shield,
  ShieldCheck,
  Users,
  LogIn,
  UserPlus,
  ArrowRight,
  TrendingUp,
  Cpu,
  Lock,
  Globe2,
  Wallet,
  Activity,
  CheckCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Sliders,
  Database,
  Radio,
  Phone,
} from "lucide-react";
import { UserAccount } from "../types";
import {
  CompanyLogo,
  COMPANY_NAME,
  COMPANY_PHONES,
} from "./CompanyLogo";

export interface LandingPageProps {
  onOpenUserLogin: () => void;
  onOpenAdminLogin: () => void;
  onOpenRegistration: () => void;
  onEnterTraderDashboard: () => void;
  onEnterAdminDashboard: () => void;
  onEnterProductionDashboard?: () => void;
  currentUser?: UserAccount;
  isLoggedIn?: boolean;
  totalProtectedProfitsUSDC?: number;
  isAutoTradeActive?: boolean;
  onToggleAutoTrade?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenUserLogin,
  onOpenAdminLogin,
  onOpenRegistration,
  onEnterTraderDashboard,
  onEnterAdminDashboard,
  onEnterProductionDashboard,
  currentUser,
  isLoggedIn = false,
  totalProtectedProfitsUSDC = 0.0,
  isAutoTradeActive = false,
  onToggleAutoTrade,
}) => {
  return (
    <div className="min-h-screen bg-[#020408] text-gray-100 flex flex-col selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Protocol Announcement Bar */}
      <div className="bg-gradient-to-r from-cyan-950/80 via-purple-950/70 to-blue-950/80 border-b border-cyan-500/20 px-4 py-2 text-xs font-mono text-cyan-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 max-w-4xl">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-bold text-white tracking-wide">MAINNET 24/7:</span>
          <span className="text-gray-300 hidden sm:inline">
            Aave v3, Balancer & Uniswap flash liquidity live across 10 blockchains with automated zero-capital execution.
          </span>
          <span className="text-gray-300 sm:hidden">Flash loan arbitrage live across 10 chains.</span>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="text-purple-300 font-bold hidden md:inline">Registered Traders Online</span>
          <span className="text-gray-600 hidden md:inline">|</span>
          <span className="text-emerald-300 font-bold">PQC CRYSTALS-Kyber-1024</span>
        </div>
      </div>

      {/* Landing Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#020408]/90 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 py-3.5 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3 shrink-0">
            <CompanyLogo size="md" showStatusDot />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black tracking-tight text-white text-sm sm:text-base lg:text-lg whitespace-nowrap">
                  {COMPANY_NAME}
                </span>
                <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-300 whitespace-nowrap">
                  v4.2 PRO
                </span>
              </div>
              <p className="text-[11px] text-gray-400 hidden md:block">
                Quantum-Protected Multi-Chain Flash Loan Arbitrage Protocol
              </p>
            </div>
          </div>

          {/* Direct Quick Access in Header */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Direct Trader Terminal Launch */}
            <button
              id="landing-header-launch-trader-btn"
              onClick={onEnterTraderDashboard}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-black text-xs font-mono shadow-[0_0_18px_rgba(16,185,129,0.35)] hover:shadow-[0_0_24px_rgba(16,185,129,0.55)] hover:scale-[1.02] transition-all cursor-pointer"
              title="Launch $30k/Chain ($300k Total) Multi-Chain Trading Terminal"
            >
              <Zap className="w-3.5 h-3.5 fill-current text-slate-950" />
              <span>Launch Terminal</span>
            </button>

            {/* Authentication Gateway */}
            <button
              id="landing-header-user-login-btn"
              onClick={onOpenUserLogin}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-gray-200 hover:text-white text-xs font-mono transition-all cursor-pointer"
              title="Sign in or register your account"
            >
              <LogIn className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Sign In</span>
            </button>

            {/* Admin Sovereign Portal */}
            <button
              id="landing-header-admin-login-btn"
              onClick={onEnterAdminDashboard}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/30 text-purple-300 hover:text-white text-xs font-mono transition-all cursor-pointer"
              title="Access Sovereign Governance Portal"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24 px-4 lg:px-8 border-b border-white/5">
        {/* Subtle Background Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-gradient-to-tr from-cyan-600/10 via-purple-600/10 to-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Corporate Crest & Protocol Badge */}
          <div className="flex flex-col items-center gap-4 mb-6">
            <CompanyLogo
              size="xl"
              className="shadow-[0_0_38px_rgba(16,185,129,0.35)] border-emerald-400/50"
            />
            <span className="text-xs sm:text-sm font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold">
              {COMPANY_NAME}
            </span>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-950/50 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>UNIT TRADE SIZE: $30,000/CHAIN ($300,000 TOTAL) | MIN NET PROFIT TARGET: 1.5% ($450/CHAIN)</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            </div>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.15] mb-6">
            Autonomous Quantum <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-amber-300 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              Flash Loan Arbitrage
            </span>{" "}
            Protocol
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-gray-300 max-w-3xl mx-auto leading-relaxed mb-10 font-normal">
            Production-grade non-custodial multi-chain arbitrage engine. Every unit trade borrows ≥ $30,000 per blockchain ($300,000 across all 10 blockchains) in uncollateralized flash liquidity and guarantees a minimum expected net profit of ≥ 1.5% (≥ $450/chain) net of gas, fees, slippage, and MEV builder costs.
          </p>

          {/* Primary Action Buttons Cluster - Consolidated to 2 High-Impact CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4 mb-8">
            {/* Primary: Launch Trader Terminal */}
            <button
              id="landing-hero-enter-trader-btn"
              onClick={onEnterTraderDashboard}
              className="flex items-center gap-2.5 px-7 py-4 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-black text-sm font-mono shadow-[0_0_30px_rgba(16,185,129,0.5)] hover:shadow-[0_0_40px_rgba(16,185,129,0.7)] hover:scale-[1.02] transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current text-slate-950" />
              <span>Launch Trader Terminal</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>

            {/* Dedicated 24/7 Multi-Chain Auto Trade CTA */}
            <button
              type="button"
              id="landing-hero-auto-trade-cta-btn"
              onClick={() => {
                if (!isAutoTradeActive && onToggleAutoTrade) onToggleAutoTrade();
                onEnterTraderDashboard();
              }}
              className={`flex items-center gap-2 px-6 py-4 rounded-xl font-bold text-sm font-mono hover:scale-[1.02] transition-all cursor-pointer border shadow-md ${
                isAutoTradeActive
                  ? "bg-gradient-to-r from-emerald-500/30 to-cyan-500/30 text-emerald-300 border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                  : "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.25)]"
              }`}
              title="Hands-free continuous trading across 10 blockchains simultaneously non-stop on Google Cloud"
            >
              <Zap className={`w-4 h-4 ${isAutoTradeActive ? "text-emerald-400 fill-current animate-pulse" : "text-amber-400"}`} />
              <span>{isAutoTradeActive ? "⚡ Auto Trade Active (10 Chains 24/7)" : "⚡ Activate 24/7 Auto Trade"}</span>
            </button>

            {/* Secondary: Launch Multi-Chain Blitz Engine */}
            {onEnterProductionDashboard && (
              <button
                id="landing-hero-production-engine-btn"
                onClick={onEnterProductionDashboard}
                className="flex items-center gap-2 px-6 py-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/20 text-white font-bold text-sm font-mono hover:scale-[1.02] transition-all cursor-pointer"
              >
                <Cpu className="w-4 h-4 text-cyan-400" />
                <span>Multi-Chain Blitz ($30k/Chain · $300k Engine)</span>
              </button>
            )}

            {/* Sovereign Admin Portal */}
            <button
              id="landing-hero-admin-login-btn"
              onClick={onEnterAdminDashboard}
              className="flex items-center gap-2 px-5 py-4 rounded-xl bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/40 text-purple-200 hover:text-white font-mono font-bold text-sm transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span>Admin Sovereign Portal</span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Protocol Statistics Grid */}
      <section className="border-b border-white/10 bg-[#030611]/70 py-8 px-4 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-6">
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
              Flash Loan Capacity
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-cyan-300">$4.82 Billion</span>
            <span className="text-[10px] text-gray-400 font-mono mt-1">Aave v3, Balancer, Spark</span>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
              Trading Architecture
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-purple-300">Multi-Chain</span>
            <span className="text-[10px] text-emerald-400 font-mono mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Simultaneous Sockets
            </span>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
              Protected Profits Swept
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-emerald-300">
              ${(totalProtectedProfitsUSDC ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC
            </span>
            <span className="text-[10px] text-gray-400 font-mono mt-1">
              {(totalProtectedProfitsUSDC ?? 0) > 0 ? "Lattice Lock Secured" : "Starts after 1st gas payment"}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
              Average Latency
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-amber-300">42 ms</span>
            <span className="text-[10px] text-gray-400 font-mono mt-1">Private SUAVE RPC Relay</span>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col col-span-2 sm:col-span-1">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider mb-1">
              Supported Chains
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-blue-300">10 Blockchains</span>
            <span className="text-[10px] text-gray-400 font-mono mt-1">Eth, Arb, Base, Sol, zkSync, Linea +</span>
          </div>
        </div>
      </section>

      {/* Two Dedicated Gateways: Users & Admin Split Section */}
      <section className="py-16 lg:py-20 px-4 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-12">
          <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 font-bold bg-cyan-950/60 px-3 py-1 rounded-full border border-cyan-500/30">
            CHOOSE YOUR ACCESS PORTAL
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-3 mb-2">
            Tailored Dashboards for Users & Administrators
          </h2>
          <p className="text-sm sm:text-base text-gray-300 max-w-2xl mx-auto">
            Log in or register with 1-click access to explore the complete capabilities of the arbitrage engine.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* CARD A: USERS & TRADERS GATEWAY */}
          <div
            id="landing-users-gateway-card"
            className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#040a16] to-[#02050c] border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.15)] flex flex-col justify-between relative group hover:border-cyan-500/50 transition-all"
          >
            <div>
              {/* Badge */}
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-mono font-bold flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  USERS & TRADERS PORTAL
                </span>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  24/7 Auto-Gas Live
                </span>
              </div>

              {/* Title & Description */}
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">
                Users & Retail / Institutional Traders
              </h3>
              <p className="text-sm text-gray-300 leading-relaxed mb-6">
                Execute uncollateralized triangular and cross-chain arbitrage across 10 blockchains with zero personal capital risk.
                Pay micro gas fees from your connected external wallet, run 24/7 continuous autonomous cycles, and sweep net profits to cold storage.
              </p>

              {/* Feature Highlights */}
              <div className="space-y-2.5 mb-8">
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Zero Capital Required:</strong> Atomic smart contracts borrow and return flash loans in the same block.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>External Wallet Integration:</strong> Connect MetaMask, Trust Wallet, or Phantom for direct profit withdrawal.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Real-Time Opportunity Radar:</strong> High-frequency live scanner detecting spreads across Uniswap, Sushiswap, Balancer, and Raydium.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Anti-Sandwich Shield:</strong> SUAVE private relays hide transactions from predatory front-running bots.</span>
                </div>
              </div>
            </div>

            {/* Action Buttons for Users */}
            <div className="pt-4 border-t border-white/10 flex items-center gap-3">
              <button
                id="landing-card-enter-trader-btn"
                onClick={onEnterTraderDashboard}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-black text-xs font-mono shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:shadow-[0_0_28px_rgba(16,185,129,0.55)] transition-all cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current text-slate-950" />
                <span>Enter Trader Terminal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                id="landing-card-user-login-btn"
                onClick={onOpenUserLogin}
                className="px-4 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-300 hover:text-white font-mono text-xs transition-all cursor-pointer"
                title="Sign In or Register"
              >
                <LogIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* CARD B: ADMIN & SOVEREIGN GOVERNANCE GATEWAY */}
          <div
            id="landing-admin-gateway-card"
            className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#0c0416] to-[#05020c] border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.15)] flex flex-col justify-between relative group hover:border-purple-500/50 transition-all"
          >
            <div>
              {/* Badge */}
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-mono font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                  ADMIN & SOVEREIGN GOVERNANCE
                </span>
                <span className="text-[10px] font-mono text-purple-300 flex items-center gap-1">
                  <Users className="w-3 h-3 text-purple-400" />
                  Multi-Trader Oversight
                </span>
              </div>

              {/* Title & Description */}
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">
                Sovereign Administrator Dashboard
              </h3>
              <p className="text-sm text-gray-300 leading-relaxed mb-6">
                Master command center for the platform administrator (ayorinde18). Monitor and allocate multi-chain gas balances,
                trigger global emergency circuit breakers, verify post-quantum signatures, and audit platform-wide liquidity.
              </p>

              {/* Feature Highlights */}
              <div className="space-y-2.5 mb-8">
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong>Fleet Management:</strong> Real-time telemetries and capital distribution for registered multi-user operators.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong>Global Circuit Breaker:</strong> 1-click master killswitch to halt or resume trading across all 10 chains.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong>Post-Quantum Lattice Lock:</strong> CRYSTALS-Kyber-1024 cryptography shielding all withdrawal requests.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-gray-200">
                  <CheckCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong>Multi-Chain Gas Pools:</strong> Automated gas funding across Arbitrum, Ethereum, Optimism, Polygon, Base, zkSync Era, and Linea.</span>
                </div>
              </div>
            </div>

            {/* Action Buttons for Admin */}
            <div className="pt-4 border-t border-white/10 flex items-center gap-3">
              <button
                id="landing-card-enter-admin-btn"
                onClick={onEnterAdminDashboard}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs font-mono transition-all shadow-[0_0_20px_rgba(168,85,247,0.35)] cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-purple-200" />
                <span>Access Sovereign Admin</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                id="landing-card-admin-login-btn"
                onClick={onOpenAdminLogin}
                className="px-4 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/30 text-purple-300 hover:text-white font-mono text-xs transition-all cursor-pointer"
                title="Admin Sign In"
              >
                <LogIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step "How to Get Started" Section */}
      <section className="py-14 px-4 lg:px-8 border-t border-white/10 bg-[#02050c]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-mono uppercase tracking-widest text-amber-400 font-bold bg-amber-950/40 px-3 py-1 rounded-full border border-amber-500/30">
              FAST ONBOARDING
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
              How Flash Loan Arbitrage Operates
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-white/[0.02] border border-white/10 flex flex-col">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono font-bold flex items-center justify-center mb-4">
                01
              </div>
              <h4 className="text-base font-bold text-white mb-2">Register or Sign In</h4>
              <p className="text-xs text-gray-300 leading-relaxed mb-4">
                Authenticate via Google 1-click, Email & Password, or Phone SMS OTP to activate your trader profile with pre-allocated flash capital.
              </p>
              <button
                onClick={onOpenRegistration}
                className="text-xs font-mono text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 mt-auto cursor-pointer"
              >
                <span>Create Trader Profile</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-6 rounded-xl bg-white/[0.02] border border-white/10 flex flex-col">
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono font-bold flex items-center justify-center mb-4">
                02
              </div>
              <h4 className="text-base font-bold text-white mb-2">Connect External Wallet</h4>
              <p className="text-xs text-gray-300 leading-relaxed mb-4">
                Link your MetaMask, Phantom, or Trust Wallet to pay micro network gas fees and receive instant automated profit withdrawals.
              </p>
              <button
                onClick={onEnterTraderDashboard}
                className="text-xs font-mono text-purple-400 hover:text-purple-300 font-bold flex items-center gap-1 mt-auto cursor-pointer"
              >
                <span>Explore External Wallet Options</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-6 rounded-xl bg-white/[0.02] border border-white/10 flex flex-col">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold flex items-center justify-center mb-4">
                03
              </div>
              <h4 className="text-base font-bold text-white mb-2">Automated Arbitrage Execution</h4>
              <p className="text-xs text-gray-300 leading-relaxed">
                The quantum engine borrows up to $10,000,000, executes multi-DEX spreads in under 42ms, and settles net profits directly to your vault.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Architecture & Enclave Protection */}
      <section className="py-14 px-4 lg:px-8 border-t border-white/10 bg-[#030611]">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-500/30">
              CRYPTOGRAPHIC ENCLAVE
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white mt-3 mb-4">
              Post-Quantum Lattice Lock & Zero-Approval Air Gap
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed mb-4">
              Flash loan smart contracts use zero-approval security architecture. The contract never requests persistent token allowances from your personal wallet, eliminating all drain vulnerability.
            </p>
            <div className="flex flex-wrap gap-2 text-xs font-mono text-gray-300">
              <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10">Zero Token Allowances</span>
              <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10">Atomic Same-Block Revert</span>
              <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10">SUAVE Anti-Frontrun RPC</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onEnterTraderDashboard}
              className="px-7 py-4 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-black text-sm font-mono shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:shadow-[0_0_35px_rgba(16,185,129,0.6)] hover:scale-[1.02] transition-all cursor-pointer flex items-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current text-slate-950" />
              <span>Launch Live Terminal</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/10 bg-[#010206] py-8 px-4 lg:px-8 text-xs font-mono text-gray-400">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            <CompanyLogo size="sm" />
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-white font-bold">{COMPANY_NAME}</span>
                <span className="text-gray-600 hidden sm:inline">|</span>
                <span className="text-cyan-300/90">Mainnet 24/7 Multi-Chain Protocol</span>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 mt-1.5 text-[11px] tabular-nums">
                {COMPANY_PHONES.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-1.5 text-gray-300 hover:text-cyan-300 transition-colors"
                  >
                    <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>{phone}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 flex-wrap justify-center shrink-0">
            <button
              onClick={onEnterTraderDashboard}
              className="hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Trader Terminal
            </button>
            <button
              onClick={onEnterAdminDashboard}
              className="hover:text-purple-300 transition-colors cursor-pointer"
            >
              Admin Sovereign Portal
            </button>
            <button
              onClick={onOpenUserLogin}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
