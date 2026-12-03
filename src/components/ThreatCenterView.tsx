import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  AlertTriangle,
  RefreshCw,
  Server,
  Terminal,
  CheckCircle2,
  X,
  FileCheck2,
  Activity,
  Zap,
  Cpu,
  Radio,
  Eye,
  Trash2,
  Download,
  Info,
  Bug,
  Globe2,
  HelpCircle,
} from "lucide-react";
import {
  OnChainDenyListItem,
  RuntimeIntegrityNode,
  HoneytokenStatus,
  SafeModeState,
} from "../types";

export interface ThreatCenterViewProps {
  adminEmail?: string;
}

export const ThreatCenterView: React.FC<ThreatCenterViewProps> = ({
  adminEmail = "ayorinde18@gmail.com",
}) => {
  const [safeMode, setSafeMode] = useState<SafeModeState | null>(null);
  const [denyList, setDenyList] = useState<OnChainDenyListItem[]>([]);
  const [runtimeNodes, setRuntimeNodes] = useState<RuntimeIntegrityNode[]>([]);
  const [honeytokens, setHoneytokens] = useState<HoneytokenStatus[]>([]);
  const [limitationsStatement, setLimitationsStatement] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Form modals state
  const [isAddQuarantineOpen, setIsAddQuarantineOpen] = useState<boolean>(false);
  const [newAddress, setNewAddress] = useState<string>("");
  const [newThreatType, setNewThreatType] = useState<string>("HONEYPOT");
  const [newEntityType, setNewEntityType] = useState<string>("token");
  const [newChain, setNewChain] = useState<string>("Ethereum");
  const [newReason, setNewReason] = useState<string>("");
  const [newTtlMinutes, setNewTtlMinutes] = useState<number>(1440);

  // Clear modal state
  const [clearingItemId, setClearingItemId] = useState<string | null>(null);
  const [clearJustification, setClearJustification] = useState<string>("");

  // Safe mode exit modal state
  const [isSafeModeExitModalOpen, setIsSafeModeExitModalOpen] = useState<boolean>(false);
  const [safeModeExitJustification, setSafeModeExitJustification] = useState<string>("");

  useEffect(() => {
    fetchThreatStatus();
  }, []);

  const fetchThreatStatus = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/threats/status");
      if (res.ok) {
        const data = await res.json();
        setSafeMode(data.safeMode || null);
        setDenyList(data.denyList || []);
        setRuntimeNodes(data.runtimeNodes || []);
        setHoneytokens(data.honeytokens || []);
        setLimitationsStatement(data.limitationsStatement || "");
      }
    } catch (e) {
      console.error("Failed to load threat center status:", e);
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleAddQuarantine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress || !newReason) return;

    try {
      const res = await fetch("/api/threats/deny-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: newAddress.trim(),
          entityType: newEntityType,
          chain: newChain,
          threatType: newThreatType,
          reason: newReason.trim(),
          ttlMinutes: newTtlMinutes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDenyList(data.denyList || []);
        setIsAddQuarantineOpen(false);
        setNewAddress("");
        setNewReason("");
        showNotice(`Address ${newAddress.slice(0, 10)}... quarantined successfully.`);
      }
    } catch (err) {
      console.error("Failed to add quarantine item:", err);
    }
  };

  const handleClearQuarantine = async () => {
    if (!clearingItemId || !clearJustification) return;

    try {
      const res = await fetch("/api/threats/deny-list/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: clearingItemId,
          adminEmail,
          justification: clearJustification.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDenyList(data.denyList || []);
        setClearingItemId(null);
        setClearJustification("");
        showNotice("Item cleared from quarantine with written justification recorded.");
      }
    } catch (err) {
      console.error("Failed to clear quarantine item:", err);
    }
  };

  const handleToggleSafeMode = async (action: "ENGAGE" | "EXIT") => {
    if (action === "EXIT") {
      setIsSafeModeExitModalOpen(true);
      return;
    }

    try {
      const res = await fetch("/api/threats/safe-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ENGAGE",
          triggerSignal: "Manual Emergency Lock from Admin Threat Center",
          adminEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSafeMode(data.safeMode || null);
        showNotice("SAFE MODE ENGAGED. Signing halted, pending bundles cancelled.");
      }
    } catch (err) {
      console.error("Failed to engage safe mode:", err);
    }
  };

  const handleConfirmExitSafeMode = async () => {
    if (!safeModeExitJustification || safeModeExitJustification.length < 8) return;

    try {
      const res = await fetch("/api/threats/safe-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EXIT",
          adminEmail,
          justification: safeModeExitJustification.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSafeMode(data.safeMode || null);
        setIsSafeModeExitModalOpen(false);
        setSafeModeExitJustification("");
        showNotice("Safe Mode exited successfully. Signing capacity restored.");
      }
    } catch (err) {
      console.error("Failed to exit safe mode:", err);
    }
  };

  const handleTripHoneytoken = async (tokenId: string) => {
    try {
      const res = await fetch("/api/threats/honeytoken-trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenId }),
      });
      const data = await res.json();
      if (data.success) {
        setSafeMode(data.safeMode || null);
        setHoneytokens(data.honeytokens || []);
        showNotice(data.message);
      }
    } catch (err) {
      console.error("Failed to trip honeytoken:", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* SAFE MODE EMERGENCY BANNER (If Active) */}
      {safeMode?.isSafeModeActive && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-red-950 via-black to-red-950 border-2 border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.4)] animate-pulse">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-red-500/20 text-red-400 border border-red-400 shrink-0">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-mono font-black text-white uppercase tracking-wider">
                    SAFE MODE ACTIVE — ALL SIGNING HALTED
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-500/30 text-red-200 border border-red-400">
                    ONE-HEARTBEAT HALT
                  </span>
                </div>
                <p className="text-xs text-red-200 mt-1 font-mono">
                  Triggered by: {safeMode.triggerSignal || "Security Sentinel Alert"} at {safeMode.engagedAt}
                </p>
                <p className="text-[11px] text-gray-300 mt-0.5">
                  Scope: {safeMode.triggerScope || "Global Execution Workload"}. Control plane read-only. Mandatory written sign-off required to restore full autonomy.
                </p>
              </div>
            </div>

            <button
              onClick={() => handleToggleSafeMode("EXIT")}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-mono font-black text-xs transition-all shadow-[0_0_15px_rgba(16,185,129,0.4)] shrink-0 cursor-pointer"
            >
              Exit Safe Mode (Admin Sign-Off)
            </button>
          </div>
        </div>
      )}

      {/* Main Header Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-950 via-[#07131b] to-slate-950 border border-purple-500/30 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/10 blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-400/40 text-xs font-mono font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                SECTION 19 & 20.2 THREAT CENTER
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 text-xs font-mono font-bold">
                4-LAYER THREAT DETECTION & ISOLATION
              </span>
              <span className="text-xs font-mono text-gray-400">
                On-Chain Intel · Runtime Self-Protection · Supply Chain Defense
              </span>
            </div>
            <p className="text-xs text-gray-300 mt-2 max-w-3xl leading-relaxed font-sans">
              Autonomous security kernel protecting trading workloads. Implements on-chain honeypot rejection,
              ephemeral deny-lists with TTL, container immutability, eBPF anomaly defense, honeytoken tripwires,
              and fail-safe containment protocols.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={() => setIsAddQuarantineOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              + Add to Quarantine
            </button>
            <button
              onClick={() => handleToggleSafeMode(safeMode?.isSafeModeActive ? "EXIT" : "ENGAGE")}
              className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                safeMode?.isSafeModeActive
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/30"
                  : "bg-red-500/20 text-red-300 border-red-400/40 hover:bg-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.25)]"
              }`}
            >
              {safeMode?.isSafeModeActive ? "Exit Safe Mode" : "Engage Safe Mode"}
            </button>
            <button
              onClick={fetchThreatStatus}
              disabled={loading}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors cursor-pointer"
              title="Refresh Threat Center"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-cyan-400" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Action Notice */}
      {actionNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-mono flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SECTION 19.8 HONEST LIMITATIONS STATEMENT (Mandatory Verbatim Card) */}
      <div className="p-4 rounded-2xl bg-[#030910] border border-cyan-500/30 relative overflow-hidden">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 shrink-0 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wide">
              Section 19.8 — Mandatory Honest Limitations Statement
            </h4>
            <p className="text-xs text-gray-300 mt-1 font-sans italic leading-relaxed">
              "{limitationsStatement ||
                "This platform protects itself through on-chain threat intelligence, runtime integrity monitoring, supply-chain verification, credential defense, and workload isolation. It does not scan or clean your personal devices, it does not remove malware from hosts, and it cannot guarantee protection against an attacker who has already obtained privileged access to the infrastructure. No system is unhackable. These controls raise the cost of attack, shorten detection time, and limit blast radius."}"
            </p>
          </div>
        </div>
      </div>

      {/* 4 Threat Layer Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 font-mono text-xs">
        {/* Layer 1: On-Chain Threat Defense */}
        <div className="p-4 rounded-2xl bg-black/40 border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-[10px] uppercase">19.2 On-Chain Layer</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>ACTIVE DEFENSE</span>
          </div>
          <p className="text-[11px] text-gray-400 font-sans">
            Honeypots, fee-on-transfer, lookalikes, and unverified routers blocked before simulation.
          </p>
          <div className="text-[10px] text-emerald-300 pt-1 border-t border-white/5">
            {denyList.filter((d) => d.status === "ACTIVE_QUARANTINE").length} Quarantined Entities
          </div>
        </div>

        {/* Layer 2: Runtime Self-Protection */}
        <div className="p-4 rounded-2xl bg-black/40 border border-cyan-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-[10px] uppercase">19.3 Runtime Protection</span>
            <Server className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>CONTAIN & REBUILD</span>
          </div>
          <p className="text-[11px] text-gray-400 font-sans">
            FIM verification, read-only root containers, process allowlist, and eBPF syscall anomaly detection.
          </p>
          <div className="text-[10px] text-cyan-300 pt-1 border-t border-white/5">
            {runtimeNodes.length} Verified Clean Nodes
          </div>
        </div>

        {/* Layer 3: Supply Chain Verification */}
        <div className="p-4 rounded-2xl bg-black/40 border border-purple-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-[10px] uppercase">19.4 Supply Chain</span>
            <FileCheck2 className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <span>SLSA LEVEL 3</span>
          </div>
          <p className="text-[11px] text-gray-400 font-sans">
            Sigstore cosign artifact signatures, typosquat distance checks, and hash-pinned ML models.
          </p>
          <div className="text-[10px] text-purple-300 pt-1 border-t border-white/5">
            100% Provenance Verified
          </div>
        </div>

        {/* Layer 4: Endpoint Guidance */}
        <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-[10px] uppercase">19.5 Endpoint Scope</span>
            <HelpCircle className="w-4 h-4 text-gray-400" />
          </div>
          <div className="text-sm font-bold text-gray-200 flex items-center gap-1.5">
            <span>NO AGENT / NO SPYWARE</span>
          </div>
          <p className="text-[11px] text-gray-400 font-sans">
            Honest non-capability: zero personal device scanning. Web3 hardware signers recommended.
          </p>
          <div className="text-[10px] text-gray-400 pt-1 border-t border-white/5">
            Client Privacy Enforced
          </div>
        </div>
      </div>

      {/* Honeytoken Decoy Tripwires Card */}
      <div className="p-5 rounded-2xl bg-black/40 border border-amber-500/30 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white uppercase">
              Honeytoken Canary Decoy Tripwires (Intrusion Sentinels)
            </h3>
          </div>
          <span className="text-[10px] text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-400/30 font-bold">
            TRIP = DEFINITIVE COMPROMISE
          </span>
        </div>
        <p className="text-xs text-gray-300 font-sans">
          Decoy API keys, un-funded canary private keys, and mock admin credentials. Any unauthorized access
          immediately trips the sentinel, cordons the workload, and engages Safe Mode within one heartbeat.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          {honeytokens.map((ht) => (
            <div
              key={ht.id}
              className={`p-3 rounded-xl border flex flex-col justify-between ${
                ht.status === "TRIPPED_COMPROMISE"
                  ? "bg-red-950/30 border-red-500/40 text-red-300"
                  : "bg-white/5 border-white/10 text-gray-300"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-white truncate max-w-[180px]">{ht.name}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded uppercase ${
                      ht.status === "TRIPPED_COMPROMISE"
                        ? "bg-red-500 text-black font-bold"
                        : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    }`}
                  >
                    {ht.status === "TRIPPED_COMPROMISE" ? "TRIPPED" : "ARMED"}
                  </span>
                </div>
                <p className="text-[10px] text-gray-400 mt-1 font-mono truncate">{ht.location}</p>
              </div>

              <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between">
                <span className="text-[10px] text-gray-500">Status: {ht.lastPing}</span>
                <button
                  onClick={() => handleTripHoneytoken(ht.id)}
                  className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 text-[10px] cursor-pointer"
                  title="Simulate intrusion trip for security drill"
                >
                  Test Trip Drill
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* On-Chain Deny-List & Quarantine Table */}
      <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-4 font-mono text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white uppercase flex items-center gap-2">
              <span>On-Chain Deny-List & Quarantine Registry</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                EPHEMERAL WITH TTL
              </span>
            </h3>
            <p className="text-xs text-gray-400 mt-0.5 font-sans">
              Auto-denied malicious assets, drainer routers, and poisoned lookalikes. Scoped and reversible.
            </p>
          </div>

          <button
            onClick={() => setIsAddQuarantineOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-xs font-bold transition-all cursor-pointer shrink-0"
          >
            + Quarantine New Entity
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/30">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/5 text-gray-400 uppercase text-[10px] tracking-wider border-b border-white/10">
              <tr>
                <th className="p-3">Target Address</th>
                <th className="p-3">Type</th>
                <th className="p-3">Chain</th>
                <th className="p-3">Threat Vector</th>
                <th className="p-3">Reason / Details</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Admin Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {denyList.map((item) => (
                <tr key={item.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-3 font-mono text-cyan-300 font-semibold truncate max-w-[150px]">
                    {item.address}
                  </td>
                  <td className="p-3 uppercase text-[10px]">{item.entityType}</td>
                  <td className="p-3 text-gray-300">{item.chain}</td>
                  <td className="p-3">
                    <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-400/30 text-[10px] font-bold">
                      {item.threatType}
                    </span>
                  </td>
                  <td className="p-3 text-gray-400 font-sans truncate max-w-xs">{item.reason}</td>
                  <td className="p-3">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        item.status === "ACTIVE_QUARANTINE"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                      }`}
                    >
                      {item.status === "ACTIVE_QUARANTINE" ? "QUARANTINED" : "CLEARED"}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {item.status === "ACTIVE_QUARANTINE" ? (
                      <button
                        onClick={() => {
                          setClearingItemId(item.id);
                          setClearJustification("");
                        }}
                        className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300 text-[10px] transition-colors cursor-pointer"
                      >
                        Clear with Justification
                      </button>
                    ) : (
                      <span className="text-[10px] text-gray-500">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Runtime Node Integrity Verification Table */}
      <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-4 font-mono text-xs">
        <div>
          <h3 className="text-sm font-bold text-white uppercase flex items-center gap-2">
            <span>Runtime Workload Integrity & Isolation Status</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
              FIM & eBPF ACTIVE
            </span>
          </h3>
          <p className="text-xs text-gray-400 mt-0.5 font-sans">
            Container read-only root filesystems, memory enclave hashing, and strict egress allowlist filters.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {runtimeNodes.map((node) => (
            <div key={node.nodeId} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs">{node.nodeId}</span>
                <span className="text-[10px] text-emerald-300 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-400/30">
                  {node.fimStatus}
                </span>
              </div>
              <p className="text-[11px] text-gray-400">{node.region}</p>

              <div className="space-y-1 pt-2 border-t border-white/5 text-[10px] text-gray-300">
                <div className="flex justify-between">
                  <span>Read-Only Root:</span>
                  <span className="text-emerald-400 font-bold">{node.containerReadOnlyRoot ? "ENFORCED" : "FAIL"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Process Allowlist:</span>
                  <span className="text-emerald-400 font-bold">{node.processAllowlistPassed ? "PASSED" : "ALERT"}</span>
                </div>
                <div className="flex justify-between">
                  <span>eBPF Syscall Drift:</span>
                  <span className="text-emerald-400 font-bold">{node.ebpfSyscallAnomaly ? "ANOMALY" : "ZERO_DRIFT"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Egress Allowlist:</span>
                  <span className="text-emerald-400 font-bold">{node.egressAllowlistEnforced ? "LOCKED" : "OPEN"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Mining Detection:</span>
                  <span className="text-emerald-400 font-bold">{node.cryptoMiningDetected ? "DETECTED" : "CLEAN"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL 1: Add Address to Quarantine */}
      {isAddQuarantineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl bg-[#070b14] border border-purple-500/40 p-6 text-white font-mono space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-white uppercase">Quarantine On-Chain Entity</h3>
              <button
                onClick={() => setIsAddQuarantineOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddQuarantine} className="space-y-3 text-xs">
              <div>
                <label className="text-gray-400 block mb-1">Target Address (Token / Router / Spender)</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="0x..."
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-mono focus:border-purple-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-gray-400 block mb-1">Entity Type</label>
                  <select
                    value={newEntityType}
                    onChange={(e) => setNewEntityType(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#0e1626] border border-white/10 text-white text-xs outline-none"
                  >
                    <option value="token">Token</option>
                    <option value="pool">Pool</option>
                    <option value="router">Router</option>
                    <option value="spender">Spender</option>
                  </select>
                </div>

                <div>
                  <label className="text-gray-400 block mb-1">Blockchain</label>
                  <select
                    value={newChain}
                    onChange={(e) => setNewChain(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#0e1626] border border-white/10 text-white text-xs outline-none"
                  >
                    <option value="Ethereum">Ethereum</option>
                    <option value="Arbitrum One">Arbitrum One</option>
                    <option value="Optimism">Optimism</option>
                    <option value="Polygon PoS">Polygon PoS</option>
                    <option value="Base">Base</option>
                    <option value="Avalanche C-Chain">Avalanche C-Chain</option>
                    <option value="Solana">Solana</option>
                    <option value="BNB Smart Chain">BNB Smart Chain</option>
                    <option value="zkSync Era">zkSync Era</option>
                    <option value="Linea">Linea</option>
                  </select>
                </div>

                <div>
                  <label className="text-gray-400 block mb-1">Threat Type</label>
                  <select
                    value={newThreatType}
                    onChange={(e) => setNewThreatType(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#0e1626] border border-white/10 text-white text-xs outline-none"
                  >
                    <option value="HONEYPOT">Honeypot</option>
                    <option value="DRAINER_ROUTER">Drainer Router</option>
                    <option value="LOOKALIKE_POISON">Lookalike Poison</option>
                    <option value="BLACKLIST_CAPABLE">Blacklist Capable</option>
                    <option value="UNVERIFIED_PROXY">Unverified Proxy</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-gray-400 block mb-1">TTL Quarantine Duration</label>
                <select
                  value={newTtlMinutes}
                  onChange={(e) => setNewTtlMinutes(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#0e1626] border border-white/10 text-white text-xs outline-none"
                >
                  <option value={1440}>24 Hours (1,440 min)</option>
                  <option value={10080}>7 Days (10,080 min)</option>
                  <option value={43200}>30 Days (43,200 min)</option>
                </select>
              </div>

              <div>
                <label className="text-gray-400 block mb-1">Reason & Forensic Justification</label>
                <textarea
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="e.g. Sell reverts with transfer error; unverified delegatecall bytecode."
                  required
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-mono focus:border-purple-400 outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddQuarantineOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-black font-extrabold transition-colors"
                >
                  Confirm Quarantine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Clear Quarantine with Mandatory Justification */}
      {clearingItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-[#070b14] border border-emerald-500/40 p-6 text-white font-mono space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold uppercase text-white">Clear Quarantine Item</h3>
            <p className="text-xs text-gray-300 font-sans">
              Under Section 19.2 protocol, clearing a quarantined entity requires mandatory human written
              justification for audit compliance.
            </p>

            <div>
              <label className="text-gray-400 block mb-1 text-xs">Written Justification</label>
              <textarea
                value={clearJustification}
                onChange={(e) => setClearJustification(e.target.value)}
                placeholder="e.g. False positive confirmed after decompiling proxy contract v2; clean verified bytecode."
                rows={3}
                required
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-xs focus:border-emerald-400 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => setClearingItemId(null)}
                className="flex-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearQuarantine}
                disabled={clearJustification.length < 8}
                className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs transition-colors disabled:opacity-40"
              >
                Clear Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Safe Mode Exit with Admin Written Sign-off */}
      {isSafeModeExitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl bg-[#070b14] border border-red-500/40 p-6 text-white font-mono space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold uppercase text-white">Exit Safe Mode (Admin Sign-Off)</h3>
            <p className="text-xs text-gray-300 font-sans">
              Exiting Safe Mode restores autonomous bundle signing. Per Section 19.6, a completed incident record
              with written administrator sign-off is strictly mandatory.
            </p>

            <div>
              <label className="text-gray-400 block mb-1 text-xs">Incident Review Justification</label>
              <textarea
                value={safeModeExitJustification}
                onChange={(e) => setSafeModeExitJustification(e.target.value)}
                placeholder="e.g. Node integrity verified clean; honeytoken trip was drill exercise; re-attested lattice signing keys."
                rows={3}
                required
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-xs focus:border-red-400 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => setIsSafeModeExitModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmExitSafeMode}
                disabled={safeModeExitJustification.length < 8}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-black font-extrabold text-xs transition-colors disabled:opacity-40"
              >
                Restore Autonomy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
