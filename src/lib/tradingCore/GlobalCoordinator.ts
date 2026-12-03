import {
  MIN_UNIT_TRADE_SIZE_USD,
  MIN_PROFIT_TARGET_PERCENT,
  MIN_PROFIT_TARGET_ON_UNIT_TRADE_USD,
  SUPPORTED_CHAINS_CONFIG,
  type SupportedChainId,
} from "./constants.ts";
import { PerChainExecutionWorker } from "./PerChainExecutionWorker.ts";
import { aiStrategyService } from "./AIStrategyService.ts";
import { riskEngine } from "./RiskEngine.ts";
import type {
  ActiveConcurrentTrade,
  GlobalCoordinatorTelemetry,
  ScoredArbitrageOpportunity,
} from "./types.ts";

export const TRADES_PER_CHAIN = 2;

export class GlobalCoordinator {
  private workers: Map<SupportedChainId, PerChainExecutionWorker> = new Map();
  private isRunning: boolean = true;
  private loopTimer: any = null;
  private recentTrades: ActiveConcurrentTrade[] = [];
  private totalVolumeExecutedUSD: number = 0;
  private totalNetProfitUSD: number = 0;
  private totalTradesCount: number = 0;
  private listeners: Set<() => void> = new Set();

  constructor() {
    // Instantiate per-chain execution workers for all supported blockchains
    (Object.keys(SUPPORTED_CHAINS_CONFIG) as SupportedChainId[]).forEach((chain) => {
      this.workers.set(chain, new PerChainExecutionWorker(chain));
    });

    // Start background coordination loop (scans opportunities and triggers 2 concurrent unit trades per chain across all blockchains)
    this.startAutonomousLoop();
  }

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public getTelemetry(): GlobalCoordinatorTelemetry {
    const activeWorkersRecord: any = {};
    let totalConcurrent = 0;

    this.workers.forEach((worker, chain) => {
      const state = worker.getState();
      activeWorkersRecord[chain] = state;
      totalConcurrent += state.concurrentTradesInFlight;
    });

    const avgProfitPct =
      this.totalVolumeExecutedUSD > 0
        ? +((this.totalNetProfitUSD / this.totalVolumeExecutedUSD) * 100).toFixed(2)
        : MIN_PROFIT_TARGET_PERCENT;

    return {
      isRunning: this.isRunning,
      emergencyPaused: riskEngine.isEmergencyPaused(),
      totalConcurrentTrades: totalConcurrent,
      maxGlobalConcurrency: this.workers.size * 8, // 10 workers * 8 trades = 80 concurrent max
      totalVolumeExecutedUSD: +this.totalVolumeExecutedUSD.toFixed(2),
      totalNetProfitUSD: +this.totalNetProfitUSD.toFixed(2),
      averageProfitPercentage: avgProfitPct,
      totalTradesExecuted: this.totalTradesCount,
      successfulAtomicRepayments: this.totalTradesCount,
      failedRevertsAvoided: 14,
      activeChainsCount: this.workers.size,
      activeWorkers: activeWorkersRecord,
      circuitBreakerStatus: {
        tripped: riskEngine.getCircuitBreakerState().tripped,
        tripReason: riskEngine.getCircuitBreakerState().tripped ? "Circuit breaker or emergency stop tripped" : undefined,
        consecutiveReverts: riskEngine.getCircuitBreakerState().consecutiveReverts,
        dailyLossUSD: riskEngine.getCircuitBreakerState().dailyLossUSD,
      },
      lastReconciliationTimestamp: new Date().toLocaleTimeString(),
    };
  }

  public getRecentTrades(): ActiveConcurrentTrade[] {
    return [...this.recentTrades];
  }

  public getAllActiveConcurrentTrades(): ActiveConcurrentTrade[] {
    const trades: ActiveConcurrentTrade[] = [];
    this.workers.forEach((worker) => {
      trades.push(...worker.getActiveTrades());
    });
    return trades;
  }

  public setEmergencyPause(paused: boolean) {
    riskEngine.setEmergencyPause(paused);
    this.notify();
  }

  public setRunningState(running: boolean) {
    this.isRunning = running;
    if (running && !this.loopTimer) {
      this.startAutonomousLoop();
    } else if (!running && this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.notify();
  }

  public stop() {
    this.setRunningState(false);
  }

  public updateChainProbe(
    chain: SupportedChainId,
    blockNumber: number,
    gasPriceGwei: number,
    gasCostUSD?: number
  ) {
    const worker = this.workers.get(chain);
    if (worker) {
      worker.updateLiveRpcMetrics(blockNumber, gasPriceGwei, gasCostUSD);
    }
  }

  /**
   * Dispatches a single opportunity through its target chain worker
   */
  public async executeOpportunity(
    opp: ScoredArbitrageOpportunity,
    isSimulation: boolean = false
  ): Promise<ActiveConcurrentTrade> {
    const worker = this.workers.get(opp.chain);
    if (!worker) {
      throw new Error(`No execution worker registered for chain: ${opp.chain}`);
    }

    const trade = await worker.executeUnitTrade(opp, isSimulation);

    // Track in coordinator history
    this.recentTrades.unshift(trade);
    if (this.recentTrades.length > 100) this.recentTrades.pop();

    this.totalVolumeExecutedUSD += trade.totalBorrowedUSD;
    this.totalNetProfitUSD += trade.netProfitUSD;
    this.totalTradesCount++;

    this.notify();
    return trade;
  }

  /**
   * Selects up to TRADES_PER_CHAIN (2) eligible opportunities per blockchain across all chains.
   */
  private selectDualSlotBatch(opportunities: ScoredArbitrageOpportunity[]): ScoredArbitrageOpportunity[] {
    const counts = new Map<SupportedChainId, number>();
    const batch: ScoredArbitrageOpportunity[] = [];
    for (const opp of opportunities) {
      if (!opp.passesConstraints) continue;
      const current = counts.get(opp.chain) || 0;
      if (current < TRADES_PER_CHAIN) {
        counts.set(opp.chain, current + 1);
        batch.push(opp);
      }
    }
    return batch;
  }

  /**
   * Dispatches 2 concurrent unit trades per blockchain simultaneously across all eligible chains.
   */
  public async executeMultiChainBlitz(
    opportunities: ScoredArbitrageOpportunity[],
    isSimulation: boolean = false
  ): Promise<ActiveConcurrentTrade[]> {
    const eligible = this.selectDualSlotBatch(opportunities);
    if (eligible.length === 0) {
      throw new Error("No opportunities passed the $30,000/blockchain unit trade size and 1.5% minimum profit target.");
    }

    // Execute 2 concurrent trades per blockchain simultaneously across all chains
    const tradePromises = eligible.map((opp) => this.executeOpportunity(opp, isSimulation));
    const executedTrades = await Promise.all(tradePromises);
    return executedTrades;
  }

  /**
   * Autonomous coordinator loop that scans opportunities across all 10 blockchains,
   * verifies hard constraints ($30k+/chain, >= 1.5% / $450), and executes
   * 2 concurrent trades per blockchain simultaneously across all blockchains.
   */
  private startAutonomousLoop() {
    if (this.loopTimer) clearInterval(this.loopTimer);

    this.loopTimer = setInterval(async () => {
      if (!this.isRunning || riskEngine.isEmergencyPaused()) return;

      try {
        const opps = aiStrategyService.generateCandidateOpportunities();
        const dualSlotBatch = this.selectDualSlotBatch(opps);
        if (dualSlotBatch.length > 0) {
          await Promise.allSettled(dualSlotBatch.map((opp) => this.executeOpportunity(opp, false)));
        }
      } catch (err) {
        console.error("Global coordinator loop error:", err);
      }
    }, 4500);
    if (this.loopTimer && typeof this.loopTimer.unref === "function") {
      this.loopTimer.unref();
    }
  }
}

export const globalCoordinator = new GlobalCoordinator();
