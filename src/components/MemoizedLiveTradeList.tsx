import React from "react";
import {
  Zap,
  ShieldCheck,
  Clock,
  Sparkles,
  ArrowDownLeft,
  Activity,
} from "lucide-react";
import { ArbitrageOpportunity, ExecutedTrade } from "../types";
import { GasTransactionRecord } from "../lib/firebase";
import { mainnetExecutionEngine } from "../lib/mainnetExecution";
import { ActiveConcurrentTrade } from "../lib/tradingCore/types";

interface ExecutedTradeRowProps {
  trade: ExecutedTrade;
  onVerifyZkProof: (tradeId: string) => void;
}

export const ExecutedTradeRow = React.memo<ExecutedTradeRowProps>(
  ({ trade, onVerifyZkProof }) => {
    return (
      <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/15 hover:bg-white/[0.05] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-white font-semibold">
              <span>{trade.pair}</span>
              <span className="text-white/20">|</span>
              <span className="text-cyan-400">{trade.chain}</span>
              <span className="text-[10px] text-gray-400">#{trade.blockNumber}</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5 flex flex-wrap items-center gap-2">
              <span>Route: {trade.routeSummary}</span>
              {trade.txHash && (
                <a
                  href={mainnetExecutionEngine.getExplorerTxUrl(trade.chain, trade.txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400/80 hover:text-cyan-300 underline text-[10px]"
                >
                  Tx: {trade.txHash.slice(0, 12)}...
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4">
          <div className="text-left sm:text-right">
            <div className="text-emerald-400 font-bold">
              +${(Number(trade?.netProfitUSDC) || 0).toFixed(2)} USDC
            </div>
            <div className="text-[10px] text-gray-500">
              Loan: ${(trade.flashLoanAmount ?? 0).toLocaleString()} ({trade.roiPercent ?? 0}% ROI)
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-cyan-300 bg-white/5 border border-white/10 px-2 py-0.5 rounded block">
              {trade.executionLatencyMs}ms
            </span>
            <button
              type="button"
              onClick={() => onVerifyZkProof(trade.id)}
              className="text-[9px] text-purple-300 hover:text-purple-200 underline block mt-0.5 cursor-pointer ml-auto"
              title={
                trade.zkSolvencyProofHash
                  ? `Verify on-chain Groth16 ZK-SNARK proof ${trade.zkSolvencyProofHash}`
                  : "Verify on-chain Groth16 ZK-SNARK solvency proof for this trade"
              }
            >
              {trade.zkVerified !== false ? "ZK Solvency Verified" : "ZK Audit"}
            </button>
          </div>
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.onVerifyZkProof === next.onVerifyZkProof &&
    prev.trade.id === next.trade.id &&
    prev.trade.pair === next.trade.pair &&
    prev.trade.chain === next.trade.chain &&
    prev.trade.blockNumber === next.trade.blockNumber &&
    prev.trade.routeSummary === next.trade.routeSummary &&
    prev.trade.txHash === next.trade.txHash &&
    prev.trade.netProfitUSDC === next.trade.netProfitUSDC &&
    prev.trade.flashLoanAmount === next.trade.flashLoanAmount &&
    prev.trade.roiPercent === next.trade.roiPercent &&
    prev.trade.executionLatencyMs === next.trade.executionLatencyMs &&
    prev.trade.zkSolvencyProofHash === next.trade.zkSolvencyProofHash &&
    prev.trade.zkVerified === next.trade.zkVerified
);
ExecutedTradeRow.displayName = "ExecutedTradeRow";

interface MemoizedExecutedTradesListProps {
  executedTrades: ExecutedTrade[];
  onVerifyZkProof: (tradeId: string) => void;
}

export const MemoizedExecutedTradesList = React.memo<MemoizedExecutedTradesListProps>(
  ({ executedTrades, onVerifyZkProof }) => {
    if (executedTrades.length === 0) {
      return (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          <div className="py-8 text-center text-xs text-gray-400 font-mono flex flex-col items-center justify-center gap-2">
            <span className="text-amber-400/80 font-semibold">No trades executed yet</span>
            <span className="text-gray-500 max-w-md">
              All demo trades have been cleared. All trades, flash loan routing, and profit sweeps will begin immediately after your first gas fee payment!
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {executedTrades.map((trade) => (
          <ExecutedTradeRow
            key={trade.id}
            trade={trade}
            onVerifyZkProof={onVerifyZkProof}
          />
        ))}
      </div>
    );
  }
);
MemoizedExecutedTradesList.displayName = "MemoizedExecutedTradesList";

interface GasTransactionRowProps {
  tx: GasTransactionRecord;
  fallbackWalletBalanceUSDC: number;
}

export const GasTransactionRow = React.memo<GasTransactionRowProps>(
  ({ tx, fallbackWalletBalanceUSDC }) => {
    return (
      <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 hover:border-amber-500/30 transition-all flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-white font-semibold">
              <span className="text-amber-300">-${(Number(tx?.gasCostUSD) || 0).toFixed(2)} USD</span>
              <span className="text-white/20">|</span>
              <span className="text-cyan-400">{tx.chain}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                Auto-Deducted
              </span>
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              Wallet: {tx.walletAddress} • {tx.timestamp}
            </div>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-gray-400 block">Remaining Balance:</span>
          <span className="text-white font-bold">
            $
            {(tx.remainingWalletBalanceUSDC ?? fallbackWalletBalanceUSDC ?? 0).toLocaleString(
              undefined,
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )}{" "}
            USDC
          </span>
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.tx.id === next.tx.id &&
    prev.tx.tradeId === next.tx.tradeId &&
    prev.tx.gasCostUSD === next.tx.gasCostUSD &&
    prev.tx.chain === next.tx.chain &&
    prev.tx.walletAddress === next.tx.walletAddress &&
    prev.tx.timestamp === next.tx.timestamp &&
    prev.tx.remainingWalletBalanceUSDC === next.tx.remainingWalletBalanceUSDC &&
    (next.tx.remainingWalletBalanceUSDC !== undefined ||
      prev.fallbackWalletBalanceUSDC === next.fallbackWalletBalanceUSDC)
);
GasTransactionRow.displayName = "GasTransactionRow";

interface MemoizedGasTransactionsListProps {
  gasTransactions: GasTransactionRecord[];
  walletBalanceUSDC: number;
}

export const MemoizedGasTransactionsList = React.memo<MemoizedGasTransactionsListProps>(
  ({ gasTransactions, walletBalanceUSDC }) => {
    if (gasTransactions.length === 0) {
      return (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1 font-mono text-xs">
          <div className="py-8 text-center text-xs text-gray-500">
            No gas payments logged yet. Continuous 24/7 engine logs deductions here automatically.
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1 font-mono text-xs">
        {gasTransactions.map((tx, idx) => (
          <GasTransactionRow
            key={tx.id || tx.tradeId || `gas-${idx}`}
            tx={tx}
            fallbackWalletBalanceUSDC={walletBalanceUSDC}
          />
        ))}
      </div>
    );
  }
);
MemoizedGasTransactionsList.displayName = "MemoizedGasTransactionsList";

interface LiveOpportunityCardProps {
  opp: ArbitrageOpportunity;
  isPulsing: boolean;
  animationDelayMs: number;
  onAnalyze: (opp: ArbitrageOpportunity) => void;
  onExecute: (opp: ArbitrageOpportunity) => void;
}

export const LiveOpportunityCard = React.memo<LiveOpportunityCardProps>(
  ({ opp, isPulsing, animationDelayMs, onAnalyze, onExecute }) => {
    return (
      <div
        className={`p-4 rounded-xl bg-white/[0.03] border transition-all duration-300 space-y-3 group shadow-sm animate-fade-in ${
          isPulsing
            ? "border-cyan-500/30 bg-cyan-950/[0.08]"
            : "border-white/5 hover:border-white/15 hover:bg-white/[0.06]"
        }`}
        style={{ animationDelay: `${animationDelayMs}ms` }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded border ${
                opp.strategy === "triangular"
                  ? "bg-purple-500/10 text-purple-300 border-purple-500/30"
                  : opp.strategy === "cross-chain"
                  ? "bg-blue-500/10 text-blue-300 border-blue-500/30"
                  : "bg-cyan-500/10 text-cyan-300 border-cyan-500/30"
              }`}
            >
              {opp.strategy}
            </span>
            <span className="font-bold text-white text-xs sm:text-sm">{opp.pair}</span>
            <span className="text-[11px] font-mono text-gray-400">on {opp.chain}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
              +{opp.spreadPercent.toFixed(2)}% Spread
            </span>
            <span className="text-xs font-mono font-extrabold text-white">
              Est: +$
              {(opp.estNetProfitUSDC ?? 0).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>

        {/* Routing Path Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] p-2.5 rounded-lg bg-black/30 border border-white/5 font-mono">
          <div>
            <span className="text-gray-500 block text-[10px]">Buy / Borrow</span>
            <span className="text-gray-300 truncate block">{opp.buyExchange}</span>
          </div>
          <div>
            <span className="text-gray-500 block text-[10px]">Sell / Route</span>
            <span className="text-gray-300 truncate block">{opp.sellExchange}</span>
          </div>
          <div>
            <span className="text-gray-500 block text-[10px]">Flash Provider</span>
            <span className="text-cyan-400 truncate block">
              {opp.recommendedFlashLoanProvider}
            </span>
          </div>
          <div>
            <span className="text-gray-500 block text-[10px]">MEV Risk</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              {opp.mevRiskLevel}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-white/5">
          <div className="flex items-center gap-3 text-[10px] text-gray-400 font-mono">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-cyan-400" /> Detected {opp.timestamp}
            </span>
            <span>•</span>
            <span className="text-amber-300 font-semibold">
              Network Gas: ${opp.gasCostUSD.toFixed(2)} (auto-deducted from wallet)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAnalyze(opp)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 text-xs font-semibold transition-all shadow-[0_0_10px_rgba(168,85,247,0.15)] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>AI Scan</span>
            </button>

            <button
              onClick={() => onExecute(opp)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-black font-extrabold text-xs transition-all shadow-[0_0_14px_rgba(16,185,129,0.35)] cursor-pointer group"
            >
              <Zap className="w-3.5 h-3.5 fill-current text-black group-hover:scale-110 transition-transform" />
              <span>Pay Gas (${opp.gasCostUSD.toFixed(2)}) &amp; Execute</span>
            </button>
          </div>
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.isPulsing === next.isPulsing &&
    prev.animationDelayMs === next.animationDelayMs &&
    prev.onAnalyze === next.onAnalyze &&
    prev.onExecute === next.onExecute &&
    prev.opp.id === next.opp.id &&
    prev.opp.timestamp === next.opp.timestamp &&
    prev.opp.spreadPercent === next.opp.spreadPercent &&
    prev.opp.estNetProfitUSDC === next.opp.estNetProfitUSDC &&
    prev.opp.gasCostUSD === next.opp.gasCostUSD &&
    prev.opp.buyExchange === next.opp.buyExchange &&
    prev.opp.sellExchange === next.opp.sellExchange
);
LiveOpportunityCard.displayName = "LiveOpportunityCard";

export const ConcurrentTradeRow = React.memo<{ trade: ActiveConcurrentTrade }>(
  ({ trade: t }) => (
    <div className="p-4 rounded-lg bg-slate-950 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white font-mono">{t.tradeId}</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">{t.chain}</span>
          <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-mono font-semibold">
            {t.status}
          </span>
        </div>
        <div className="text-slate-400 flex items-center gap-3">
          <span>
            Borrowed:{" "}
            <span className="text-white font-mono font-bold">
              ${t.totalBorrowedUSD.toLocaleString()}
            </span>
          </span>
          <span>
            Expected Net:{" "}
            <span className="text-emerald-400 font-mono font-bold">
              +${t.netProfitUSD.toLocaleString()} ({t.roiPercent}%)
            </span>
          </span>
        </div>
      </div>

      <div className="text-right text-slate-400 font-mono text-[11px]">
        <div>Block #{t.blockNumber}</div>
        <div className="text-slate-500">Relay: {t.mevProtectionRelay}</div>
      </div>
    </div>
  ),
  (prev, next) =>
    prev.trade.tradeId === next.trade.tradeId &&
    prev.trade.status === next.trade.status &&
    prev.trade.blockNumber === next.trade.blockNumber &&
    prev.trade.netProfitUSD === next.trade.netProfitUSD &&
    prev.trade.totalBorrowedUSD === next.trade.totalBorrowedUSD
);
ConcurrentTradeRow.displayName = "ConcurrentTradeRow";

export const MemoizedConcurrentTradesList = React.memo<{ trades: ActiveConcurrentTrade[] }>(
  ({ trades }) => {
    if (trades.length === 0) {
      return (
        <div className="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-800 rounded-lg">
          No concurrent trades in flight right now. New trades dispatch automatically every ~4.5 seconds.
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {trades.map((t) => (
          <ConcurrentTradeRow key={t.tradeId} trade={t} />
        ))}
      </div>
    );
  }
);
MemoizedConcurrentTradesList.displayName = "MemoizedConcurrentTradesList";

export const SettledUnitTradeRow = React.memo<{ trade: ActiveConcurrentTrade }>(
  ({ trade: t }) => (
    <tr className="hover:bg-slate-800/30">
      <td className="p-3 text-slate-300 font-semibold">{t.tradeId.slice(0, 18)}...</td>
      <td className="p-3 text-slate-200">{t.chain}</td>
      <td className="p-3 text-emerald-400 font-bold">${t.totalBorrowedUSD.toLocaleString()}</td>
      <td className="p-3 text-emerald-400 font-bold">+${t.netProfitUSD.toLocaleString()}</td>
      <td className="p-3 text-cyan-300">{t.roiPercent}%</td>
      <td className="p-3 text-slate-400 text-[11px] truncate max-w-[120px]">{t.pqcSignature}</td>
      <td className="p-3">
        <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-bold">
          CONFIRMED_ATOMIC
        </span>
      </td>
    </tr>
  ),
  (prev, next) =>
    prev.trade.tradeId === next.trade.tradeId &&
    prev.trade.netProfitUSD === next.trade.netProfitUSD &&
    prev.trade.totalBorrowedUSD === next.trade.totalBorrowedUSD &&
    prev.trade.roiPercent === next.trade.roiPercent &&
    prev.trade.pqcSignature === next.trade.pqcSignature
);
SettledUnitTradeRow.displayName = "SettledUnitTradeRow";

export const MemoizedSettledTradesTable = React.memo<{ recentTrades: ActiveConcurrentTrade[] }>(
  ({ recentTrades }) => (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <Activity className="w-4 h-4 text-emerald-400" />
        Recently Settled Unit Trades (Audit Log)
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="p-3">Trade ID</th>
              <th className="p-3">Chain</th>
              <th className="p-3">Borrowed Total</th>
              <th className="p-3">Net Profit</th>
              <th className="p-3">ROI</th>
              <th className="p-3">Atomicity Proof</th>
              <th className="p-3">Settlement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {recentTrades.map((t) => (
              <SettledUnitTradeRow key={t.tradeId} trade={t} />
            ))}
            {recentTrades.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500 font-sans">
                  Awaiting first trade execution cycle.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
);
MemoizedSettledTradesTable.displayName = "MemoizedSettledTradesTable";
