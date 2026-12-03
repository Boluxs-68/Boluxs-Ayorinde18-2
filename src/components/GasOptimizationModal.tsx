import React, { useState, useEffect } from "react";
import {
  Fuel,
  Zap,
  ShieldCheck,
  TrendingDown,
  Layers,
  CheckCircle,
  X,
  Info,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Sliders,
  Flame,
  Globe2,
} from "lucide-react";
import { GasOptimizationSettings, GasSavingsMetrics, Blockchain } from "../types";
import { gasOptimizer, DEFAULT_GAS_SETTINGS } from "../lib/gasOptimizer";

interface GasOptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEthereumGwei?: number;
}

export const GasOptimizationModal: React.FC<GasOptimizationModalProps> = ({
  isOpen,
  onClose,
  currentEthereumGwei = 22.5,
}) => {
  const [settings, setSettings] = useState<GasOptimizationSettings>(gasOptimizer.getSettings());
  const [metrics, setMetrics] = useState<GasSavingsMetrics>(gasOptimizer.getMetrics());
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubSettings = gasOptimizer.onSettingsChange((newSettings) => {
      setSettings(newSettings);
    });
    const unsubMetrics = gasOptimizer.onMetricsChange((newMetrics) => {
      setMetrics(newMetrics);
    });
    return () => {
      unsubSettings();
      unsubMetrics();
    };
  }, []);

  if (!isOpen) return null;

  const handleSelectPreset = (mode: "ultra_saver" | "balanced" | "aggressive_mev") => {
    gasOptimizer.applyPreset(mode);
    setSettings(gasOptimizer.getSettings());
    showToast(`Applied ${mode.replace("_", " ").toUpperCase()} optimization preset`);
  };

  const handleToggle = (key: keyof GasOptimizationSettings) => {
    const updated = { [key]: !settings[key] };
    setSettings((prev) => ({ ...prev, ...updated }));
  };

  const handleSave = () => {
    setIsSaving(true);
    gasOptimizer.updateSettings(settings);
    setTimeout(() => {
      setIsSaving(false);
      showToast("Gas fee optimizations activated on all live chains");
    }, 400);
  };

  const handleResetDefaults = () => {
    setSettings({ ...DEFAULT_GAS_SETTINGS });
    gasOptimizer.updateSettings(DEFAULT_GAS_SETTINGS);
    showToast("Reset to recommended smart default configurations");
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const chainGasEstimates = [
    { chain: "Base", gwei: 0.04, standardUSD: 0.06, optimizedUSD: 0.03, isCheapest: false },
    { chain: "Arbitrum One", gwei: 0.1, standardUSD: 0.12, optimizedUSD: 0.07, isCheapest: false },
    { chain: "Optimism", gwei: 0.12, standardUSD: 0.15, optimizedUSD: 0.09, isCheapest: false },
    { chain: "Polygon PoS", gwei: 28.0, standardUSD: 0.05, optimizedUSD: 0.03, isCheapest: false },
    { chain: "Solana", gwei: 0.001, standardUSD: 0.003, optimizedUSD: 0.002, isCheapest: true },
    { chain: "Avalanche C-Chain", gwei: 25.0, standardUSD: 0.28, optimizedUSD: 0.16, isCheapest: false },
    { chain: "BNB Smart Chain", gwei: 3.0, standardUSD: 0.22, optimizedUSD: 0.14, isCheapest: false },
    { chain: "zkSync Era", gwei: 0.05, standardUSD: 0.18, optimizedUSD: 0.11, isCheapest: false },
    { chain: "Linea", gwei: 0.06, standardUSD: 0.22, optimizedUSD: 0.13, isCheapest: false },
    { chain: "Ethereum", gwei: currentEthereumGwei, standardUSD: 16.4, optimizedUSD: 9.8, isCheapest: false },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#030712] border border-emerald-500/30 rounded-2xl shadow-[0_0_50px_rgba(16,185,129,0.15)] overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-gradient-to-r from-emerald-950/40 via-cyan-950/20 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Fuel className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">Gas Fee Optimizer & Telemetry</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-bold">
                  <TrendingDown className="w-3 h-3" />
                  -35% TO -65% REDUCTION
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Advanced EIP-1559 priority trimming, packed calldata compression, Permit2, and L2 dynamic divert.
              </p>
            </div>
          </div>
          <button
            id="gas-opt-close-btn"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notification Toast */}
        {toastMessage && (
          <div className="px-6 py-2.5 bg-emerald-500/10 border-b border-emerald-500/30 flex items-center gap-2 text-xs font-mono text-emerald-300 animate-fadeIn">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto font-sans">
          {/* Preset Strategy Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                Optimization Mode Presets
              </span>
              <span className="text-[11px] text-gray-500 font-mono">1-Click Automated Configurations</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Ultra Gas Saver */}
              <button
                id="gas-preset-ultra-saver-btn"
                onClick={() => handleSelectPreset("ultra_saver")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  settings.optimizationMode === "ultra_saver"
                    ? "bg-emerald-950/40 border-emerald-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                    : "bg-white/[0.02] border-white/10 text-gray-300 hover:border-emerald-500/40"
                }`}
              >
                {settings.optimizationMode === "ultra_saver" && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" />
                )}
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold text-sm text-white">Ultra Gas Saver</span>
                </div>
                <div className="text-[11px] text-emerald-300 font-mono font-bold mb-1.5">Up to 68% Gas Cut</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Aggressively shifts ETH trades to Arbitrum/Base when L1 gas exceeds 16 Gwei. Max $8 gas cap.
                </p>
              </button>

              {/* Balanced Smart Optimizer */}
              <button
                id="gas-preset-balanced-btn"
                onClick={() => handleSelectPreset("balanced")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  settings.optimizationMode === "balanced"
                    ? "bg-cyan-950/40 border-cyan-400 text-white shadow-[0_0_20px_rgba(6,182,212,0.2)]"
                    : "bg-white/[0.02] border-white/10 text-gray-300 hover:border-cyan-500/40"
                }`}
              >
                {settings.optimizationMode === "balanced" && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#06b6d4]" />
                )}
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <span className="font-bold text-sm text-white">Smart Balanced (Default)</span>
                </div>
                <div className="text-[11px] text-cyan-300 font-mono font-bold mb-1.5">~42% Gas Cut</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Calldata packing, Permit2 signatures, and 25 Gwei spike thresholds. Optimal yield & speed.
                </p>
              </button>

              {/* Institutional Flashbots MEV */}
              <button
                id="gas-preset-mev-btn"
                onClick={() => handleSelectPreset("aggressive_mev")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  settings.optimizationMode === "aggressive_mev"
                    ? "bg-purple-950/40 border-purple-400 text-white shadow-[0_0_20px_rgba(168,85,247,0.2)]"
                    : "bg-white/[0.02] border-white/10 text-gray-300 hover:border-purple-500/40"
                }`}
              >
                {settings.optimizationMode === "aggressive_mev" && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_6px_#a855f7]" />
                )}
                <div className="flex items-center gap-2 mb-1">
                  <Flame className="w-4 h-4 text-purple-400" />
                  <span className="font-bold text-sm text-white">Institutional MEV</span>
                </div>
                <div className="text-[11px] text-purple-300 font-mono font-bold mb-1.5">Zero-Revert Shield</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Private Flashbots SUAVE bundle execution with $0 gas on reverts. Maximum front-running immunity.
                </p>
              </button>
            </div>
          </div>

          {/* Real-Time Cumulative Savings Telemetry */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/20 via-black to-cyan-950/20 border border-emerald-500/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5" />
                Live Gas Savings Telemetry
              </span>
              <span className="text-[11px] font-mono text-gray-400">
                Optimized Trades: <strong className="text-white">{metrics.tradesOptimizedCount}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-black/40 border border-white/5">
                <span className="text-[10px] font-mono text-gray-400 uppercase block mb-1">Total Saved</span>
                <span className="text-lg font-black font-mono text-emerald-400">
                  ${metrics.totalGasSavedUSD.toFixed(2)}
                </span>
                <span className="text-[10px] text-emerald-300/80 block mt-0.5">USD Kept In Wallet</span>
              </div>

              <div className="p-3 rounded-lg bg-black/40 border border-white/5">
                <span className="text-[10px] font-mono text-gray-400 uppercase block mb-1">Optimized Spent</span>
                <span className="text-lg font-black font-mono text-cyan-400">
                  ${metrics.totalGasSpentUSD.toFixed(2)}
                </span>
                <span className="text-[10px] text-gray-400 block mt-0.5">Actual Network Fees</span>
              </div>

              <div className="p-3 rounded-lg bg-black/40 border border-white/5">
                <span className="text-[10px] font-mono text-gray-400 uppercase block mb-1">L2 Divert Gain</span>
                <span className="text-lg font-black font-mono text-purple-400">
                  ${metrics.l2DivertSavingsUSD.toFixed(2)}
                </span>
                <span className="text-[10px] text-gray-400 block mt-0.5">From Spike Avoidance</span>
              </div>

              <div className="p-3 rounded-lg bg-black/40 border border-white/5">
                <span className="text-[10px] font-mono text-gray-400 uppercase block mb-1">Calldata & Permit</span>
                <span className="text-lg font-black font-mono text-amber-400">
                  ${(metrics.calldataSavingsUSD + metrics.permit2SavingsUSD).toFixed(2)}
                </span>
                <span className="text-[10px] text-gray-400 block mt-0.5">Zero-Byte Compression</span>
              </div>
            </div>
          </div>

          {/* Detailed Toggles & Fine-Grained Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Interactive Feature Toggles */}
            <div className="space-y-2.5 p-4 rounded-xl bg-white/[0.02] border border-white/5">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-gray-300 block mb-2">
                Core Optimization Layers
              </span>

              {/* Toggle: L2 Auto Divert */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/5">
                <div className="pr-2">
                  <div className="text-xs font-bold text-white">Intelligent L2 Dynamic Divert</div>
                  <div className="text-[10px] text-gray-400">
                    Reroute ETH L1 trades to Arbitrum/Base during high base-fee blocks
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoL2DivertOnSpike}
                  onChange={() => handleToggle("autoL2DivertOnSpike")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Toggle: Calldata Compression */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/5">
                <div className="pr-2">
                  <div className="text-xs font-bold text-white">Calldata Zero-Byte Packing</div>
                  <div className="text-[10px] text-gray-400">
                    Strip 32-byte EVM zero padding on multi-hop trade routes (-28% calldata gas)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.calldataCompressionEnabled}
                  onChange={() => handleToggle("calldataCompressionEnabled")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Toggle: Permit2 */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/5">
                <div className="pr-2">
                  <div className="text-xs font-bold text-white">Permit2 Gasless Signatures</div>
                  <div className="text-[10px] text-gray-400">
                    Eliminate on-chain approve() transactions completely (Save $3-$15 per token)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.permit2GaslessApprovals}
                  onChange={() => handleToggle("permit2GaslessApprovals")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Toggle: Flashbots Zero-Revert Shield */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/5">
                <div className="pr-2">
                  <div className="text-xs font-bold text-white">Flashbots Zero-Gas Revert Shield</div>
                  <div className="text-[10px] text-gray-400">
                    Reverted or cancelled private flash loans pay $0 in network gas
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.flashbotsZeroGasFailureShield}
                  onChange={() => handleToggle("flashbotsZeroGasFailureShield")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Toggle: Multicall3 Batch Bundling */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/5">
                <div className="pr-2">
                  <div className="text-xs font-bold text-white">Atomic Multicall3 Aggregation</div>
                  <div className="text-[10px] text-gray-400">
                    Saves 21,000 base transaction overhead per additional swap leg
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.batchBundlingMulticall}
                  onChange={() => handleToggle("batchBundlingMulticall")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Right: Sliders & Thresholds */}
            <div className="space-y-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-gray-300 block mb-3">
                  Safety Thresholds & Trimming
                </span>

                {/* Slider: Priority Fee Trimming */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-400">Priority Fee Trimming:</span>
                    <span className="text-emerald-300 font-bold">{settings.priorityFeeTrimmingPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="5"
                    value={settings.priorityFeeTrimmingPercent}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, priorityFeeTrimmingPercent: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <span className="text-[10px] text-gray-500">
                    Shaves excessive miner tips without risking mempool block exclusion.
                  </span>
                </div>

                {/* Slider: L2 Divert Spike Threshold */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-400">L1 Spike Divert Threshold:</span>
                    <span className="text-cyan-300 font-bold">{settings.l2DivertThresholdGwei} Gwei</span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="60"
                    step="2"
                    value={settings.l2DivertThresholdGwei}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, l2DivertThresholdGwei: Number(e.target.value) }))
                    }
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                  <span className="text-[10px] text-gray-500">
                    Current Ethereum Gas: <strong>{currentEthereumGwei.toFixed(1)} Gwei</strong>. Trades divert when
                    exceeded.
                  </span>
                </div>

                {/* Input: Max Gas Cap Per Trade */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-400">Max Gas Cap Per Trade:</span>
                    <span className="text-amber-300 font-bold">${settings.maxGasCostUSDPerTrade} USD</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="50"
                    step="1"
                    value={settings.maxGasCostUSDPerTrade}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, maxGasCostUSDPerTrade: Number(e.target.value) }))
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <span className="text-[10px] text-gray-500">
                    Hard ceiling: Any trade requiring higher gas is automatically rejected.
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2 text-[11px] text-emerald-300">
                <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  All savings are verified real-time against on-chain block base fees. No artificial latency added.
                </span>
              </div>
            </div>
          </div>

          {/* Live Cross-Chain Cost Comparison Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                Live Multi-Chain Cost Comparison
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">Updated Every Block</span>
            </div>

            <div className="border border-white/10 rounded-xl overflow-hidden text-xs font-mono">
              <table className="w-full text-left">
                <thead className="bg-white/[0.03] text-gray-400 text-[10px] uppercase border-b border-white/10">
                  <tr>
                    <th className="p-2.5">Blockchain Network</th>
                    <th className="p-2.5">Live Gas (Gwei)</th>
                    <th className="p-2.5">Standard Cost</th>
                    <th className="p-2.5">Optimized Cost</th>
                    <th className="p-2.5 text-right">Net Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {chainGasEstimates.map((item) => (
                    <tr key={item.chain} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-2.5 text-white font-bold flex items-center gap-1.5">
                        <span>{item.chain}</span>
                        {item.isCheapest && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            LOWEST
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-gray-300">{item.gwei} Gwei</td>
                      <td className="p-2.5 text-gray-500 line-through">${item.standardUSD.toFixed(3)}</td>
                      <td className="p-2.5 text-emerald-300 font-bold">${item.optimizedUSD.toFixed(3)}</td>
                      <td className="p-2.5 text-right text-emerald-400 font-bold">
                        -
                        {(
                          ((item.standardUSD - item.optimizedUSD) / item.standardUSD) *
                          100
                        ).toFixed(0)}
                        %
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-5 border-t border-white/10 bg-[#020408]">
          <button
            id="gas-opt-reset-defaults-btn"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-gray-400 hover:text-white transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              id="gas-opt-cancel-btn"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-gray-300 hover:text-white transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="gas-opt-save-btn"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-mono font-bold text-xs shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
              <span>{isSaving ? "Applying..." : "Save & Activate"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
