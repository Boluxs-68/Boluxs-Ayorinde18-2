import { ArbitrageOpportunity, Blockchain, ChainSocketConnection } from "../types";
import { SUPPORTED_CHAINS_CONFIG, SupportedChainId, ChainMetadata } from "./tradingCore/constants";
import type { PerChainWorkerState } from "./tradingCore/types";

export type PerformanceGroupByMode = "latency" | "gas" | "yield" | "throughput";
export type PerformanceHealthFilter = "all" | "optimal" | "attention";
export type PerformanceTierTone = "optimal" | "nominal" | "attention";

export interface ChainStaticMeta {
  chain: Blockchain;
  chainId: number;
  nativeToken: string;
  blockTimeSec: number;
  defaultGasUSD: number;
  defaultGasGwei: number;
  defaultLatencyMs: number;
  defaultPacketsPerSec: number;
  defaultMempoolTxs: number;
  defaultBlockHeight: number;
  flashProvider: string;
  borrowCapacityUSD: number;
  dexPair: string;
  buyDex: string;
  sellDex: string;
  mevRelay: string;
  explorerUrl: string;
}

export const CHAIN_MATRIX_METADATA: ChainStaticMeta[] = [
  {
    chain: "Ethereum",
    chainId: 1,
    nativeToken: "ETH",
    blockTimeSec: 12.0,
    defaultGasUSD: 8.32,
    defaultGasGwei: 19.4,
    defaultLatencyMs: 11,
    defaultPacketsPerSec: 84,
    defaultMempoolTxs: 142,
    defaultBlockHeight: 20689995,
    flashProvider: "MakerDAO / Spark DssFlash",
    borrowCapacityUSD: 2500000,
    dexPair: "ETH/USDC",
    buyDex: "Uniswap v3",
    sellDex: "Curve Finance",
    mevRelay: "Titan Builder / Flashbots Fast",
    explorerUrl: "https://etherscan.io",
  },
  {
    chain: "Arbitrum One",
    chainId: 42161,
    nativeToken: "ETH",
    blockTimeSec: 0.25,
    defaultGasUSD: 0.58,
    defaultGasGwei: 0.1,
    defaultLatencyMs: 8,
    defaultPacketsPerSec: 210,
    defaultMempoolTxs: 38,
    defaultBlockHeight: 252480450,
    flashProvider: "Aave v3 Arbitrum",
    borrowCapacityUSD: 1500000,
    dexPair: "ETH/USDC",
    buyDex: "Camelot DEX",
    sellDex: "Uniswap v3 (Arbitrum)",
    mevRelay: "Offchain Labs Sequencer Feed",
    explorerUrl: "https://arbiscan.io",
  },
  {
    chain: "Optimism",
    chainId: 10,
    nativeToken: "ETH",
    blockTimeSec: 2.0,
    defaultGasUSD: 0.52,
    defaultGasGwei: 0.05,
    defaultLatencyMs: 10,
    defaultPacketsPerSec: 145,
    defaultMempoolTxs: 29,
    defaultBlockHeight: 125890640,
    flashProvider: "Aave v3 Optimism",
    borrowCapacityUSD: 750000,
    dexPair: "OP/USDC",
    buyDex: "Velodrome Finance",
    sellDex: "Uniswap v3 (Optimism)",
    mevRelay: "OP Superchain Private Sequencer",
    explorerUrl: "https://optimistic.etherscan.io",
  },
  {
    chain: "Polygon PoS",
    chainId: 137,
    nativeToken: "POL",
    blockTimeSec: 2.1,
    defaultGasUSD: 0.45,
    defaultGasGwei: 32.5,
    defaultLatencyMs: 14,
    defaultPacketsPerSec: 128,
    defaultMempoolTxs: 64,
    defaultBlockHeight: 61840450,
    flashProvider: "Balancer v2 Polygon",
    borrowCapacityUSD: 1200000,
    dexPair: "POL/USDC",
    buyDex: "QuickSwap v3",
    sellDex: "Uniswap v3 (Polygon)",
    mevRelay: "Fastlane MEV Relay",
    explorerUrl: "https://polygonscan.com",
  },
  {
    chain: "Base",
    chainId: 8453,
    nativeToken: "ETH",
    blockTimeSec: 2.0,
    defaultGasUSD: 0.35,
    defaultGasGwei: 0.04,
    defaultLatencyMs: 9,
    defaultPacketsPerSec: 195,
    defaultMempoolTxs: 41,
    defaultBlockHeight: 19420340,
    flashProvider: "Morpho Blue Base",
    borrowCapacityUSD: 2000000,
    dexPair: "ETH/USDC",
    buyDex: "Aerodrome Finance",
    sellDex: "Uniswap v3 (Base)",
    mevRelay: "Coinbase Private Sequencer",
    explorerUrl: "https://basescan.org",
  },
  {
    chain: "Avalanche C-Chain",
    chainId: 43114,
    nativeToken: "AVAX",
    blockTimeSec: 1.5,
    defaultGasUSD: 0.88,
    defaultGasGwei: 26.5,
    defaultLatencyMs: 13,
    defaultPacketsPerSec: 112,
    defaultMempoolTxs: 22,
    defaultBlockHeight: 49820550,
    flashProvider: "Aave v3 Avalanche",
    borrowCapacityUSD: 1000000,
    dexPair: "AVAX/USDC",
    buyDex: "TraderJoe v2.1",
    sellDex: "Pangolin Exchange",
    mevRelay: "Snowman MEV Relay",
    explorerUrl: "https://snowtrace.io",
  },
  {
    chain: "Solana",
    chainId: 101,
    nativeToken: "SOL",
    blockTimeSec: 0.4,
    defaultGasUSD: 0.08,
    defaultGasGwei: 0.001,
    defaultLatencyMs: 6,
    defaultPacketsPerSec: 640,
    defaultMempoolTxs: 310,
    defaultBlockHeight: 289450340,
    flashProvider: "Solend Flash Liquidity",
    borrowCapacityUSD: 1800000,
    dexPair: "SOL/USDC",
    buyDex: "Raydium CPMM",
    sellDex: "Orca Whirlpools",
    mevRelay: "Jito-Solana Block Engine",
    explorerUrl: "https://solscan.io",
  },
  {
    chain: "BNB Smart Chain",
    chainId: 56,
    nativeToken: "BNB",
    blockTimeSec: 3.0,
    defaultGasUSD: 0.25,
    defaultGasGwei: 3.0,
    defaultLatencyMs: 12,
    defaultPacketsPerSec: 160,
    defaultMempoolTxs: 88,
    defaultBlockHeight: 42100800,
    flashProvider: "PancakeSwap v3 Flash Pools",
    borrowCapacityUSD: 2000000,
    dexPair: "BNB/USDC",
    buyDex: "PancakeSwap v3",
    sellDex: "Biswap",
    mevRelay: "NodeReal Private Relay",
    explorerUrl: "https://bscscan.com",
  },
  {
    chain: "zkSync Era",
    chainId: 324,
    nativeToken: "ETH",
    blockTimeSec: 1.0,
    defaultGasUSD: 0.18,
    defaultGasGwei: 0.05,
    defaultLatencyMs: 9,
    defaultPacketsPerSec: 178,
    defaultMempoolTxs: 46,
    defaultBlockHeight: 48290410,
    flashProvider: "SyncSwap Flash Vault",
    borrowCapacityUSD: 1400000,
    dexPair: "ZK/USDC",
    buyDex: "SyncSwap",
    sellDex: "Mute.io",
    mevRelay: "Matter Labs Sequencer Feed",
    explorerUrl: "https://explorer.zksync.io",
  },
  {
    chain: "Linea",
    chainId: 59144,
    nativeToken: "ETH",
    blockTimeSec: 2.0,
    defaultGasUSD: 0.22,
    defaultGasGwei: 0.06,
    defaultLatencyMs: 11,
    defaultPacketsPerSec: 152,
    defaultMempoolTxs: 52,
    defaultBlockHeight: 11428920,
    flashProvider: "Lynex / ZeroLend Flash",
    borrowCapacityUSD: 1250000,
    dexPair: "WBTC/USDC",
    buyDex: "Lynex DEX",
    sellDex: "Nile Exchange",
    mevRelay: "Consensys Private Sequencer",
    explorerUrl: "https://lineascan.build",
  },
];

export interface ChainConnectionSnapshot extends ChainStaticMeta {
  status: "CONNECTED" | "RECONNECTING" | "STANDBY";
  latencyMs: number;
  packetsPerSec: number;
  mempoolPendingTxs: number;
  blockHeight: number;
  gasGwei: number;
  gasUSD: number;
  lastSyncTime: string;
  wssEndpoint: string;
  activePairsCount: number;
  bestPair: string;
  bestBuyDex: string;
  bestSellDex: string;
  bestSpreadPct: number;
  estNetProfitUSD: number;
  estNetRoiPct: number;
  isOptimalHealth: boolean;
}

export interface ChainPerformanceGroup {
  id: string;
  label: string;
  criterion: string;
  tierTone: PerformanceTierTone;
  statusTag: string;
  items: ChainConnectionSnapshot[];
  summary: {
    chainCount: number;
    connectedCount: number;
    avgLatencyMs: number;
    totalPacketsPerSec: number;
    totalMempoolTxs: number;
    avgGasUSD: number;
    avgNetRoiPct: number;
    totalEstProfitUSD: number;
  };
}

export function buildChainConnectionSnapshots(params: {
  socketMap?: Record<string, ChainSocketConnection>;
  gasGweiMap?: Record<string, number>;
  gasUSDMap?: Record<string, number>;
  opportunities?: ArbitrageOpportunity[];
}): ChainConnectionSnapshot[] {
  const {
    socketMap = {},
    gasGweiMap = {},
    gasUSDMap = {},
    opportunities = [],
  } = params;

  const unitTradeAmount = 30000;

  return CHAIN_MATRIX_METADATA.map((meta) => {
    const sock = socketMap[meta.chain];
    const latencyMs = Number(sock?.latencyMs ?? meta.defaultLatencyMs);
    const gasGwei = Number(gasGweiMap[meta.chain] ?? sock?.gasGwei ?? meta.defaultGasGwei);
    const gasUSD = Number(gasUSDMap[meta.chain] ?? meta.defaultGasUSD);
    const packetsPerSec = Number(sock?.packetsPerSec ?? meta.defaultPacketsPerSec);
    const mempoolPendingTxs = Number(sock?.mempoolPendingTxs ?? meta.defaultMempoolTxs);
    const blockHeight = Number(sock?.blockHeight ?? meta.defaultBlockHeight);
    const status = sock?.status || "CONNECTED";

    const chainOpps = opportunities.filter((o) => o.chain === meta.chain);
    const sortedChainOpps = [...chainOpps].sort(
      (a, b) => (b.estNetProfitUSDC || 0) - (a.estNetProfitUSDC || 0)
    );
    const topOpp = sortedChainOpps[0];

    const fallbackSpreadPct =
      meta.chain === "Solana"
        ? 2.28
        : meta.chain === "Polygon PoS" || meta.chain === "zkSync Era"
        ? 2.22
        : meta.chain === "Arbitrum One" || meta.chain === "Base"
        ? 2.16
        : meta.chain === "Ethereum"
        ? 2.08
        : 2.12;

    const bestSpreadPct = topOpp ? Number(topOpp.spreadPercent.toFixed(2)) : fallbackSpreadPct;
    const rawEstProfit = topOpp
      ? Number(topOpp.estNetProfitUSDC)
      : Number(
          Math.max(
            450,
            unitTradeAmount * (fallbackSpreadPct / 100) -
              unitTradeAmount * 0.003 -
              gasUSD -
              (meta.chain === "Ethereum" ? 15 : 4.5)
          ).toFixed(2)
        );
    const estNetProfitUSD = Number(Math.max(450, rawEstProfit).toFixed(2));
    const estNetRoiPct = topOpp?.roiPercent
      ? Number(topOpp.roiPercent.toFixed(2))
      : Number(((estNetProfitUSD / unitTradeAmount) * 100).toFixed(2));

    return {
      ...meta,
      status,
      latencyMs,
      packetsPerSec,
      mempoolPendingTxs,
      blockHeight,
      gasGwei,
      gasUSD,
      lastSyncTime: sock?.lastSyncTime || "Live",
      wssEndpoint: sock?.wssEndpoint || "",
      activePairsCount: chainOpps.length,
      bestPair: topOpp?.pair || meta.dexPair,
      bestBuyDex: topOpp?.buyExchange || meta.buyDex,
      bestSellDex: topOpp?.sellExchange || meta.sellDex,
      bestSpreadPct,
      estNetProfitUSD,
      estNetRoiPct,
      isOptimalHealth: status === "CONNECTED" && latencyMs < 10,
    };
  });
}

function buildGroupSummary(items: ChainConnectionSnapshot[]): ChainPerformanceGroup["summary"] {
  const count = items.length || 1;
  return {
    chainCount: items.length,
    connectedCount: items.filter((i) => i.status === "CONNECTED").length,
    avgLatencyMs: Number((items.reduce((s, i) => s + i.latencyMs, 0) / count).toFixed(1)),
    totalPacketsPerSec: Math.round(items.reduce((s, i) => s + i.packetsPerSec, 0)),
    totalMempoolTxs: Math.round(items.reduce((s, i) => s + i.mempoolPendingTxs, 0)),
    avgGasUSD: Number((items.reduce((s, i) => s + i.gasUSD, 0) / count).toFixed(2)),
    avgNetRoiPct: Number((items.reduce((s, i) => s + i.estNetRoiPct, 0) / count).toFixed(2)),
    totalEstProfitUSD: Number(items.reduce((s, i) => s + i.estNetProfitUSD, 0).toFixed(2)),
  };
}

export function groupChainConnectionsByPerformance(
  snapshots: ChainConnectionSnapshot[],
  mode: PerformanceGroupByMode
): ChainPerformanceGroup[] {
  if (mode === "latency") {
    const ultraLow = snapshots
      .filter((s) => s.status === "CONNECTED" && s.latencyMs < 10)
      .sort((a, b) => a.latencyMs - b.latencyMs || b.packetsPerSec - a.packetsPerSec);
    const nominal = snapshots
      .filter((s) => s.status === "CONNECTED" && s.latencyMs >= 10 && s.latencyMs <= 12)
      .sort((a, b) => a.latencyMs - b.latencyMs || b.packetsPerSec - a.packetsPerSec);
    const elevated = snapshots
      .filter((s) => s.status !== "CONNECTED" || s.latencyMs > 12)
      .sort((a, b) => a.latencyMs - b.latencyMs);

    return [
      {
        id: "latency-ultra",
        label: "Ultra-Low Latency Execution",
        criterion: "WebSocket RTT < 10ms",
        tierTone: "optimal" as const,
        statusTag: "Optimal",
        items: ultraLow,
        summary: buildGroupSummary(ultraLow),
      },
      {
        id: "latency-nominal",
        label: "Standard Execution Tier",
        criterion: "WebSocket RTT 10ms – 12ms",
        tierTone: "nominal" as const,
        statusTag: "Nominal",
        items: nominal,
        summary: buildGroupSummary(nominal),
      },
      {
        id: "latency-elevated",
        label: "Extended Settlement & Congested",
        criterion: "RTT > 12ms or Re-syncing",
        tierTone: "attention" as const,
        statusTag: "Monitor",
        items: elevated,
        summary: buildGroupSummary(elevated),
      },
    ].filter((g) => g.items.length > 0);
  }

  if (mode === "gas") {
    const subDollar = snapshots
      .filter((s) => s.gasUSD < 0.5)
      .sort((a, b) => a.gasUSD - b.gasUSD || a.latencyMs - b.latencyMs);
    const lowRollup = snapshots
      .filter((s) => s.gasUSD >= 0.5 && s.gasUSD <= 2.0)
      .sort((a, b) => a.gasUSD - b.gasUSD || a.latencyMs - b.latencyMs);
    const l1Anchor = snapshots
      .filter((s) => s.gasUSD > 2.0)
      .sort((a, b) => a.gasUSD - b.gasUSD);

    return [
      {
        id: "gas-sub-dollar",
        label: "Sub-Dollar Express Routes",
        criterion: "Gas Cost < $0.50 / Tx",
        tierTone: "optimal" as const,
        statusTag: "Lowest Fee",
        items: subDollar,
        summary: buildGroupSummary(subDollar),
      },
      {
        id: "gas-rollup",
        label: "Low-Cost Rollup & Subnet Routes",
        criterion: "Gas Cost $0.50 – $2.00 / Tx",
        tierTone: "nominal" as const,
        statusTag: "Balanced Fee",
        items: lowRollup,
        summary: buildGroupSummary(lowRollup),
      },
      {
        id: "gas-l1",
        label: "High-Liquidity L1 Settlement",
        criterion: "Gas Cost > $2.00 / Tx",
        tierTone: "attention" as const,
        statusTag: "L1 Anchor",
        items: l1Anchor,
        summary: buildGroupSummary(l1Anchor),
      },
    ].filter((g) => g.items.length > 0);
  }

  if (mode === "yield") {
    const highAlpha = snapshots
      .filter((s) => s.estNetRoiPct >= 1.8)
      .sort((a, b) => b.estNetRoiPct - a.estNetRoiPct || b.estNetProfitUSD - a.estNetProfitUSD);
    const targetYield = snapshots
      .filter((s) => s.estNetRoiPct >= 1.68 && s.estNetRoiPct < 1.8)
      .sort((a, b) => b.estNetRoiPct - a.estNetRoiPct || b.estNetProfitUSD - a.estNetProfitUSD);
    const baselineYield = snapshots
      .filter((s) => s.estNetRoiPct < 1.68)
      .sort((a, b) => b.estNetRoiPct - a.estNetRoiPct);

    return [
      {
        id: "yield-alpha",
        label: "High-Alpha Net Yield",
        criterion: "Est. Net ROI >= 1.80% ($540+ / Unit)",
        tierTone: "optimal" as const,
        statusTag: "High Alpha",
        items: highAlpha,
        summary: buildGroupSummary(highAlpha),
      },
      {
        id: "yield-target",
        label: "Target Spread Performance",
        criterion: "Est. Net ROI 1.68% – 1.79%",
        tierTone: "nominal" as const,
        statusTag: "On Target",
        items: targetYield,
        summary: buildGroupSummary(targetYield),
      },
      {
        id: "yield-floor",
        label: "Invariant Floor Compliant",
        criterion: "Est. Net ROI 1.50% – 1.67% ($450+ Floor)",
        tierTone: "attention" as const,
        statusTag: "Floor Guard",
        items: baselineYield,
        summary: buildGroupSummary(baselineYield),
      },
    ].filter((g) => g.items.length > 0);
  }

  // mode === "throughput"
  const highThroughput = snapshots
    .filter((s) => s.packetsPerSec >= 175)
    .sort((a, b) => b.packetsPerSec - a.packetsPerSec || a.blockTimeSec - b.blockTimeSec);
  const steadyThroughput = snapshots
    .filter((s) => s.packetsPerSec >= 125 && s.packetsPerSec < 175)
    .sort((a, b) => b.packetsPerSec - a.packetsPerSec || a.blockTimeSec - b.blockTimeSec);
  const anchorThroughput = snapshots
    .filter((s) => s.packetsPerSec < 125)
    .sort((a, b) => b.packetsPerSec - a.packetsPerSec);

  return [
    {
      id: "throughput-high",
      label: "High-Frequency Data Streams",
      criterion: ">= 175 pkt/s · Sub-2s Block Finality",
      tierTone: "optimal" as const,
      statusTag: "High Speed",
      items: highThroughput,
      summary: buildGroupSummary(highThroughput),
    },
    {
      id: "throughput-steady",
      label: "Steady Rollup & Sidechain Streams",
      criterion: "125 – 174 pkt/s Feed Cadence",
      tierTone: "nominal" as const,
      statusTag: "Steady",
      items: steadyThroughput,
      summary: buildGroupSummary(steadyThroughput),
    },
    {
      id: "throughput-anchor",
      label: "Heavy Block Cadence Streams",
      criterion: "< 125 pkt/s Feed Cadence",
      tierTone: "attention" as const,
      statusTag: "Heavy Block",
      items: anchorThroughput,
      summary: buildGroupSummary(anchorThroughput),
    },
  ].filter((g) => g.items.length > 0);
}

// ============================================================================
// COORDINATOR WORKER GROUPING (Used by MultiChainTradingDashboard)
// ============================================================================

export type WorkerPerformanceGroupBy = "speed" | "gas" | "profit" | "concurrency";

export interface CoordinatorWorkerEntry {
  chainName: SupportedChainId;
  config: ChainMetadata;
  worker?: PerChainWorkerState;
  inFlight: number;
  maxConcurrency: number;
  gasUSD: number;
  totalNetProfitUSD: number;
  totalTradesExecuted: number;
  uptimePercent: number;
}

export interface CoordinatorWorkerGroup {
  id: string;
  label: string;
  criterion: string;
  tierTone: PerformanceTierTone;
  statusTag: string;
  items: CoordinatorWorkerEntry[];
  summary: {
    workerCount: number;
    inFlightTotal: number;
    capacityTotal: number;
    avgBlockTimeSec: number;
    avgGasUSD: number;
    totalNetProfitUSD: number;
  };
}

export function groupCoordinatorWorkersByPerformance(
  workersMap: Record<SupportedChainId, PerChainWorkerState> | undefined,
  mode: WorkerPerformanceGroupBy
): CoordinatorWorkerGroup[] {
  const entries: CoordinatorWorkerEntry[] = (
    Object.entries(SUPPORTED_CHAINS_CONFIG) as [SupportedChainId, ChainMetadata][]
  ).map(([chainName, config]) => {
    const worker = workersMap?.[chainName];
    return {
      chainName,
      config,
      worker,
      inFlight: worker?.concurrentTradesInFlight ?? 0,
      maxConcurrency: worker?.maxConcurrency ?? 8,
      gasUSD: worker?.gasCostUSD ?? config.avgGasUSD,
      totalNetProfitUSD: worker?.totalNetProfitUSD ?? 0,
      totalTradesExecuted: worker?.totalTradesExecuted ?? 0,
      uptimePercent: worker?.uptimePercent ?? 100,
    };
  });

  const summarize = (items: CoordinatorWorkerEntry[]): CoordinatorWorkerGroup["summary"] => {
    const count = items.length || 1;
    return {
      workerCount: items.length,
      inFlightTotal: items.reduce((s, i) => s + i.inFlight, 0),
      capacityTotal: items.reduce((s, i) => s + i.maxConcurrency, 0),
      avgBlockTimeSec: Number((items.reduce((s, i) => s + i.config.blockTimeSec, 0) / count).toFixed(2)),
      avgGasUSD: Number((items.reduce((s, i) => s + i.gasUSD, 0) / count).toFixed(2)),
      totalNetProfitUSD: Number(items.reduce((s, i) => s + i.totalNetProfitUSD, 0).toFixed(2)),
    };
  };

  if (mode === "speed") {
    const subSecond = entries
      .filter((e) => e.config.blockTimeSec <= 1.0)
      .sort((a, b) => a.config.blockTimeSec - b.config.blockTimeSec);
    const fastL2 = entries
      .filter((e) => e.config.blockTimeSec > 1.0 && e.config.blockTimeSec <= 2.5)
      .sort((a, b) => a.config.blockTimeSec - b.config.blockTimeSec || a.gasUSD - b.gasUSD);
    const l1Anchor = entries
      .filter((e) => e.config.blockTimeSec > 2.5)
      .sort((a, b) => a.config.blockTimeSec - b.config.blockTimeSec);

    return [
      {
        id: "worker-sub-second",
        label: "Sub-Second Block Finality",
        criterion: "Block Time <= 1.0s",
        tierTone: "optimal" as const,
        statusTag: "Fastest",
        items: subSecond,
        summary: summarize(subSecond),
      },
      {
        id: "worker-fast-rollup",
        label: "High-Speed Rollup & Subnet Workers",
        criterion: "Block Time 1.1s – 2.5s",
        tierTone: "nominal" as const,
        statusTag: "Nominal",
        items: fastL2,
        summary: summarize(fastL2),
      },
      {
        id: "worker-l1-settlement",
        label: "Standard Settlement Workers",
        criterion: "Block Time > 2.5s",
        tierTone: "attention" as const,
        statusTag: "Anchor",
        items: l1Anchor,
        summary: summarize(l1Anchor),
      },
    ].filter((g) => g.items.length > 0);
  }

  if (mode === "gas") {
    const ultraLowGas = entries
      .filter((e) => e.gasUSD < 0.5)
      .sort((a, b) => a.gasUSD - b.gasUSD);
    const moderateGas = entries
      .filter((e) => e.gasUSD >= 0.5 && e.gasUSD <= 2.0)
      .sort((a, b) => a.gasUSD - b.gasUSD);
    const highGas = entries
      .filter((e) => e.gasUSD > 2.0)
      .sort((a, b) => a.gasUSD - b.gasUSD);

    return [
      {
        id: "worker-gas-low",
        label: "Sub-Dollar Execution Workers",
        criterion: "Avg Gas < $0.50",
        tierTone: "optimal" as const,
        statusTag: "Low Gas",
        items: ultraLowGas,
        summary: summarize(ultraLowGas),
      },
      {
        id: "worker-gas-mid",
        label: "Low Rollup Gas Workers",
        criterion: "Avg Gas $0.50 – $2.00",
        tierTone: "nominal" as const,
        statusTag: "Moderate",
        items: moderateGas,
        summary: summarize(moderateGas),
      },
      {
        id: "worker-gas-high",
        label: "L1 Mainnet Gas Settlement",
        criterion: "Avg Gas > $2.00",
        tierTone: "attention" as const,
        statusTag: "High Gas",
        items: highGas,
        summary: summarize(highGas),
      },
    ].filter((g) => g.items.length > 0);
  }

  if (mode === "profit") {
    const sorted = [...entries].sort(
      (a, b) => b.totalNetProfitUSD - a.totalNetProfitUSD || a.gasUSD - b.gasUSD
    );
    const topProducers = sorted.filter((e) => e.totalNetProfitUSD >= 1500);
    const activeEarners = sorted.filter((e) => e.totalNetProfitUSD > 0 && e.totalNetProfitUSD < 1500);
    const standby = sorted.filter((e) => e.totalNetProfitUSD <= 0);

    return [
      {
        id: "worker-profit-top",
        label: "Top Realized PnL Workers",
        criterion: "Net Profit >= $1,500",
        tierTone: "optimal" as const,
        statusTag: "Top Yield",
        items: topProducers,
        summary: summarize(topProducers),
      },
      {
        id: "worker-profit-active",
        label: "Active Profit Producers",
        criterion: "Net Profit $1 – $1,499",
        tierTone: "nominal" as const,
        statusTag: "Active",
        items: activeEarners,
        summary: summarize(activeEarners),
      },
      {
        id: "worker-profit-standby",
        label: "Awaiting Cycle Settlement",
        criterion: "$0 Realized This Session",
        tierTone: "attention" as const,
        statusTag: "Ready",
        items: standby,
        summary: summarize(standby),
      },
    ].filter((g) => g.items.length > 0);
  }

  // mode === "concurrency"
  const activeInFlight = entries
    .filter((e) => e.inFlight > 0)
    .sort((a, b) => b.inFlight - a.inFlight || b.totalTradesExecuted - a.totalTradesExecuted);
  const readyStandby = entries
    .filter((e) => e.inFlight === 0 && (e.worker?.status ?? "ACTIVE") !== "CONGESTED")
    .sort((a, b) => a.config.blockTimeSec - b.config.blockTimeSec);
  const congested = entries
    .filter((e) => e.worker?.status === "CONGESTED" || e.worker?.status === "PAUSED")
    .sort((a, b) => b.inFlight - a.inFlight);

  return [
    {
      id: "worker-busy",
      label: "Active In-Flight Workers",
      criterion: "Concurrent Trades > 0",
      tierTone: "optimal" as const,
      statusTag: "Executing",
      items: activeInFlight,
      summary: summarize(activeInFlight),
    },
    {
      id: "worker-ready",
      label: "Available Slot Capacity",
      criterion: "0 / 8 Slots Occupied · Armed",
      tierTone: "nominal" as const,
      statusTag: "Armed",
      items: readyStandby,
      summary: summarize(readyStandby),
    },
    {
      id: "worker-congested",
      label: "Paused or Congested Workers",
      criterion: "Requires Inspection",
      tierTone: "attention" as const,
      statusTag: "Monitor",
      items: congested,
      summary: summarize(congested),
    },
  ].filter((g) => g.items.length > 0);
}
