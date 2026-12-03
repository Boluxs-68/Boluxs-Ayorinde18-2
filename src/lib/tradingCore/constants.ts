// ==============================================================================
// CORE TRADING CONSTRAINTS & PLATFORM CONSTANTS
// ==============================================================================

/**
 * HARD CONSTRAINT 1: Unit trade size
 * Every unit trade must borrow at least $30,000 equivalent per blockchain.
 * Across all 10 blockchains simultaneously, total loan defaults to $300,000 ($30,000/blockchain).
 * Opportunities below this unit-trade size must be skipped.
 * Rounding rules round up to meet the $30,000 requirement; never execute below it.
 */
export const MIN_UNIT_TRADE_SIZE_USD = 30_000.0;
export const TOTAL_MULTI_CHAIN_LOAN_USD = 300_000.0; // $30,000 across 10 blockchains

/**
 * HARD CONSTRAINT 2: Minimum profit target
 * 1.5% of the loan amount per unit trade.
 * On a $30,000 unit trade per blockchain, this means a minimum expected profit target of at least $450.
 * Calculated net of flash-loan fees, gas, slippage, bridge/messaging costs, MEV protection costs, and other execution costs.
 * Opportunities that do not meet 1.5% expected profit target must be skipped.
 */
export const MIN_PROFIT_TARGET_PERCENT = 1.5; // 1.5%
export const MIN_PROFIT_TARGET_ON_UNIT_TRADE_USD = (MIN_UNIT_TRADE_SIZE_USD * MIN_PROFIT_TARGET_PERCENT) / 100; // $450.00

export type SupportedChainId =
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

export interface ChainMetadata {
  id: SupportedChainId;
  chainId: number;
  nativeToken: string;
  blockTimeSec: number;
  avgGasUSD: number;
  mevProtectionSupported: boolean;
  mevRelays: string[];
  dexes: string[];
  active: boolean;
  explorerUrl: string;
}

export const SUPPORTED_CHAINS_CONFIG: Record<SupportedChainId, ChainMetadata> = {
  Ethereum: {
    id: "Ethereum",
    chainId: 1,
    nativeToken: "ETH",
    blockTimeSec: 12.0,
    avgGasUSD: 14.5,
    mevProtectionSupported: true,
    mevRelays: ["Flashbots Protect", "Titan Builder", "beaverbuild", "rsync-builder"],
    dexes: ["Uniswap v3", "Curve Finance", "Balancer v2", "SushiSwap"],
    active: true,
    explorerUrl: "https://etherscan.io",
  },
  "Arbitrum One": {
    id: "Arbitrum One",
    chainId: 42161,
    nativeToken: "ETH",
    blockTimeSec: 0.25,
    avgGasUSD: 0.85,
    mevProtectionSupported: true,
    mevRelays: ["Offchain Labs Sequencer Feed", "Titan L2 Relay"],
    dexes: ["Camelot DEX", "Uniswap v3", "TraderJoe", "SushiSwap"],
    active: true,
    explorerUrl: "https://arbiscan.io",
  },
  Optimism: {
    id: "Optimism",
    chainId: 10,
    nativeToken: "ETH",
    blockTimeSec: 2.0,
    avgGasUSD: 0.75,
    mevProtectionSupported: true,
    mevRelays: ["OP Superchain Sequencer", "Flashbots L2"],
    dexes: ["Velodrome v2", "Uniswap v3", "Curve Finance"],
    active: true,
    explorerUrl: "https://optimistic.etherscan.io",
  },
  "Polygon PoS": {
    id: "Polygon PoS",
    chainId: 137,
    nativeToken: "POL",
    blockTimeSec: 2.1,
    avgGasUSD: 0.45,
    mevProtectionSupported: true,
    mevRelays: ["Fastlane MEV Relay", "BloXroute BDN"],
    dexes: ["QuickSwap v3", "Uniswap v3", "Balancer v2"],
    active: true,
    explorerUrl: "https://polygonscan.com",
  },
  Base: {
    id: "Base",
    chainId: 8453,
    nativeToken: "ETH",
    blockTimeSec: 2.0,
    avgGasUSD: 0.35,
    mevProtectionSupported: true,
    mevRelays: ["Coinbase Private Sequencer", "Base Flashbots"],
    dexes: ["Aerodrome Slipstream", "Uniswap v3", "BaseSwap"],
    active: true,
    explorerUrl: "https://basescan.org",
  },
  "Avalanche C-Chain": {
    id: "Avalanche C-Chain",
    chainId: 43114,
    nativeToken: "AVAX",
    blockTimeSec: 1.5,
    avgGasUSD: 1.25,
    mevProtectionSupported: true,
    mevRelays: ["Snowman MEV Relay", "BloXroute Avalanche"],
    dexes: ["TraderJoe v2.1", "Pangolin Exchange", "Dexalot"],
    active: true,
    explorerUrl: "https://snowtrace.io",
  },
  Solana: {
    id: "Solana",
    chainId: 101,
    nativeToken: "SOL",
    blockTimeSec: 0.4,
    avgGasUSD: 0.08,
    mevProtectionSupported: true,
    mevRelays: ["Jito-Solana Block Engine", "Jito MEV Shred Relay"],
    dexes: ["Raydium CPMM", "Orca Whirlpools", "Meteora DLMM"],
    active: true,
    explorerUrl: "https://solscan.io",
  },
  "BNB Smart Chain": {
    id: "BNB Smart Chain",
    chainId: 56,
    nativeToken: "BNB",
    blockTimeSec: 3.0,
    avgGasUSD: 0.25,
    mevProtectionSupported: true,
    mevRelays: ["NodeReal Private Relay", "BloXroute BSC BDN"],
    dexes: ["PancakeSwap v3", "Biswap Route", "Thena DEX"],
    active: true,
    explorerUrl: "https://bscscan.com",
  },
  "zkSync Era": {
    id: "zkSync Era",
    chainId: 324,
    nativeToken: "ETH",
    blockTimeSec: 1.0,
    avgGasUSD: 0.18,
    mevProtectionSupported: true,
    mevRelays: ["zkSync Era Private Sequencer", "Matter Labs ZK Relay"],
    dexes: ["SyncSwap", "Mute.io", "SpaceFi"],
    active: true,
    explorerUrl: "https://explorer.zksync.io",
  },
  Linea: {
    id: "Linea",
    chainId: 59144,
    nativeToken: "ETH",
    blockTimeSec: 2.0,
    avgGasUSD: 0.22,
    mevProtectionSupported: true,
    mevRelays: ["ConsenSys Linea Sequencer", "Flashbots Linea Relay"],
    dexes: ["Lynex DEX", "Nile Exchange", "SyncSwap"],
    active: true,
    explorerUrl: "https://lineascan.build",
  },
};

export interface FlashLoanProviderSpec {
  id: string;
  name: string;
  feePercent: number; // e.g. 0.05% for Aave, 0.00% for Maker/Balancer
  feeBps: number;
  availableLiquidityUSD: number;
  supportedChains: SupportedChainId[];
  atomicCallback: string;
  supportsMultiCombining: boolean;
  repaymentRule: "SAME_TRANSACTION_ATOMIC";
}

export const FLASH_LOAN_PROVIDERS: Record<string, FlashLoanProviderSpec> = {
  maker_dss_flash: {
    id: "maker_dss_flash",
    name: "MakerDAO / Spark DssFlash",
    feePercent: 0.0,
    feeBps: 0,
    availableLiquidityUSD: 1_200_000_000,
    supportedChains: ["Ethereum"],
    atomicCallback: "onFlashLoan",
    supportsMultiCombining: true,
    repaymentRule: "SAME_TRANSACTION_ATOMIC",
  },
  balancer_v2: {
    id: "balancer_v2",
    name: "Balancer v2 Vault",
    feePercent: 0.0,
    feeBps: 0,
    availableLiquidityUSD: 650_000_000,
    supportedChains: ["Ethereum", "Arbitrum One", "Polygon PoS", "Avalanche C-Chain", "Base", "zkSync Era", "Linea"],
    atomicCallback: "receiveFlashLoan",
    supportsMultiCombining: true,
    repaymentRule: "SAME_TRANSACTION_ATOMIC",
  },
  aave_v3: {
    id: "aave_v3",
    name: "Aave v3 Multi-Chain",
    feePercent: 0.05,
    feeBps: 5,
    availableLiquidityUSD: 850_000_000,
    supportedChains: ["Ethereum", "Arbitrum One", "Optimism", "Polygon PoS", "Base", "Avalanche C-Chain", "BNB Smart Chain", "zkSync Era", "Linea"],
    atomicCallback: "executeOperation",
    supportsMultiCombining: true,
    repaymentRule: "SAME_TRANSACTION_ATOMIC",
  },
  uniswap_v3: {
    id: "uniswap_v3",
    name: "Uniswap v3 Flash Swaps",
    feePercent: 0.05,
    feeBps: 5,
    availableLiquidityUSD: 720_000_000,
    supportedChains: ["Ethereum", "Arbitrum One", "Optimism", "Polygon PoS", "Base", "BNB Smart Chain", "zkSync Era", "Linea"],
    atomicCallback: "uniswapV3FlashCallback",
    supportsMultiCombining: true,
    repaymentRule: "SAME_TRANSACTION_ATOMIC",
  },
  morpho_blue: {
    id: "morpho_blue",
    name: "Morpho Blue Flash Engine",
    feePercent: 0.0,
    feeBps: 0,
    availableLiquidityUSD: 310_000_000,
    supportedChains: ["Ethereum", "Base", "zkSync Era", "Linea"],
    atomicCallback: "onMorphoFlashLoan",
    supportsMultiCombining: true,
    repaymentRule: "SAME_TRANSACTION_ATOMIC",
  },
  solend_kamino: {
    id: "solend_kamino",
    name: "Solend / Kamino Liquidity",
    feePercent: 0.02,
    feeBps: 2,
    availableLiquidityUSD: 240_000_000,
    supportedChains: ["Solana"],
    atomicCallback: "solanaFlashLoanInstruction",
    supportsMultiCombining: true,
    repaymentRule: "SAME_TRANSACTION_ATOMIC",
  },
};
