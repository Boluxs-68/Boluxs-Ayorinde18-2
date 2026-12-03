export type StrategyType = "simple" | "triangular" | "cross-chain";

export type Blockchain =
  | "Ethereum"
  | "Arbitrum One"
  | "Optimism"
  | "Polygon PoS"
  | "Solana"
  | "Base"
  | "Avalanche C-Chain"
  | "BNB Smart Chain"
  | "zkSync Era"
  | "Linea";

export interface TokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
}

export interface ArbitrageOpportunity {
  id: string;
  timestamp: string;
  strategy: StrategyType;
  chain: Blockchain;
  targetChain?: Blockchain; // for cross-chain
  pair: string;
  tokens: string[]; // e.g., ["USDC", "ETH", "USDC"] for triangular
  buyExchange: string;
  sellExchange: string;
  intermediateExchange?: string;
  buyPrice: number;
  sellPrice: number;
  spreadPercent: number;
  estNetProfitUSDC: number;
  minLoanRequired: number;
  maxLoanCapacity: number;
  gasCostUSD: number;
  mevRiskLevel: "VERY_LOW" | "LOW" | "MEDIUM" | "HIGH";
  routeSteps: string[];
  recommendedFlashLoanProvider: "Aave v3" | "Balancer Flash" | "Uniswap Flash" | "MakerDAO DssFlash";
  roiPercent?: number;
  executionLatencyMs?: number;
}

export interface ExecutedTrade {
  id: string;
  txHash: string;
  blockNumber: number;
  timestamp: string;
  strategy: StrategyType;
  chain: Blockchain;
  pair: string;
  flashLoanAmount: number;
  flashLoanProvider: string;
  grossProfitUSDC: number;
  flashLoanFeeUSDC: number;
  gasCostUSDC: number;
  platformFeeUSDC: number;
  netProfitUSDC: number;
  roiPercent: number;
  executionLatencyMs: number;
  mevProtection: string;
  pqcSignature: string; // Post-quantum signature verification
  status: "CONFIRMED" | "SIMULATING" | "REVERT_AVOIDED";
  routeSummary: string;
  executionNode?: string;
  executedAt?: string;
  zkProofId?: string;
  zkSolvencyProofHash?: string;
  zkVerified?: boolean;
  zkVerifierContract?: string;
  zkMerkleRoot?: string;
}

export interface ExchangeFeed {
  name: string;
  type: "DEX" | "CEX";
  chain?: Blockchain;
  category?: "AMM" | "CLOB" | "AGGREGATOR" | "SPOT_CEX" | "DERIVATIVES_CEX";
  apiKeyEnvVar?: string;
  tier?: 1 | 2;
  latencyMs: number;
  status: "healthy" | "congested" | "offline";
  volume24hUSD: number;
  pairsCount: number;
}

export interface FlashLoanPool {
  name: string;
  chain: Blockchain;
  availableLiquidityUSDC: number;
  feePercent: number;
  status: "active" | "congested";
  utilizationPercent: number;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: "institutional" | "retail" | "admin";
  status: "approved" | "pending" | "suspended";
  walletAddress: string;
  externalWalletAddress?: string;
  externalWalletProvider?: string;
  externalWalletBalanceUSDC?: number;
  externalWalletCategory?: "extension" | "android" | "hardware" | "enclave";
  externalHardwareBrand?: string;
  allocatedCapital: number;
  totalProfitUSDC: number;
  gasBalanceUSD?: number;
  withdrawnProfitUSDC?: number;
  tradeCount: number;
  createdAt: string;
  riskTolerance: "conservative" | "moderate" | "aggressive";
  lastActive?: string;
  phoneNumber?: string;
  authProvider?: "password" | "google" | "phone" | "fleet";
  firebaseUid?: string;
  photoURL?: string;
}

export interface ExternalWalletInfo {
  address: string;
  provider: string;
  chain: Blockchain;
  balanceUSDC: number;
  nativeBalance: number;
  nativeToken: string;
  connected: boolean;
  createdAt?: string;
  isEnclaveGenerated?: boolean;
  mnemonicPhrase?: string;
  privateKeyPreview?: string;
  walletCategory?: "extension" | "android" | "hardware" | "enclave";
  hardwareDetails?: {
    walletBrand: string;
    productName: string;
    derivationPath: string;
    connectionProtocol: string;
    secureElementGrade: string;
    serialNumber?: string;
  };
  androidAppName?: string;
  chainId?: number;
  lastSyncTimestamp?: string;
}

export type WithdrawableProfitAsset = "USDT" | "USDC" | "BTC" | "BNB";

export interface WithdrawalRecord {
  id: string;
  userId: string;
  userEmail: string;
  recipientAddress: string;
  chain: Blockchain;
  amountUSDC: number;
  feeUSD: number;
  netReceivedUSDC: number;
  asset?: WithdrawableProfitAsset;
  assetPriceUSD?: number;
  grossAssetAmount?: number;
  netReceivedAssetAmount?: number;
  txHash: string;
  timestamp: string;
  status: "CONFIRMED" | "PROCESSING";
  pqcSignature: string;
}

export interface BotConfiguration {
  isRunning: boolean;
  strategySimple: boolean;
  strategyTriangular: boolean;
  strategyCrossChain: boolean;
  minLoanAmount: number;
  maxLoanAmount: number;
  minProfitPercent: number;
  maxSlippagePercent: number;
  executionFrequency: "conservative" | "standard" | "ultra-hft"; // 60/hr, 360/hr, 1200/hr
  selectedChains: Blockchain[];
  autoCompound: boolean;
  autoCompoundGasPercent: number; // % of net profits routed to replenish Hot Gas Reserve (default 15%)
  mevProtectionTier: "standard" | "max_private_relay" | "threshold_encrypted";
  quantumRoutingEnabled: boolean;
  preferredFlashLoanProvider: string;
}

export interface QuantumTelemetry {
  active: boolean;
  mode: string;
  pqcStandard: string;
  metrics: {
    qaoaIterations: number;
    annealingTemperature: number;
    latticeDimension: number;
    entropyLevel: string;
    stateVectorQubits: number;
    simulatedSpeedupFactor: string;
    mempoolEncryptionStatus: string;
    currentBlockLatticeProof: string;
  };
}

export interface DecisionRecordConstraints {
  C1?: boolean;
  C2?: boolean;
  C3?: boolean;
  C4?: boolean;
  C5?: boolean;
  C6?: boolean;
  C7?: boolean;
  C8?: boolean;
  C9?: boolean;
  C10?: boolean;
  C11?: boolean;
  C12?: boolean;
  C13?: boolean;
  C14?: boolean;
  C1_atomicity?: boolean;
  C2_borrow_floor?: boolean;
  C3_profit_floor?: boolean;
  C4_gas_ceiling?: boolean;
  C5_slippage_ceiling?: boolean;
  C6_liquidity_depth_gate?: boolean;
  C7_route_validation?: boolean;
  C8_oracle_sanity?: boolean;
  C9_wallet_hygiene?: boolean;
  C10_notional_spread_gate?: boolean;
  C11_private_submission?: boolean;
  C12_circuit_breakers?: boolean;
  C13_ofa_sourcing?: boolean;
  C14_cross_chain_atomicity?: boolean;
  [key: string]: boolean | undefined;
}

export interface DecisionRecordFees {
  flash: number;
  swap: number;
  gas: number;
  slippage: number;
  builder_bid: number;
}

export interface SizingGridPoint {
  gridIndex: number;
  qPctOfPool: number;
  borrowNotionalUSD: number;
  grossProfitUSD: number;
  feesTotalUSD: number;
  netProfitUSD: number;
  isOptimal: boolean;
}

export interface DecisionRecord {
  decision_id: string;
  prompt_version: "5.0" | "4.0" | "3.0" | "2.0";
  timestamp_utc: string;
  chain: string;
  venues: string[];
  opportunity_source: "private" | "ofa" | "svr" | "mempool";
  opportunity_type:
    | "arbitrage"
    | "cross_exchange"
    | "cross_rollup"
    | "backrun"
    | "jit"
    | "sandwich"
    | "liquidation"
    | "launch_snipe";
  gross_spread_bps: number;
  dynamic_min_spread_bps: number;
  gross_profit_usd: number;
  fees: DecisionRecordFees;
  net_profit_usd: number;
  ml_score: number;
  ml_opportunity_score: number; // alias
  rl_bid_recommendation_usd: number;
  q_star: number;
  q_star_unconstrained: number; // alias
  min_borrow_usd_computed: number;
  q_reconciled: number;
  floor_reconciliation: "AT_Q_STAR" | "AT_FLOOR" | "ABORTED_BELOW_FLOOR" | "ABORTED";
  profit_at_floor_usd: number;
  kelly_fraction: number;
  kelly_fraction_applied: number; // alias
  var_95_usd: number;
  cvar_95_usd: number;
  mc_paths: number;
  competition_discount_pct: number;
  large_notional_discount_pct?: number;
  builders_targeted: string[];
  bundle_merged: boolean;
  merged_profit_share_pct?: number;
  header_verified: boolean;
  privacy_mode: "zk_bundle" | "tee" | "relay_standard" | "zk" | "relay";
  landing_rate_trailing: number;
  mpc_realized_pct: number; // Maximum-Profit Capture %
  p95_latency_ms: number;
  slot_lag_ms?: number;
  constraints_checked: DecisionRecordConstraints;
  action: "EXECUTE" | "ABORT";
  abort_reason: string | null;
  tx_hash: string | null;
  included: boolean | null;
  realized_net_profit_usd: number | null;
  quotes_age_ms: number;
  // Aliases for compatibility
  min_spread_bps_required?: number;
  builder_bid_usd?: number;
  relays_used?: string[];
  borrow_size_q_star?: number;
  sizing_grid_points?: number;
  floor_applied?: boolean;
  sizing_curve?: SizingGridPoint[];
  prime_directive_compliant?: boolean;
  confidence_score?: number;
  goldilocks_point_foc?: number;
  competitor_density?: string;
  burner_wallet?: string;
  floor_utilization_pct?: number;
  strategy_module?: StrategyModuleId;
  integrity_attestation_hash?: string;
  atomicity_class?: AtomicityClass;
  threat_scan?: ThreatScanResult;
  cycle_phantom?: boolean;
  strategy_legs?: number;
  safe_mode_state?: "safe" | "normal" | SafeModeState;
  max_unhedged_exposure_usd?: number;
  hedge_latency_ms?: number;
  hedge_fill_status?: string;
}

export interface BootChecklistState {
  configResolved: boolean;
  contractVerified: boolean;
  auditReportAttached: boolean;
  formalVerificationPassed: boolean;
  burnerWalletFunded: boolean;
  burnerKeyManaged: boolean;
  primaryKeyProtected: boolean;
  routersWhitelisted: boolean;
  rpcEndpointsHealthy: boolean;
  buildersAcceptingSims: boolean;
  relaysRespondingHeaderChallenge: boolean;
  ofaConnectivityConfirmed: boolean;
  merkleProofVerified: boolean;
  varCvarEngineOnline: boolean;
  killSwitchReachable: boolean;
  alertChannelConfirmed: boolean;
  stageGoLive: "STAGE_0_SHADOW" | "STAGE_1_FORK" | "STAGE_2_CAPPED_LIVE" | "STAGE_3_SCALED_LIVE";
  allPassed: boolean;
  lastBootCheck: string;
  readinessScore?: number;
  passedCount?: number;
  warningCount?: number;
  failedCount?: number;
  checks?: Array<{
    id: string;
    title: string;
    status: "PASSED" | "WARNING" | "FAILED" | string;
    description: string;
    details: string;
  }>;
}

export interface MevAgentConfig {
  absoluteMinBorrowUsd: number; // {{ABSOLUTE_MIN_BORROW_USD}} = 30000 ($30,000/blockchain; $300,000 across 10 chains)
  maxBorrowPerTradeUsd: number; // {{MAX_BORROW_PER_TRADE_USD}} = 5000000
  dailyGasBudgetUsd: number; // {{DAILY_GAS_BUDGET_USD}} = 2500
  kellyFraction: number; // {{KELLY_FRACTION}} = 0.25
  maxRiskPerTradePct: number; // {{MAX_RISK_PER_TRADE_PCT}} = 2%
  minNetProfitUsd: number; // {{MIN_NET_PROFIT_USD}} = 450 (1.5% on $30,000)
  minNetProfitBps: number; // {{MIN_NET_PROFIT_BPS}} = 150 (1.50%)
  safetyBps: number; // {{SAFETY_BPS}} = 20
  maxSlippageBps: number; // {{MAX_SLIPPAGE_BPS}} = 50
  maxGasPctOfProfit: number; // {{MAX_GAS_PCT_OF_PROFIT}} = 90%
  dailyLossLimitUsd: number; // {{DAILY_LOSS_LIMIT_USD}} = 100
  dailyLossLimit?: number; // alias
  maxConsecutiveReverts: number; // {{MAX_CONSECUTIVE_REVERTS}} = 3
  consecutiveFailuresLimit?: number; // alias
  cooldownMinutes: number; // {{COOLDOWN_MINUTES}} = 10
  gasSpikeMultiplier: number; // {{GAS_SPIKE_MULTIPLIER}} = 2.0
  maxReorgLossPerDayUsd: number; // {{MAX_REORG_LOSS_PER_DAY_USD}} = 50
  reorgConfirmationBlocks: number; // {{REORG_CONFIRMATION_BLOCKS}} = 2
  maxP95LatencyMs: number; // {{MAX_P95_LATENCY_MS}} = 250
  maxQuoteAgeMs: number; // {{MAX_QUOTE_AGE_MS}} = 500
  minLandingRatePct: number; // {{MIN_LANDING_RATE_PCT}} = 2%
  maxBorrowPctOfPoolLiq: number; // 5.0%
  oracleDivergenceBps: number; // 20 bps
  gasBudget: number; // 250
  maxGasUsd: number; // 65
  maxProfitShareForGas: number; // 0.90
  qMinPct: number;
  qMaxPct: number;
  floorSafetyMarginPct: number;
  safetySpreadBps: number;
  publicOpportunityTtlMs: number;
  competitionDiscount: number;
  largeNotionalThresholdUsd: number;
  largeNotionalVisibilityDiscount: number;
  builderMarginBps: number;
  maxBidPctOfProfit: number;
  onchainMinProfit: number;
  floorRejectRateAlert: number;
  capitalPhase: 1 | 2 | 3;
  shadowMode: boolean;
  headerVerificationRequired: boolean;
  privacyMode: "zk_bundle" | "tee" | "relay_standard" | "zk" | "relay";
  builders: string[];
  relays: string[];
  chains: string[];
  burnerWallet: string;
  killSwitchWebhook: string;
  alertChannel: string;
  stageGoLive: "STAGE_0_SHADOW" | "STAGE_1_FORK" | "STAGE_2_CAPPED_LIVE" | "STAGE_3_SCALED_LIVE";
  minBorrowUsd?: number;
}

export interface AIAnalysisResult {
  source: string;
  analysis: {
    verdict: "EXECUTE_OPTIMAL" | "EXECUTE_WITH_CAUTION" | "ABORT_HIGH_RISK";
    confidenceScore: number;
    netProfitEstimateUSDC: number;
    mevRiskScore: number;
    gasEstimateUSD: number;
    optimalRouteBreakdown: string[];
    quantumAdjustmentFactor: number;
    strategicInsight: string;
    decisionRecord?: DecisionRecord;
  };
}

export interface WalletBalance {
  symbol: string;
  name: string;
  chain: Blockchain;
  balance: number;
  usdValue: number;
  amount?: number;
  priceUSD?: number;
  change24h?: number;
}

export type ThreatCategory = "RAT" | "TROJAN" | "VIRUS" | "BUG_EXPLOIT" | "MEMORY_TAMPER" | "CORRUPTED_ORACLE";

export interface SecurityThreat {
  id: string;
  timestamp: string;
  type: ThreatCategory;
  name: string;
  severity: "CRITICAL" | "HIGH" | "ELEVATED";
  signature: string;
  quarantineCellId: string;
  quarantineStatus: "ISOLATED_IN_AIR_GAP" | "DE_WEAPONIZED" | "PURGED";
  isolationLatencyMs: number;
  impactOnApp: "0% - ZERO_DOWNTIME_CONTINUED";
  mitigationAction: string;
  details: string;
}

export interface MilitaryShieldStatus {
  defenseCondition: string; // "DEFCON 1 - MAXIMUM READINESS"
  shieldActive: boolean;
  airGapQuarantineActive: boolean;
  memoryEnclaveEncrypted: boolean;
  antiRatWatchdogActive: boolean;
  antiTrojanHookShieldActive: boolean;
  polymorphicVirusScannerActive: boolean;
  threatsNeutralizedCount: number;
  activeQuarantineCells: number;
  integrityScore: number; // 100%
  lastScannedAt: string;
}

export interface MultiProviderLoanAllocation {
  provider: string;
  chain: Blockchain;
  amountUSDC: number;
  feePercent: number;
  poolLiquidity: number;
  status: "APPROVED" | "BORROWED" | "REPAID_WITH_PROFIT";
}

export interface ChainGasAllocation {
  chain: Blockchain;
  gasToken: string;
  gasAmount: number;
  gasUSD: number;
  status: "PAID_AND_CONFIRMED" | "DISPATCHED";
  txHash: string;
}

export interface SimultaneousMultiChainTrade {
  id: string;
  chain: Blockchain;
  pair: string;
  buyExchange: string;
  sellExchange: string;
  spreadPercent: number;
  flashLoanProvider: string;
  flashLoanAmount: number;
  grossProfitUSDC: number;
  gasCostUSD: number;
  netProfitUSDC: number;
  status: "SYNCHRONIZING" | "CONFIRMED" | "REVERT_AVOIDED";
  blockNumber: number;
  txHash: string;
  latencyMs: number;
}

export interface MultiChainBlitzExecutionResult {
  executionId: string;
  timestamp: string;
  chainsTargeted: Blockchain[];
  totalFlashBorrowedUSDC: number;
  loanAllocations: MultiProviderLoanAllocation[];
  gasPaidTotalUSD: number;
  gasBreakdown: ChainGasAllocation[];
  trades: SimultaneousMultiChainTrade[];
  totalGrossProfitUSDC: number;
  totalNetProfitUSDC: number;
  aggregateRoiPercent: number;
  executionLatencyMs: number;
  pqcVerification: string;
  aegisShieldStatus: string;
}

export interface MaskedEnvVar {
  configured: boolean;
  preview: string;
}

export interface MainnetEnvSummary {
  geminiApiKey: MaskedEnvVar;
  appUrl: MaskedEnvVar;
  rpcEthereum: MaskedEnvVar;
  rpcArbitrum: MaskedEnvVar;
  rpcOptimism: MaskedEnvVar;
  rpcPolygon: MaskedEnvVar;
  rpcBase: MaskedEnvVar;
  rpcAvalanche: MaskedEnvVar;
  rpcSolana: MaskedEnvVar;
  rpcBnb?: MaskedEnvVar;
  rpcZkSync?: MaskedEnvVar;
  rpcLinea?: MaskedEnvVar;
  wssEthereum?: MaskedEnvVar;
  wssArbitrum?: MaskedEnvVar;
  wssOptimism?: MaskedEnvVar;
  wssPolygon?: MaskedEnvVar;
  wssBase?: MaskedEnvVar;
  wssAvalanche?: MaskedEnvVar;
  wssSolana?: MaskedEnvVar;
  wssBnb?: MaskedEnvVar;
  wssZkSync?: MaskedEnvVar;
  wssLinea?: MaskedEnvVar;
  binanceWssUrl?: MaskedEnvVar;
  alchemyApiKey?: MaskedEnvVar;
  infuraApiKey?: MaskedEnvVar;
  heliusApiKey?: MaskedEnvVar;
  quicknodeRpcUrl?: MaskedEnvVar;
  drpcApiKey?: MaskedEnvVar;
  chainstackApiKey?: MaskedEnvVar;
  oneInchApiKey?: MaskedEnvVar;
  zeroxApiKey?: MaskedEnvVar;
  paraswapApiKey?: MaskedEnvVar;
  kyberswapClientId?: MaskedEnvVar;
  cowProtocolApiKey?: MaskedEnvVar;
  jupiterApiKey?: MaskedEnvVar;
  jupiterQuoteApiUrl?: MaskedEnvVar;
  dodoApiKey?: MaskedEnvVar;
  openOceanApiKey?: MaskedEnvVar;
  theGraphApiKey?: MaskedEnvVar;
  covalentApiKey?: MaskedEnvVar;
  dexscreenerApiUrl?: MaskedEnvVar;
  tenderlyAccessKey?: MaskedEnvVar;
  jitoAuthKey?: MaskedEnvVar;
  binanceApiKey?: MaskedEnvVar;
  coinbaseApiKey?: MaskedEnvVar;
  coinbaseWssUrl?: MaskedEnvVar;
  okxApiKey?: MaskedEnvVar;
  okxWssUrl?: MaskedEnvVar;
  bybitApiKey?: MaskedEnvVar;
  bybitWssUrl?: MaskedEnvVar;
  krakenApiKey?: MaskedEnvVar;
  krakenWssUrl?: MaskedEnvVar;
  kucoinApiKey?: MaskedEnvVar;
  kucoinWssUrl?: MaskedEnvVar;
  gateioApiKey?: MaskedEnvVar;
  gateioWssUrl?: MaskedEnvVar;
  bitgetApiKey?: MaskedEnvVar;
  bitgetWssUrl?: MaskedEnvVar;
  mexcApiKey?: MaskedEnvVar;
  mexcWssUrl?: MaskedEnvVar;
  htxApiKey?: MaskedEnvVar;
  htxWssUrl?: MaskedEnvVar;
  cryptoComApiKey?: MaskedEnvVar;
  cryptoComWssUrl?: MaskedEnvVar;
  deribitApiKey?: MaskedEnvVar;
  deribitWssUrl?: MaskedEnvVar;
  flashbotsAuthKey: MaskedEnvVar;
  suaveKettleRpcUrl?: MaskedEnvVar;
  pqcLatticeSeed: MaskedEnvVar;
  dilithiumSigningKey?: MaskedEnvVar;
  safeMultisigGuard?: MaskedEnvVar;
  maxActiveExchanges?: string;
  exchangePollTimeoutMs?: string;
  maxGasSpikeGwei: string;
  minProfitSpreadBps?: string;
  maxSlippageBps?: string;
  quantumAnnealingSteps?: string;
  autoGasRebalanceThresholdUSD?: string;
  adminSecretConfigured: boolean;
  securityLevel: string;
  lastAuditTimestamp: string;
}

export interface RpcNodeStatus {
  chain: string;
  nodeType: string;
  blockHeight: number;
  latencyMs: number;
  status: string;
  gasGwei: number;
  baseFeeGwei: number;
  priorityFeeGwei: number;
  tps: number;
  safeForFlashLoans: boolean;
}

export interface GasOracleStatus {
  ethereumGasGwei: number;
  spikeThresholdGwei: number;
  spikeProtectionTriggered: boolean;
  recommendedExecutionMode: string;
  recommendationReason: string;
  l2GasSavingsPercent: number;
  lastUpdate: string;
}

export interface VerifiedContract {
  protocol: string;
  chain: string;
  address: string;
  explorerUrl: string;
  flashLoanFeePercent: number;
  auditedBy: string[];
  reentrancyGuarded: boolean;
  bytecodeVerified: boolean;
  availableCapacityUSDC: number;
}

export interface SandwichSimulationResult {
  tradeAmountUSDC: number;
  pair: string;
  chain: string;
  relayUsed: string;
  publicMempoolSlippagePercent: number;
  privateBundleSlippagePercent: number;
  publicLossUSD: number;
  privateLossUSD: number;
  netDollarProtectionSavedUSD: number;
  sandwichBotDetected: {
    botAddress: string;
    frontrunGasBidGwei: number;
    backrunProfitExtractedUSD: number;
    statusBlockedByEnclave: boolean;
  };
  pqcProof: string;
  recommendation: string;
}

export interface ProtectedProfitVaultState {
  totalProtectedProfitsUSDC: number;
  hotGasReserveUSDC: number;
  autoSweepEnabled: boolean;
  zeroApprovalGuarded: boolean;
  privateMempoolActive: boolean;
  pqcTimelockActive: boolean;
  reentrancySandboxActive: boolean;
  gasDrainAnomalyLimitActive: boolean;
  blockedDrainAttacksCount: number;
  lastProtectedSweepTimestamp: string;
  vaultStatus: "ARMED_SECURE" | "COLD_ENCLAVE_LOCKED";
  totalSavedFromAttacksUSD?: number;
  lastSweptAt?: string;
  securityLayers?: {
    zeroApprovalAirGap: boolean;
    suavePrivateRelay: boolean;
    autoSweepSettlement: boolean;
    kyber1024LatticeLock: boolean;
    anomalyGasRateLimiter: boolean;
  };
}

export interface AntiDrainAttackEvent {
  id: string;
  timestamp: string;
  attackerType: "SANDWICH_BOT" | "UNAPPROVED_ALLOWANCE_DRAINER" | "MEMPOOL_FRONT_RUNNER" | "MALICIOUS_CALL_INJECTION";
  vectorBlocked: string;
  attemptedDrainUSD: number;
  mitigationApplied: string;
  threatActor: string;
}

export interface CircuitBreakerAuditEvent {
  id: string;
  timestamp: string;
  status: "ACTIVATED" | "DISENGAGED";
  triggeredBy: string;
  reason: string;
  affectedChainsCount: number;
  blockHeight: number;
  verificationSignature: string;
}

export type SecurityAuditItemType = "DRAIN_ATTACK_BLOCKED" | "CIRCUIT_BREAKER_STATE_CHANGE";

export interface SecurityAuditItem {
  id: string;
  type: SecurityAuditItemType;
  timestamp: string;
  severity: "CRITICAL" | "HIGH" | "NORMAL" | "SYSTEM_SECURITY";
  title: string;
  description: string;
  actor: string;
  impactUSD?: number;
  mitigationOrAction: string;
  cryptographicProof: string;
  metadata?: Record<string, any>;
}

export interface MainnetChainReadiness {
  chain: Blockchain;
  chainId: number;
  rpcEndpoint: string;
  rpcLatencyMs: number;
  blockHeight: number;
  gasPriceGwei: number;
  gasCostUSD: number;
  nativeToken: string;
  status: "ONLINE" | "OPTIMAL" | "CONGESTED" | "STANDBY" | "OFFLINE";
  contractRouterAddress: string;
  contractVerified: boolean;
  explorerUrl: string;
  mevRelayEnabled: boolean;
  activePairsCount: number;
  flashLoanProviders: string[];
  rpcReachable?: boolean;
  chainIdMatched?: boolean;
  rpcProviderTier?: "DEDICATED" | "PUBLIC_FALLBACK";
  protocolBytecodeVerified?: boolean;
  customRouterAddress?: string;
  customRouterConfigured?: boolean;
  customRouterBytecodeVerified?: boolean;
  lastVerifiedAt?: string;
  verificationError?: string;
}

export interface MainnetPreflightCheck {
  id: string;
  category:
    | "RPC_NODES"
    | "SMART_CONTRACTS"
    | "FLASH_LIQUIDITY"
    | "MEV_SHIELD"
    | "GAS_WALLETS"
    | "ENCLAVE_PQC"
    | "DATABASE_PERSISTENCE"
    | "SIGNER_AND_KMS"
    | "AUTH_AND_GOVERNANCE"
    | "EXCHANGE_FEEDS";
  title: string;
  description: string;
  status: "PASSED" | "WARNING" | "FAILED";
  details: string;
  latencyMs?: number;
  remediation?: string;
}

export interface MainnetDeploymentStatus {
  isMainnetReady: boolean;
  isLiveBroadcastEligible?: boolean;
  readinessScore?: number;
  readinessVerdict?: "READY_FOR_MAINNET_LIVE" | "GUARDED_REHEARSAL_ONLY" | "BLOCKED";
  passedChecksCount?: number;
  warningChecksCount?: number;
  failedChecksCount?: number;
  blockers?: string[];
  actionableNextSteps?: string[];
  productionModeActive: boolean;
  totalChainsOnline: number;
  totalChainsConfigured: number;
  averageLatencyMs: number;
  allContractsAudited: boolean;
  customRoutersVerifiedCount?: number;
  dedicatedRpcChainsCount?: number;
  mevShieldActive: boolean;
  postQuantumEnclaveReady: boolean;
  firestoreDatabaseSynced: boolean;
  firestoreDatabaseId: string;
  totalFleetTraders: number;
  totalPoolLiquidityUSD: number;
  chains: MainnetChainReadiness[];
  preflightChecks: MainnetPreflightCheck[];
  lastAuditTimestamp: string;
  runtime?: {
    listeningPort: number;
    hostBinding: string;
    executionMode: string;
    stateDataDir: string;
    stateDataDirWritable: boolean;
    zkVerifierReady: boolean;
    activeWsClients: number;
    activeSseClients: number;
    corsRestricted: boolean;
    cloudRegion: string;
    maxActiveExchanges: number;
    uptimeSeconds: number;
    adminSecretConfigured?: boolean;
    kmsConfigured?: boolean;
    flashbotsAuthConfigured?: boolean;
    configuredExchangeKeysCount?: number;
  };
}

export type AppView = "landing" | "trader" | "admin" | "production-dashboard";

export interface GasOptimizationSettings {
  optimizationMode: "ultra_saver" | "balanced" | "aggressive_mev";
  maxGasPriceGwei: number; // e.g. 25 Gwei
  maxGasCostUSDPerTrade: number; // e.g. $15
  autoL2DivertOnSpike: boolean; // Diverts from Ethereum to Arbitrum/Base when L1 gas spikes
  l2DivertThresholdGwei: number; // e.g. 20 Gwei
  calldataCompressionEnabled: boolean; // Packed ABI / Brotli calldata compression (saves 25-40% calldata gas)
  permit2GaslessApprovals: boolean; // EIP-2612 / Permit2 signature approvals (eliminates $5-$15 approve tx gas)
  flashbotsZeroGasFailureShield: boolean; // Reverted flash loans pay 0 gas via private builder bundles
  batchBundlingMulticall: boolean; // Bundles multi-hop flash loan legs into single atomic multicall (saves 21,000 gas overhead)
  priorityFeeTrimmingPercent: number; // Dynamic priority fee trimming (0-50%)
  offPeakScheduling: boolean; // Prioritizes executions during lower base fee blocks
}

export interface GasSavingsMetrics {
  totalGasSavedUSD: number;
  totalGasSpentUSD: number;
  savingsPercentage: number;
  l2DivertSavingsUSD: number;
  calldataSavingsUSD: number;
  permit2SavingsUSD: number;
  zeroFailureSavingsUSD: number;
  multicallBundleSavingsUSD: number;
  tradesOptimizedCount: number;
}

export interface PrivateBuilderRelay {
  id: string;
  name: string;
  endpoint: string;
  status: "ONLINE" | "STANDBY" | "CONGESTED";
  latencyMs: number;
  revertProtection: boolean;
  mevShareRebatePercent: number;
  marketSharePercent: number;
  bundlesDispatched24h: number;
  zeroGasRevertsProtected: number;
  enabled: boolean;
  encryptionScheme?: string;
  authHeader?: string;
  tlsCipher?: string;
  publicMempoolBypassed?: boolean;
  lastHandshakeAt?: string;
  encryptedPayloadDigest?: string;
}

export interface SimulationTraceStep {
  step: number;
  action: string;
  contract: string;
  gasConsumed: number;
  status: "SUCCESS" | "REVERT_AVOIDED";
  detail?: string;
}

export interface PreExecutionSimulation {
  simulationId: string;
  timestamp: string;
  chain: Blockchain;
  pair: string;
  loanAmountUSDC: number;
  provider: string;
  expectedGrossProfitUSD: number;
  exactGasUnits: number;
  gasCostUSD: number;
  priceImpactPercent: number;
  slippageTolerancePercent: number;
  reentrancySafe: boolean;
  stateDiffApproved: boolean;
  netProfitUSD: number;
  simulationPassed: boolean;
  executionSafe: boolean;
  traceSteps: SimulationTraceStep[];
  pqcLatticeVerification: string;
}

export interface OracleHealthStatus {
  feed: string;
  oracleProvider: "Chainlink Data Feeds" | "Pyth Network" | "Uniswap v3 TWAP";
  reportedPrice: number;
  pegTarget: number;
  deviationPercent: number;
  deviationBps?: number;
  chainlinkPrice?: number;
  pythPrice?: number;
  cexMedianPrice?: number;
  latencySec: number;
  status: "HEALTHY" | "DEPEG_WARNING" | "CRITICAL_DRIFT";
  heartbeatIntervalSec: number;
}

export interface CircuitBreakerState {
  isTripped: boolean;
  tripReason?: string;
  lastTrippedAt?: string;
  autoHaltOnSpikeGwei: number;
  autoHaltOnMaxLatencyMs: number;
  autoHaltOnDepegPercent: number;
  killSwitchArmed: boolean;
  lastManualArmedAt: string;
}

export interface MultiSigSigner {
  name: string;
  deviceType: string;
  address: string;
  status: "CONNECTED" | "AWAITING_CONFIRMATION";
  confirmedAt?: string;
}

export interface HardwareMultiSigPolicy {
  enabled: boolean;
  requiredSignatures: number;
  totalSigners: number;
  highValueThresholdUSDC: number;
  timelockDelaySeconds: number;
  supportedDevices: string[];
  activeSigners: MultiSigSigner[];
}

export interface SmartDecisionItem {
  opportunityId: string;
  pair: string;
  chain: Blockchain;
  smartScore: number;
  recommendation:
    | "EXECUTE_OPTIMAL"
    | "HOLD_FOR_GAS_DIP"
    | "DOWNSIZE_SLIPPAGE"
    | "AVOID_CONGESTION"
    | "HIGH_YIELD_TARGET";
  recommendedLoanUSDC: number;
  estNetProfitUSDC: number;
  projectedROI: number;
  optimalSlippageTolerancePercent: number;
  mevShieldStatus: "MAX_BUILDER_BUNDLE" | "ENCRYPTED_MEMPOOL" | "PUBLIC_SANDWICH_RISK";
  gasEfficiencyRating: "EXCELLENT" | "MODERATE" | "HIGH_GAS_DRAG";
  reasoningSummary: string;
  chainRank: number;
  buyExchange: string;
  sellExchange: string;
}

export interface SmartRegimeData {
  regimeState: string;
  optimalChainNow: Blockchain;
  averageSmartScore: number;
  mevThreatLevel: "LOW" | "ELEVATED" | "SEVERE";
  gasTimingRecommendation: string;
  l2SavingsMultiplier: number;
  aiModelUsed: string;
  aiCommentary?: string;
  timestamp: string;
  decisions: SmartDecisionItem[];
}

export interface SmartAdvisorResponse {
  query: string;
  advice: string;
  suggestedAction: string;
  targetChain?: Blockchain;
  confidenceScore: number;
  strategicReasoning?: string;
  timestamp: string;
  sourceModel: string;
}

export interface ChainSocketConnection {
  chain: Blockchain;
  chainId: number;
  wssEndpoint: string;
  rpcEndpoint: string;
  status: "CONNECTED" | "RECONNECTING" | "STANDBY";
  latencyMs: number;
  blockHeight: number;
  gasGwei: number;
  mempoolPendingTxs: number;
  packetsPerSec: number;
  lastHeaderHash: string;
  lastSyncTime: string;
}

export interface ZkEnclaveAttestation {
  attestationId: string;
  timestamp: string;
  enclaveStatus: "VERIFIED_HARDWARE_ISOLATED";
  zkProofSystem: string;
  pqcKeyEncapsulation: string;
  pqcSignatureScheme: string;
  solvencyProofHash: string;
  stateRootCommitment: string;
  zeroAllowanceVerified: boolean;
  eip1153TransientGuard: boolean;
  privateMempoolSealed: boolean;
  multiSigQuorumStatus: string;
  verifiedChainsCount: number;
}

export interface CloudTraderStatus {
  isActive: boolean;
  hasPaidFirstGas: boolean;
  cloudVmRegion: string;
  cloudWorkerId: string;
  uptimeSeconds: number;
  totalCloudTrades: number;
  totalCloudGasPaidUSD: number;
  totalCloudNetProfitUSDC: number;
  totalCloudGrossProfitUSDC: number;
  totalGasSavedUSD: number;
  hotGasReserveUSDC: number;
  protectedProfitsUSDC: number;
  currentCycle: number;
  statusText: string;
  lastExecutionTimestamp?: string | null;
  startedAt?: string | null;
  lastTrade?: ExecutedTrade | null;
  lastGasPayment?: any | null;
  recentTrades?: ExecutedTrade[] | null;
  recentGasPayments?: any[] | null;
  simultaneousChainsCount?: number;
  tradesPerChain?: number;
  simultaneousTradesPerCycle?: number;
  autoCompound?: boolean;
  autoCompoundGasPercent?: number;
  totalTradersCount?: number;
  activeTradersCount?: number;
  activeTraders24hCount?: number;
  cumulativeProfitUSDC?: number;
  cumulativeProfit24hUSDC?: number;
  window24hStartedAt?: string | null;
  window24hEndsAt?: string | null;
  rollingWindowHours?: number;
}

// ==============================================================================
// SECTION 18 & 19 — STRATEGY ENGINE & THREAT INTELLIGENCE TYPES
// ==============================================================================

export type StrategyModuleId =
  | "simple"
  | "triangular"
  | "multi_hop"
  | "cross_dex"
  | "cex_dex"
  | "cross_rollup"
  | "backrun"
  | "jit"
  | "liquidation"
  | "intent_fill"
  | "flash_swap_hook"
  | "statistical"
  | "cascade_backrun"
  | "launch_snipe"
  | "sandwich";

export type AutonomyLevel = "L1" | "L2" | "L3" | "L4";

export type AtomicityClass = "atomic" | "non_atomic";

export interface StrategyModuleDefinition {
  id: StrategyModuleId;
  name: string;
  classification: "Basic" | "Advanced" | "High-risk" | "Restricted";
  atomicityClass: AtomicityClass;
  atomicityDescription: string;
  autonomyCap: AutonomyLevel;
  currentAutonomy: AutonomyLevel;
  enabled: boolean;
  legs: number;
  description: string;
  hedgingMode?: string;
  maxUnhedgedExposureUSD?: number;
}

export interface StrategyMetrics {
  moduleId: StrategyModuleId;
  name: string;
  totalAttempts: number;
  successfulExecutions: number;
  abortedAttempts: number;
  netProfitUSDC: number;
  cyclePhantomCount: number;
  realizedSlippageBps: number;
  simulatedSlippageBps: number;
  hedgeLatencyMs: number;
  jitGasOverheadUSD: number;
  liquidationBonusRealizedUSD: number;
  mpcCapturePct: number;
  isShadowOnly: boolean;
}

export interface ThreatScanResult {
  token_passed: boolean;
  pool_passed: boolean;
  router_whitelisted: boolean;
  honeypot_check: "pass" | "fail";
  fee_on_transfer_bps: number;
  address_similarity_flag: boolean;
  deny_list_hits: string[];
  owner_privilege_safe: boolean;
  permit2_drain_safe: boolean;
  oracle_sanity_confirmed: boolean;
  scan_timestamp: string;
}

export interface OnChainDenyListItem {
  id: string;
  address: string;
  entityType: "token" | "router" | "spender" | "pool";
  chain: string;
  threatType: string;
  reason: string;
  detectedAt: string;
  expiresAt: string;
  ttlMinutes: number;
  addedBy: string;
  status: "ACTIVE_QUARANTINE" | "RELEASED" | "EXPIRED" | "ADMIN_CLEARED";
  justification?: string;
}

export interface RuntimeIntegrityNode {
  nodeId: string;
  region: string;
  fimStatus: "VERIFIED_CLEAN" | "TAMPERED";
  containerReadOnlyRoot: boolean;
  processAllowlistPassed: boolean;
  ebpfSyscallAnomaly: boolean;
  egressAllowlistEnforced: boolean;
  cryptoMiningDetected: boolean;
  signerMemoryIntegrityHash: string;
  lastIntegrityCheck: string;
}

export interface HoneytokenStatus {
  id: string;
  name: string;
  type: "DECOY_WALLET_KEY" | "DECOY_API_KEY" | "DECOY_ADMIN_CREDENTIAL";
  status: "ARMED_MONITORED" | "TRIGGERED" | "PURGED" | "TRIPPED_COMPROMISE";
  lastPing: string;
  location: string;
  tripwireActive: boolean;
}

export interface SafeModeIncidentLog {
  timestamp: string;
  action: string;
  actor: string;
  notes: string;
}

export interface SafeModeState {
  isSafeModeActive: boolean;
  engagedAt?: string;
  triggerSignal?: string;
  triggerScope?: string;
  controlPlaneReadOnly: boolean;
  allSigningHalted: boolean;
  pendingBundlesCancelled: boolean;
  adminPaged: boolean;
  exitSignoffRequired: boolean;
  incidentLog: SafeModeIncidentLog[];
}

export interface GcpBudgetAlert {
  id: string;
  costAmount: number;
  budgetAmount: number;
  consumptionPercent: number;
  thresholdExceededPercent: number; // e.g. 80
  currencyCode: string;
  budgetName: string;
  projectId: string;
  severity: "WARNING" | "CRITICAL" | "RESOLVED";
  notifiedAdminEmail: string;
  acknowledged: boolean;
  timestamp: string;
  recommendation?: string;
  sourceFunction?: string;
}

export interface GcpBudgetAlertToastItem extends GcpBudgetAlert {
  toastId: string;
  detectedAt: number;
  durationMs?: number;
}

export interface MainnetProfitGuardConfig {
  targetMinRoiPct: number;
  kellyRiskFraction: number;
  maxGasToProfitPct: number;
  oracleDivergenceMaxBps: number;
  mevShareRebateCapture: boolean;
  autoRevertDropEnabled: boolean;
  adaptiveBribeCeilingPct: number;
  dailyWithdrawalVelocityCapUSD: number;
  requireTwoOracleConsensus: boolean;
  honeypotTaxRejectThresholdBps: number;
  rpcMaxBlockLag: number;
  nonceGapLockEnabled: boolean;
  quoteTtlMs?: number;
  maxAdaptiveSlippageBps?: number;
  updatedAt?: string;
}

export interface MainnetProfitTelemetry {
  totalMevRebatesCapturedUSD: number;
  revertsAvoidedCount: number;
  gasSavedFromZeroRevertDropUSD: number;
  withdrawalVolume24hUSD: number;
  remainingWithdrawalAllowance24hUSD: number;
  blockedHoneypotRoutesCount: number;
  blockedSanctionedTransfersCount: number;
  averageWinRatePct: number;
  activeRpcQuorumRatio: string;
  venueDispersionBps?: number;
  staleQuotesRejectedCount?: number;
  activeExchangesCount?: number;
}

export interface ContractSafetyGate {
  gate: string;
  passed: boolean;
  detail: string;
}

export interface ContractSafetyScanResult {
  scanId: string;
  timestamp: string;
  chain: Blockchain;
  pair: string;
  routerAddress: string;
  verdict: "APPROVED_SAFE" | "BLOCKED_RISK";
  feeOnTransferBps: number;
  twapWindowMinutes: number;
  gates: ContractSafetyGate[];
}

export interface ChainExecutionReadiness {
  chain: Blockchain;
  chainId: number;
  rpcQuorumHealthy: string;
  blockHeight: number;
  blockLag: number;
  pendingNonce: number;
  nonceLocked: boolean;
  adaptiveNotionalUSD: number;
  gasCostUSD: number;
  estNetProfitUSD: number;
  mevRebateEstUSD: number;
  gasToProfitPct: number;
  winRatePct: number;
  status: "OPTIMAL" | "GUARDED" | "PAUSED";
}

export interface ZkGroth16Proof {
  protocol: "groth16";
  curve: "bn254";
  pi_a: [string, string, string];
  pi_b: [[string, string], [string, string], [string, string]];
  pi_c: [string, string, string];
}

export interface ZkSolvencyConstraintCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ZkMerkleProofStep {
  position: "left" | "right";
  hash: string;
}

export interface ZkOnChainValidation {
  method: string;
  verifierContract: string;
  anchorTxHash: string;
  tradeIdHash: string;
  blockNumber: number;
  gasUsedEstimate: number;
  eip197PairingPrecompile: string;
  onChainSolvencyPassed: boolean;
  explorerContractUrl: string;
  validatedAt: string;
}

export interface ZkTradeSolvencyProof {
  proofId: string;
  tradeId: string;
  txHash: string;
  blockNumber: number;
  chain: Blockchain;
  chainId: number;
  pair: string;
  flashLoanProvider: string;
  principalUSDC: number;
  flashLoanFeeUSDC: number;
  gasCostUSDC: number;
  netProfitUSDC: number;
  roiPercent: number;
  verifierContract: string;
  vkId: string;
  vkHash: string;
  solvencyProofHash: string;
  witnessCommitment: string;
  nullifierHash: string;
  merkleRoot: string;
  merkleProof: ZkMerkleProofStep[];
  onChainValidation: ZkOnChainValidation;
  publicSignals: [string, string, string, string, string, string];
  proof: ZkGroth16Proof;
  solidityCalldata: string;
  verified: boolean;
  verifiedAt: string;
  createdAt: string;
}

export interface ZkVerificationReport {
  valid: boolean;
  proofId?: string;
  tradeId?: string;
  verifierContract: string;
  vkId: string;
  merkleRoot: string;
  checks: ZkSolvencyConstraintCheck[];
  failureReasons: string[];
  verifiedAt: string;
}

export interface ZkVerifierKeyInfo {
  vkId: string;
  protocol: "groth16";
  curve: "bn254";
  nPublic: number;
  vkHash: string;
  solidityMethodSignature: string;
  verifierContractsByChain: Record<string, string>;
  totalProofsGenerated: number;
  totalProofsVerified: number;
  totalSolventVolumeVerifiedUSD: number;
  latestMerkleRoot: string;
  lastProofAt: string | null;
}

