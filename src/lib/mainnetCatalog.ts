import { Blockchain, ExchangeFeed, FlashLoanPool, WalletBalance } from "../types";
import { SUPPORTED_CHAINS_CONFIG, FLASH_LOAN_PROVIDERS, SupportedChainId } from "./tradingCore/constants";

export interface SupportedChainEntry {
  id: Blockchain;
  name: string;
  symbol: string;
  chainId: number;
  explorerUrl: string;
  avgGasUSD: number;
  mevRelays: string[];
}

export const SUPPORTED_CHAINS: SupportedChainEntry[] = (
  Object.keys(SUPPORTED_CHAINS_CONFIG) as SupportedChainId[]
).map((key) => {
  const cfg = SUPPORTED_CHAINS_CONFIG[key];
  return {
    id: cfg.id as Blockchain,
    name: cfg.id,
    symbol: cfg.nativeToken,
    chainId: cfg.chainId,
    explorerUrl: cfg.explorerUrl,
    avgGasUSD: cfg.avgGasUSD,
    mevRelays: cfg.mevRelays,
  };
});

// Canonical 30 DEX (18) + CEX (12) institutional venues (hydrates live telemetry from /api/exchanges)
export const CANONICAL_EXCHANGES: ExchangeFeed[] = [
  // Top 18 DEX & Aggregators
  { name: "Uniswap v3", type: "DEX", chain: "Ethereum", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 12, status: "healthy", volume24hUSD: 1420000000, pairsCount: 240 },
  { name: "Curve Finance", type: "DEX", chain: "Ethereum", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 18, status: "healthy", volume24hUSD: 680000000, pairsCount: 95 },
  { name: "Balancer v2", type: "DEX", chain: "Polygon PoS", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 14, status: "healthy", volume24hUSD: 290000000, pairsCount: 112 },
  { name: "Sushiswap", type: "DEX", chain: "Ethereum", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 16, status: "healthy", volume24hUSD: 215000000, pairsCount: 180 },
  { name: "1inch Pathfinder v6", type: "DEX", chain: "Ethereum", category: "AGGREGATOR", apiKeyEnvVar: "ONEINCH_API_KEY", tier: 1, latencyMs: 11, status: "healthy", volume24hUSD: 940000000, pairsCount: 410 },
  { name: "Jupiter v6 Aggregator", type: "DEX", chain: "Solana", category: "AGGREGATOR", apiKeyEnvVar: "JUPITER_API_KEY", tier: 1, latencyMs: 7, status: "healthy", volume24hUSD: 1180000000, pairsCount: 520 },
  { name: "Aerodrome Finance", type: "DEX", chain: "Base", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 15, status: "healthy", volume24hUSD: 520000000, pairsCount: 140 },
  { name: "Camelot DEX", type: "DEX", chain: "Arbitrum One", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 11, status: "healthy", volume24hUSD: 340000000, pairsCount: 128 },
  { name: "Velodrome Finance", type: "DEX", chain: "Optimism", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 14, status: "healthy", volume24hUSD: 275000000, pairsCount: 110 },
  { name: "QuickSwap v3", type: "DEX", chain: "Polygon PoS", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 13, status: "healthy", volume24hUSD: 195000000, pairsCount: 165 },
  { name: "TraderJoe v2.1", type: "DEX", chain: "Avalanche C-Chain", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 15, status: "healthy", volume24hUSD: 245000000, pairsCount: 135 },
  { name: "Raydium CPMM", type: "DEX", chain: "Solana", category: "AMM", apiKeyEnvVar: "HELIUS_API_KEY", tier: 1, latencyMs: 9, status: "healthy", volume24hUSD: 890000000, pairsCount: 310 },
  { name: "Orca Whirlpools", type: "DEX", chain: "Solana", category: "AMM", apiKeyEnvVar: "HELIUS_API_KEY", tier: 1, latencyMs: 10, status: "healthy", volume24hUSD: 610000000, pairsCount: 220 },
  { name: "PancakeSwap v3", type: "DEX", chain: "BNB Smart Chain", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 13, status: "healthy", volume24hUSD: 730000000, pairsCount: 290 },
  { name: "SyncSwap", type: "DEX", chain: "zkSync Era", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 10, status: "healthy", volume24hUSD: 145000000, pairsCount: 84 },
  { name: "Mute.io", type: "DEX", chain: "zkSync Era", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 2, latencyMs: 12, status: "healthy", volume24hUSD: 72000000, pairsCount: 54 },
  { name: "Lynex DEX", type: "DEX", chain: "Linea", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 1, latencyMs: 11, status: "healthy", volume24hUSD: 115000000, pairsCount: 68 },
  { name: "Nile Exchange", type: "DEX", chain: "Linea", category: "AMM", apiKeyEnvVar: "THEGRAPH_API_KEY", tier: 2, latencyMs: 12, status: "healthy", volume24hUSD: 88000000, pairsCount: 62 },
  // Top 12 Institutional CEX
  { name: "Binance", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "BINANCE_API_KEY", tier: 1, latencyMs: 5, status: "healthy", volume24hUSD: 18500000000, pairsCount: 640 },
  { name: "Coinbase Advanced", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "COINBASE_API_KEY", tier: 1, latencyMs: 8, status: "healthy", volume24hUSD: 4200000000, pairsCount: 280 },
  { name: "OKX", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "OKX_API_KEY", tier: 1, latencyMs: 7, status: "healthy", volume24hUSD: 5900000000, pairsCount: 420 },
  { name: "Bybit", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "BYBIT_API_KEY", tier: 1, latencyMs: 6, status: "healthy", volume24hUSD: 6100000000, pairsCount: 390 },
  { name: "Kraken", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "KRAKEN_API_KEY", tier: 1, latencyMs: 9, status: "healthy", volume24hUSD: 1650000000, pairsCount: 245 },
  { name: "KuCoin", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "KUCOIN_API_KEY", tier: 1, latencyMs: 10, status: "healthy", volume24hUSD: 1480000000, pairsCount: 480 },
  { name: "Gate.io", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "GATEIO_API_KEY", tier: 2, latencyMs: 11, status: "healthy", volume24hUSD: 1920000000, pairsCount: 720 },
  { name: "Bitget", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "BITGET_API_KEY", tier: 1, latencyMs: 9, status: "healthy", volume24hUSD: 3400000000, pairsCount: 410 },
  { name: "MEXC", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "MEXC_API_KEY", tier: 2, latencyMs: 11, status: "healthy", volume24hUSD: 2100000000, pairsCount: 850 },
  { name: "HTX", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "HTX_API_KEY", tier: 2, latencyMs: 12, status: "healthy", volume24hUSD: 1750000000, pairsCount: 360 },
  { name: "Crypto.com Exchange", type: "CEX", category: "SPOT_CEX", apiKeyEnvVar: "CRYPTO_COM_API_KEY", tier: 2, latencyMs: 11, status: "healthy", volume24hUSD: 1320000000, pairsCount: 290 },
  { name: "Deribit", type: "CEX", category: "DERIVATIVES_CEX", apiKeyEnvVar: "DERIBIT_API_KEY", tier: 1, latencyMs: 6, status: "healthy", volume24hUSD: 2800000000, pairsCount: 110 },
];

export const CANONICAL_FLASH_POOLS: FlashLoanPool[] = [
  { name: FLASH_LOAN_PROVIDERS.maker_dss_flash.name, chain: "Ethereum", availableLiquidityUSDC: 500000000, feePercent: 0.0, status: "active", utilizationPercent: 18 },
  { name: FLASH_LOAN_PROVIDERS.aave_v3.name, chain: "Arbitrum One", availableLiquidityUSDC: 240000000, feePercent: 0.05, status: "active", utilizationPercent: 31 },
  { name: FLASH_LOAN_PROVIDERS.balancer_v2.name, chain: "Polygon PoS", availableLiquidityUSDC: 95000000, feePercent: 0.0, status: "active", utilizationPercent: 22 },
  { name: FLASH_LOAN_PROVIDERS.uniswap_v3.name, chain: "Base", availableLiquidityUSDC: 185000000, feePercent: 0.05, status: "active", utilizationPercent: 27 },
  { name: FLASH_LOAN_PROVIDERS.morpho_blue.name, chain: "Ethereum", availableLiquidityUSDC: 310000000, feePercent: 0.0, status: "active", utilizationPercent: 19 },
  { name: FLASH_LOAN_PROVIDERS.solend_kamino.name, chain: "Solana", availableLiquidityUSDC: 240000000, feePercent: 0.02, status: "active", utilizationPercent: 25 },
];

// Clean zero-initialized balances (real balances load strictly from connected EIP-1193 wallet / verified ledger)
export const EMPTY_WALLET_BALANCES: WalletBalance[] = [
  { symbol: "USDC", name: "USD Coin", chain: "Ethereum", balance: 0, usdValue: 0, amount: 0, priceUSD: 1.0, change24h: 0 },
  { symbol: "ETH", name: "Ethereum", chain: "Ethereum", balance: 0, usdValue: 0, amount: 0, priceUSD: 3450, change24h: 0 },
  { symbol: "ETH", name: "Ethereum (Arbitrum)", chain: "Arbitrum One", balance: 0, usdValue: 0, amount: 0, priceUSD: 3450, change24h: 0 },
  { symbol: "ETH", name: "Ethereum (Optimism)", chain: "Optimism", balance: 0, usdValue: 0, amount: 0, priceUSD: 3450, change24h: 0 },
  { symbol: "POL", name: "Polygon Ecosystem", chain: "Polygon PoS", balance: 0, usdValue: 0, amount: 0, priceUSD: 0.58, change24h: 0 },
  { symbol: "SOL", name: "Solana", chain: "Solana", balance: 0, usdValue: 0, amount: 0, priceUSD: 185, change24h: 0 },
  { symbol: "ETH", name: "Ethereum (Base)", chain: "Base", balance: 0, usdValue: 0, amount: 0, priceUSD: 3450, change24h: 0 },
  { symbol: "AVAX", name: "Avalanche", chain: "Avalanche C-Chain", balance: 0, usdValue: 0, amount: 0, priceUSD: 32.4, change24h: 0 },
  { symbol: "BNB", name: "BNB Smart Chain", chain: "BNB Smart Chain", balance: 0, usdValue: 0, amount: 0, priceUSD: 590, change24h: 0 },
  { symbol: "ETH", name: "Ethereum (zkSync)", chain: "zkSync Era", balance: 0, usdValue: 0, amount: 0, priceUSD: 3450, change24h: 0 },
  { symbol: "ETH", name: "Ethereum (Linea)", chain: "Linea", balance: 0, usdValue: 0, amount: 0, priceUSD: 3450, change24h: 0 },
];
