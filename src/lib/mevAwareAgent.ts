import {
  ArbitrageOpportunity,
  DecisionRecord,
  MevAgentConfig,
} from "../types";
import {
  decisionEngine,
  DecisionEngine,
  DESIGNATED_BURNER_WALLET,
  DEFAULT_V5_ENGINE_CONFIG,
  MULTI_BUILDER_RELAYS,
} from "./DecisionEngine";

export { DESIGNATED_BURNER_WALLET, DecisionEngine, decisionEngine };
export const DEFAULT_MEV_AGENT_CONFIG = DEFAULT_V5_ENGINE_CONFIG;
export const PRIVATE_RELAYS_BY_CHAIN = MULTI_BUILDER_RELAYS;

/**
 * MevAwareArbitrageAgent [v5.0 · LIVE Proxy]
 * Proxies directly to the centralized DecisionEngine.
 */
export class MevAwareArbitrageAgent {
  public evaluateOpportunity(
    opportunity: ArbitrageOpportunity,
    quoteAgeMs = 120,
    shallowestPoolLiquidityUSD = 3500000,
    oraclePriceA?: number,
    oraclePriceB?: number
  ): DecisionRecord {
    return decisionEngine.evaluateOpportunity(
      opportunity,
      quoteAgeMs,
      shallowestPoolLiquidityUSD,
      oraclePriceA,
      oraclePriceB
    );
  }

  public getHistory(limit = 20): DecisionRecord[] {
    return decisionEngine.getHistory(limit);
  }

  public recordRevertOutcome(decisionId: string, gasLossUSD: number): void {
    decisionEngine.recordRevertOutcome(decisionId, gasLossUSD);
  }

  public resetCircuitBreaker(): void {
    decisionEngine.resetCircuitBreaker();
  }

  public getConfig(): MevAgentConfig {
    return decisionEngine.getConfig();
  }

  public updateConfig(updates: Partial<MevAgentConfig>): void {
    decisionEngine.updateConfig(updates);
  }

  public getFloorRejectionRate(): number {
    return decisionEngine.getFloorRejectionRate();
  }

  public getFloorUtilization(qReconciled: number, computedFloorUSD: number): number {
    return decisionEngine.getFloorUtilization(qReconciled, computedFloorUSD);
  }
}

// Global Singleton Instance (Compatibility proxy)
export const mevAwareAgent = new MevAwareArbitrageAgent();
export default mevAwareAgent;
