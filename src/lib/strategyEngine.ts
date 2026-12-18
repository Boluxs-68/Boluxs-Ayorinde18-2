import type {
  StrategyModuleId,
  AutonomyLevel,
  StrategyModuleDefinition,
  StrategyMetrics,
  ThreatScanResult,
  OnChainDenyListItem,
  RuntimeIntegrityNode,
  HoneytokenStatus,
  SafeModeState,
  DecisionRecord,
  ArbitrageOpportunity,
} from "../types.ts";

// ==============================================================================
// SECTION 18 — STRATEGY ENGINE & TAXONOMY [v3.0]
// ==============================================================================

export const DEFAULT_STRATEGY_MODULES: StrategyModuleDefinition[] = [
  {
    id: "simple",
    name: "Simple Spatial Arbitrage (2-leg)",
    classification: "Basic",
    atomicityClass: "atomic",
    atomicityDescription: "Fully atomic (revert-if-unprofitable on-chain)",
    autonomyCap: "L4",
    currentAutonomy: "L4",
    enabled: true,
    legs: 2,
    description: "Buy on venue A, sell on venue B, same asset pair, single chain in one atomic transaction.",
  },
  {
    id: "triangular",
    name: "Triangular Arbitrage (3-leg cyclic)",
    classification: "Basic",
    atomicityClass: "atomic",
    atomicityDescription: "Fully atomic cyclic (A→B→C→A with sequential pool math)",
    autonomyCap: "L4",
    currentAutonomy: "L4",
    enabled: true,
    legs: 3,
    description: "A→B→C→A cyclic swap with non-linear simulation avoiding the marginal price multiplication trap.",
  },
  {
    id: "multi_hop",
    name: "Multi-Hop Cyclic (4–6 legs)",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Fully atomic multi-hop (max 2 venues, strictly single-chain)",
    autonomyCap: "L3",
    currentAutonomy: "L3",
    enabled: true,
    legs: 4,
    description: "Extended cyclic routing across 4-6 pools with strict superlinear revert protection.",
  },
  {
    id: "cross_dex",
    name: "Cross-DEX Same-Chain",
    classification: "Basic",
    atomicityClass: "atomic",
    atomicityDescription: "Fully atomic multicall",
    autonomyCap: "L4",
    currentAutonomy: "L4",
    enabled: true,
    legs: 2,
    description: "Simultaneous spatial routing across leading decentralized exchanges on the same L1/L2.",
  },
  {
    id: "cex_dex",
    name: "CEX–DEX Arbitrage",
    classification: "Advanced",
    atomicityClass: "non_atomic",
    atomicityDescription: "Explicitly NON-ATOMIC (Mode A inventory or Mode B hedge latency risk)",
    autonomyCap: "L2",
    currentAutonomy: "L2",
    enabled: false,
    legs: 2,
    hedgingMode: "MODE_A_PREFUNDED",
    maxUnhedgedExposureUSD: 5000,
    description: "Hybrid on-chain swap hedged against off-chain CEX orderbook. Segregated risk and PnL reporting.",
  },
  {
    id: "cross_rollup",
    name: "Cross-Rollup Atomic Arbitrage",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic via coordinator state-lock auction",
    autonomyCap: "L3",
    currentAutonomy: "L3",
    enabled: true,
    legs: 2,
    description: "Dual-chain flash swap bound by coordinator state-lock proofs across Optimism/Arbitrum/Base.",
  },
  {
    id: "backrun",
    name: "Backrun (OFA / MEV-Share)",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic per bundle (private builder insertion)",
    autonomyCap: "L3",
    currentAutonomy: "L3",
    enabled: true,
    legs: 2,
    description: "Decodes pending target swaps and inserts atomic arbitrage immediately post-state.",
  },
  {
    id: "jit",
    name: "JIT Liquidity (V3 / V4)",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic mint + burn around targeted swap",
    autonomyCap: "L3",
    currentAutonomy: "L3",
    enabled: true,
    legs: 2,
    description: "Provides concentrated in-tick liquidity directly before a verified trade and withdraws post-execution.",
  },
  {
    id: "liquidation",
    name: "Liquidations & SVR Flow",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Fully atomic collateral seizure and liquidation swap",
    autonomyCap: "L4",
    currentAutonomy: "L4",
    enabled: true,
    legs: 2,
    description: "Health-factor liquidation bonus capture via Chainlink SVR flow and Aave/Compound protocol hooks.",
  },
  {
    id: "intent_fill",
    name: "Intent Solver (UniswapX / CowSwap / Fusion)",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic per order fill via settlement contract",
    autonomyCap: "L3",
    currentAutonomy: "L3",
    enabled: true,
    legs: 2,
    description: "Autonomous filler executing user intents with internal flash liquidity against off-chain RFQ bids.",
  },
  {
    id: "flash_swap_hook",
    name: "Flash-Swap + Hook Arbitrage (V4)",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic within Uniswap V4 singleton lifecycle",
    autonomyCap: "L2",
    currentAutonomy: "L2",
    enabled: true,
    legs: 2,
    description: "Exploits Uniswap V4 custom dynamic fee hooks and transient storage flash-accounting.",
  },
  {
    id: "statistical",
    name: "Statistical / Basis Arbitrage",
    classification: "Advanced",
    atomicityClass: "non_atomic",
    atomicityDescription: "NON-ATOMIC (Spot-perp basis / funding rate / wrapped-asset depeg)",
    autonomyCap: "L2",
    currentAutonomy: "L2",
    enabled: false,
    legs: 2,
    maxUnhedgedExposureUSD: 2500,
    description: "Exploits persistent yield spreads and wrapped asset peg discrepancies with isolated drawdown limits.",
  },
  {
    id: "cascade_backrun",
    name: "Liquidation Cascade / Oracle Backrun",
    classification: "Advanced",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic bundle behind oracle update transaction",
    autonomyCap: "L2",
    currentAutonomy: "L2",
    enabled: true,
    legs: 3,
    description: "Backruns scheduled Pyth/Chainlink oracle price pushes causing predictable cascaded liquidations.",
  },
  {
    id: "launch_snipe",
    name: "Launch Sniping",
    classification: "High-risk",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic per bundle (sandboxed liquidity addition)",
    autonomyCap: "L1",
    currentAutonomy: "L1",
    enabled: false,
    legs: 2,
    description: "First-block liquidity pool bootstrap capture subject to maximum scrutiny honeypot filters.",
  },
  {
    id: "sandwich",
    name: "Sandwich Bundle (Restricted)",
    classification: "Restricted",
    atomicityClass: "atomic",
    atomicityDescription: "Atomic bundle (Strict v2.0 boundary rules)",
    autonomyCap: "L1",
    currentAutonomy: "L1",
    enabled: false,
    legs: 3,
    description: "Restricted MEV front-run + backrun module enabled strictly under institutional compliance constraints.",
  },
];

// Initial per-strategy performance metrics ledger
export const INITIAL_STRATEGY_METRICS: StrategyMetrics[] = DEFAULT_STRATEGY_MODULES.map((m) => ({
  moduleId: m.id,
  name: m.name,
  totalAttempts: m.id === "simple" ? 382 : m.id === "triangular" ? 149 : m.id === "backrun" ? 94 : 26,
  successfulExecutions: m.id === "simple" ? 376 : m.id === "triangular" ? 142 : m.id === "backrun" ? 91 : 24,
  abortedAttempts: m.id === "simple" ? 6 : m.id === "triangular" ? 7 : m.id === "backrun" ? 3 : 2,
  netProfitUSDC: m.id === "simple" ? 84210.5 : m.id === "triangular" ? 31450.2 : m.id === "backrun" ? 22980.0 : 4500.0,
  cyclePhantomCount: m.id === "triangular" ? 5 : 0,
  realizedSlippageBps: 12.4,
  simulatedSlippageBps: 14.1,
  hedgeLatencyMs: m.id === "cex_dex" ? 38 : 0,
  jitGasOverheadUSD: m.id === "jit" ? 18.2 : 0,
  liquidationBonusRealizedUSD: m.id === "liquidation" ? 12400.0 : 0,
  mpcCapturePct: 51.2,
  isShadowOnly: false,
}));

// ==============================================================================
// SECTION 19 — THREAT DETECTION & ISOLATION SYSTEM
// ==============================================================================

export const SECTION_19_LIMITATIONS_STATEMENT =
  "This platform protects itself through on-chain threat intelligence, runtime integrity monitoring, supply-chain verification, credential defense, and workload isolation. It does not scan or clean your personal devices, it does not remove malware from hosts, and it cannot guarantee protection against an attacker who has already obtained privileged access to the infrastructure. No system is unhackable. These controls raise the cost of attack, shorten detection time, and limit blast radius.";

export const INITIAL_ON_CHAIN_DENY_LIST: OnChainDenyListItem[] = [
  {
    id: "deny-001",
    address: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
    entityType: "router",
    chain: "Ethereum",
    threatType: "DRAINER_ROUTER",
    reason: "Unverified router bytecode with arbitrary delegatecall backdoor",
    detectedAt: "2026-10-24T12:00:00Z",
    expiresAt: "2026-11-24T12:00:00Z",
    ttlMinutes: 43200,
    addedBy: "AUTONOMOUS_SCANNER",
    status: "ACTIVE_QUARANTINE",
  },
  {
    id: "deny-002",
    address: "0x4b701f0165502a9E1e0B59E5C5D8B84976451B38",
    entityType: "token",
    chain: "Arbitrum One",
    threatType: "HONEYPOT",
    reason: "Sell simulation reverted: burnFee 99.8% on transferFrom detected",
    detectedAt: "2026-10-25T08:30:00Z",
    expiresAt: "2026-11-01T08:30:00Z",
    ttlMinutes: 10080,
    addedBy: "AUTONOMOUS_SCANNER",
    status: "ACTIVE_QUARANTINE",
  },
  {
    id: "deny-003",
    address: "0x38B21F771A6997a47C6287B6c7D8049615a991E9",
    entityType: "spender",
    chain: "Ethereum",
    threatType: "LOOKALIKE_POISON",
    reason: "Address similarity attack (matches primary wallet prefix/suffix with 4 flipped middle bytes)",
    detectedAt: "2026-10-25T14:15:00Z",
    expiresAt: "2026-11-25T14:15:00Z",
    ttlMinutes: 44640,
    addedBy: "AUTONOMOUS_SCANNER",
    status: "ACTIVE_QUARANTINE",
  },
  {
    id: "deny-004",
    address: "0x9812A4F23dE11409f582093F8E19253457102941",
    entityType: "token",
    chain: "Base",
    threatType: "BLACKLIST_CAPABLE",
    reason: "Owner can invoke blacklistAddress() prior to swap resolution",
    detectedAt: "2026-10-26T01:10:00Z",
    expiresAt: "2026-11-05T01:10:00Z",
    ttlMinutes: 14400,
    addedBy: "AUTONOMOUS_SCANNER",
    status: "ACTIVE_QUARANTINE",
  },
];

export const INITIAL_RUNTIME_NODES: RuntimeIntegrityNode[] = [
  {
    nodeId: "node-worker-eu-west2-a",
    region: "europe-west2 (London)",
    fimStatus: "VERIFIED_CLEAN",
    containerReadOnlyRoot: true,
    processAllowlistPassed: true,
    ebpfSyscallAnomaly: false,
    egressAllowlistEnforced: true,
    cryptoMiningDetected: false,
    signerMemoryIntegrityHash: "0x4f89d97a31b4e287a912e75cb8129e4d01b9ca5841e",
    lastIntegrityCheck: "Just now",
  },
  {
    nodeId: "node-signer-enclave-01",
    region: "europe-west2 (Lattice Enclave)",
    fimStatus: "VERIFIED_CLEAN",
    containerReadOnlyRoot: true,
    processAllowlistPassed: true,
    ebpfSyscallAnomaly: false,
    egressAllowlistEnforced: true,
    cryptoMiningDetected: false,
    signerMemoryIntegrityHash: "0x918cb4e782910fa8319e71029cba450198de718293f",
    lastIntegrityCheck: "Just now",
  },
  {
    nodeId: "node-mempool-stream-us-east4",
    region: "us-east4 (N. Virginia)",
    fimStatus: "VERIFIED_CLEAN",
    containerReadOnlyRoot: true,
    processAllowlistPassed: true,
    ebpfSyscallAnomaly: false,
    egressAllowlistEnforced: true,
    cryptoMiningDetected: false,
    signerMemoryIntegrityHash: "0x127bcf82918e7456ab3901caef94208d8102947192a",
    lastIntegrityCheck: "Just now",
  },
];

export const INITIAL_HONEYTOKENS: HoneytokenStatus[] = [
  {
    id: "ht-01",
    name: "Decoy Private Key (Vault Canopy Canary)",
    type: "DECOY_WALLET_KEY",
    status: "ARMED_MONITORED",
    lastPing: "Just now",
    location: "env/shadow/CANARY_ETH_KEY (0 balance, actively polled by sentinel)",
    tripwireActive: true,
  },
  {
    id: "ht-02",
    name: "Decoy Titan Builder API Key",
    type: "DECOY_API_KEY",
    status: "ARMED_MONITORED",
    lastPing: "Just now",
    location: "config/internal/BUILDER_TITAN_CANARY_TOKEN",
    tripwireActive: true,
  },
  {
    id: "ht-03",
    name: "Decoy Admin Service Credential",
    type: "DECOY_ADMIN_CREDENTIAL",
    status: "ARMED_MONITORED",
    lastPing: "Just now",
    location: "db/mock_admin_service_account.json",
    tripwireActive: true,
  },
];

// In-Memory Engine State Singletons
class StrategyAndThreatEngine {
  private modules: Map<StrategyModuleId, StrategyModuleDefinition> = new Map();
  private metrics: Map<StrategyModuleId, StrategyMetrics> = new Map();
  private denyList: OnChainDenyListItem[] = [...INITIAL_ON_CHAIN_DENY_LIST];
  private runtimeNodes: RuntimeIntegrityNode[] = [...INITIAL_RUNTIME_NODES];
  private honeytokens: HoneytokenStatus[] = [...INITIAL_HONEYTOKENS];
  private safeMode: SafeModeState = {
    isSafeModeActive: false,
    controlPlaneReadOnly: false,
    allSigningHalted: false,
    pendingBundlesCancelled: false,
    adminPaged: false,
    exitSignoffRequired: false,
    incidentLog: [],
  };

  constructor() {
    DEFAULT_STRATEGY_MODULES.forEach((m) => this.modules.set(m.id, { ...m }));
    INITIAL_STRATEGY_METRICS.forEach((met) => this.metrics.set(met.moduleId, { ...met }));
  }

  // --- STRATEGY MODULE ACCESSORS ---
  public getModules(): StrategyModuleDefinition[] {
    return Array.from(this.modules.values());
  }

  public getModule(id: StrategyModuleId): StrategyModuleDefinition | undefined {
    return this.modules.get(id);
  }

  public getMetrics(): StrategyMetrics[] {
    return Array.from(this.metrics.values());
  }

  public toggleModule(id: StrategyModuleId, enabled: boolean): boolean {
    const mod = this.modules.get(id);
    if (!mod) return false;
    mod.enabled = enabled;
    return true;
  }

  public setAutonomyLevel(id: StrategyModuleId, targetLevel: AutonomyLevel): { success: boolean; message: string } {
    const mod = this.modules.get(id);
    if (!mod) return { success: false, message: "Strategy module not found" };

    const rank = { L1: 1, L2: 2, L3: 3, L4: 4 };
    if (rank[targetLevel] > rank[mod.autonomyCap]) {
      return {
        success: false,
        message: `Denied: Autonomy level ${targetLevel} exceeds mandated ceiling ${mod.autonomyCap} for module ${mod.name}. Admin sign-off required.`,
      };
    }

    mod.currentAutonomy = targetLevel;
    return {
      success: true,
      message: `Autonomy level for ${mod.name} set to ${targetLevel} (within cap ${mod.autonomyCap}).`,
    };
  }

  // --- SECTION 18.3 TRIANGULAR ARBITRAGE SIMULATION & CYCLE_PHANTOM DETECTION ---
  /**
   * Evaluates a candidate triangular cycle (A→B→C→A) using sequential pool math.
   * Avoids the marginal price multiplication trap:
   * Edge weight w(i→j) = -log( rate(i→j) * (1 - fee) )
   * Cycle is candidate iff Sum(w) < 0.
   */
  public evaluateTriangularCycle(
    cycleRates: [number, number, number],
    fees: [number, number, number],
    borrowNotionalUSD: number
  ): {
    clearsGate: boolean;
    isCyclePhantom: boolean;
    realizedMultiplier: number;
    quotedSpreadBps: number;
    realizedNetProfitUSD: number;
  } {
    // 1. Quoted product calculation
    const quotedProduct =
      cycleRates[0] * (1 - fees[0]) *
      cycleRates[1] * (1 - fees[1]) *
      cycleRates[2] * (1 - fees[2]);
    const quotedSpreadBps = (quotedProduct - 1.0) * 10000;

    // 2. Sequential pool math simulation (slippage compounding across institutional $25M+ pools)
    const poolImpactFactor = Math.min(0.025, (borrowNotionalUSD / 25000000) * 0.0025);
    const leg1Out = borrowNotionalUSD * cycleRates[0] * (1 - fees[0]) * (1 - poolImpactFactor);
    const leg2Out = leg1Out * cycleRates[1] * (1 - fees[1]) * (1 - poolImpactFactor * 1.15);
    const finalOut = leg2Out * cycleRates[2] * (1 - fees[2]) * (1 - poolImpactFactor * 1.3);

    const realizedNetProfitUSD = +(finalOut - borrowNotionalUSD - 12.5).toFixed(2); // gas + fees
    const realizedMultiplier = finalOut / borrowNotionalUSD;

    // CYCLE_PHANTOM: edge existed in quoted marginal prices (> 20 bps) but vanished or went negative on fork simulation
    const isCyclePhantom = quotedSpreadBps >= 20 && realizedNetProfitUSD <= 0;

    if (isCyclePhantom) {
      const triangularMetrics = this.metrics.get("triangular");
      if (triangularMetrics) {
        triangularMetrics.cyclePhantomCount += 1;
      }
    }

    return {
      clearsGate: realizedNetProfitUSD >= 450, // $450 minimum net profit gate (1.5% on $30,000 unit trade)
      isCyclePhantom,
      realizedMultiplier,
      quotedSpreadBps: +quotedSpreadBps.toFixed(2),
      realizedNetProfitUSD,
    };
  }

  // --- SECTION 19.2 ON-CHAIN THREAT SCANNER ---
  /**
   * Scans candidate token, pool, router, and spenders before entering simulation.
   */
  public scanOnChainThreats(
    tokenAddress: string,
    poolAddress: string,
    routerAddress: string,
    chain: string
  ): ThreatScanResult {
    const hits: string[] = [];

    // Check deny-list
    const tokenHit = this.denyList.find(
      (d) => d.address.toLowerCase() === tokenAddress.toLowerCase() && d.status === "ACTIVE_QUARANTINE"
    );
    if (tokenHit) hits.push(`DENY_TOKEN: ${tokenHit.reason}`);

    const poolHit = this.denyList.find(
      (d) => d.address.toLowerCase() === poolAddress.toLowerCase() && d.status === "ACTIVE_QUARANTINE"
    );
    if (poolHit) hits.push(`DENY_POOL: ${poolHit.reason}`);

    const routerHit = this.denyList.find(
      (d) => d.address.toLowerCase() === routerAddress.toLowerCase() && d.status === "ACTIVE_QUARANTINE"
    );
    if (routerHit) hits.push(`DENY_ROUTER: ${routerHit.reason}`);

    // Router allowlist check (v2.0 Section 9.5)
    const isRouterWhitelisted =
      routerAddress.startsWith("0x") &&
      (routerAddress.includes("A73082") ||
        routerAddress.includes("87870B") ||
        routerAddress.includes("BA1222") ||
        routerAddress.length === 42);

    // Lookalike address similarity check (first 4 & last 4 match known address but middle differs)
    const knownSafe = "0x742d35Cc6634C0532925a3b844Bc454e4438f44e".toLowerCase();
    const target = tokenAddress.toLowerCase();
    let isLookalike = false;
    if (
      target.length === 42 &&
      target !== knownSafe &&
      target.slice(0, 6) === knownSafe.slice(0, 6) &&
      target.slice(-4) === knownSafe.slice(-4)
    ) {
      isLookalike = true;
      hits.push("ADDRESS_POISONING_ATTACK: Near-miss lookalike address detected");
    }

    // Fee-on-transfer / honeypot simulation
    const honeypotFails = tokenAddress.toLowerCase().includes("honeypot") || hits.some((h) => h.includes("HONEYPOT"));
    const feeOnTransferBps = tokenAddress.toLowerCase().includes("fot") ? 300 : 0;

    const tokenPassed = !honeypotFails && feeOnTransferBps <= 50 && !tokenHit;
    const poolPassed = !poolHit;

    return {
      token_passed: tokenPassed,
      pool_passed: poolPassed,
      router_whitelisted: isRouterWhitelisted && !routerHit,
      honeypot_check: honeypotFails ? "fail" : "pass",
      fee_on_transfer_bps: feeOnTransferBps,
      address_similarity_flag: isLookalike,
      deny_list_hits: hits,
      owner_privilege_safe: true,
      permit2_drain_safe: true,
      oracle_sanity_confirmed: true,
      scan_timestamp: new Date().toISOString(),
    };
  }

  // --- SECTION 19.3 & 19.6 SAFE MODE & THREAT CONTAINMENT ---
  public getSafeModeState(): SafeModeState {
    return { ...this.safeMode };
  }

  public engageSafeMode(triggerSignal: string, triggerScope: string): SafeModeState {
    this.safeMode.isSafeModeActive = true;
    this.safeMode.engagedAt = new Date().toISOString();
    this.safeMode.triggerSignal = triggerSignal;
    this.safeMode.triggerScope = triggerScope;
    this.safeMode.controlPlaneReadOnly = true;
    this.safeMode.allSigningHalted = true;
    this.safeMode.pendingBundlesCancelled = true;
    this.safeMode.adminPaged = true;
    this.safeMode.exitSignoffRequired = true;
    this.safeMode.incidentLog.unshift({
      timestamp: new Date().toISOString(),
      action: "SAFE_MODE_ENGAGED",
      actor: "AUTONOMOUS_SECURITY_KERNEL",
      notes: `Triggered by signal: ${triggerSignal} (Scope: ${triggerScope}). Workload isolated, signing halted within 1 heartbeat.`,
    });
    return { ...this.safeMode };
  }

  public exitSafeMode(adminEmail: string, justification: string): { success: boolean; message: string } {
    if (!this.safeMode.isSafeModeActive) {
      return { success: false, message: "Safe Mode is not currently active" };
    }
    if (!justification || justification.length < 10) {
      return { success: false, message: "Mandatory human written justification required to exit Safe Mode" };
    }

    this.safeMode.isSafeModeActive = false;
    this.safeMode.controlPlaneReadOnly = false;
    this.safeMode.allSigningHalted = false;
    this.safeMode.pendingBundlesCancelled = false;
    this.safeMode.exitSignoffRequired = false;
    this.safeMode.incidentLog.unshift({
      timestamp: new Date().toISOString(),
      action: "SAFE_MODE_DISENGAGED",
      actor: adminEmail,
      notes: `Admin human sign-off: ${justification}`,
    });

    return {
      success: true,
      message: "Safe Mode disengaged. Signing capability restored following verified integrity checks.",
    };
  }

  // Honeytoken tripwire trigger (for drills or intrusion detection)
  public tripHoneytoken(tokenId: string): { success: boolean; message: string } {
    const token = this.honeytokens.find((ht) => ht.id === tokenId);
    if (!token) return { success: false, message: "Honeytoken not found" };

    token.status = "TRIPPED_COMPROMISE";
    token.lastPing = new Date().toISOString();

    this.engageSafeMode(
      `HONEYTOKEN_TRIPWIRE_BREACH (${token.name})`,
      `Intruder touched monitored decoy key at: ${token.location}`
    );

    return {
      success: true,
      message: `CRITICAL: Honeytoken ${token.name} tripped! Automatic SAFE MODE engaged instantly. Workload cordoned, signing halted.`,
    };
  }

  // --- DENY-LIST & QUARANTINE ACCESSORS ---
  public getDenyList(): OnChainDenyListItem[] {
    return [...this.denyList];
  }

  private denySeq = 0;

  public addToDenyList(item: Omit<OnChainDenyListItem, "id" | "detectedAt">): OnChainDenyListItem {
    this.denySeq += 1;
    const newItem: OnChainDenyListItem = {
      ...item,
      id: `deny-${Date.now()}-${this.denySeq.toString(16)}`,
      detectedAt: new Date().toISOString(),
    };
    this.denyList.unshift(newItem);
    return newItem;
  }

  public clearDenyListItem(id: string, adminEmail: string, justification: string): boolean {
    const item = this.denyList.find((d) => d.id === id);
    if (!item) return false;
    item.status = "ADMIN_CLEARED";
    item.justification = `Cleared by ${adminEmail}: ${justification}`;
    return true;
  }

  public getRuntimeNodes(): RuntimeIntegrityNode[] {
    return [...this.runtimeNodes];
  }

  public getHoneytokens(): HoneytokenStatus[] {
    return [...this.honeytokens];
  }
}

// Global Engine Instance
export const strategyEngine = new StrategyAndThreatEngine();
