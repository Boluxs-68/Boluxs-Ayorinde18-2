import React from "react";
import { LogIn, UserCheck, Shield, ChevronDown, Sparkles, Phone, Mail } from "lucide-react";
import { UserAccount } from "../types";

export interface LoginButtonProps {
  id?: string;
  currentUser?: UserAccount | null;
  isLoggedIn?: boolean;
  onOpenLoginModal: () => void;
  variant?: "header" | "compact" | "badge" | "card";
  className?: string;
}

export const LoginButton: React.FC<LoginButtonProps> = ({
  id = "user-login-button",
  currentUser,
  isLoggedIn = true,
  onOpenLoginModal,
  variant = "header",
  className = "",
}) => {
  const userName = currentUser?.name || "Bolux Crypto World";
  const userEmail = currentUser?.email || "boluxscryptoworld@gmail.com";
  const userRole = currentUser?.role || "retail";
  const authProvider = currentUser?.authProvider || "google";

  // HEADER VARIANT (Top navigation bar)
  if (variant === "header") {
    return (
      <button
        id={id}
        onClick={onOpenLoginModal}
        className={`relative flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono font-medium transition-all cursor-pointer shadow-sm group overflow-hidden ${
          isLoggedIn
            ? "bg-gradient-to-r from-blue-950/60 via-slate-900/80 to-cyan-950/60 border-cyan-500/40 text-cyan-200 hover:border-cyan-400 hover:shadow-[0_0_15px_rgba(34,211,238,0.25)]"
            : "bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-600/20 border-amber-400/50 text-amber-200 hover:border-amber-300 hover:shadow-[0_0_15px_rgba(245,158,11,0.35)]"
        } ${className}`}
        title={
          isLoggedIn
            ? `Logged in as ${userName} (${userEmail}) via ${authProvider.toUpperCase()} - Click to Switch User or Authentication Method`
            : "Click to Login with Google, Email, or Phone Number"
        }
      >
        {/* Subtle shimmer effect on hover */}
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full duration-1000 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform pointer-events-none" />

        <div className="relative shrink-0">
          {isLoggedIn ? (
            authProvider === "google" ? (
              <div className="w-5 h-5 rounded-full bg-white/10 border border-white/30 flex items-center justify-center p-0.5 shadow-sm">
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
            ) : authProvider === "phone" ? (
              <div className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-sm">
                <Phone className="w-3 h-3" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-sm">
                <Mail className="w-3 h-3" />
              </div>
            )
          ) : (
            <div className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-sm">
              <LogIn className="w-3 h-3" />
            </div>
          )}
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ${
              isLoggedIn ? "bg-emerald-400 shadow-[0_0_6px_#10b981]" : "bg-amber-400 animate-pulse"
            }`}
          />
        </div>

        <div className="flex flex-col text-left leading-none">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] uppercase tracking-wider text-gray-400 font-sans font-semibold">
              {isLoggedIn ? (authProvider === "google" ? "GOOGLE AUTH" : authProvider === "phone" ? "PHONE AUTH" : "EMAIL AUTH") : "USER PORTAL"}
            </span>
            <span
              className={`text-[8px] font-mono uppercase font-bold px-1 rounded ${
                isLoggedIn ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {isLoggedIn ? userRole : "LOGIN"}
            </span>
          </div>
          <span className="text-xs font-bold text-white leading-tight truncate max-w-[130px] sm:max-w-[160px] mt-0.5 flex items-center gap-1">
            {isLoggedIn ? userName : "User Login"}
            <ChevronDown className="w-3 h-3 text-gray-400 group-hover:translate-y-0.5 transition-transform" />
          </span>
        </div>
      </button>
    );
  }

  // COMPACT / MOBILE VARIANT
  if (variant === "compact") {
    return (
      <button
        id={id}
        onClick={onOpenLoginModal}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-medium transition-all cursor-pointer shadow-sm ${
          isLoggedIn
            ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/50"
            : "bg-amber-500/20 border-amber-400/50 text-amber-200 hover:bg-amber-500/30"
        } ${className}`}
        title="Registered Users Login"
      >
        <LogIn className="w-3.5 h-3.5 text-cyan-400" />
        <span>{isLoggedIn ? "User Account" : "User Login"}</span>
      </button>
    );
  }

  // BADGE / PILL VARIANT
  if (variant === "badge") {
    return (
      <button
        id={id}
        onClick={onOpenLoginModal}
        className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono transition-all cursor-pointer shadow-sm ${
          isLoggedIn
            ? "bg-slate-900/80 border-cyan-500/30 text-cyan-300 hover:border-cyan-400"
            : "bg-amber-950/40 border-amber-500/40 text-amber-300 hover:border-amber-400"
        } ${className}`}
      >
        <UserCheck className="w-3 h-3 text-emerald-400" />
        <span className="text-gray-300 font-sans">User:</span>
        <span className="font-bold text-white">{userName}</span>
        <span className="text-[10px] text-cyan-400 underline font-mono ml-0.5">Switch</span>
      </button>
    );
  }

  // CARD / CTA VARIANT
  return (
    <div
      id={id}
      className={`p-4 rounded-xl border backdrop-blur-md relative overflow-hidden transition-all shadow-md bg-slate-900/60 border-cyan-500/30 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
            <Shield className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Registered User Authentication</h3>
              <span className="px-2 py-0.2 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Current User: <strong className="text-white">{userName}</strong> ({userEmail})
            </p>
          </div>
        </div>

        <button
          onClick={onOpenLoginModal}
          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs font-mono transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Switch / Login</span>
        </button>
      </div>
    </div>
  );
};
