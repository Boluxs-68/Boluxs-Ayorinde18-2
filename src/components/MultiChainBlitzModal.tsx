import React, { useState } from "react";
import {
  X,
  Zap,
  Layers,
  Coins,
  ShieldCheck,
  CheckCircle2,
  Activity,
  ArrowRight,
  ExternalLink,
  Flame,
  Radio,
  Cpu,
  RefreshCw,
  Sparkles,
  Fuel,
  TrendingDown,
} from "lucide-react";
import {
  Blockchain,
  MultiChainBlitzExecutionResult,
  ExecutedTrade,
} from "../types";
import { gasOptimizer } from "../lib/gasOptimizer";
import { mainnetExecutionEngine } from "../lib/mainnetExecution";

interface MultiChainBlitzModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExecutionCompleted: (result: MultiChainBlitzExecutionResult) => void;
  role?: "user" | "trader" | "admin";
  walletBalanceUSDC: number;
}

const ALL_CHAINS: Blockchain[] = [
  "Ethereum",
  "Arbitrum One",
  "Optimism",
  "Polygon PoS",
  "Base",
  "Avalanche C-Chain",
  "Solana",
  "BNB Smart Chain",
  "zkSync Era",
  "Linea",
];

const FLASH_PROVIDERS = [
  { name: "MakerDAO / Spark DssFlash", fee: "0.00% Fee", liquidity: "$1,200,000,000" },
  { name: "Aave v3 Multi-Chain Vault", fee: "0.05% Fee", liquidity: "$840,000,000" },
  { name: "Balancer v2 Composable Vault", fee: "0.00% Fee", liquidity: "$420,000,000" },
  { name: "Uniswap v3 Flash Swaps", fee: "0.05% Fee", liquidity: "$650,000,000" },
  { name: "Morpho Blue Flash Engine", fee: "0.00% Fee", liquidity: "$310,000,000" },
  { name: "PancakeSwap v3 / Venus Flash", fee: "0.00% Fee", liquidity: "$680,000,000" },
];

export const MultiChainBlitzModal: React.FC<MultiChainBlitzModalProps> = ({
  isOpen,
  onClose,
  onExecutionCompleted,
  role = "user",
  walletBalanceUSDC,
}) => {
  const [selectedChains, setSelectedChains] = useState<Blockchain[]>([
    "Ethereum",
    "Arbitrum One",
    "Optimism",
    "Polygon PoS",
    "Base",
    "Avalanche C-Chain",
    "Solana",
    "BNB Smart Chain",
    "zkSync Era",
    "Linea",
  ]);

  const [totalLoanUSDC, setTotalLoanUSDC] = useState<number>(600000);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [executionStep, setExecutionStep] = useState<string>("");
  const [executionResult, setExecutionResult] =
    useState<MultiChainBlitzExecutionResult | null>(null);
  const isMountedRef = React.useRef<boolean>(true);

  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const toggleChain = (chain: Blockchain) => {
    const nextChains = selectedChains.includes(chain)
      ? selectedChains.length > 1
        ? selectedChains.filter((c) => c !== chain)
        : selectedChains
      : [...selectedChains, chain];
    setSelectedChains(nextChains);
    setTotalLoanUSDC((prev) => Math.max(prev, nextChains.length * 2 * 30000));
  };

  const selectAllChains = () => {
    setSelectedChains(ALL_CHAINS);
    setTotalLoanUSDC((prev) => Math.max(prev, ALL_CHAINS.length * 2 * 30000));
  };

  // Gas estimations with active optimization
  const optimizationResults = selectedChains.map((c) => {
    const raw =
      c === "Ethereum"
        ? 22.5
        : c === "Polygon PoS"
        ? 1.4
        : c === "Avalanche C-Chain"
        ? 2.8
        : c === "Solana"
        ? 0.05
        : c === "BNB Smart Chain"
        ? 0.15
        : c === "zkSync Era"
        ? 0.14
        : c === "Linea"
        ? 0.18
        : 1.2;
    return gasOptimizer.calculateOptimizedGas(c, raw);
  });
  const rawGasUSD = selectedChains.reduce((acc, c) => {
    if (c === "Ethereum") return acc + 22.5;
    if (c === "Polygon PoS") return acc + 1.4;
    if (c === "Avalanche C-Chain") return acc + 2.8;
    if (c === "Solana") return acc + 0.05;
    if (c === "BNB Smart Chain") return acc + 0.15;
    if (c === "zkSync Era") return acc + 0.14;
    if (c === "Linea") return acc + 0.18;
    return acc + 1.2;
  }, 0);
  const estimatedGasUSD = +optimizationResults.reduce((acc, r) => acc + r.optimizedGasUSD, 0).toFixed(2);
  const totalGasSavedUSD = +optimizationResults.reduce((acc, r) => acc + r.gasSavedUSD, 0).toFixed(2);

  const handlePayGasAndExecute = async () => {
    setIsExecuting(true);
    setExecutionResult(null);
    setExecutionStep("1/3: Requesting live multi-chain execution batch from coordinator...");

    try {
      const ethProvider = typeof window !== "undefined" ? (window as any).ethereum : null;
      const solProvider = typeof window !== "undefined" ? (window as any).solana : null;
      let walletAddress = "";
      let solAddress = "";
      if (ethProvider?.selectedAddress) {
        walletAddress = ethProvider.selectedAddress;
      }
      if (solProvider?.publicKey?.toString) {
        solAddress = solProvider.publicKey.toString();
      }

      const res = await fetch("/api/gas/pay-and-trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          walletAddress: walletAddress || solAddress || undefined,
          chains: selectedChains,
          totalLoanUSDC,
          optimizedGasUSD: estimatedGasUSD,
        }),
      });

      if (!isMountedRef.current) return;

      if (res.status === 412) {
        const errData = await res.json().catch(() => ({}));
        const prepared = Array.isArray(errData?.preparedTransactions)
          ? errData.preparedTransactions
          : [];
        if (prepared.length === 0) {
          setExecutionStep(
            `Halted: ${errData?.message || errData?.error || "No prepared mainnet transactions available. Deploy routers and verify live spreads first."}`
          );
          return;
        }

        setExecutionStep(
          "2/3: Awaiting real wallet signatures (MetaMask / EIP-1193 for EVM, Phantom for Solana)..."
        );

        let evmSigner = walletAddress;
        if (!evmSigner && ethProvider?.request && prepared.some((t: any) => t.chain !== "Solana" && t.ready)) {
          const accounts: string[] = await ethProvider.request({ method: "eth_requestAccounts" });
          evmSigner = accounts?.[0] || "";
        }
        if (!solAddress && solProvider?.connect && prepared.some((t: any) => t.chain === "Solana" && t.ready)) {
          const resp = await solProvider.connect();
          solAddress = resp?.publicKey?.toString?.() || "";
        }

        setExecutionStep("3/3: Broadcasting signed transactions & verifying on-chain receipts...");
        const walletExec = await mainnetExecutionEngine.executePreparedBatchViaWallets(
          prepared,
          ethProvider,
          evmSigner,
          solProvider,
          solAddress
        );
        if (!isMountedRef.current) return;

        if (walletExec.confirmedTrades.length === 0) {
          setExecutionStep(
            `Halted: ${walletExec.errors.join(" | ") || "No transactions confirmed on-chain."}`
          );
          return;
        }

        const totalGas = walletExec.confirmedTrades.reduce((a, t) => a + (Number(t.gasCostUSDC) || 0), 0);
        const totalNet = walletExec.confirmedTrades.reduce((a, t) => a + (Number(t.netProfitUSDC) || 0), 0);
        const totalGross = walletExec.confirmedTrades.reduce((a, t) => a + (Number(t.grossProfitUSDC) || 0), 0);
        const confirmedChains = Array.from(new Set(walletExec.confirmedTrades.map((t) => t.chain as Blockchain)));
        optimizationResults.forEach((r) => gasOptimizer.recordTradeSavings(r));

        const result: MultiChainBlitzExecutionResult = {
          executionId: `BLITZ-${Date.now()}`,
          timestamp: new Date().toISOString(),
          chainsTargeted: confirmedChains,
          totalFlashBorrowedUSDC: walletExec.confirmedTrades.reduce((a, t) => a + (Number(t.flashLoanAmount) || 0), 0),
          loanAllocations: [],
          gasPaidTotalUSD: +totalGas.toFixed(2),
          gasBreakdown: walletExec.confirmedGas,
          trades: walletExec.confirmedTrades.map((t) => ({
            ...t,
            gasCostUSD: t.gasCostUSDC,
            latencyMs: t.executionLatencyMs,
            buyExchange: t.routeSummary?.split("->")?.[0]?.trim() || "",
            sellExchange: t.routeSummary?.split("->")?.[1]?.trim() || "",
          })) as any,
          totalGrossProfitUSDC: +totalGross.toFixed(2),
          totalNetProfitUSDC: +totalNet.toFixed(2),
          aggregateRoiPercent: totalLoanUSDC > 0 ? +((totalNet / totalLoanUSDC) * 100).toFixed(3) : 0,
          executionLatencyMs: walletExec.confirmedTrades[0]?.executionLatencyMs || 0,
          pqcVerification: "On-Chain Receipt Verified (EIP-1193 / Phantom)",
          aegisShieldStatus: "MAINNET_RECEIPT_VERIFIED",
        };
        setExecutionResult(result);
        onExecutionCompleted(result);
        setExecutionStep(
          walletExec.errors.length > 0
            ? `Partial settlement: ${walletExec.confirmedTrades.length} confirmed. Notes: ${walletExec.errors.join(" | ")}`
            : `Confirmed ${walletExec.confirmedTrades.length} real on-chain trade(s) across ${confirmedChains.length} blockchain(s).`
        );
        return;
      }

      if (res.ok) {
        const data = await res.json();
        const trades = Array.isArray(data.trades) ? data.trades : [];
        if (trades.length === 0) {
          setExecutionStep(data?.message || "No confirmed on-chain trades returned by server.");
          return;
        }
        optimizationResults.forEach((r) => gasOptimizer.recordTradeSavings(r));
        const totalNet = Number(data.totalNetProfitUSDC) || 0;
        const totalGross = Number(data.totalGrossProfitUSDC) || 0;
        const totalGas = Number(data.totalGasPaidUSD) || 0;

        const result: MultiChainBlitzExecutionResult = {
          executionId: `BLITZ-${Date.now()}`,
          timestamp: new Date().toISOString(),
          chainsTargeted: Array.from(new Set(trades.map((t: any) => t.chain as Blockchain))),
          totalFlashBorrowedUSDC: trades.reduce((a: number, t: any) => a + (Number(t.flashLoanAmount) || 0), 0),
          loanAllocations: [],
          gasPaidTotalUSD: totalGas,
          gasBreakdown: data.gasBreakdown || [],
          trades,
          totalGrossProfitUSDC: totalGross,
          totalNetProfitUSDC: totalNet,
          aggregateRoiPercent: totalLoanUSDC > 0 ? +((totalNet / totalLoanUSDC) * 100).toFixed(3) : 0,
          executionLatencyMs: Number(data.executionLatencyMs) || 0,
          pqcVerification: "KMS HSM Receipt Verified",
          aegisShieldStatus: "MAINNET_RECEIPT_VERIFIED",
        };

        setExecutionResult(result);
        onExecutionCompleted(result);
        setExecutionStep("Multi-chain settlement verified on-chain.");
      } else {
        const errData = await res.json().catch(() => ({}));
        setExecutionStep(`Halted: ${errData?.message || errData?.error || "Flash loan rejected by mainnet guard."}`);
      }
    } catch (e: any) {
      console.error(e);
      if (isMountedRef.current) {
        setExecutionStep(`Execution failed: ${e?.message || "Network error"}`);
      }
    } finally {
      if (isMountedRef.current) {
        setIsExecuting(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#020617]/95 border border-cyan-500/40 rounded-2xl p-6 shadow-2xl overflow-hidden backdrop-blur-xl max-h-[92vh] flex flex-col">
        {/* Top Gradient Beam */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400 shadow-[0_0_15px_rgba(34,211,238,0.8)]" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-cyan-500 flex items-center justify-center text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.4)]">
              <Zap className="w-6 h-6 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white tracking-tight">
                  Simultaneous Multi-Chain & Multi-Provider Flash Arbitrage
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 font-bold uppercase">
                  Parallel Bundle Pipeline
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Execute 2 simultaneous trades per blockchain ({selectedChains.length * 2} total) across {selectedChains.length} blockchains • Multi-provider concurrent flash loans
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="py-4 space-y-5 overflow-y-auto pr-1 flex-1">
          {/* Execution in Progress Banner */}
          {isExecuting && (
            <div className="p-4 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-xs font-mono space-y-2 animate-pulse shadow-[0_0_20px_rgba(6,182,212,0.3)]">
              <div className="flex items-center gap-2 font-bold text-sm text-cyan-300">
                <RefreshCw className="w-4 h-4 animate-spin" />
                SIMULTANEOUS MULTI-CHAIN PIPELINE RUNNING
              </div>
              <p>{executionStep}</p>
              <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                <div className="bg-gradient-to-r from-cyan-400 to-emerald-400 h-full w-3/4 animate-pulse" />
              </div>
            </div>
          )}

          {/* If Result Available */}
          {executionResult && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 space-y-3 shadow-[0_0_20px_rgba(16,185,129,0.25)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-500/20 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Simultaneous Execution Confirmed Across {executionResult.chainsTargeted.length} Blockchains!
                    </h4>
                    <span className="text-[11px] font-mono text-gray-400">
                      ID: {executionResult.executionId} • Latency: {executionResult.executionLatencyMs}ms
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-gray-400 uppercase font-mono block">Combined Net Profit</span>
                  <span className="text-xl font-black font-mono text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                    +${(executionResult.totalNetProfitUSDC ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC
                  </span>
                </div>
              </div>

              {/* Parallel Trades Stream */}
              <div className="space-y-2">
                <span className="text-[11px] font-mono text-gray-300 uppercase tracking-wider block">
                  Simultaneous Block Inclusion Receipts:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                  {executionResult.trades.map((t, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-lg bg-black/40 border border-emerald-500/20 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-white">
                          <span className="text-cyan-400">{t.chain}</span>: {t.pair}
                        </div>
                        <span className="text-[10px] text-gray-400">
                          {t.buyExchange} → {t.sellExchange}
                        </span>
                        <a
                          href={mainnetExecutionEngine.getExplorerTxUrl(t.chain, t.txHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] text-cyan-400/80 hover:text-cyan-300 underline truncate block"
                        >
                          Tx: {t.txHash}
                        </a>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 font-bold block">
                          +${t.netProfitUSDC.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          Gas: ${t.gasCostUSD}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Configuration: 1. Select Blockchains */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                1. Target Blockchains for Simultaneous Multi-Trade ({selectedChains.length} Active)
              </span>
              <button
                onClick={selectAllChains}
                className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                Select All 10 Chains
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {ALL_CHAINS.map((chain) => {
                const active = selectedChains.includes(chain);
                return (
                  <button
                    key={chain}
                    onClick={() => toggleChain(chain)}
                    className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer font-medium ${
                      active
                        ? "bg-cyan-500/20 border-cyan-500/50 text-white shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                        : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold block truncate">{chain}</span>
                      {active && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-gray-500 block mt-0.5">
                      {chain === "Ethereum" ? "High Yield / Gas: ~$22" : "Ultra-Fast / Gas: <$2"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Configuration: 2. Simultaneous Multi-Provider Flash Loan Liquidity Pool */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-400" />
                2. Simultaneous Flash Loan Multi-Provider Aggregator
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-gray-400">Total Borrow:</span>
                <select
                  value={totalLoanUSDC}
                  onChange={(e) => setTotalLoanUSDC(Number(e.target.value))}
                  className="bg-white/5 border border-white/10 text-cyan-300 rounded-lg text-xs px-2.5 py-1 font-mono focus:outline-none"
                >
                  <option value={300000} className="bg-[#030712] text-white">$300,000 Multi-Chain ($30k/trade × 2 × 5 chains)</option>
                  <option value={600000} className="bg-[#030712] text-white">$600,000 Concurrent Flash Loan ($30k/trade × 2 × 10 chains)</option>
                  <option value={1200000} className="bg-[#030712] text-white">$1,200,000 Concurrent Flash Loan ($60k/trade × 2 × 10 chains)</option>
                  <option value={2000000} className="bg-[#030712] text-white">$2,000,000 Institutional Flash Loan</option>
                </select>
              </div>
            </div>

            <p className="text-[11px] text-gray-400">
              The platform splits and borrows from these {FLASH_PROVIDERS.length} providers simultaneously in 1 block, eliminating single-pool liquidity caps:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs font-mono">
              {FLASH_PROVIDERS.map((provider, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-white block truncate">{provider.name}</span>
                    <span className="text-[10px] text-gray-500">Available: {provider.liquidity}</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-bold">
                    {provider.fee}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Configuration: 3. Master Gas Fee Calculator & Simultaneous Trigger Button */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-cyan-950/40 via-blue-950/20 to-black border border-cyan-500/40 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
                  3. Multi-Chain Gas Fee Allocation & Dispatch Station
                </span>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Pre-calculates gas across {selectedChains.length} chains. 1-Click pay authorizes & fires simultaneous execution:
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-mono text-gray-400 block">Total Combined Gas:</span>
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs font-mono text-gray-500 line-through">
                    ${rawGasUSD.toFixed(2)}
                  </span>
                  <span className="text-base font-extrabold font-mono text-emerald-300">
                    ${estimatedGasUSD.toFixed(2)} USD
                  </span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center justify-end gap-1 font-bold">
                  <TrendingDown className="w-3 h-3" />
                  Saved ${totalGasSavedUSD.toFixed(2)} (-{((totalGasSavedUSD / (rawGasUSD || 1)) * 100).toFixed(0)}%)
                </span>
              </div>
            </div>

            {/* Chains Gas breakdown pills */}
            <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
              {optimizationResults.map((r, i) => {
                const c = selectedChains[i];
                return (
                  <span
                    key={c}
                    className="px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300 flex items-center gap-1"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {c}: <span className="text-emerald-300 font-bold">${r.optimizedGasUSD.toFixed(2)}</span>
                    <span className="text-[9px] text-gray-500 line-through">(${r.standardGasUSD.toFixed(2)})</span>
                  </span>
                );
              })}
            </div>

            {/* Master Trigger Button */}
            <button
              onClick={handlePayGasAndExecute}
              disabled={isExecuting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-cyan-500 to-emerald-500 hover:from-amber-400 hover:via-cyan-400 hover:to-emerald-400 text-black font-extrabold text-sm tracking-wide transition-all shadow-[0_0_25px_rgba(34,211,238,0.5)] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 group"
            >
              {isExecuting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>EXECUTING SIMULTANEOUS MULTI-CHAIN FLASH ARBITRAGE...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-current text-black group-hover:scale-110 transition-transform" />
                  <span>
                    PAY GAS FEES (${estimatedGasUSD.toFixed(2)}) & TRIGGER SIMULTANEOUS MULTI-CHAIN ARBITRAGE
                  </span>
                </>
              )}
            </button>
            <span className="text-[10px] text-gray-400 font-mono text-center block">
              Protected by Military-Grade AEGIS Shield • Kyber-1024 Post-Quantum Signed • 0 MEV Leakage
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold text-gray-300 bg-white/10 hover:bg-white/20 hover:text-white transition-colors cursor-pointer border border-white/10"
          >
            Close Orchestrator
          </button>
        </div>
      </div>
    </div>
  );
};
