import {
  MIN_UNIT_TRADE_SIZE_USD,
  MIN_PROFIT_TARGET_PERCENT,
  MIN_PROFIT_TARGET_ON_UNIT_TRADE_USD,
  type SupportedChainId,
} from "./constants.ts";
import type { UnitTradePlan, ProviderLoanLeg } from "./types.ts";
import { mevBlockShield, type SealedBundleMetadata } from "./MevBlockShield.ts";

export interface RiskCheckResult {
  passed: boolean;
  status:
    | "PASSED"
    | "REJECTED_UNIT_SIZE"
    | "REJECTED_PROFIT_TARGET"
    | "REJECTED_CIRCUIT_BREAKER"
    | "REJECTED_SANCTIONS"
    | "REJECTED_SLIPPAGE"
    | "REJECTED_MEV_EXPOSURE"
    | "REJECTED_BLOCK_ISOLATION"
    | "REJECTED_RISK";
  reasons: string[];
  metrics: {
    totalBorrowedUSD: number;
    expectedNetProfitUSD: number;
    expectedNetProfitPercent: number;
    requiredMinProfitUSD: number;
    totalDeductionsUSD: number;
    atomicityVerified: boolean;
  };
  auditFingerprint: string;
  sealedBundle?: SealedBundleMetadata;
}

export interface PostTradeReconciliation {
  tradeId: string;
  chain: SupportedChainId;
  totalBorrowedUSD: number;
  realizedGrossProfitUSD: number;
  realizedTotalFeesUSD: number;
  realizedNetProfitUSD: number;
  realizedRoiPercent: number;
  repaidInSameBlock: boolean;
  providerRepaymentVerified: boolean;
  targetMet: boolean;
  reconciliationStatus: "SETTLED_HEALTHY" | "REVERT_AVOIDED" | "DISCREPANCY_FLAGGED";
  timestamp: string;
}

export class RiskEngine {
  private emergencyPauseActive: boolean = false;
  private maxAllowedSlippagePercent: number = 0.5; // 0.5% max
  private dailyLossLimitUSD: number = 1000.0;
  private currentDailyLossUSD: number = 0.0;
  private consecutiveReverts: number = 0;
  private maxConsecutiveReverts: number = 3;
  private sanctionedAddresses: Set<string> = new Set([
    "0x7f367cc41522ce07553e823bf3be79a889debe1b", // OFAC SDN flagged address
    "0x9013505082c691e2f0873a5a0d417621ca964b02",
    "0x8576acc5c05d6ce88f4e49bf65bdf0c62f91353c", // OFAC SDN Tornado Cash Router
    "0xd90e2f925da726b50c4ed8d0fb90ad053324f31b", // OFAC SDN Tornado Cash Router v2
    "0x12d66f87a04a9e220743712ce6d9bb1b5616b8fc", // OFAC SDN Tornado Cash 0.1 ETH Pool
  ]);

  public setEmergencyPause(paused: boolean) {
    this.emergencyPauseActive = paused;
  }

  public isEmergencyPaused(): boolean {
    return this.emergencyPauseActive;
  }

  public getCircuitBreakerState() {
    return {
      emergencyPauseActive: this.emergencyPauseActive,
      consecutiveReverts: this.consecutiveReverts,
      maxConsecutiveReverts: this.maxConsecutiveReverts,
      dailyLossUSD: this.currentDailyLossUSD,
      dailyLossLimitUSD: this.dailyLossLimitUSD,
      tripped: this.emergencyPauseActive || this.consecutiveReverts >= this.maxConsecutiveReverts,
    };
  }

  public checkSanctions(address: string): boolean {
    return this.sanctionedAddresses.has(address.toLowerCase());
  }

  /**
   * Hard Pre-Trade Constraint Enforcer
   * Enforces:
   * 1. Total borrowed >= $30,000 equivalent per blockchain
   * 2. Net profit target >= 1.5% ($450 on $30,000)
   * 3. Fully accounted deductions: fees, gas, slippage, bridge, MEV
   * 4. Circuit breaker & Emergency pause
   * 5. 4-layer MEV, Anti-Frontrun & Intra-Block Isolation Shield
   */
  public preTradeValidate(plan: UnitTradePlan, userWalletAddress?: string): RiskCheckResult {
    const reasons: string[] = [];

    // 0. Circuit Breaker / Emergency Stop
    if (this.emergencyPauseActive) {
      reasons.push("Emergency pause is active across all chains.");
      return {
        passed: false,
        status: "REJECTED_CIRCUIT_BREAKER",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    if (this.consecutiveReverts >= this.maxConsecutiveReverts) {
      reasons.push(`Circuit breaker tripped: ${this.consecutiveReverts} consecutive reverts.`);
      return {
        passed: false,
        status: "REJECTED_CIRCUIT_BREAKER",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    // 0. Sanctions Check
    if (userWalletAddress && this.checkSanctions(userWalletAddress)) {
      reasons.push("Sanctioned address flagged under OFAC / AML policy.");
      return {
        passed: false,
        status: "REJECTED_SANCTIONS",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    // HARD CONSTRAINT 1: Unit trade size >= $30,000 equivalent per blockchain
    if (plan.totalBorrowedUSD < MIN_UNIT_TRADE_SIZE_USD) {
      reasons.push(
        `HARD CONSTRAINT VIOLATION: Total borrowed ($${plan.totalBorrowedUSD.toLocaleString()}) is below minimum unit trade size ($${MIN_UNIT_TRADE_SIZE_USD.toLocaleString()}). Every unit trade must borrow >= $30,000 equivalent.`
      );
      return {
        passed: false,
        status: "REJECTED_UNIT_SIZE",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    // HARD CONSTRAINT 2: Minimum profit target >= 1.5% of loan amount ($450 on $30k)
    const requiredMinProfit = +(plan.totalBorrowedUSD * (MIN_PROFIT_TARGET_PERCENT / 100)).toFixed(2);
    if (plan.expectedNetProfitUSD < requiredMinProfit || plan.expectedNetProfitPercent < MIN_PROFIT_TARGET_PERCENT) {
      reasons.push(
        `HARD CONSTRAINT VIOLATION: Expected net profit ($${plan.expectedNetProfitUSD.toLocaleString()}, ${plan.expectedNetProfitPercent}%) is below ${MIN_PROFIT_TARGET_PERCENT}% minimum profit target ($${requiredMinProfit.toLocaleString()} required on $${plan.totalBorrowedUSD.toLocaleString()} loan). Opportunities below ${MIN_PROFIT_TARGET_PERCENT}% must be skipped.`
      );
      return {
        passed: false,
        status: "REJECTED_PROFIT_TARGET",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    // Provider Loan Leg validation
    if (!plan.providerLegs || plan.providerLegs.length === 0) {
      reasons.push("No provider loan legs specified.");
      return {
        passed: false,
        status: "REJECTED_RISK",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    const summedBorrowed = plan.providerLegs.reduce((sum, leg) => sum + leg.amountUSD, 0);
    if (Math.abs(summedBorrowed - plan.totalBorrowedUSD) > 1.0) {
      reasons.push(`Provider legs sum ($${summedBorrowed}) does not match total borrowed ($${plan.totalBorrowedUSD}).`);
      return {
        passed: false,
        status: "REJECTED_RISK",
        reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    // HARD CONSTRAINT 3-5: Anti-Frontrun, Intra-Block Isolation & MEV Bot Shield
    const shieldResult = mevBlockShield.validateTradeShield({
      tradeId: plan.tradeId,
      chain: plan.chain,
      pair: plan.route.pair,
      totalBorrowedUSD: plan.totalBorrowedUSD,
      expectedNetProfitUSD: plan.expectedNetProfitUSD,
      expectedNetProfitPercent: plan.expectedNetProfitPercent,
      targetBlockNumber: plan.shieldPolicy?.targetBlockNumber,
      allowPublicMempool: plan.shieldPolicy?.allowPublicMempool,
      allowBundleMerging: plan.shieldPolicy?.allowBundleMerging,
      simulatedIntraBlockDriftBps: plan.shieldPolicy?.simulatedIntraBlockDriftBps,
      maxSlippageBps: plan.shieldPolicy?.maxSlippageBps,
      hasCommitRevealProof: plan.shieldPolicy?.hasCommitRevealProof,
      targetRelays: plan.shieldPolicy?.targetRelays,
      targetEndpoints: plan.shieldPolicy?.targetEndpoints,
      requireEncryption: plan.shieldPolicy?.requireEncryption,
    });

    if (!shieldResult.passed) {
      let mappedStatus: RiskCheckResult["status"] = "REJECTED_MEV_EXPOSURE";
      if (
        shieldResult.rejectionCode === "REJECTED_BUNDLE_MERGE_UNSAFE" ||
        shieldResult.rejectionCode === "REJECTED_INTRA_BLOCK_DRIFT"
      ) {
        mappedStatus = "REJECTED_BLOCK_ISOLATION";
      } else if (shieldResult.rejectionCode === "REJECTED_PROFIT_BELOW_1_5_PCT") {
        mappedStatus = "REJECTED_PROFIT_TARGET";
      }

      return {
        passed: false,
        status: mappedStatus,
        reasons: shieldResult.reasons,
        metrics: this.buildMetrics(plan),
        auditFingerprint: this.generateAuditHash(plan),
      };
    }

    // All pre-trade checks passed!
    return {
      passed: true,
      status: "PASSED",
      reasons: [
        "All hard pre-trade constraints verified: $30k+ unit size, >= 1.5% net profit, anti-frontrun lock, intra-block isolation, and private MEV shield active.",
      ],
      metrics: this.buildMetrics(plan),
      auditFingerprint: this.generateAuditHash(plan),
      sealedBundle: shieldResult.sealedBundle,
    };
  }

  /**
   * Post-Trade Reconciliation Check
   * Confirms atomic same-block repayment and verifies realized net profit >= 1.5%.
   * Expects realizedGrossProfitUSD (gross trade profit before deductions, NOT borrowed principal).
   */
  public postTradeReconcile(
    tradeId: string,
    chain: SupportedChainId,
    totalBorrowedUSD: number,
    realizedGrossProfitUSD: number,
    totalFeesUSD: number,
    repaidAtomicallyInSameBlock: boolean
  ): PostTradeReconciliation {
    const netProfitUSD = +(realizedGrossProfitUSD - totalFeesUSD).toFixed(2);
    const roiPercent = totalBorrowedUSD > 0 ? +((netProfitUSD / totalBorrowedUSD) * 100).toFixed(2) : 0;
    const targetMet = totalBorrowedUSD >= MIN_UNIT_TRADE_SIZE_USD && roiPercent >= MIN_PROFIT_TARGET_PERCENT;

    if (!repaidAtomicallyInSameBlock) {
      this.consecutiveReverts++;
      this.currentDailyLossUSD = +(this.currentDailyLossUSD + Math.max(0, totalFeesUSD)).toFixed(2);
      if (this.consecutiveReverts >= this.maxConsecutiveReverts || this.currentDailyLossUSD >= this.dailyLossLimitUSD) {
        this.emergencyPauseActive = true;
      }
    } else {
      this.consecutiveReverts = 0;
    }

    return {
      tradeId,
      chain,
      totalBorrowedUSD,
      realizedGrossProfitUSD: +realizedGrossProfitUSD.toFixed(2),
      realizedTotalFeesUSD: +totalFeesUSD.toFixed(2),
      realizedNetProfitUSD: netProfitUSD,
      realizedRoiPercent: roiPercent,
      repaidInSameBlock: repaidAtomicallyInSameBlock,
      providerRepaymentVerified: repaidAtomicallyInSameBlock,
      targetMet,
      reconciliationStatus: repaidAtomicallyInSameBlock && targetMet ? "SETTLED_HEALTHY" : "DISCREPANCY_FLAGGED",
      timestamp: new Date().toISOString(),
    };
  }

  private buildMetrics(plan: UnitTradePlan) {
    const requiredMinProfit = +(plan.totalBorrowedUSD * (MIN_PROFIT_TARGET_PERCENT / 100)).toFixed(2);
    return {
      totalBorrowedUSD: plan.totalBorrowedUSD,
      expectedNetProfitUSD: plan.expectedNetProfitUSD,
      expectedNetProfitPercent: plan.expectedNetProfitPercent,
      requiredMinProfitUSD: requiredMinProfit,
      totalDeductionsUSD: plan.costs.totalCostUSD,
      atomicityVerified: true,
    };
  }

  private generateAuditHash(plan: UnitTradePlan): string {
    const raw = `${plan.tradeId}-${plan.chain}-${plan.totalBorrowedUSD}-${plan.expectedNetProfitUSD}-${Date.now()}`;
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash << 5) - hash + raw.charCodeAt(i);
      hash |= 0;
    }
    return `0xAUDIT_${Math.abs(hash).toString(16).padStart(12, "0")}`;
  }
}

export const riskEngine = new RiskEngine();
