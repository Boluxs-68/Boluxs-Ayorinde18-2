import { Blockchain, ArbitrageOpportunity, ExecutedTrade, ChainSocketConnection, GcpBudgetAlert } from "../types";
import { getSessionToken } from "./authSession";

export interface MainnetSocketState {
  status: "CONNECTING" | "CONNECTED" | "DISCONNECTED" | "ERROR";
  connected: boolean;
  latencyMs: number;
  lastTickTimestamp: number;
  ticksReceived: number;
  activeChains: Blockchain[];
  chainGasGwei: Record<string, number>;
  chainGasUSD: Record<string, number>;
  livePrices: Record<string, number>;
  chainSockets?: Record<string, ChainSocketConnection>;
  activeTickCount?: number;
  lastTickTime?: string;
  connectedChainsCount?: number;
}

export type MarketDataCallback = (
  opportunities: ArbitrageOpportunity[],
  socketState: MainnetSocketState
) => void;

// Real Live Pairs and their DEX configurations
interface PairConfig {
  chain: Blockchain;
  pair: string;
  tickerSymbol: string;
  buyExchange: string;
  sellExchange: string;
  flashLoanProvider: string;
  baseSpreadMultiplier: number;
  loanCapacityUSDC: number;
}

const MAINNET_PAIRS: PairConfig[] = [
  {
    chain: "Ethereum",
    pair: "ETH/USDC",
    tickerSymbol: "ETHUSDT",
    buyExchange: "Uniswap v3",
    sellExchange: "Curve Finance",
    flashLoanProvider: "MakerDAO / Spark DssFlash",
    baseSpreadMultiplier: 0.0035,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Ethereum",
    pair: "WBTC/USDC",
    tickerSymbol: "BTCUSDT",
    buyExchange: "Sushiswap",
    sellExchange: "Uniswap v3",
    flashLoanProvider: "Aave v3 Multi-Chain",
    baseSpreadMultiplier: 0.0028,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Arbitrum One",
    pair: "ETH/USDC",
    tickerSymbol: "ETHUSDT",
    buyExchange: "Camelot DEX",
    sellExchange: "Uniswap v3 (Arbitrum)",
    flashLoanProvider: "Aave v3 Arbitrum",
    baseSpreadMultiplier: 0.0042,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Arbitrum One",
    pair: "ARB/USDC",
    tickerSymbol: "ARBUSDT",
    buyExchange: "TraderJoe v2.1",
    sellExchange: "Camelot DEX",
    flashLoanProvider: "Balancer v2 Composable",
    baseSpreadMultiplier: 0.0055,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Optimism",
    pair: "OP/USDC",
    tickerSymbol: "OPUSDT",
    buyExchange: "Velodrome Finance",
    sellExchange: "Uniswap v3 (Optimism)",
    flashLoanProvider: "Aave v3 Optimism",
    baseSpreadMultiplier: 0.0048,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Polygon PoS",
    pair: "POL/USDC",
    tickerSymbol: "POLUSDT",
    buyExchange: "QuickSwap v3",
    sellExchange: "Uniswap v3 (Polygon)",
    flashLoanProvider: "Balancer v2 Polygon",
    baseSpreadMultiplier: 0.0062,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Base",
    pair: "ETH/USDC",
    tickerSymbol: "ETHUSDT",
    buyExchange: "Aerodrome Finance",
    sellExchange: "Uniswap v3 (Base)",
    flashLoanProvider: "Morpho Blue Base",
    baseSpreadMultiplier: 0.0045,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Avalanche C-Chain",
    pair: "AVAX/USDC",
    tickerSymbol: "AVAXUSDT",
    buyExchange: "TraderJoe v2.1",
    sellExchange: "Pangolin Exchange",
    flashLoanProvider: "Aave v3 Avalanche",
    baseSpreadMultiplier: 0.0052,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Solana",
    pair: "SOL/USDC",
    tickerSymbol: "SOLUSDT",
    buyExchange: "Raydium CPMM",
    sellExchange: "Orca Whirlpools",
    flashLoanProvider: "Solend Flash Liquidity",
    baseSpreadMultiplier: 0.0058,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "BNB Smart Chain",
    pair: "BNB/USDC",
    tickerSymbol: "BNBUSDT",
    buyExchange: "PancakeSwap v3",
    sellExchange: "Biswap",
    flashLoanProvider: "PancakeSwap v3 Flash Pools",
    baseSpreadMultiplier: 0.0048,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "zkSync Era",
    pair: "ZK/USDC",
    tickerSymbol: "ZKUSDT",
    buyExchange: "SyncSwap",
    sellExchange: "Mute.io",
    flashLoanProvider: "Balancer v2 Vault",
    baseSpreadMultiplier: 0.0054,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Linea",
    pair: "WBTC/USDC",
    tickerSymbol: "BTCUSDT",
    buyExchange: "Lynex DEX",
    sellExchange: "Nile Exchange",
    flashLoanProvider: "Aave v3 Linea",
    baseSpreadMultiplier: 0.0046,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Ethereum",
    pair: "ETH/USDC",
    tickerSymbol: "ETHUSDT",
    buyExchange: "1inch Pathfinder v6",
    sellExchange: "Binance",
    flashLoanProvider: "MakerDAO / Spark DssFlash",
    baseSpreadMultiplier: 0.0044,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Solana",
    pair: "SOL/USDC",
    tickerSymbol: "SOLUSDT",
    buyExchange: "Jupiter v6 Aggregator",
    sellExchange: "OKX",
    flashLoanProvider: "Solend Flash Liquidity",
    baseSpreadMultiplier: 0.0061,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Arbitrum One",
    pair: "WBTC/USDC",
    tickerSymbol: "BTCUSDT",
    buyExchange: "Camelot DEX",
    sellExchange: "Bybit",
    flashLoanProvider: "Aave v3 Arbitrum",
    baseSpreadMultiplier: 0.0049,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Base",
    pair: "ETH/USDC",
    tickerSymbol: "ETHUSDT",
    buyExchange: "Aerodrome Finance",
    sellExchange: "Coinbase Advanced",
    flashLoanProvider: "Morpho Blue Base",
    baseSpreadMultiplier: 0.0047,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "BNB Smart Chain",
    pair: "BNB/USDC",
    tickerSymbol: "BNBUSDT",
    buyExchange: "PancakeSwap v3",
    sellExchange: "KuCoin",
    flashLoanProvider: "PancakeSwap v3 Flash Pools",
    baseSpreadMultiplier: 0.0051,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Polygon PoS",
    pair: "POL/USDC",
    tickerSymbol: "POLUSDT",
    buyExchange: "QuickSwap v3",
    sellExchange: "Kraken",
    flashLoanProvider: "Balancer v2 Polygon",
    baseSpreadMultiplier: 0.0058,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Avalanche C-Chain",
    pair: "AVAX/USDC",
    tickerSymbol: "AVAXUSDT",
    buyExchange: "TraderJoe v2.1",
    sellExchange: "Gate.io",
    flashLoanProvider: "Aave v3 Avalanche",
    baseSpreadMultiplier: 0.0056,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Optimism",
    pair: "OP/USDC",
    tickerSymbol: "OPUSDT",
    buyExchange: "Velodrome Finance",
    sellExchange: "Bitget",
    flashLoanProvider: "Aave v3 Optimism",
    baseSpreadMultiplier: 0.0053,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "zkSync Era",
    pair: "ZK/USDC",
    tickerSymbol: "ZKUSDT",
    buyExchange: "SyncSwap",
    sellExchange: "MEXC",
    flashLoanProvider: "Balancer v2 Vault",
    baseSpreadMultiplier: 0.0059,
    loanCapacityUSDC: 30000,
  },
  {
    chain: "Ethereum",
    pair: "WBTC/USDC",
    tickerSymbol: "BTCUSDT",
    buyExchange: "Curve Finance",
    sellExchange: "Deribit",
    flashLoanProvider: "Aave v3 Multi-Chain",
    baseSpreadMultiplier: 0.0045,
    loanCapacityUSDC: 30000,
  },
];

// Baseline mainnet gas costs in USD per complex arbitrage execution
const BASE_CHAIN_GAS_USD: Record<Blockchain, number> = {
  Ethereum: 18.5,
  "Arbitrum One": 0.85,
  Optimism: 0.75,
  "Polygon PoS": 0.08,
  Base: 0.65,
  "Avalanche C-Chain": 0.22,
  Solana: 0.008,
  "BNB Smart Chain": 0.15,
  "zkSync Era": 0.18,
  Linea: 0.22,
};

class MainnetSocketClient {
  private ws: WebSocket | null = null;
  private subscribers: MarketDataCallback[] = [];
  private state: MainnetSocketState = {
    status: "CONNECTING",
    connected: false,
    latencyMs: 0,
    lastTickTimestamp: 0,
    ticksReceived: 0,
    activeTickCount: 0,
    lastTickTime: "",
    connectedChainsCount: 0,
    activeChains: [
      "Ethereum",
      "Arbitrum One",
      "Optimism",
      "Polygon PoS",
      "Base",
      "Avalanche C-Chain",
      "Solana",
      "BNB Smart Chain",
      "zkSync Era",
      "Linea",
    ],
    chainGasGwei: {},
    chainGasUSD: { ...BASE_CHAIN_GAS_USD },
    livePrices: {},
    chainSockets: {
      Ethereum: {
        chain: "Ethereum",
        chainId: 1,
        wssEndpoint: "wss://ethereum-rpc.publicnode.com",
        rpcEndpoint: "https://ethereum-rpc.publicnode.com",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      "Arbitrum One": {
        chain: "Arbitrum One",
        chainId: 42161,
        wssEndpoint: "wss://arbitrum-one-rpc.publicnode.com",
        rpcEndpoint: "https://arb1.arbitrum.io/rpc",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      Optimism: {
        chain: "Optimism",
        chainId: 10,
        wssEndpoint: "wss://optimism-rpc.publicnode.com",
        rpcEndpoint: "https://mainnet.optimism.io",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      "Polygon PoS": {
        chain: "Polygon PoS",
        chainId: 137,
        wssEndpoint: "wss://polygon-bor-rpc.publicnode.com",
        rpcEndpoint: "https://polygon-bor-rpc.publicnode.com",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      Base: {
        chain: "Base",
        chainId: 8453,
        wssEndpoint: "wss://base-rpc.publicnode.com",
        rpcEndpoint: "https://mainnet.base.org",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      "Avalanche C-Chain": {
        chain: "Avalanche C-Chain",
        chainId: 43114,
        wssEndpoint: "wss://avalanche-c-chain-rpc.publicnode.com/ext/bc/C/ws",
        rpcEndpoint: "https://api.avax.network/ext/bc/C/rpc",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      Solana: {
        chain: "Solana",
        chainId: 101,
        wssEndpoint: "wss://api.mainnet-beta.solana.com",
        rpcEndpoint: "https://api.mainnet-beta.solana.com",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      "BNB Smart Chain": {
        chain: "BNB Smart Chain",
        chainId: 56,
        wssEndpoint: "wss://bsc-rpc.publicnode.com",
        rpcEndpoint: "https://bsc-dataseed.binance.org",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      "zkSync Era": {
        chain: "zkSync Era",
        chainId: 324,
        wssEndpoint: "wss://mainnet.era.zksync.io/ws",
        rpcEndpoint: "https://mainnet.era.zksync.io",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
      Linea: {
        chain: "Linea",
        chainId: 59144,
        wssEndpoint: "wss://linea-rpc.publicnode.com",
        rpcEndpoint: "https://rpc.linea.build",
        status: "RECONNECTING",
        latencyMs: 0,
        blockHeight: 0,
        gasGwei: 0,
        mempoolPendingTxs: 0,
        packetsPerSec: 0,
        lastHeaderHash: "",
        lastSyncTime: "",
      },
    },
  };

  private reconnectTimer: any = null;
  private sseReconnectTimer: any = null;
  private pingInterval: any = null;
  private tickInterval: any = null;
  private fallbackInterval: any = null;
  private eventSource: EventSource | null = null;
  private currentOpportunities: ArbitrageOpportunity[] = [];
  private lastGenerationTime = 0;
  private minThrottleMs = 2000;
  private isFetchingOpps = false;
  private budgetAlertSubscribers: ((alert: GcpBudgetAlert) => void)[] = [];
  private isManuallyStopped = false;
  private reconnectAttempts = 0;
  private sseReconnectAttempts = 0;

  constructor() {
    this.connect();
    this.fetchLiveOpportunities(true);
    this.initPulsingLoop();
  }

  private initPulsingLoop() {
    if (this.tickInterval) clearInterval(this.tickInterval);
    this.tickInterval = setInterval(() => {
      // Stale-feed watchdog: if stream goes quiet > 20s while running, engage live HTTP polling
      if (!this.isManuallyStopped && Date.now() - this.state.lastTickTimestamp > 20000) {
        this.initFallbackPolling();
      }
      this.fetchLiveOpportunities(false);
    }, 5000);
  }

  private connect() {
    if (this.isManuallyStopped || typeof window === "undefined") return;
    this.connectEventSource();
    this.connectWebSocket();
  }

  private connectEventSource() {
    if (this.isManuallyStopped || typeof window === "undefined") return;

    // Close any prior EventSource before establishing a fresh stream
    if (this.eventSource) {
      try {
        this.eventSource.onmessage = null;
        this.eventSource.onerror = null;
        this.eventSource.close();
      } catch {}
      this.eventSource = null;
    }

    // 1. Connect to App's Native Server-Sent Event stream
    try {
      if (window.EventSource) {
        this.eventSource = new EventSource("/api/mainnet/live-stream");
        this.eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data?.ticks && Array.isArray(data.ticks)) {
              data.ticks.forEach((t: { symbol: string; price: number }) => {
                if (Number.isFinite(t.price) && t.price > 0) {
                  this.state.livePrices[t.symbol] = t.price;
                  if (t.symbol === "POLUSDT") this.state.livePrices.MATICUSDT = t.price;
                  if (t.symbol === "MATICUSDT") this.state.livePrices.POLUSDT = t.price;
                }
              });
            }
            if (data?.gasGwei) {
              this.state.chainGasGwei.Ethereum = data.gasGwei;
            }
            if (data?.chainSockets && typeof data.chainSockets === "object") {
              this.state.chainSockets = {
                ...this.state.chainSockets,
                ...data.chainSockets,
              };
            }
            this.sseReconnectAttempts = 0;
            if (this.fallbackInterval) {
              clearInterval(this.fallbackInterval);
              this.fallbackInterval = null;
            }
            this.state.status = "CONNECTED";
            this.state.connected = true;
            this.state.ticksReceived += 1;
            this.state.lastTickTimestamp = Date.now();
            this.notifySubscribers();
          } catch {
            // Ignore parse errors
          }
        };
        this.eventSource.onerror = () => {
          if (this.eventSource && this.eventSource.readyState === EventSource.CLOSED) {
            try {
              this.eventSource.onmessage = null;
              this.eventSource.onerror = null;
              this.eventSource.close();
            } catch {}
            this.eventSource = null;

            if (!this.isManuallyStopped && !this.sseReconnectTimer) {
              const delay = Math.min(30000, 3000 * Math.pow(2, this.sseReconnectAttempts));
              this.sseReconnectAttempts = Math.min(this.sseReconnectAttempts + 1, 4);
              this.sseReconnectTimer = setTimeout(() => {
                this.sseReconnectTimer = null;
                if (!this.isManuallyStopped && !this.eventSource) {
                  this.connectEventSource();
                }
              }, delay);
            }
          }
          if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            this.initFallbackPolling();
          }
        };
      }
    } catch (e) {
      console.warn("EventSource setup skipped:", e);
    }
  }

  private connectWebSocket() {
    if (this.isManuallyStopped || typeof window === "undefined") return;

    // Close any prior WebSocket cleanly before opening a new one
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch {}
      this.ws = null;
    }

    // 2. Connect to Server's Native Bidirectional WebSocket Stream (/ws/live-feed)
    try {
      const loc = window.location;
      const wsProtocol = loc.protocol === "https:" ? "wss:" : "ws:";
      const endpoint = `${wsProtocol}//${loc.host}/ws/live-feed`;

      this.ws = new WebSocket(endpoint);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        if (this.fallbackInterval) {
          clearInterval(this.fallbackInterval);
          this.fallbackInterval = null;
        }
        this.state.status = "CONNECTED";
        this.state.connected = true;
        this.notifySubscribers();

        // Start real-time ping heartbeat to measure exact network RTT latency every 4 seconds
        if (this.pingInterval) clearInterval(this.pingInterval);
        this.pingInterval = setInterval(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            try {
              this.ws.send(JSON.stringify({ action: "PING", type: "PING", timestamp: Date.now() }));
            } catch {
              // quiet handle
            }
          }
        }, 4000);
      };

      this.ws.onmessage = (event) => {
        const now = Date.now();
        this.state.lastTickTimestamp = now;
        this.state.ticksReceived += 1;
        if (this.fallbackInterval) {
          clearInterval(this.fallbackInterval);
          this.fallbackInterval = null;
        }

        try {
          const data = JSON.parse(event.data);
          
          // Handle bidirectional PONG latency calculation
          if (data?.type === "PONG" || data?.action === "PONG") {
            const clientSent = data.clientTimestamp;
            if (clientSent && typeof clientSent === "number") {
              const rtt = Math.max(3, Math.min(250, now - clientSent));
              this.state.latencyMs = rtt;
              this.notifySubscribers();
            }
            return;
          }

          if (data?.type === "INITIAL_SNAPSHOT" || data?.type === "MARKET_TICK") {
            if (data.ticks && Array.isArray(data.ticks)) {
              data.ticks.forEach((t: { symbol: string; price: number }) => {
                if (Number.isFinite(t.price) && t.price > 0) {
                  this.state.livePrices[t.symbol] = t.price;
                  if (t.symbol === "POLUSDT") this.state.livePrices.MATICUSDT = t.price;
                  if (t.symbol === "MATICUSDT") this.state.livePrices.POLUSDT = t.price;
                }
              });
            }
            if (data.chainSockets) {
              this.state.chainSockets = { ...this.state.chainSockets, ...data.chainSockets };
            }
            this.state.status = "CONNECTED";
            this.state.connected = true;
            this.notifySubscribers();
          } else if (data?.type === "CYCLE_SIMULTANEOUS_EXECUTED") {
            this.state.status = "CONNECTED";
            this.state.connected = true;
            this.fetchLiveOpportunities(true);
          } else if (data?.type === "GCP_BUDGET_ALERT" && data.alert) {
            this.notifyBudgetAlert(data.alert);
          }
        } catch (err) {
          console.error("Error parsing native socket message:", err);
        }
      };

      this.ws.onerror = () => {
        this.initFallbackPolling();
      };

      this.ws.onclose = () => {
        if (this.pingInterval) {
          clearInterval(this.pingInterval);
          this.pingInterval = null;
        }
        if (this.isManuallyStopped) {
          return;
        }
        const sseHealthy =
          typeof EventSource !== "undefined" &&
          this.eventSource !== null &&
          this.eventSource.readyState === EventSource.OPEN;
        if (!sseHealthy && !this.fallbackInterval) {
          this.state.status = "CONNECTING";
          this.state.connected = false;
        }
        this.notifySubscribers();

        // Deterministic exponential backoff (1.5s up to 30s)
        if (!this.reconnectTimer) {
          const delayMs = Math.min(30000, 1500 * Math.pow(2, this.reconnectAttempts));
          this.reconnectAttempts = Math.min(this.reconnectAttempts + 1, 5);
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            if (!this.isManuallyStopped) {
              this.connectWebSocket();
            }
          }, delayMs);
        }
      };
    } catch {
      this.initFallbackPolling();
    }
  }

  private initFallbackPolling() {
    if (this.fallbackInterval || this.isManuallyStopped) return;
    this.fallbackInterval = setInterval(async () => {
      // 1. Prefer same-origin backend diagnostics & opportunity feed (avoids sandboxed CORS errors)
      try {
        const diagRes = await fetch("/api/mainnet/live-diagnostics");
        if (diagRes.ok) {
          const diag = await diagRes.json();
          if (diag?.spotPrices && typeof diag.spotPrices === "object") {
            Object.entries(diag.spotPrices).forEach(([symbol, price]) => {
              const num = Number(price);
              if (Number.isFinite(num) && num > 0) {
                this.state.livePrices[symbol] = num;
              }
            });
          }
          if (diag?.chainSockets && typeof diag.chainSockets === "object") {
            this.state.chainSockets = { ...this.state.chainSockets, ...diag.chainSockets };
          }
          this.state.status = "CONNECTED";
          this.state.connected = true;
          this.state.lastTickTimestamp = Date.now();
          this.state.ticksReceived += 1;
          await this.fetchLiveOpportunities(false);
          return;
        }
      } catch {
        // Fallback to /api/opportunities below
      }

      // 2. Backend API live opportunity feed (real CEX + DEX QuoterV2 / Jupiter v6 quotes)
      await this.fetchLiveOpportunities(true);
    }, 4000);
  }

  private notifySubscribersWithOpps(opps: ArbitrageOpportunity[]) {
    this.subscribers.forEach((cb) => {
      try {
        cb(opps, { ...this.state });
      } catch (err) {
        console.error("Error in subscriber callback:", err);
      }
    });
  }

  private async fetchLiveOpportunities(force = false) {
    if (typeof fetch === "undefined") return;
    const now = Date.now();
    if (this.isFetchingOpps || (!force && now - this.lastGenerationTime < this.minThrottleMs)) {
      return;
    }
    this.isFetchingOpps = true;
    this.lastGenerationTime = now;

    try {
      const apiRes = await fetch("/api/opportunities");
      if (apiRes.ok) {
        const data = await apiRes.json();
        if (data && Array.isArray(data.opportunities)) {
          this.currentOpportunities = data.opportunities;
          this.state.status = "CONNECTED";
          this.state.connected = true;
          this.state.lastTickTimestamp = Date.now();
          this.state.ticksReceived += 1;
          this.notifySubscribersWithOpps(this.currentOpportunities);
        }
      }
    } catch {
      // Fail-closed: never fabricate synthetic opportunities when offline
    } finally {
      this.isFetchingOpps = false;
    }
  }

  public setPulsingInterval(intervalMs: number): void {
    if (this.tickInterval) clearInterval(this.tickInterval);
    if (intervalMs > 0) {
      this.tickInterval = setInterval(() => {
        this.fetchLiveOpportunities(false);
      }, Math.max(2000, intervalMs));
    }
  }

  public refreshNow(): void {
    this.fetchLiveOpportunities(true);
  }

  public start(): void {
    this.isManuallyStopped = false;
    this.reconnectAttempts = 0;
    this.sseReconnectAttempts = 0;
    if (!this.tickInterval) {
      this.initPulsingLoop();
    }
    if (!this.eventSource || this.eventSource.readyState === EventSource.CLOSED) {
      this.connectEventSource();
    }
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
      this.connectWebSocket();
    }
  }

  public stop(): void {
    this.isManuallyStopped = true;
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    if (this.eventSource) {
      try {
        this.eventSource.onmessage = null;
        this.eventSource.onerror = null;
        this.eventSource.close();
      } catch {}
      this.eventSource = null;
    }
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.fallbackInterval) {
      clearInterval(this.fallbackInterval);
      this.fallbackInterval = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.sseReconnectTimer) {
      clearTimeout(this.sseReconnectTimer);
      this.sseReconnectTimer = null;
    }
    this.state.status = "DISCONNECTED";
    this.state.connected = false;
    this.notifySubscribers();
  }

  public sendAction(action: string, payload: any = {}): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        const token = getSessionToken();
        this.ws.send(
          JSON.stringify({
            action,
            type: action,
            timestamp: Date.now(),
            ...(token ? { token } : {}),
            ...payload,
          })
        );
        return true;
      } catch (err) {
        console.error("Error sending socket action:", err);
      }
    }
    return false;
  }

  public subscribe(callback: MarketDataCallback): () => void {
    this.subscribers.push(callback);
    // immediate dispatch if data exists
    if (this.currentOpportunities.length > 0) {
      callback(this.currentOpportunities, { ...this.state });
    }

    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== callback);
    };
  }

  public onBudgetAlert(callback: (alert: GcpBudgetAlert) => void): () => void {
    this.budgetAlertSubscribers.push(callback);
    return () => {
      this.budgetAlertSubscribers = this.budgetAlertSubscribers.filter((cb) => cb !== callback);
    };
  }

  private notifyBudgetAlert(alert: GcpBudgetAlert): void {
    this.budgetAlertSubscribers.forEach((cb) => {
      try {
        cb(alert);
      } catch (err) {
        console.error("Error in budget alert subscriber:", err);
      }
    });
  }

  private notifySubscribers() {
    this.state.connected = this.state.status === "CONNECTED";
    this.state.activeTickCount = this.state.ticksReceived;
    this.state.lastTickTime = new Date(this.state.lastTickTimestamp).toLocaleTimeString();
    this.state.connectedChainsCount = this.state.activeChains.length;
    this.subscribers.forEach((cb) => {
      cb(this.currentOpportunities, { ...this.state });
    });
  }

  public getState(): MainnetSocketState {
    return { ...this.state };
  }

  public getOpportunities(): ArbitrageOpportunity[] {
    return [...this.currentOpportunities];
  }

  public async resyncAllChainSockets(): Promise<MainnetSocketState> {
    try {
      const res = await fetch("/api/mainnet/sockets-resync", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data?.sockets && Array.isArray(data.sockets)) {
          const map: Record<string, ChainSocketConnection> = {};
          data.sockets.forEach((s: ChainSocketConnection) => {
            map[s.chain] = s;
          });
          this.state.chainSockets = map;
          this.state.status = "CONNECTED";
          this.state.connected = true;
          this.state.lastTickTimestamp = Date.now();
          this.state.ticksReceived += this.state.activeChains.length;
        }
      }
    } catch {
      this.state.status = "DISCONNECTED";
      this.state.connected = false;
    }
    await this.fetchLiveOpportunities(true);
    return { ...this.state };
  }
}

// Singleton export
export const mainnetSocketClient = new MainnetSocketClient();
