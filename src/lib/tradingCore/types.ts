import type { SupportedChainId } from "./constants.ts";

export interface ProviderLoanLeg {
  providerId: string;
  providerName: string;
  amountUSD: number;
  feePercent: number;
  feeUSD: number;
  repaymentAmountUSD: number;
  repaymentStatus: "PENDING" | "REPAID_ATOMICALLY";
}

export interface UnitTradePlan {
  tradeId: string;
  chain: SupportedChainId;
  targetChain?: SupportedChainId;
  totalBorrowedUSD: number; // Must be >= $30,000 per blockchain
  meetsUnitSizeRequirement: boolean;
  providerLegs: ProviderLoanLeg[];
  expectedGrossProfitUSD: number;
  costs: {
    totalFlashLoanFeeUSD: number;
    estimatedGasUSD: number;
    estimatedSlippageUSD: number;
    bridgeCostUSD: number;
    mevProtectionCostUSD: number;
    otherExecutionCostUSD: number;
    totalCostUSD: number;
  };
  expectedNetProfitUSD: number;
  expectedNetProfitPercent: number; // Must be >= 1.5%
  meetsProfitTargetRequirement: boolean;
  minProfitRequiredUSD: number; // e.g. $450 on $30,000
  route: {
    buyDex: string;
    sellDex: string;
    pair: string;
    tokens: string[];
    priceSpreadPct: number;
    calldataPayload?: string;
  };
  simulationVerified: boolean;
  shieldPolicy?: {
    allowPublicMempool?: boolean;
    allowBundleMerging?: boolean;
    simulatedIntraBlockDriftBps?: number;
    maxSlippageBps?: number;
    hasCommitRevealProof?: boolean;
    targetBlockNumber?: number;
    targetRelays?: string[];
    targetEndpoints?: string[];
    requireEncryption?: boolean;
  };
}

export interface OpportunityScorecard {
  opportunityId: string;
  profitabilityScore: number; // 0-100
  gasEfficiencyScore: number; // 0-100
  slippageScore: number; // 0-100
  liquidityDepthScore: number; // 0-100
  bridgeCostScore: number; // 0-100
  mevRiskScore: number; // 0-100 (100 = safest)
  protocolRiskScore: number; // 0-100
  latencyScore: number; // 0-100
  compositeScore: number; // weighted average
  filterStatus: "PASSED_HARD_FILTERS" | "SKIPPED_BELOW_UNIT_SIZE" | "SKIPPED_BELOW_PROFIT_TARGET" | "REJECTED_RISK";
  skipReason?: string;
  aiInsights?: string;
}

export interface ScoredArbitrageOpportunity {
  id: string;
  timestamp: string;
  strategy: "simple" | "triangular" | "cross-chain";
  chain: SupportedChainId;
  targetChain?: SupportedChainId;
  pair: string;
  tokens: string[];
  buyExchange: string;
  sellExchange: string;
  buyPrice: number;
  sellPrice: number;
  spreadPercent: number;
  candidateUnitSizeUSD: number; // Always >= $30,000
  estimatedNetProfitUSD: number; // Target >= $450 (1.5%)
  estimatedNetProfitPct: number;
  breakdown: {
    flashLoanFeesUSD: number;
    gasUSD: number;
    slippageUSD: number;
    bridgeUSD: number;
    mevProtectionUSD: number;
  };
  providers: ProviderLoanLeg[];
  scorecard: OpportunityScorecard;
  passesConstraints: boolean;
}

export interface ActiveConcurrentTrade {
  tradeId: string;
  chain: SupportedChainId;
  txHash: string;
  blockNumber: number;
  timestamp: string;
  status: "BORROWING" | "SWAPPING" | "REPAYING" | "CONFIRMED_ATOMIC" | "REVERT_AVOIDED";
  totalBorrowedUSD: number;
  netProfitUSD: number;
  roiPercent: number;
  gasCostUSD: number;
  executionLatencyMs: number;
  providers: ProviderLoanLeg[];
  mevProtectionRelay: string;
  pqcSignature: string;
  workerId: string;
  isSimulated: boolean;
  shieldTelemetry?: {
    commitHash: string;
    targetBlockDeadline: number;
    publicMempoolExposed: false;
    bundleMerged: false;
    intraBlockPlacement: "TOP_OF_BLOCK_EXCLUSIVE";
    intraBlockDriftGuardBps: number;
    zeroGasRevertProtection: true;
  };
}

export interface PerChainWorkerState {
  chain: SupportedChainId;
  status: "ACTIVE" | "IDLE" | "PAUSED" | "CONGESTED";
  concurrentTradesInFlight: number;
  maxConcurrency: number;
  lastBlockNumber: number;
  gasPriceGwei: number;
  gasCostUSD: number;
  totalTradesExecuted: number;
  totalVolumeUSD: number;
  totalNetProfitUSD: number;
  uptimePercent: number;
  activeRelay: string;
}

export interface GlobalCoordinatorTelemetry {
  isRunning: boolean;
  emergencyPaused: boolean;
  totalConcurrentTrades: number;
  maxGlobalConcurrency: number;
  totalVolumeExecutedUSD: number;
  totalNetProfitUSD: number;
  averageProfitPercentage: number;
  totalTradesExecuted: number;
  successfulAtomicRepayments: number;
  failedRevertsAvoided: number;
  activeChainsCount: number;
  activeWorkers: Record<SupportedChainId, PerChainWorkerState>;
  circuitBreakerStatus: {
    tripped: boolean;
    tripReason?: string;
    consecutiveReverts: number;
    dailyLossUSD: number;
  };
  lastReconciliationTimestamp: string;
}
