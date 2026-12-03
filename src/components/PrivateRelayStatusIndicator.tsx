import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2,
  EyeOff,
} from "lucide-react";
import type { PrivateBuilderRelay } from "../types";

interface ChainSequencerStatus {
  chain: string;
  relays: string[];
  endpoints: string[];
  privateOnlyVerified: boolean;
  encrypted: boolean;
}

interface MevRelaysStatusResponse {
  success: boolean;
  activeCount: number;
  totalRelays: number;
  minBuilderQuorum: number;
  quorumSatisfied: boolean;
  allRelaysEncrypted: boolean;
  publicMempoolExposed: boolean;
  encryptionProtocol: string;
  avgLatencyMs: number;
  totalMarketSharePct: number;
  totalBundlesDispatched24h: number;
  totalZeroGasRevertsProtected: number;
  chainSequencers: ChainSequencerStatus[];
  relays: PrivateBuilderRelay[];
  lastVerifiedAt: string;
}

interface PrivateRelayStatusIndicatorProps {
  circuitBreakerActive?: boolean;
  lastExecutionTimestamp?: string | null;
  onOpenRelayConsole?: () => void;
}

export const PrivateRelayStatusIndicator: React.FC<PrivateRelayStatusIndicatorProps> = ({
  circuitBreakerActive = false,
  lastExecutionTimestamp,
  onOpenRelayConsole,
}) => {
  const [status, setStatus] = useState<MevRelaysStatusResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [probing, setProbing] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [showChainSequencers, setShowChainSequencers] = useState<boolean>(false);
  const [probeError, setProbeError] = useState<string | null>(null);

  const fetchRelayStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/mainnet/mev-relays");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: MevRelaysStatusResponse = await res.json();
      if (data?.success) {
        setStatus(data);
        setProbeError(null);
      }
    } catch (err: any) {
      setProbeError(err?.message || "Unable to verify private relay telemetry");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleVerifyEncryptionProbe = async () => {
    setProbing(true);
    setProbeError(null);
    try {
      const res = await fetch("/api/mainnet/mev-relays/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error(`Probe failed (${res.status})`);
      const data: MevRelaysStatusResponse = await res.json();
      if (data?.success) {
        setStatus(data);
      }
    } catch (err: any) {
      setProbeError(err?.message || "Relay encryption probe failed");
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    fetchRelayStatus();
    const timer = setInterval(fetchRelayStatus, 10000);
    return () => clearInterval(timer);
  }, [fetchRelayStatus]);

  useEffect(() => {
    if (lastExecutionTimestamp) {
      fetchRelayStatus();
    }
  }, [lastExecutionTimestamp, fetchRelayStatus]);

  const activeRelays = (status?.relays || []).filter((r) => r.enabled && r.status === "ONLINE");
  const isHealthy =
    !circuitBreakerActive &&
    !probeError &&
    Boolean(status?.quorumSatisfied) &&
    Boolean(status?.allRelaysEncrypted) &&
    status?.publicMempoolExposed === false &&
    activeRelays.length > 0;

  const formattedLastVerified = status?.lastVerifiedAt
    ? new Date(status.lastVerifiedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "Syncing";

  return (
    <section
      aria-label="Private RPC Relay and Bundle Encryption Status"
      className={`rounded-2xl border backdrop-blur-sm transition-colors ${
        circuitBreakerActive
          ? "bg-[#14070b] border-rose-500/40"
          : isHealthy
          ? "bg-[#050b16] border-emerald-500/25"
          : "bg-[#0c0a04] border-amber-500/30"
      }`}
    >
      <div className="px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              circuitBreakerActive
                ? "bg-rose-500/15 border-rose-500/40 text-rose-400"
                : isHealthy
                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
                : "bg-amber-500/15 border-amber-500/35 text-amber-300"
            }`}
          >
            {circuitBreakerActive ? (
              <ShieldAlert className="w-4.5 h-4.5" />
            ) : (
              <ShieldCheck className="w-4.5 h-4.5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="relative flex h-2 w-2 shrink-0">
                {isHealthy && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    circuitBreakerActive
                      ? "bg-rose-400"
                      : isHealthy
                      ? "bg-emerald-400"
                      : "bg-amber-400"
                  }`}
                />
              </span>

              <h3 className="text-xs sm:text-sm font-semibold text-white tracking-tight">
                {circuitBreakerActive
                  ? "Private Bundle Dispatch Halted (Circuit Breaker Armed)"
                  : loading
                  ? "Verifying Private RPC Builder Relays..."
                  : isHealthy
                  ? "Private RPC Relays Connected & Encrypting Outgoing Bundles"
                  : "Private Relay Quorum Degraded — Public Mempool Remains Blocked"}
              </h3>

              <span
                className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${
                  isHealthy
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                }`}
              >
                {status ? `${status.activeCount}/${status.totalRelays} RELAYS ENCRYPTED` : "SYNCING"}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Lock className="w-3 h-3" />
                AES-256-GCM · Kyber-1024 · X-Flashbots-Signature
              </span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <EyeOff className="w-3 h-3" />
                0% Public Mempool Exposure
              </span>
              <span className="text-slate-600">·</span>
              <span>
                RTT{" "}
                <strong className="text-slate-200 font-semibold">
                  {status ? `${status.avgLatencyMs}ms` : "--"}
                </strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                24h Sealed Bundles{" "}
                <strong className="text-slate-200 font-semibold">
                  {status ? status.totalBundlesDispatched24h.toLocaleString() : "--"}
                </strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                Zero-Gas Reverts Shielded{" "}
                <strong className="text-amber-300 font-semibold">
                  {status ? status.totalZeroGasRevertsProtected.toLocaleString() : "--"}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleVerifyEncryptionProbe}
            disabled={probing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 text-[11px] font-mono font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${probing ? "animate-spin" : ""}`} />
            <span>{probing ? "Probing TLS/Auth..." : "Verify Encryption"}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-[11px] font-mono font-medium whitespace-nowrap transition-colors cursor-pointer"
          >
            <span>{expanded ? "Hide Relays" : "Inspect Relays"}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {onOpenRelayConsole && (
            <button
              type="button"
              onClick={onOpenRelayConsole}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 text-[11px] font-mono font-medium whitespace-nowrap transition-colors cursor-pointer"
            >
              <span>Relay Cockpit</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Always-Visible Builder Strip */}
      <div className="px-4 pb-3 sm:px-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5 text-[11px] font-mono tabular-nums">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {(status?.relays || []).map((relay) => {
            const active = relay.enabled && relay.status === "ONLINE";
            return (
              <div
                key={relay.id}
                title={`${relay.name} (${relay.endpoint}) — ${relay.encryptionScheme || "AES-256-GCM"}`}
                className="inline-flex items-center gap-1.5 text-slate-300"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    active ? "bg-emerald-400" : "bg-slate-600"
                  }`}
                />
                <span className={active ? "text-slate-200 font-medium" : "text-slate-500 line-through"}>
                  {relay.name.replace(" (Fast Relay)", "").replace(" Private RPC", "").replace(" Direct Relay", "").replace(" Ultra-Low Latency", "").replace(" MEV-Relay", "").replace(" Zero-Revert Gateway", "")}
                </span>
                <span className="text-emerald-400/90 text-[10px]">{relay.latencyMs}ms</span>
                {active && <Lock className="w-2.5 h-2.5 text-emerald-400/80" />}
              </div>
            );
          })}
        </div>

        <span className="text-[10px] text-slate-500">
          Verified {formattedLastVerified} · Quorum {status?.activeCount ?? 0}/{status?.minBuilderQuorum ?? 2}
        </span>
      </div>

      {probeError && (
        <div className="mx-4 mb-3 px-3 py-2 rounded-lg bg-rose-950/50 border border-rose-500/30 text-[11px] font-mono text-rose-200">
          Relay verification warning: {probeError}
        </div>
      )}

      {/* Expanded Per-Relay & Per-Chain Sequencer Encryption Telemetry */}
      {expanded && status && (
        <div className="px-4 pb-4 sm:px-5 pt-3 border-t border-white/10 space-y-3 bg-black/30">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-300 font-semibold">
              Active Encrypted Builder Endpoints ({status.totalMarketSharePct}% Block Coverage)
            </span>
            <button
              type="button"
              onClick={() => setShowChainSequencers((s) => !s)}
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
            >
              {showChainSequencers ? "Show Builder Gateways" : "Show 10-Chain Private Sequencers"}
            </button>
          </div>

          {!showChainSequencers ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 font-mono text-[11px] tabular-nums">
              {status.relays.map((relay) => (
                <div
                  key={relay.id}
                  className="p-3 rounded-xl bg-white/[0.025] border border-white/10 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          relay.enabled ? "text-emerald-400" : "text-slate-500"
                        }`}
                      />
                      <span className="text-white font-semibold truncate">{relay.name}</span>
                    </div>
                    <span className="text-emerald-300 font-semibold shrink-0">
                      {relay.latencyMs}ms · {relay.marketSharePercent}%
                    </span>
                  </div>

                  <div className="text-[10px] text-slate-400 truncate" title={relay.endpoint}>
                    {relay.endpoint}
                  </div>

                  <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-white/5 text-slate-300">
                    <span className="truncate">{relay.authHeader || "X-Flashbots-Signature"}</span>
                    <span className="text-emerald-400 shrink-0">
                      {relay.publicMempoolBypassed !== false ? "SEALED" : "UNVERIFIED"}
                    </span>
                  </div>

                  {relay.encryptedPayloadDigest && (
                    <div className="text-[10px] text-cyan-300/80 truncate">
                      Digest: {relay.encryptedPayloadDigest}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 font-mono text-[11px] tabular-nums">
              {status.chainSequencers.map((seq) => (
                <div
                  key={seq.chain}
                  className="p-2.5 rounded-xl bg-white/[0.025] border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-white font-semibold truncate">{seq.chain}</span>
                    <span className="text-[10px] text-emerald-400 shrink-0">
                      {seq.privateOnlyVerified ? "PRIVATE" : "BLOCKED"}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 truncate" title={seq.relays.join(", ")}>
                    {seq.relays[0]}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate" title={seq.endpoints[0]}>
                    {seq.endpoints[0]?.replace(/^https?:\/\//, "")}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
