import React, { useState, useEffect } from "react";
import {
  X,
  Users,
  Search,
  Filter,
  Zap,
  CheckCircle,
  ExternalLink,
  Shield,
  ArrowUpRight,
  Wallet,
  Plus,
  RefreshCw,
  Coins,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { UserAccount } from "../types";

interface MultiUserFleetModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeUser: UserAccount;
  onSelectUser: (user: UserAccount) => void;
  onTriggerTradeForUser: (user: UserAccount) => void;
  onOpenExternalWalletForUser: (user: UserAccount) => void;
}

export const MultiUserFleetModal: React.FC<MultiUserFleetModalProps> = ({
  isOpen,
  onClose,
  activeUser,
  onSelectUser,
  onTriggerTradeForUser,
  onOpenExternalWalletForUser,
}) => {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [totalFleetCount, setTotalFleetCount] = useState<number>(0);
  const [activeConcurrentCount, setActiveConcurrentCount] = useState<number>(0);
  const [totalFleetProfitUSDC, setTotalFleetProfitUSDC] = useState<number>(0);
  const [totalFleetGasUSD, setTotalFleetGasUSD] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);
  const [newUserName, setNewUserName] = useState<string>("");
  const [newUserEmail, setNewUserEmail] = useState<string>("");
  const [newUserRole, setNewUserRole] = useState<"retail" | "institutional">("retail");

  const fetchUsers = async (page = 1, search = "", role = "all") => {
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/users?page=${page}&limit=25&search=${encodeURIComponent(search)}&role=${encodeURIComponent(role)}`
      );
      const data = await res.json();
      if (data.success) {
        const loadedUsers: UserAccount[] = data.users || [];
        setUsers(loadedUsers);
        setTotalFleetCount(data.totalFleetCount ?? data.totalCount ?? loadedUsers.length);
        setActiveConcurrentCount(data.activeConcurrentCount ?? data.totalCount ?? loadedUsers.length);
        setTotalFleetProfitUSDC(
          data.totalFleetProfitUSDC ??
            loadedUsers.reduce((s, u) => s + (Number(u.totalProfitUSDC) || 0), 0)
        );
        setTotalFleetGasUSD(
          data.totalFleetGasUSD ??
            loadedUsers.reduce((s, u) => s + (Number(u.gasBalanceUSD) || 0), 0)
        );
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.page || 1);
      }
    } catch (err) {
      console.warn("Error fetching multi-user fleet:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchUsers(currentPage, searchQuery, selectedRole);
  }, [isOpen, currentPage, selectedRole]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchUsers(1, searchQuery, selectedRole);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;

    try {
      const res = await fetch("/api/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim() || `trader_${Date.now()}@hyperliquid.trade`,
          role: newUserRole,
          initialCapital: newUserRole === "institutional" ? 250000 : 25000,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setIsCreatingUser(false);
        setNewUserName("");
        setNewUserEmail("");
        fetchUsers(1, searchQuery, selectedRole);
        onSelectUser(data.user);
      }
    } catch (err) {
      console.warn("Failed to create user:", err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#030712]/95 border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl overflow-hidden backdrop-blur-xl max-h-[92vh] flex flex-col">
        {/* Glowing Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-500 via-purple-500 to-emerald-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <Users className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Multi-User Fleet Management (1,000+ Concurrent Traders)</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
                  1,000+ ACTIVE CONCURRENT
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Each user pays their own gas fees to trigger trading on their sovereign account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Fleet Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 shrink-0">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10">
            <span className="text-[10px] text-gray-400 font-mono block">Concurrent Active Traders:</span>
            <span className="text-base font-bold font-mono text-cyan-400">{activeConcurrentCount.toLocaleString()} Users</span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10">
            <span className="text-[10px] text-gray-400 font-mono block">Fleet Profit Generated:</span>
            <span className="text-base font-bold font-mono text-emerald-400">
              ${totalFleetProfitUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC
            </span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10">
            <span className="text-[10px] text-gray-400 font-mono block">Combined Gas Reservoir:</span>
            <span className="text-base font-bold font-mono text-amber-400">
              ${totalFleetGasUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
            </span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10">
            <span className="text-[10px] text-gray-400 font-mono block">Active Session As:</span>
            <span className="text-xs font-bold font-mono text-white truncate block">{activeUser.name}</span>
          </div>
        </div>

        {/* Search & Actions Bar */}
        <div className="pt-3 pb-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0 border-b border-white/5">
          <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 1,000+ traders by name, email, wallet address..."
                className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono font-bold border border-cyan-500/40 cursor-pointer"
            >
              Filter
            </button>
          </form>

          <div className="flex items-center gap-2">
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-gray-300 font-mono focus:outline-none"
            >
              <option value="all">All Roles ({totalFleetCount})</option>
              <option value="admin">Admins</option>
              <option value="institutional">Institutional (Prop/Hedge)</option>
              <option value="retail">Retail Traders</option>
            </select>

            <button
              type="button"
              onClick={() => setIsCreatingUser(!isCreatingUser)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-black font-extrabold text-xs font-mono transition-all cursor-pointer shadow-sm hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add User</span>
            </button>
          </div>
        </div>

        {/* Inline Create User Form */}
        {isCreatingUser && (
          <form onSubmit={handleCreateUser} className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 space-y-2 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 font-mono">Create New Trader Account & Non-Custodial Keypair:</span>
              <button
                type="button"
                onClick={() => setIsCreatingUser(false)}
                className="text-gray-400 hover:text-white text-xs"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Full Name (e.g., Alex Vance)"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                required
                className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
              />
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as any)}
                className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
              >
                <option value="retail">Retail Account ($25k Capital)</option>
                <option value="institutional">Institutional ($250k Capital)</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs font-mono transition-all cursor-pointer"
            >
              Provision Account & Non-Custodial Keypair
            </button>
          </form>
        )}

        {/* User Fleet List */}
        <div className="flex-1 overflow-y-auto py-2 space-y-2 pr-1 min-h-[260px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-xs text-gray-400 font-mono gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
              <span>Loading concurrent user fleet...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16 text-xs text-gray-500 font-mono">
              No traders found matching query.
            </div>
          ) : (
            users.map((u, idx) => {
              const isSelected = u.id === activeUser.id;
              return (
                <div
                  key={`${u.id}-${idx}`}
                  className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                    isSelected
                      ? "bg-cyan-950/40 border-cyan-500/60 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                      : "bg-white/[0.02] border-white/5 hover:border-white/15"
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white truncate">{u.name}</span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.2 rounded border uppercase ${
                          u.role === "admin"
                            ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                            : u.role === "institutional"
                            ? "bg-blue-500/20 text-blue-300 border-blue-500/40"
                            : "bg-gray-500/20 text-gray-300 border-gray-500/40"
                        }`}
                      >
                        {u.role}
                      </span>
                      {u.status === "pending" && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                          PENDING APPROVAL
                        </span>
                      )}
                      {isSelected && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold">
                          CURRENTLY ACTIVE
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono text-gray-400 truncate">
                      <span>{u.email}</span>
                      <span>•</span>
                      <span>Ext Wallet: {u.externalWalletAddress ? `${u.externalWalletAddress.slice(0, 6)}...${u.externalWalletAddress.slice(-4)}` : "None"}</span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] font-mono pt-1">
                      <span className="text-gray-300">
                        Gas Balance: <b className="text-amber-400">${(u.gasBalanceUSD ?? 0).toFixed(2)}</b>
                      </span>
                      <span className="text-gray-500">|</span>
                      <span className="text-gray-300">
                        Total Profit: <b className="text-emerald-400">${(u.totalProfitUSDC || 0).toLocaleString()} USDC</b>
                      </span>
                      <span className="text-gray-500">|</span>
                      <span className="text-gray-400">{u.tradeCount} Trades</span>
                    </div>
                  </div>

                  {/* Actions for this user */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onSelectUser(u)}
                      disabled={isSelected}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-cyan-500/30 text-cyan-300 border border-cyan-500/50 cursor-default"
                          : "bg-white/10 hover:bg-white/20 text-white border border-white/10"
                      }`}
                      title="Switch active session to this user"
                    >
                      {isSelected ? "Active" : "Switch To"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onTriggerTradeForUser(u)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono font-semibold transition-all cursor-pointer flex items-center gap-1"
                      title="Pay gas and trigger simultaneous trade for this user"
                    >
                      <Zap className="w-3 h-3 text-amber-400" />
                      <span>Pay Gas & Trade</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenExternalWalletForUser(u)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-semibold transition-all cursor-pointer flex items-center gap-1"
                      title="Manage external wallet or withdraw profits"
                    >
                      <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                      <span>Withdraw / Wallet</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Bar */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between shrink-0 text-xs font-mono text-gray-400">
          <div>
            Showing Page <span className="text-white font-bold">{currentPage}</span> of <span className="text-white font-bold">{totalPages}</span> ({totalFleetCount} Registered User{totalFleetCount === 1 ? "" : "s"})
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || isLoading}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer border border-white/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || isLoading}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer border border-white/10"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
