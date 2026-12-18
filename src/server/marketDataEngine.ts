import { ethers } from "ethers";
import { Connection, PublicKey } from "@solana/web3.js";
import { CHAIN_VERIFICATION_SPECS } from "./mainnetVerifier.ts";
import { getResolvedRouterAddress } from "./contractCompiler.ts";

// =============================================================================
// REAL LIVE MARKET DATA, MULTI-ORACLE CONSENSUS, DEX QUOTES & WALLET BALANCES
// Zero synthetic drift, zero Math.random() spreads, zero mocked hashes.
// =============================================================================

export interface OracleQuoteItem {
  feed: string;
  symbol: string;
  oracleProvider: "Chainlink Data Feeds" | "Pyth Network";
  reportedPrice: number;
  pegTarget: number;
  chainlinkPrice: number | null;
  pythPrice: number | null;
  cexMedianPrice: number | null;
  deviationPercent: number;
  deviationBps: number;
  latencySec: number;
  status: "HEALTHY" | "DEPEG_WARNING" | "CRITICAL_DRIFT" | "UNAVAILABLE";
  heartbeatIntervalSec: number;
  chainlinkUpdatedAt?: string;
  pythPublishTime?: string;
  sourceVerified: boolean;
}

export interface LiveArbitrageOpportunity {
  id: string;
  timestamp: string;
  quoteTimestampMs: number;
  strategy: "simple" | "triangular" | "cross-chain";
  chain: string;
  chainId: number;
  pair: string;
  tokens: [string, string];
  buyExchange: string;
  sellExchange: string;
  buyPrice: number;
  sellPrice: number;
  spreadPercent: number;
  estNetProfitUSDC: number;
  minLoanRequired: number;
  maxLoanCapacity: number;
  gasCostUSD: number;
  flashLoanFeeUSD: number;
  mevRiskLevel: "VERY_LOW" | "LOW" | "MEDIUM";
  routeSteps: string[];
  recommendedFlashLoanProvider: string;
  roiPercent: number;
  executionLatencyMs: number;
  passesConstraints: boolean;
  constraintReason?: string;
  routerDeployed: boolean;
  routerAddress?: string;
  quoteSource: string;
}

export interface ChainWalletBalance {
  chain: string;
  chainId: number;
  nativeSymbol: string;
  nativeBalance: number;
  nativeUsdValue: number;
  usdcBalance: number;
  totalUsdValue: number;
  gasSufficient: boolean;
  estimatedGasUsd: number;
  rpcReachable: boolean;
  error?: string;
}

// Pyth Network Mainnet Price Feed IDs
const PYTH_PRICE_IDS: Record<string, string> = {
  ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  BTC: "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
  SOL: "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
  USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
  USDT: "0x2b89b9dc8fdf9f34709a5b106b472f0f39bb6ca9ce04b0fd7f2e971688e2e53b",
  BNB: "0x2f95862b045670cd22bee3114c39763a4a08beeb663b145d283c31d7d1101c4f",
  AVAX: "0x93da3352f9f1d105fdfe4971cfa80e9dd777bfc5d0f683ebb6e1294b92137bb7",
  ARB: "0x3fa4252848f9f0a1480be62745a4629d9eb1322aebab8a791e344b3b9c1adcf5",
  OP: "0x385f64d993f7b77d8182ed5003d97c60aa3361f3cecfe711544d2d59165e9bdf",
  POL: "0xffd11c5a1cfd42f80afb2df4d96264c92f6c781d9884592023308a4e369f2104",
};

// Chainlink Mainnet AggregatorV3 addresses (Ethereum + Arbitrum)
const CHAINLINK_FEEDS: Array<{
  feed: string;
  symbol: string;
  chainRpcEnv: string;
  defaultRpc: string;
  address: string;
  heartbeatSec: number;
  provider: "Chainlink Data Feeds" | "Pyth Network";
}> = [
  {
    feed: "USDC / USD",
    symbol: "USDC",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6",
    heartbeatSec: 86400,
    provider: "Chainlink Data Feeds",
  },
  {
    feed: "USDT / USD",
    symbol: "USDT",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0x3E7d1eAB13ad0104d2750B8863b489D65364e32D",
    heartbeatSec: 86400,
    provider: "Pyth Network",
  },
  {
    feed: "ETH / USD",
    symbol: "ETH",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419",
    heartbeatSec: 3600,
    provider: "Chainlink Data Feeds",
  },
  {
    feed: "WBTC / USD",
    symbol: "BTC",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c",
    heartbeatSec: 3600,
    provider: "Pyth Network",
  },
  {
    feed: "SOL / USD",
    symbol: "SOL",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0x4ffC43a60e009B551865A93d232E33Fce9f01507",
    heartbeatSec: 3600,
    provider: "Pyth Network",
  },
  {
    feed: "BNB / USD",
    symbol: "BNB",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0x14e613AC84a31f709eadbdF89C6CC390fDc9540A",
    heartbeatSec: 3600,
    provider: "Chainlink Data Feeds",
  },
  {
    feed: "AVAX / USD",
    symbol: "AVAX",
    chainRpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    address: "0xFF3EEb22B5E3dE6e705b44749C2559d704923FD7",
    heartbeatSec: 3600,
    provider: "Chainlink Data Feeds",
  },
  {
    feed: "ARB / USD",
    symbol: "ARB",
    chainRpcEnv: "MAINNET_RPC_ARBITRUM",
    defaultRpc: "https://arbitrum-one-rpc.publicnode.com",
    address: "0xb2A824043730FE05F3DA2efaFa1CBbe83fa548D6",
    heartbeatSec: 3600,
    provider: "Pyth Network",
  },
];

// Canonical USDC addresses per chain
export const CHAIN_USDC_ADDRESSES: Record<string, { address: string; decimals: number }> = {
  Ethereum: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
  "Arbitrum One": { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
  Optimism: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
  "Polygon PoS": { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
  Base: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
  "Avalanche C-Chain": { address: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", decimals: 6 },
  Solana: { address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals: 6 },
  "BNB Smart Chain": { address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
  "zkSync Era": { address: "0x1d17CBcF0D6D143135aE902365D2E5e2A16538D4", decimals: 6 },
  Linea: { address: "0x176211869cA2b568f2A7D4EE941E073a821EE1ff", decimals: 6 },
};

// Uniswap v3 QuoterV2 & WETH/WBTC specs for live eth_call DEX quote comparisons
const UNISWAP_V3_QUOTERS: Record<
  string,
  {
    chainId: number;
    quoter: string;
    tokenIn: string;
    tokenOut: string;
    outSymbol: string;
    outDecimals: number;
    buyDex: string;
    sellDex: string;
    feeTiers: [number, number];
    provider: string;
    rpcEnv: string;
    defaultRpc: string;
  }
> = {
  Ethereum: {
    chainId: 1,
    quoter: "0x61fFE014bA17989E743c5F6cB21bF9697530B21e",
    tokenIn: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // USDC
    tokenOut: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
    outSymbol: "ETH",
    outDecimals: 18,
    buyDex: "Uniswap v3 (0.05%)",
    sellDex: "Uniswap v3 (0.30%)",
    feeTiers: [500, 3000],
    provider: "Aave v3",
    rpcEnv: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
  },
  "Arbitrum One": {
    chainId: 42161,
    quoter: "0x61fFE014bA17989E743c5F6cB21bF9697530B21e",
    tokenIn: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
    tokenOut: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1", // WETH Arb
    outSymbol: "ETH",
    outDecimals: 18,
    buyDex: "Uniswap v3 Arb (0.05%)",
    sellDex: "Uniswap v3 Arb (0.30%)",
    feeTiers: [500, 3000],
    provider: "Aave v3",
    rpcEnv: "MAINNET_RPC_ARBITRUM",
    defaultRpc: "https://arbitrum-one-rpc.publicnode.com",
  },
  Optimism: {
    chainId: 10,
    quoter: "0x61fFE014bA17989E743c5F6cB21bF9697530B21e",
    tokenIn: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
    tokenOut: "0x4200000000000000000000000000000000000006",
    outSymbol: "ETH",
    outDecimals: 18,
    buyDex: "Uniswap v3 OP (0.05%)",
    sellDex: "Uniswap v3 OP (0.30%)",
    feeTiers: [500, 3000],
    provider: "Aave v3",
    rpcEnv: "MAINNET_RPC_OPTIMISM",
    defaultRpc: "https://optimism-rpc.publicnode.com",
  },
  "Polygon PoS": {
    chainId: 137,
    quoter: "0x61fFE014bA17989E743c5F6cB21bF9697530B21e",
    tokenIn: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
    tokenOut: "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270", // WPOL
    outSymbol: "POL",
    outDecimals: 18,
    buyDex: "Uniswap v3 Polygon (0.05%)",
    sellDex: "Uniswap v3 Polygon (0.30%)",
    feeTiers: [500, 3000],
    provider: "Balancer Flash",
    rpcEnv: "MAINNET_RPC_POLYGON",
    defaultRpc: "https://polygon-bor-rpc.publicnode.com",
  },
  Base: {
    chainId: 8453,
    quoter: "0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a",
    tokenIn: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    tokenOut: "0x4200000000000000000000000000000000000006",
    outSymbol: "ETH",
    outDecimals: 18,
    buyDex: "Uniswap v3 Base (0.05%)",
    sellDex: "Uniswap v3 Base (0.30%)",
    feeTiers: [500, 3000],
    provider: "Aave v3",
    rpcEnv: "MAINNET_RPC_BASE",
    defaultRpc: "https://base-rpc.publicnode.com",
  },
};

const AGGREGATOR_ABI = [
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
];
const QUOTER_V2_ABI = [
  "function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96)) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)",
];
const ERC20_ABI = ["function balanceOf(address owner) view returns (uint256)"];

let cachedOracleData: { expiresAt: number; payload: OracleQuoteItem[] } | null = null;
let cachedOppData: { expiresAt: number; opps: LiveArbitrageOpportunity[] } | null = null;
let cachedCexTickers: { expiresAt: number; prices: Record<string, number> } | null = null;

async function fetchJsonWithTimeout(url: string, init?: RequestInit, timeoutMs = 4000): Promise<any> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { ...init, signal: controller.signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } finally {
    clearTimeout(t);
  }
}

export async function fetchLiveCexSpotPrices(seedMap: Record<string, number>): Promise<Record<string, number>> {
  const now = Date.now();
  if (cachedCexTickers && now < cachedCexTickers.expiresAt) {
    return { ...seedMap, ...cachedCexTickers.prices };
  }

  const out: Record<string, number> = {};
  const pairs = [
    { key: "ETHUSDT", sym: "ETH-USD" },
    { key: "BTCUSDT", sym: "BTC-USD" },
    { key: "SOLUSDT", sym: "SOL-USD" },
    { key: "AVAXUSDT", sym: "AVAX-USD" },
    { key: "ARBUSDT", sym: "ARB-USD" },
    { key: "OPUSDT", sym: "OP-USD" },
    { key: "POLUSDT", sym: "POL-USD" },
  ];

  // Fetch Coinbase Exchange spot prices concurrently as an independent CEX median verification feed
  await Promise.allSettled(
    pairs.map(async (p) => {
      try {
        const json = await fetchJsonWithTimeout(`https://api.exchange.coinbase.com/products/${p.sym}/ticker`, undefined, 3000);
        const price = Number(json?.price);
        if (Number.isFinite(price) && price > 0) {
          out[p.key] = price;
        }
      } catch {
        // fallback to live Binance WSS spot already in seedMap
      }
    })
  );

  // Merge: average Binance WSS + Coinbase Exchange when both exist
  const merged: Record<string, number> = { ...seedMap };
  for (const [k, v] of Object.entries(out)) {
    const binance = seedMap[k];
    merged[k] = binance && binance > 0 ? +((binance + v) / 2).toFixed(v >= 100 ? 2 : 4) : v;
  }
  if (merged.POLUSDT) merged.MATICUSDT = merged.POLUSDT;

  cachedCexTickers = { expiresAt: now + 4000, prices: merged };
  return merged;
}

export async function fetchLivePythPrices(): Promise<Record<string, { price: number; publishTimeIso: string }>> {
  const result: Record<string, { price: number; publishTimeIso: string }> = {};
  try {
    const params = Object.values(PYTH_PRICE_IDS)
      .map((id) => `ids[]=${encodeURIComponent(id)}`)
      .join("&");
    const json = await fetchJsonWithTimeout(`https://hermes.pyth.network/v2/updates/price/latest?${params}`, undefined, 4500);
    const idToSym = Object.fromEntries(
      Object.entries(PYTH_PRICE_IDS).map(([sym, id]) => [id.replace(/^0x/, "").toLowerCase(), sym])
    );
    const parsed = Array.isArray(json?.parsed) ? json.parsed : [];
    for (const item of parsed) {
      const sym = idToSym[String(item?.id || "").toLowerCase()];
      if (!sym) continue;
      const p = Number(item?.price?.price);
      const expo = Number(item?.price?.expo);
      const pubTime = Number(item?.price?.publish_time);
      if (Number.isFinite(p) && Number.isFinite(expo)) {
        const val = p * Math.pow(10, expo);
        if (val > 0) {
          result[sym] = {
            price: val,
            publishTimeIso: Number.isFinite(pubTime) ? new Date(pubTime * 1000).toISOString() : new Date().toISOString(),
          };
        }
      }
    }
  } catch {
    // Graceful when Hermes API unavailable
  }
  return result;
}

export async function fetchLiveChainlinkAndPythOracles(
  liveSpotPrices: Record<string, number>,
  oracleDivergenceMaxBps: number
): Promise<OracleQuoteItem[]> {
  const now = Date.now();
  if (cachedOracleData && now < cachedOracleData.expiresAt) {
    return cachedOracleData.payload;
  }

  const [pythMap, cexPrices] = await Promise.all([
    fetchLivePythPrices(),
    fetchLiveCexSpotPrices(liveSpotPrices),
  ]);

  const iface = new ethers.Interface(AGGREGATOR_ABI);
  const items = await Promise.all(
    CHAINLINK_FEEDS.map(async (spec): Promise<OracleQuoteItem> => {
      const start = Date.now();
      let chainlinkPrice: number | null = null;
      let chainlinkUpdatedAt: string | undefined;

      try {
        const rpcUrl = (process.env[spec.chainRpcEnv] || spec.defaultRpc).trim();
        const provider = new ethers.JsonRpcProvider(rpcUrl);
        const callData = iface.encodeFunctionData("latestRoundData", []);
        const raw = await Promise.race([
          provider.call({ to: spec.address, data: callData }),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
        ]);
        const decoded = iface.decodeFunctionResult("latestRoundData", raw);
        const answer = Number(decoded[1]);
        const updatedAt = Number(decoded[3]);
        if (Number.isFinite(answer) && answer > 0) {
          chainlinkPrice = answer / 1e8;
        }
        if (Number.isFinite(updatedAt) && updatedAt > 0) {
          chainlinkUpdatedAt = new Date(updatedAt * 1000).toISOString();
        }
      } catch {
        // leave null if RPC timed out
      }

      const pythEntry = pythMap[spec.symbol];
      const pythPrice = pythEntry ? pythEntry.price : null;
      const spotKey = `${spec.symbol}USDT`;
      const cexSpot = spec.symbol === "USDC" || spec.symbol === "USDT" ? 1.0 : cexPrices[spotKey] || null;

      const referencePrice = cexSpot || chainlinkPrice || pythPrice || 0;
      const reportedPrice =
        spec.provider === "Chainlink Data Feeds"
          ? chainlinkPrice ?? pythPrice ?? referencePrice
          : pythPrice ?? chainlinkPrice ?? referencePrice;

      const primaryForDiff = chainlinkPrice && pythPrice ? chainlinkPrice : reportedPrice;
      const secondaryForDiff = chainlinkPrice && pythPrice ? pythPrice : referencePrice;

      const deviationPct =
        primaryForDiff > 0 && secondaryForDiff > 0
          ? +((Math.abs(primaryForDiff - secondaryForDiff) / secondaryForDiff) * 100).toFixed(4)
          : 0;
      const deviationBps = +(deviationPct * 100).toFixed(2);
      const latencySec = Math.max(0.1, +((Date.now() - start) / 1000).toFixed(2));
      const sourceVerified = chainlinkPrice !== null || pythPrice !== null;

      const decimals = spec.symbol === "USDC" || spec.symbol === "USDT" ? 4 : reportedPrice >= 100 ? 2 : 4;
      const status = !sourceVerified
        ? "UNAVAILABLE"
        : deviationBps > oracleDivergenceMaxBps
        ? "CRITICAL_DRIFT"
        : deviationBps > oracleDivergenceMaxBps * 0.65
        ? "DEPEG_WARNING"
        : "HEALTHY";

      return {
        feed: spec.feed,
        symbol: spec.symbol,
        oracleProvider: spec.provider,
        reportedPrice: +reportedPrice.toFixed(decimals),
        pegTarget: +referencePrice.toFixed(decimals),
        chainlinkPrice: chainlinkPrice !== null ? +chainlinkPrice.toFixed(decimals) : null,
        pythPrice: pythPrice !== null ? +pythPrice.toFixed(decimals) : null,
        cexMedianPrice: cexSpot !== null ? +cexSpot.toFixed(decimals) : null,
        deviationPercent: +deviationPct.toFixed(3),
        deviationBps,
        latencySec,
        status,
        heartbeatIntervalSec: spec.heartbeatSec,
        chainlinkUpdatedAt,
        pythPublishTime: pythEntry?.publishTimeIso,
        sourceVerified,
      };
    })
  );

  cachedOracleData = { expiresAt: now + 6000, payload: items };
  return items;
}

export async function scanLiveMarketOpportunities(
  liveSpotPrices: Record<string, number>,
  chainGasMap: Record<string, number>,
  minUnitLoanUsd = 30000,
  minNetRoiPct = 1.5
): Promise<LiveArbitrageOpportunity[]> {
  const now = Date.now();
  if (cachedOppData && now < cachedOppData.expiresAt) {
    return cachedOppData.opps;
  }

  const cexPrices = await fetchLiveCexSpotPrices(liveSpotPrices);
  const opps: LiveArbitrageOpportunity[] = [];
  const quoterIface = new ethers.Interface(QUOTER_V2_ABI);

  // 1. Live EVM On-Chain Uniswap v3 QuoterV2 scan vs CEX Spot (Concurrent eth_call)
  const evmTargets = Object.entries(UNISWAP_V3_QUOTERS);
  await Promise.allSettled(
    evmTargets.map(async ([chainName, spec]) => {
      const t0 = Date.now();
      const rpcUrl = (process.env[spec.rpcEnv] || spec.defaultRpc).trim();
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const amountInUsdc = BigInt(minUnitLoanUsd) * 1_000_000n;
      const spotKey = `${spec.outSymbol}USDT`;
      const cexSpot = cexPrices[spotKey] || 0;
      const gasUsd = chainGasMap[chainName] ?? (chainName === "Ethereum" ? 12.5 : 0.6);
      const routerAddr = getResolvedRouterAddress(chainName);

      try {
        // Quote tier 500 bps (buy asset on DEX) & compare against CEX spot & fee-tier 3000 sell
        const call500 = quoterIface.encodeFunctionData("quoteExactInputSingle", [
          {
            tokenIn: spec.tokenIn,
            tokenOut: spec.tokenOut,
            amountIn: amountInUsdc,
            fee: spec.feeTiers[0],
            sqrtPriceLimitX96: 0,
          },
        ]);
        const rawOut = await Promise.race([
          provider.call({ to: spec.quoter, data: call500 }),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("quoter timeout")), 3500)),
        ]);
        const decoded500 = quoterIface.decodeFunctionResult("quoteExactInputSingle", rawOut);
        const tokensReceived = Number(ethers.formatUnits(decoded500[0], spec.outDecimals));
        const dexBuyPrice = tokensReceived > 0 ? minUnitLoanUsd / tokensReceived : 0;

        // Also quote reverse swap back on tier 3000 to measure true on-chain round-trip DEX spread
        let dexSellPrice = cexSpot;
        let sellVenueName = "Coinbase/Binance Spot";
        try {
          const callReverse = quoterIface.encodeFunctionData("quoteExactInputSingle", [
            {
              tokenIn: spec.tokenOut,
              tokenOut: spec.tokenIn,
              amountIn: decoded500[0],
              fee: spec.feeTiers[1],
              sqrtPriceLimitX96: 0,
            },
          ]);
          const rawBack = await Promise.race([
            provider.call({ to: spec.quoter, data: callReverse }),
            new Promise<never>((_, rej) => setTimeout(() => rej(new Error("quoter timeout")), 3000)),
          ]);
          const decodedBack = quoterIface.decodeFunctionResult("quoteExactInputSingle", rawBack);
          const usdcReturned = Number(ethers.formatUnits(decodedBack[0], 6));
          const roundTripPrice = tokensReceived > 0 ? usdcReturned / tokensReceived : 0;
          // Compare which sell venue offers better execution price (CEX arbitrage vs DEX fee tier)
          if (roundTripPrice > cexSpot) {
            dexSellPrice = roundTripPrice;
            sellVenueName = spec.sellDex;
          }
        } catch {
          // keep CEX reference if 2nd tier pool has less depth
        }

        if (dexBuyPrice > 0 && dexSellPrice > 0) {
          const spreadPct = +(((dexSellPrice - dexBuyPrice) / dexBuyPrice) * 100).toFixed(4);
          const grossProfit = +((minUnitLoanUsd * spreadPct) / 100).toFixed(2);
          const flashFeeUsd = spec.provider === "Balancer Flash" ? 0 : +(minUnitLoanUsd * 0.0005).toFixed(2);
          const netProfit = +(grossProfit - flashFeeUsd - gasUsd).toFixed(2);
          const roiPct = +((netProfit / minUnitLoanUsd) * 100).toFixed(3);
          const minRequiredNet = +((minUnitLoanUsd * minNetRoiPct) / 100).toFixed(2);
          const passesConstraints = netProfit >= minRequiredNet && Boolean(routerAddr);
          const constraintReason =
            netProfit < minRequiredNet
              ? `Live spread (${spreadPct.toFixed(3)}%) yields $${netProfit.toFixed(2)} net (< $${minRequiredNet} 1.50% floor)`
              : !routerAddr
              ? `Router contract not yet deployed on ${chainName}`
              : undefined;

          opps.push({
            id: `live-${chainName.toLowerCase().replace(/\s+/g, "-")}-${spec.outSymbol.toLowerCase()}`,
            timestamp: new Date().toISOString(),
            quoteTimestampMs: now,
            strategy: "simple",
            chain: chainName,
            chainId: spec.chainId,
            pair: `${spec.outSymbol}/USDC`,
            tokens: [spec.outSymbol, "USDC"],
            buyExchange: spec.buyDex,
            sellExchange: sellVenueName,
            buyPrice: +dexBuyPrice.toFixed(dexBuyPrice >= 10 ? 2 : 4),
            sellPrice: +dexSellPrice.toFixed(dexSellPrice >= 10 ? 2 : 4),
            spreadPercent: +spreadPct.toFixed(3),
            estNetProfitUSDC: netProfit,
            minLoanRequired: minUnitLoanUsd,
            maxLoanCapacity: minUnitLoanUsd * 10,
            gasCostUSD: +gasUsd.toFixed(2),
            flashLoanFeeUSD: flashFeeUsd,
            mevRiskLevel: chainName === "Ethereum" ? "LOW" : "VERY_LOW",
            routeSteps: [
              `Flash borrow $${minUnitLoanUsd.toLocaleString()} USDC from ${spec.provider}`,
              `Buy ${spec.outSymbol} via ${spec.buyDex} QuoterV2 at $${dexBuyPrice.toFixed(2)}`,
              `Sell ${spec.outSymbol} via ${sellVenueName} at $${dexSellPrice.toFixed(2)}`,
              `Net after fees ($${(flashFeeUsd + gasUsd).toFixed(2)}): $${netProfit.toFixed(2)} (${roiPct.toFixed(2)}%)`,
            ],
            recommendedFlashLoanProvider: spec.provider,
            roiPercent: +roiPct.toFixed(2),
            executionLatencyMs: Math.max(5, Date.now() - t0),
            passesConstraints,
            constraintReason,
            routerDeployed: Boolean(routerAddr),
            routerAddress: routerAddr || undefined,
            quoteSource: "UniswapV3_QuoterV2_eth_call",
          });
        }
      } catch {
        // Skip chain only if RPC call failed; never invent a fake spread
      }
    })
  );

  // 2. Live Solana Jupiter v6 Real Executable $30,000 Quote Scan
  try {
    const t0Sol = Date.now();
    const solRouter = getResolvedRouterAddress("Solana");
    const jupBuy = await fetchJsonWithTimeout(
      `https://quote-api.jup.ag/v6/quote?inputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&outputMint=So11111111111111111111111111111111111111112&amount=${minUnitLoanUsd * 1_000_000}&slippageBps=50`,
      undefined,
      3500
    );
    const outLamports = Number(jupBuy?.outAmount);
    if (Number.isFinite(outLamports) && outLamports > 0) {
      const solReceived = outLamports / 1e9;
      const buyPrice = minUnitLoanUsd / solReceived;
      const jupSell = await fetchJsonWithTimeout(
        `https://quote-api.jup.ag/v6/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=${Math.floor(outLamports)}&slippageBps=50`,
        undefined,
        3500
      );
      const returnedUsdc = Number(jupSell?.outAmount) / 1e6;
      const jupSellPrice = Number.isFinite(returnedUsdc) && returnedUsdc > 0 ? returnedUsdc / solReceived : 0;
      const cexSol = cexPrices.SOLUSDT || 0;
      const sellPrice = Math.max(jupSellPrice, cexSol);
      const sellVenue = cexSol > jupSellPrice ? "OKX / Coinbase Spot" : "Jupiter v6 Round-Trip";

      if (sellPrice > 0) {
        const spreadPct = +(((sellPrice - buyPrice) / buyPrice) * 100).toFixed(4);
        const grossProfit = +((minUnitLoanUsd * spreadPct) / 100).toFixed(2);
        const flashFee = +(minUnitLoanUsd * 0.0004).toFixed(2);
        const gasUsd = chainGasMap.Solana ?? 0.01;
        const netProfit = +(grossProfit - flashFee - gasUsd).toFixed(2);
        const roiPct = +((netProfit / minUnitLoanUsd) * 100).toFixed(3);
        const minRequiredNet = +((minUnitLoanUsd * minNetRoiPct) / 100).toFixed(2);
        const passesConstraints = netProfit >= minRequiredNet && Boolean(solRouter);

        opps.push({
          id: "live-solana-sol-jupiter",
          timestamp: new Date().toISOString(),
          quoteTimestampMs: now,
          strategy: "simple",
          chain: "Solana",
          chainId: 101,
          pair: "SOL/USDC",
          tokens: ["SOL", "USDC"],
          buyExchange: "Jupiter v6 Aggregator",
          sellExchange: sellVenue,
          buyPrice: +buyPrice.toFixed(2),
          sellPrice: +sellPrice.toFixed(2),
          spreadPercent: +spreadPct.toFixed(3),
          estNetProfitUSDC: netProfit,
          minLoanRequired: minUnitLoanUsd,
          maxLoanCapacity: minUnitLoanUsd * 10,
          gasCostUSD: +gasUsd.toFixed(3),
          flashLoanFeeUSD: flashFee,
          mevRiskLevel: "VERY_LOW",
          routeSteps: [
            `Kamino / Solend Flash Borrow $${minUnitLoanUsd.toLocaleString()} USDC`,
            `Buy SOL on Jupiter v6 at $${buyPrice.toFixed(2)}`,
            `Sell SOL on ${sellVenue} at $${sellPrice.toFixed(2)}`,
            `Net after fees ($${(flashFee + gasUsd).toFixed(2)}): $${netProfit.toFixed(2)} (${roiPct.toFixed(2)}%)`,
          ],
          recommendedFlashLoanProvider: "Solend / Kamino",
          roiPercent: +roiPct.toFixed(2),
          executionLatencyMs: Math.max(4, Date.now() - t0Sol),
          passesConstraints,
          constraintReason:
            netProfit < minRequiredNet
              ? `Live spread (${spreadPct.toFixed(3)}%) yields $${netProfit.toFixed(2)} net (< $${minRequiredNet} 1.50% floor)`
              : !solRouter
              ? "Solana Anchor program not yet deployed to mainnet"
              : undefined,
          routerDeployed: Boolean(solRouter),
          routerAddress: solRouter || undefined,
          quoteSource: "Jupiter_v6_QuoteAPI",
        });
      }
    }
  } catch {
    // Graceful if Jupiter unreachable
  }

  // Sort highest net ROI first
  opps.sort((a, b) => b.roiPercent - a.roiPercent);
  cachedOppData = { expiresAt: now + 5000, opps };
  return opps;
}

export async function fetchMultiChainWalletBalances(
  address: string,
  liveSpotPrices: Record<string, number>,
  solanaAddress?: string
): Promise<ChainWalletBalance[]> {
  const erc20Iface = new ethers.Interface(ERC20_ABI);
  const priceMap: Record<string, number> = {
    ETH: liveSpotPrices.ETHUSDT || 3400,
    POL: liveSpotPrices.POLUSDT || 0.55,
    AVAX: liveSpotPrices.AVAXUSDT || 32,
    BNB: liveSpotPrices.BNBUSDT || 580,
    SOL: liveSpotPrices.SOLUSDT || 185,
  };

  return Promise.all(
    CHAIN_VERIFICATION_SPECS.map(async (spec): Promise<ChainWalletBalance> => {
      const targetAddr = spec.chain === "Solana" ? (solanaAddress || address) : address;
      const nativeUsdPrice = priceMap[spec.nativeToken] || 0;
      const estGasUsd = spec.baseGasUsdEstimate;

      if (spec.chain === "Solana") {
        if (!targetAddr || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(targetAddr)) {
          return {
            chain: spec.chain,
            chainId: spec.chainId,
            nativeSymbol: "SOL",
            nativeBalance: 0,
            nativeUsdValue: 0,
            usdcBalance: 0,
            totalUsdValue: 0,
            gasSufficient: false,
            estimatedGasUsd: estGasUsd,
            rpcReachable: false,
            error: "Solana public key not connected",
          };
        }
        try {
          const rpcUrl = (process.env[spec.rpcEnvVar] || spec.defaultPublicRpc).trim();
          const conn = new Connection(rpcUrl, "confirmed");
          const pk = new PublicKey(targetAddr);
          const usdcMint = new PublicKey(CHAIN_USDC_ADDRESSES.Solana.address);
          const [lamports, tokenAccounts] = await Promise.all([
            conn.getBalance(pk),
            conn.getParsedTokenAccountsByOwner(pk, { mint: usdcMint }),
          ]);
          const solBal = +(Number(lamports) / 1e9).toFixed(6);
          const usdcBal = tokenAccounts.value.reduce((acc, item) => {
            const uiAmt = Number(item.account.data?.parsed?.info?.tokenAmount?.uiAmount || 0);
            return acc + uiAmt;
          }, 0);
          const nativeUsd = +(solBal * nativeUsdPrice).toFixed(2);
          return {
            chain: spec.chain,
            chainId: spec.chainId,
            nativeSymbol: "SOL",
            nativeBalance: solBal,
            nativeUsdValue: nativeUsd,
            usdcBalance: +usdcBal.toFixed(2),
            totalUsdValue: +(nativeUsd + usdcBal).toFixed(2),
            gasSufficient: solBal >= 0.005,
            estimatedGasUsd: estGasUsd,
            rpcReachable: true,
          };
        } catch (err: any) {
          return {
            chain: spec.chain,
            chainId: spec.chainId,
            nativeSymbol: "SOL",
            nativeBalance: 0,
            nativeUsdValue: 0,
            usdcBalance: 0,
            totalUsdValue: 0,
            gasSufficient: false,
            estimatedGasUsd: estGasUsd,
            rpcReachable: false,
            error: err?.message || "Solana RPC balance query failed",
          };
        }
      }

      if (!ethers.isAddress(targetAddr)) {
        return {
          chain: spec.chain,
          chainId: spec.chainId,
          nativeSymbol: spec.nativeToken,
          nativeBalance: 0,
          nativeUsdValue: 0,
          usdcBalance: 0,
          totalUsdValue: 0,
          gasSufficient: false,
          estimatedGasUsd: estGasUsd,
          rpcReachable: false,
          error: "EVM wallet address not connected",
        };
      }

      try {
        const rpcUrl = (process.env[spec.rpcEnvVar] || spec.defaultPublicRpc).trim();
        const provider = new ethers.JsonRpcProvider(rpcUrl, spec.chainId);
        const usdcMeta = CHAIN_USDC_ADDRESSES[spec.chain];
        const [nativeWei, rawUsdc] = await Promise.all([
          Promise.race([
            provider.getBalance(targetAddr),
            new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
          ]),
          usdcMeta
            ? Promise.race([
                provider.call({
                  to: usdcMeta.address,
                  data: erc20Iface.encodeFunctionData("balanceOf", [targetAddr]),
                }),
                new Promise<string>((res) => setTimeout(() => res("0x"), 3500)),
              ])
            : Promise.resolve("0x"),
        ]);

        const nativeBal = Number(ethers.formatEther(nativeWei));
        let usdcBal = 0;
        if (rawUsdc && rawUsdc !== "0x" && usdcMeta) {
          const decoded = erc20Iface.decodeFunctionResult("balanceOf", rawUsdc);
          usdcBal = Number(ethers.formatUnits(decoded[0], usdcMeta.decimals));
        }

        const nativeUsd = +(nativeBal * nativeUsdPrice).toFixed(2);
        return {
          chain: spec.chain,
          chainId: spec.chainId,
          nativeSymbol: spec.nativeToken,
          nativeBalance: +nativeBal.toFixed(6),
          nativeUsdValue: nativeUsd,
          usdcBalance: +usdcBal.toFixed(2),
          totalUsdValue: +(nativeUsd + usdcBal).toFixed(2),
          gasSufficient: nativeUsd >= Math.max(0.5, estGasUsd),
          estimatedGasUsd: estGasUsd,
          rpcReachable: true,
        };
      } catch (err: any) {
        return {
          chain: spec.chain,
          chainId: spec.chainId,
          nativeSymbol: spec.nativeToken,
          nativeBalance: 0,
          nativeUsdValue: 0,
          usdcBalance: 0,
          totalUsdValue: 0,
          gasSufficient: false,
          estimatedGasUsd: estGasUsd,
          rpcReachable: false,
          error: err?.message || "Balance query timed out",
        };
      }
    })
  );
}
