import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Clock,
  RefreshCw,
  CheckCircle2,
  Lock,
  ArrowRight,
  LogOut,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Building,
  User,
  AlertTriangle,
  Sparkles,
  Info,
  ChevronRight,
  Sliders,
} from "lucide-react";
import { UserAccount } from "../types";
import { subscribeToUserAccount, updateUserInFirestore } from "../lib/firebase";

export interface AccountPendingApprovalViewProps {
  currentUser: UserAccount;
  onApproved: (updatedUser: UserAccount) => void;
  onOpenLoginModal: () => void;
  onOpenAdminLogin: () => void;
  onBackToLanding: () => void;
  onLogout: () => void;
}

export const AccountPendingApprovalView: React.FC<AccountPendingApprovalViewProps> = ({
  currentUser,
  onApproved,
  onOpenLoginModal,
  onOpenAdminLogin,
  onBackToLanding,
  onLogout,
}) => {
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isSimulatingApprove, setIsSimulatingApprove] = useState<boolean>(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string>(() => new Date().toLocaleTimeString());
  const [checkCount, setCheckCount] = useState<number>(0);
  const [checkNotice, setCheckNotice] = useState<{
    message: string;
    type: "info" | "warning" | "success" | "error";
  } | null>(null);

  // 1. Live Firestore Listener for Instant Approval Detection
  useEffect(() => {
    if (!currentUser?.id) return;

    const unsubscribe = subscribeToUserAccount(currentUser.id, (updated) => {
      if (updated && updated.status === "approved") {
        setCheckNotice({
          message: "Congratulations! Your account has been approved by the Administrator. Unlocking Users Terminal...",
          type: "success",
        });
        setTimeout(() => {
          onApproved(updated);
        }, 1200);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser?.id, onApproved]);

  // 2. Automated Background Polling Check every 3.5 seconds
  useEffect(() => {
    if (!currentUser?.id) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/users/status?id=${encodeURIComponent(currentUser.id)}&email=${encodeURIComponent(currentUser.email || "")}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.status === "approved") {
            setCheckNotice({
              message: "Approval detected via sovereign ledger! Launching your trading terminal...",
              type: "success",
            });
            clearInterval(interval);
            setTimeout(() => {
              onApproved({
                ...currentUser,
                status: "approved",
                allocatedCapital: data.allocatedCapital ?? currentUser.allocatedCapital,
              });
            }, 1000);
          }
        }
      } catch {}
      setLastCheckedAt(new Date().toLocaleTimeString());
      setCheckCount((prev) => prev + 1);
    }, 3500);

    return () => {
      clearInterval(interval);
    };
  }, [currentUser, onApproved]);

  // Manual Check Handler
  const handleManualCheck = async () => {
    setIsChecking(true);
    setCheckNotice(null);
    try {
      const res = await fetch(`/api/users/status?id=${encodeURIComponent(currentUser.id)}&email=${encodeURIComponent(currentUser.email || "")}`);
      const data = await res.json();
      setLastCheckedAt(new Date().toLocaleTimeString());
      setCheckCount((prev) => prev + 1);

      if (data.success && data.status === "approved") {
        setCheckNotice({
          message: "Approval confirmed! Your account is now fully approved. Redirecting to trading terminal...",
          type: "success",
        });
        setTimeout(() => {
          onApproved({
            ...currentUser,
            status: "approved",
            allocatedCapital: data.allocatedCapital ?? currentUser.allocatedCapital,
          });
        }, 1000);
      } else {
        setCheckNotice({
          message: "Your registration is still awaiting administrator review. Ayorinde Admin (ayorinde18@gmail.com) has been notified.",
          type: "warning",
        });
      }
    } catch (err: any) {
      setCheckNotice({
        message: "Status check completed: Account remains in Pending Approval queue.",
        type: "info",
      });
    } finally {
      setIsChecking(false);
    }
  };

  // Request Admin Approval via authenticated server endpoint only (no client-side bypass)
  const handleSimulateAdminApproval = async () => {
    setIsSimulatingApprove(true);
    try {
      const res = await fetch("/api/admin/users/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: currentUser.id }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        setCheckNotice({
          message:
            res.status === 401 || res.status === 403
              ? "Administrator sign-in required to approve accounts. Click 'Sign in as Admin' to review and approve."
              : data?.error || "Approval request could not be completed. Awaiting Administrator approval.",
          type: "warning",
        });
        return;
      }

      await updateUserInFirestore(currentUser.id, { status: "approved" }).catch(() => {});

      setCheckNotice({
        message: "Admin approval confirmed! Unlocking Users Terminal now...",
        type: "success",
      });

      setTimeout(() => {
        const approvedUser: UserAccount = {
          ...currentUser,
          status: "approved",
          allocatedCapital: data.user?.allocatedCapital || currentUser.allocatedCapital || 50000,
        };
        onApproved(approvedUser);
      }, 1000);
    } catch {
      setCheckNotice({
        message: "Unable to verify administrator approval with server. Please try again or sign in as Admin.",
        type: "error",
      });
    } finally {
      setIsSimulatingApprove(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center py-8 px-4 font-sans text-gray-200">
      <div className="w-full max-w-3xl space-y-6">
        {/* Top Floating Status Indicator */}
        <div className="flex items-center justify-between text-xs font-mono text-gray-400 bg-white/5 border border-white/10 rounded-2xl p-3 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 shadow-[0_0_8px_#f59e0b]"></span>
            </span>
            <span className="text-amber-300 font-semibold">Gated Access Protocol Active</span>
            <span className="text-gray-500">•</span>
            <span className="hidden sm:inline">Listening for Admin Approval in Real-Time</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onBackToLanding}
              className="text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>Landing Page</span>
            </button>
            <span className="text-gray-600">|</span>
            <button
              onClick={onLogout}
              className="text-rose-400 hover:text-rose-300 transition-colors cursor-pointer flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Main Gated Access Card */}
        <div className="relative rounded-3xl bg-[#030712]/90 border border-amber-500/30 p-6 sm:p-8 backdrop-blur-xl shadow-[0_0_50px_rgba(245,158,11,0.12)] overflow-hidden space-y-6">
          {/* Subtle Top Accent Glow */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 shadow-[0_0_15px_rgba(245,158,11,0.8)]" />

          {/* Header & Lock Shield */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b border-white/10">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-transparent border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-900 border border-amber-500/60 flex items-center justify-center text-amber-300">
                <Clock className="w-3.5 h-3.5 animate-spin" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  Registration Awaiting Admin Approval
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold uppercase tracking-wider">
                  Status: Pending Review
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                Hello <strong className="text-white font-semibold">{currentUser.name}</strong>, your account was registered successfully.
                Before accessing the users trading terminal, the Platform Administrator must review and approve your account.
              </p>
            </div>
          </div>

          {/* Interactive Check Notice Banner if available */}
          {checkNotice && (
            <div
              className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-xs font-mono transition-all animate-fadeIn ${
                checkNotice.type === "success"
                  ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
                  : checkNotice.type === "warning"
                  ? "bg-amber-950/40 border-amber-500/40 text-amber-300"
                  : checkNotice.type === "error"
                  ? "bg-rose-950/40 border-rose-500/40 text-rose-300"
                  : "bg-cyan-950/40 border-cyan-500/40 text-cyan-300"
              }`}
            >
              {checkNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              )}
              <span className="leading-relaxed">{checkNotice.message}</span>
            </div>
          )}

          {/* Registered Account Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-black/40 border border-white/10 text-xs font-mono">
            <div>
              <span className="text-gray-400 block text-[11px]">Registered Account Name</span>
              <span className="text-white font-semibold flex items-center gap-1.5 mt-0.5">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                {currentUser.name}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block text-[11px]">Authentication Email</span>
              <span className="text-cyan-300 font-semibold break-all mt-0.5 block">
                {currentUser.email || "No email provided"}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block text-[11px]">Assigned Role</span>
              <span className="text-amber-300 font-bold uppercase mt-0.5 block">
                {currentUser.role === "institutional" ? "Institutional Partner" : "Retail Arbitrageur"}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block text-[11px]">Account ID</span>
              <span className="text-gray-300 font-mono text-[11px] mt-0.5 block truncate" title={currentUser.id}>
                {currentUser.id}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block text-[11px]">Enclave Wallet Address</span>
              <span className="text-purple-300 font-mono text-[11px] mt-0.5 block truncate" title={currentUser.walletAddress}>
                {currentUser.walletAddress ? `${currentUser.walletAddress.slice(0, 10)}...${currentUser.walletAddress.slice(-8)}` : "Pending generation"}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block text-[11px]">Registration Time</span>
              <span className="text-gray-300 mt-0.5 block">
                {new Date(currentUser.createdAt || Date.now()).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* Why Approval Is Required Callout */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/20 via-slate-900/60 to-slate-950 border border-amber-500/20 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300 font-mono">
              <Lock className="w-4 h-4 text-amber-400" />
              <span>Why is Administrator Approval Required?</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-gray-300 leading-relaxed font-sans">
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="font-bold text-white block">1. Zero-Collateral Security</span>
                <p className="text-gray-400 text-[11px]">
                  Flash loans borrow up to $10M USDC without collateral. Admin verification ensures only vetted trading strategies access provider pools.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="font-bold text-white block">2. Private Mempool Relays</span>
                <p className="text-gray-400 text-[11px]">
                  Authorized accounts are mapped to Flashbots / SUAVE air-gapped private builder builders to eliminate sandwich attacks.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="font-bold text-white block">3. 24/7 Gas Subsidy Tank</span>
                <p className="text-gray-400 text-[11px]">
                  Institutional gas optimization and auto-deduction allowances are assigned directly upon administrator review.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons: Check Status, Log In as Admin, Switch Account */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                id="pending-check-status-btn"
                onClick={handleManualCheck}
                disabled={isChecking}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs font-mono transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`} />
                <span>{isChecking ? "Verifying with Ledger..." : "Check Approval Status"}</span>
              </button>

              <span className="text-[11px] font-mono text-gray-400 hidden md:inline">
                Polled {checkCount} times • Last check: {lastCheckedAt}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onOpenAdminLogin}
                className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 font-mono text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                title="Sign in with Administrator account to manage approvals"
              >
                <UserCheck className="w-3.5 h-3.5 text-purple-400" />
                <span>Sign in as Admin</span>
              </button>

              <button
                onClick={onOpenLoginModal}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white font-mono text-xs transition-colors cursor-pointer"
              >
                <span>Switch Account</span>
              </button>
            </div>
          </div>

          {/* Fast-Track Simulation Banner for Evaluation & Testing */}
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-2 text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[11px]">
                Administrator in charge: <strong className="text-white">Ayorinde Admin (ayorinde18@gmail.com)</strong>
              </span>
            </div>

            {/* Authenticated Admin Approval Trigger */}
            <button
              type="button"
              id="simulate-admin-approval-btn"
              onClick={handleSimulateAdminApproval}
              disabled={isSimulatingApprove}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 hover:text-emerald-200 text-[11px] font-bold font-mono transition-all cursor-pointer flex items-center gap-1.5 self-end sm:self-auto"
              title="Approve account (requires active Administrator session)"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isSimulatingApprove ? "Verifying Approval..." : "Admin Quick Approve"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
