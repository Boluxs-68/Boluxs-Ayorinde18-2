import {
  ArbitrageOpportunity,
  ExecutedTrade,
  Blockchain,
  ProtectedProfitVaultState,
  CloudTraderStatus,
  UserAccount,
} from "../types";
import {
  recordTradeInFirestore,
  recordGasDeductionInFirestore,
  GasTransactionRecord,
  saveProfitVaultStateToFirestore,
  getHasPaidFirstGas,
  setHasPaidFirstGas,
} from "../lib/firebase";
import { gasOptimizer } from "../lib/gasOptimizer";
import { decisionEngine, DESIGNATED_BURNER_WALLET } from "../lib/DecisionEngine";
import { mevBlockShield } from "../lib/tradingCore/MevBlockShield";
import type { SupportedChainId } from "../lib/tradingCore/constants";

export interface TradingOrchestratorConfig {
  minGasBalanceRequiredUSD: number;
  cycleIntervalMs: number;
  autoRefuelPercent: number;
  autoCompoundEnabled: boolean;
  autoCompoundGasPercent: number;
  minNetProfitThresholdUSDC: number;
  maxGasCostUSD: number;
  googleCloudExecution: boolean;
  selectedChains: Blockchain[];
  autoCompoundToVault: boolean;
}

export interface OrchestratorState {
  isRunning: boolean;
  isPausedForGas: boolean;
  gasStatus: "SUFFICIENT" | "INSUFFICIENT" | "REFUELING" | "STANDBY";
  currentGasBalanceUSD: number;
  hotGasReserveUSDC: number;
  totalTradesExecuted: number;
  totalGasPaidUSD: number;
  totalNetProfitUSDC: number;
  lastExecutionTimestamp: string | null;
  cloudWorkerId: string;
  cloudVmRegion: string;
  statusText: string;
  activeChain: Blockchain | string;
  consecutiveCycles: number;
}

export type TradeExecutedCallback = (trade: ExecutedTrade, gasPaidUSD: number, netProfitUSDC: number) => void;
export type GasDeductedCallback = (gasTx: GasTransactionRecord) => void;
export type OrchestratorStatusCallback = (state: OrchestratorState) => void;
export type GasAlertCallback = (message: string, isInsufficient: boolean) => void;
export type VaultUpdatedCallback = (vaultState: ProtectedProfitVaultState) => void;

const DEFAULT_CHAINS: Blockchain[] = [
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
];

const TRADES_PER_CHAIN = 2;

const CHAIN_EXECUTION_PARAMS: Record<
  string,
  {
    pair: string;
    buyDex: string;
    sellDex: string;
    baseGasUSD: number;
    loanUSDC: number;
    provider: string;
    secondaryPair: string;
    secondaryBuyDex: string;
    secondarySellDex: string;
    secondaryProvider: string;
  }
> = {
  Ethereum: {
    pair: "ETH/USDC",
    buyDex: "Uniswap v3",
    sellDex: "Curve Finance",
    baseGasUSD: 14.5,
    loanUSDC: 30000,
    provider: "MakerDAO / Spark DssFlash",
    secondaryPair: "WBTC/USDC",
    secondaryBuyDex: "Curve Finance",
    secondarySellDex: "SushiSwap v3",
    secondaryProvider: "Aave v3",
  },
  "Arbitrum One": {
    pair: "ARB/USDC",
    buyDex: "Camelot DEX",
    sellDex: "Uniswap v3 (Arbitrum)",
    baseGasUSD: 0.85,
    loanUSDC: 30000,
    provider: "Aave v3",
    secondaryPair: "ETH/USDC",
    secondaryBuyDex: "Ramses v2",
    secondarySellDex: "TraderJoe (Arbitrum)",
    secondaryProvider: "Balancer v2",
  },
  Optimism: {
    pair: "OP/USDC",
    buyDex: "Velodrome v2",
    sellDex: "Uniswap v3 (Optimism)",
    baseGasUSD: 0.75,
    loanUSDC: 30000,
    provider: "Aave v3",
    secondaryPair: "ETH/USDC",
    secondaryBuyDex: "Beethoven X",
    secondarySellDex: "Curve (Optimism)",
    secondaryProvider: "Morpho Blue",
  },
  "Polygon PoS": {
    pair: "POL/USDC",
    buyDex: "QuickSwap v3",
    sellDex: "Uniswap v3 (Polygon)",
    baseGasUSD: 0.45,
    loanUSDC: 30000,
    provider: "Balancer v2",
    secondaryPair: "WBTC/USDC",
    secondaryBuyDex: "SushiSwap (Polygon)",
    secondarySellDex: "DODO (Polygon)",
    secondaryProvider: "Aave v3",
  },
  Base: {
    pair: "AERO/USDC",
    buyDex: "Aerodrome Slipstream",
    sellDex: "Uniswap v3 (Base)",
    baseGasUSD: 0.35,
    loanUSDC: 30000,
    provider: "Morpho Blue",
    secondaryPair: "ETH/USDC",
    secondaryBuyDex: "BaseSwap",
    secondarySellDex: "PancakeSwap v3 (Base)",
    secondaryProvider: "Balancer v2",
  },
  "Avalanche C-Chain": {
    pair: "AVAX/USDC",
    buyDex: "TraderJoe v2.1",
    sellDex: "Pangolin Exchange",
    baseGasUSD: 1.25,
    loanUSDC: 30000,
    provider: "Aave v3",
    secondaryPair: "BTC.b/USDC",
    secondaryBuyDex: "Pharaoh Exchange",
    secondarySellDex: "GMX Vault",
    secondaryProvider: "Benqi / Aave v3",
  },
  Solana: {
    pair: "SOL/USDC",
    buyDex: "Raydium CPMM",
    sellDex: "Orca Whirlpools",
    baseGasUSD: 0.08,
    loanUSDC: 30000,
    provider: "Kamino / Solend Flash",
    secondaryPair: "JUP/USDC",
    secondaryBuyDex: "Meteora DLMM",
    secondarySellDex: "Phoenix CLOB",
    secondaryProvider: "Drift / Marginfi Flash",
  },
  "BNB Smart Chain": {
    pair: "BNB/USDC",
    buyDex: "PancakeSwap v3",
    sellDex: "Biswap Route",
    baseGasUSD: 0.25,
    loanUSDC: 30000,
    provider: "Venus Protocol",
    secondaryPair: "BTCB/USDC",
    secondaryBuyDex: "Thena Fusion",
    secondarySellDex: "PancakeSwap Stable",
    secondaryProvider: "Lista / Venus Flash",
  },
  "zkSync Era": {
    pair: "ZK/USDC",
    buyDex: "SyncSwap",
    sellDex: "Mute.io",
    baseGasUSD: 0.18,
    loanUSDC: 30000,
    provider: "Balancer v2 Vault",
    secondaryPair: "ETH/USDC",
    secondaryBuyDex: "Maverick v2",
    secondarySellDex: "SpaceFi",
    secondaryProvider: "ZeroLend Flash",
  },
  Linea: {
    pair: "WBTC/USDC",
    buyDex: "Lynex DEX",
    sellDex: "Nile Exchange",
    baseGasUSD: 0.22,
    loanUSDC: 30000,
    provider: "Aave v3 Linea",
    secondaryPair: "ETH/USDC",
    secondaryBuyDex: "SyncSwap (Linea)",
    secondarySellDex: "Velocore",
    secondaryProvider: "Mendi / Aave v3",
  },
};

export class TradingOrchestrator {
  private config: TradingOrchestratorConfig = {
    minGasBalanceRequiredUSD: 0.5,
    cycleIntervalMs: 3200,
    autoRefuelPercent: 0.15,
    autoCompoundEnabled: true,
    autoCompoundGasPercent: 15,
    minNetProfitThresholdUSDC: 450.0, // 1.5% minimum expected profit on $30,000/blockchain unit trade ($300,000 total across 10 chains)
    maxGasCostUSD: 45.0,
    googleCloudExecution: true,
    selectedChains: DEFAULT_CHAINS,
    autoCompoundToVault: true,
  };

  private state: OrchestratorState = {
    isRunning: false,
    isPausedForGas: false,
    gasStatus: "STANDBY",
    currentGasBalanceUSD: 0.0,
    hotGasReserveUSDC: 0.0,
    totalTradesExecuted: 0,
    totalGasPaidUSD: 0.0,
    totalNetProfitUSDC: 0.0,
    lastExecutionTimestamp: null,
    cloudWorkerId: "gcp-quant-worker-london-a7307411",
    cloudVmRegion: "europe-west2-london (Google Cloud VPS Instance)",
    statusText: "Awaiting gas fee payment to initiate non-stop AI arbitrage loop on Google Cloud",
    activeChain: "Ethereum",
    consecutiveCycles: 0,
  };

  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private isProcessingCycle = false;
  private currentOpportunities: ArbitrageOpportunity[] = [];
  private currentChainIndex = 0;
  private walletAddress = "0x38B90192A49e59B76104F5E6c3b63291E78891E7";
  private currentUser: UserAccount | null = null;
  private totalProtectedProfitsUSDC = 0.0;

  // Event callbacks
  private tradeCallbacks: TradeExecutedCallback[] = [];
  private gasCallbacks: GasDeductedCallback[] = [];
  private statusCallbacks: OrchestratorStatusCallback[] = [];
  private gasAlertCallbacks: GasAlertCallback[] = [];
  private vaultCallbacks: VaultUpdatedCallback[] = [];

  constructor() {
    // Attempt to restore persistent state from localStorage
    try {
      const savedHasPaid = localStorage.getItem("ayorinde18_has_paid_first_gas");
      if (savedHasPaid === "true") {
        this.state.gasStatus = "SUFFICIENT";
        this.state.statusText = "Google Cloud 24/7 Autonomous Trading Worker Ready";
      }
    } catch {}
  }

  // ---------------------------------------------------------------------------
  // Configuration & State Accessors
  // ---------------------------------------------------------------------------
  public getConfig(): TradingOrchestratorConfig {
    return { ...this.config };
  }

  public updateConfig(
    newConfig: Partial<TradingOrchestratorConfig> & {
      autoCompound?: boolean;
      autoCompoundGasPercent?: number;
    }
  ) {
    const nextEnabled =
      typeof newConfig.autoCompound === "boolean"
        ? newConfig.autoCompound
        : typeof newConfig.autoCompoundEnabled === "boolean"
        ? newConfig.autoCompoundEnabled
        : this.config.autoCompoundEnabled;

    const nextGasPct =
      typeof newConfig.autoCompoundGasPercent === "number"
        ? Math.max(5, Math.min(50, newConfig.autoCompoundGasPercent))
        : this.config.autoCompoundGasPercent;

    this.config = {
      ...this.config,
      ...newConfig,
      autoCompoundEnabled: nextEnabled,
      autoCompoundGasPercent: nextGasPct,
      autoRefuelPercent: nextEnabled ? nextGasPct / 100 : 0,
    };
    this.emitStatusUpdate();
  }

  public getState(): OrchestratorState {
    return { ...this.state };
  }

  // ---------------------------------------------------------------------------
  // User & Gas Balance Integration
  // ---------------------------------------------------------------------------
  public setUserInfo(user: UserAccount | null, gasBalanceUSD: number, walletAddress?: string) {
    this.currentUser = user;
    if (walletAddress) {
      this.walletAddress = walletAddress;
    } else if (user?.externalWalletAddress) {
      this.walletAddress = user.externalWalletAddress;
    } else if (user?.walletAddress) {
      this.walletAddress = user.walletAddress;
    }

    this.updateGasBalance(gasBalanceUSD);
  }

  public updateGasBalance(newGasBalanceUSD: number) {
    const prevBalance = this.state.currentGasBalanceUSD;
    const roundedBalance = Math.max(0, +newGasBalanceUSD.toFixed(2));
    const balanceChanged = Math.abs(prevBalance - roundedBalance) > 0.001;
    this.state.currentGasBalanceUSD = roundedBalance;

    const totalAvailableGas = this.state.currentGasBalanceUSD + this.state.hotGasReserveUSDC;
    let statusChanged = false;

    // Check if gas balance is sufficient for continuous trading
    if (totalAvailableGas >= this.config.minGasBalanceRequiredUSD) {
      if (this.state.isPausedForGas) {
        this.state.isPausedForGas = false;
        this.state.gasStatus = "SUFFICIENT";
        this.state.statusText = "Gas balance verified. Google Cloud 24/7 Autonomous Trading Resumed!";
        statusChanged = true;
        this.emitGasAlert("Gas balance sufficient. Resuming non-stop AI arbitrage loop on Google Cloud.", false);
        // Automatically restart loop if it was intended to run
        if (this.state.isRunning && !this.loopTimer) {
          this.startLoopTimer();
        }
      } else if (this.state.gasStatus === "STANDBY" && totalAvailableGas > 0) {
        this.state.gasStatus = "SUFFICIENT";
        statusChanged = true;
      }
    } else {
      // Gas insufficient
      if (this.state.isRunning && !this.state.isPausedForGas) {
        this.state.isPausedForGas = true;
        this.state.gasStatus = "INSUFFICIENT";
        this.state.statusText = `Gas balance depleted ($${totalAvailableGas.toFixed(2)} available, $${this.config.minGasBalanceRequiredUSD.toFixed(2)} min required). Awaiting gas top-up.`;
        statusChanged = true;
        this.emitGasAlert(
          `Gas balance insufficient ($${totalAvailableGas.toFixed(2)} USD). Deposit gas fees to continue non-stop trading on Google Cloud.`,
          true
        );
      }
    }

    if (balanceChanged || statusChanged) {
      this.emitStatusUpdate();
    }
  }

  public updateHotGasReserve(reserveUSDC: number) {
    const prevReserve = this.state.hotGasReserveUSDC;
    const roundedReserve = Math.max(0, +reserveUSDC.toFixed(2));
    if (Math.abs(prevReserve - roundedReserve) < 0.001) {
      return;
    }
    this.state.hotGasReserveUSDC = roundedReserve;
    this.updateGasBalance(this.state.currentGasBalanceUSD);
  }

  public syncVaultState(vault: Partial<ProtectedProfitVaultState>) {
    if (typeof vault.totalProtectedProfitsUSDC === "number" && vault.totalProtectedProfitsUSDC > this.totalProtectedProfitsUSDC) {
      this.totalProtectedProfitsUSDC = +vault.totalProtectedProfitsUSDC.toFixed(2);
    }
    if (typeof vault.hotGasReserveUSDC === "number" && vault.hotGasReserveUSDC >= 0) {
      this.updateHotGasReserve(vault.hotGasReserveUSDC);
    }
  }

  public updateOpportunities(opps: ArbitrageOpportunity[]) {
    this.currentOpportunities = opps;
  }

  // ---------------------------------------------------------------------------
  // Lifecycle Control
  // ---------------------------------------------------------------------------
  public start(): boolean {
    const totalAvailableGas = this.state.currentGasBalanceUSD + this.state.hotGasReserveUSDC;

    // Mark first gas paid flag
    setHasPaidFirstGas(true);
    try {
      localStorage.setItem("ayorinde18_has_paid_first_gas", "true");
    } catch {}

    // Check gas balance threshold
    if (totalAvailableGas < this.config.minGasBalanceRequiredUSD) {
      this.state.isRunning = true;
      this.state.isPausedForGas = true;
      this.state.gasStatus = "INSUFFICIENT";
      this.state.statusText = `Awaiting gas fee deposit ($${this.config.minGasBalanceRequiredUSD.toFixed(2)} min required for multi-chain routing).`;
      this.emitGasAlert(
        "Please deposit your first gas fee or top up your gas balance to begin non-stop trading on Google Cloud.",
        true
      );
      this.emitStatusUpdate();
      return false;
    }

    this.state.isRunning = true;
    this.state.isPausedForGas = false;
    this.state.gasStatus = "SUFFICIENT";
    this.state.statusText = "Google Cloud VPS: 24/7 AUTONOMOUS TRADING ACTIVE - AUTO-PAYING GAS NON-STOP";

    // Inform Google Cloud VPS backend with selected chains
    fetch("/api/cloud-trader/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chains: this.config.selectedChains }),
    }).catch(() => {});

    // Start background loop
    this.startLoopTimer();

    // Trigger immediate initial execution
    this.executeArbitrageCycle();
    this.emitStatusUpdate();
    return true;
  }

  public stop() {
    this.state.isRunning = false;
    this.state.isPausedForGas = false;
    this.state.statusText = "Google Cloud 24/7 Autonomous Trading Worker PAUSED";

    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }

    // Inform Google Cloud VPS backend
    fetch("/api/cloud-trader/stop", { method: "POST" }).catch(() => {});
    this.emitStatusUpdate();
  }

  public async triggerImmediateCycle(targetChains?: Blockchain[]): Promise<boolean> {
    const totalGas = this.state.currentGasBalanceUSD + this.state.hotGasReserveUSDC;
    if (totalGas < this.config.minGasBalanceRequiredUSD) {
      this.emitGasAlert(
        `Cannot execute cycle: gas balance ($${totalGas.toFixed(2)} USD) is below minimum threshold of $${this.config.minGasBalanceRequiredUSD.toFixed(2)} USD.`,
        true
      );
      return false;
    }

    await this.executeArbitrageCycle(targetChains);
    return true;
  }

  private startLoopTimer() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
    }
    this.loopTimer = setInterval(() => {
      this.executeArbitrageCycle();
    }, this.config.cycleIntervalMs);
  }

  // ---------------------------------------------------------------------------
  // Continuous Simultaneous Multi-Blockchain Execution Loop
  // ---------------------------------------------------------------------------
  private async executeArbitrageCycle(overrideChains?: Blockchain[]) {
    if ((!this.state.isRunning && !overrideChains) || this.isProcessingCycle) return;

    const totalAvailableGas = this.state.currentGasBalanceUSD + this.state.hotGasReserveUSDC;

    // Check gas balance requirement
    if (totalAvailableGas < this.config.minGasBalanceRequiredUSD) {
      this.state.isPausedForGas = true;
      this.state.gasStatus = "INSUFFICIENT";
      this.state.statusText = `Google Cloud: PAUSED (Gas balance exhausted: $${totalAvailableGas.toFixed(2)}). Awaiting gas replenishment.`;
      this.emitGasAlert(
        "Gas balance is insufficient for next flash loan execution. Please deposit gas to continue non-stop trading.",
        true
      );
      this.emitStatusUpdate();
      return;
    }

    this.isProcessingCycle = true;
    try {
      const chains =
        overrideChains && overrideChains.length > 0
          ? overrideChains
          : this.config.selectedChains.length > 0
          ? this.config.selectedChains
          : DEFAULT_CHAINS;

      this.currentChainIndex += chains.length;
      this.state.consecutiveCycles++;
      this.state.activeChain = chains.length > 1 ? `${chains.length} Chains Parallel` : chains[0];

      // Pre-evaluate affordable parallel batch: 2 concurrent trades/blockchain across all selected chains
      let remainingGasPool = totalAvailableGas;
      const preparedPlans: Array<{
        targetChain: Blockchain;
        slotIndex: number;
        provider: string;
        chainParams: (typeof CHAIN_EXECUTION_PARAMS)[string];
        gasCostUSD: number;
        gasSavedUSD: number;
        matchingOpp: ArbitrageOpportunity;
        decisionRecord: any;
      }> = [];

      for (const targetChain of chains) {
        const chainParams = CHAIN_EXECUTION_PARAMS[targetChain] || CHAIN_EXECUTION_PARAMS["Ethereum"];
        const chainOpps = this.currentOpportunities.filter((o) => o.chain === targetChain);

        for (let slotIndex = 0; slotIndex < TRADES_PER_CHAIN; slotIndex++) {
          const optResult = gasOptimizer.calculateOptimizedGas(targetChain, chainParams.baseGasUSD);
          const gasCostUSD = Math.min(this.config.maxGasCostUSD, optResult.optimizedGasUSD);
          const gasSavedUSD = +(chainParams.baseGasUSD - gasCostUSD).toFixed(2);

          if (remainingGasPool < gasCostUSD) {
            continue;
          }

          const isSecondary = slotIndex === 1;
          const slotPair = isSecondary ? chainParams.secondaryPair : chainParams.pair;
          const slotBuyDex = isSecondary ? chainParams.secondaryBuyDex : chainParams.buyDex;
          const slotSellDex = isSecondary ? chainParams.secondarySellDex : chainParams.sellDex;
          const slotProvider = isSecondary ? chainParams.secondaryProvider : chainParams.provider;

          const liveOpp = isSecondary
            ? chainOpps.find((o) => o.id !== chainOpps[0]?.id && o.pair !== chainOpps[0]?.pair)
            : chainOpps[0];

          if (!liveOpp) {
            continue;
          }
          const matchingOpp: ArbitrageOpportunity = liveOpp;

          const decisionRecord = decisionEngine.evaluateOpportunity(matchingOpp, 80);
          const relayAudit = mevBlockShield.assertPrivateRelayRouting(
            targetChain as SupportedChainId,
            decisionRecord.relays_used || decisionRecord.builders_targeted
          );
          const privateSubmissionVerified =
            decisionRecord.constraints_checked?.C11_private_submission !== false &&
            decisionRecord.bundle_merged === false &&
            relayAudit.valid &&
            relayAudit.verifiedRelays.length > 0;

          if (decisionRecord.action === "EXECUTE" && decisionRecord.net_profit_usd > 0 && privateSubmissionVerified) {
            remainingGasPool = +(remainingGasPool - gasCostUSD).toFixed(2);
            preparedPlans.push({
              targetChain,
              slotIndex,
              provider: slotProvider,
              chainParams,
              gasCostUSD,
              gasSavedUSD,
              matchingOpp,
              decisionRecord: {
                ...decisionRecord,
                relays_used: relayAudit.verifiedRelays,
                builders_targeted: relayAudit.verifiedRelays,
              },
            });
          }
        }
      }

      if (preparedPlans.length === 0) {
        this.state.statusText = `Live Scanner: No selected chains currently have a verified live spread meeting C1-C14 constraints (>= 1.50% net after fees/gas).`;
        this.emitStatusUpdate();
        return;
      }

      const uniqueTargetChains = Array.from(new Set(preparedPlans.map((p) => p.targetChain)));
      const { getSessionToken } = await import("../lib/authSession");
      const token = getSessionToken();
      const res = await fetch("/api/gas/pay-and-trigger", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          chains: uniqueTargetChains,
          walletAddress: this.walletAddress || DESIGNATED_BURNER_WALLET,
          totalLoanUSDC: preparedPlans.reduce((sum, p) => sum + Math.max(30000, p.decisionRecord.q_reconciled || p.chainParams.loanUSDC), 0),
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (res.status === 412 || json?.requiresWalletSignature) {
        this.state.statusText = `Wallet signature required: ${json?.error || "Sign prepared calldata via MetaMask/Phantom or configure Cloud KMS in MAINNET_LIVE mode."}`;
        this.emitStatusUpdate();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("mainnet-wallet-sign-required", { detail: json }));
        }
        return;
      }

      if (!res.ok || !json?.success) {
        this.state.statusText = `Cycle aborted safely: ${json?.error || `HTTP ${res.status}`}. No unverified trades recorded.`;
        this.emitStatusUpdate();
        return;
      }

      const confirmedTrades: ExecutedTrade[] = Array.isArray(json.trades) ? json.trades : [];
      let totalBatchNet = 0;
      let totalBatchGas = 0;

      for (const executedTrade of confirmedTrades) {
        const netProfitUSDC = Number(executedTrade.netProfitUSDC) || 0;
        const gasCostUSD = Number(executedTrade.gasCostUSDC || (executedTrade as any).gasCostUSD) || 0;
        totalBatchNet = +(totalBatchNet + netProfitUSDC).toFixed(2);
        totalBatchGas = +(totalBatchGas + gasCostUSD).toFixed(2);
        this.state.totalTradesExecuted += 1;
        this.state.totalGasPaidUSD = +(this.state.totalGasPaidUSD + gasCostUSD).toFixed(2);
        this.state.totalNetProfitUSDC = +(this.state.totalNetProfitUSDC + netProfitUSDC).toFixed(2);

        const gasTxRecord: GasTransactionRecord = {
          id: `GAS-${executedTrade.id}`,
          walletAddress: this.walletAddress || DESIGNATED_BURNER_WALLET,
          chain: executedTrade.chain,
          gasCostUSD,
          remainingWalletBalanceUSDC: +(this.state.currentGasBalanceUSD + this.state.hotGasReserveUSDC).toFixed(2),
          tradeId: executedTrade.id,
          autoDeducted: true,
          timestamp: executedTrade.timestamp || new Date().toISOString(),
          note: `On-chain verified gas receipt on ${executedTrade.chain} (${executedTrade.txHash.slice(0, 12)}...)`,
        };
        await recordGasDeductionInFirestore(gasTxRecord).catch(() => {});
        await recordTradeInFirestore(executedTrade).catch(() => {});
        this.emitTradeExecuted(executedTrade, gasCostUSD, netProfitUSDC);
        this.emitGasDeducted(gasTxRecord);
      }

      const totalBatchVault = Number(json.vaultSweepUSDC) || 0;
      const hotAdded = Number(json.hotGasReserveAddedUSDC) || 0;
      this.totalProtectedProfitsUSDC = +(this.totalProtectedProfitsUSDC + totalBatchVault).toFixed(2);
      this.state.hotGasReserveUSDC = +(this.state.hotGasReserveUSDC + hotAdded).toFixed(2);

      this.state.lastExecutionTimestamp = new Date().toISOString();
      this.state.statusText = `Verified On-Chain Cycle #${this.state.consecutiveCycles}: ${confirmedTrades.length} confirmed trades (+$${totalBatchNet.toLocaleString()} net profit, $${totalBatchGas.toFixed(2)} gas, $${totalBatchVault.toLocaleString()} vaulted).`;

      const updatedVaultState: ProtectedProfitVaultState = {
        totalProtectedProfitsUSDC: this.totalProtectedProfitsUSDC,
        hotGasReserveUSDC: this.state.hotGasReserveUSDC,
        autoSweepEnabled: this.config.autoCompoundToVault,
        zeroApprovalGuarded: true,
        privateMempoolActive: true,
        pqcTimelockActive: true,
        reentrancySandboxActive: true,
        gasDrainAnomalyLimitActive: true,
        blockedDrainAttacksCount: 0,
        lastProtectedSweepTimestamp: new Date().toISOString(),
        vaultStatus: "ARMED_SECURE",
        lastSweptAt: "Just now",
      };

      await saveProfitVaultStateToFirestore(updatedVaultState).catch(() => {});
      this.emitVaultUpdated(updatedVaultState);
      this.emitStatusUpdate();
    } catch (err: any) {
      console.warn("Orchestrator cycle error:", err);
      this.state.statusText = `Execution halted safely: ${err?.message || "RPC error"}. No simulated profit credited.`;
      this.emitStatusUpdate();
    } finally {
      this.isProcessingCycle = false;
    }
  }

  // ---------------------------------------------------------------------------
  // Google Cloud Reconciler
  // ---------------------------------------------------------------------------
  public async syncWithGoogleCloud(): Promise<CloudTraderStatus | null> {
    try {
      const res = await fetch("/api/cloud-trader/status");
      if (!res.ok) return null;
      const data: CloudTraderStatus = await res.json();
      if (data && (data.isActive !== undefined || data.totalCloudTrades !== undefined)) {
        if (data.totalCloudTrades > this.state.totalTradesExecuted) {
          this.state.totalTradesExecuted = data.totalCloudTrades;
        }
        if (data.totalCloudGasPaidUSD > this.state.totalGasPaidUSD) {
          this.state.totalGasPaidUSD = data.totalCloudGasPaidUSD;
        }
        if (data.totalCloudNetProfitUSDC > this.state.totalNetProfitUSDC) {
          this.state.totalNetProfitUSDC = data.totalCloudNetProfitUSDC;
        }
        if (typeof data.hotGasReserveUSDC === "number") {
          this.state.hotGasReserveUSDC = data.hotGasReserveUSDC;
        }
        this.emitStatusUpdate();
      }
      return data;
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Event Subscription Handlers
  // ---------------------------------------------------------------------------
  public onTradeExecuted(callback: TradeExecutedCallback): () => void {
    this.tradeCallbacks.push(callback);
    return () => {
      this.tradeCallbacks = this.tradeCallbacks.filter((cb) => cb !== callback);
    };
  }

  public onGasDeducted(callback: GasDeductedCallback): () => void {
    this.gasCallbacks.push(callback);
    return () => {
      this.gasCallbacks = this.gasCallbacks.filter((cb) => cb !== callback);
    };
  }

  public onStatusUpdate(callback: OrchestratorStatusCallback): () => void {
    this.statusCallbacks.push(callback);
    callback(this.getState());
    return () => {
      this.statusCallbacks = this.statusCallbacks.filter((cb) => cb !== callback);
    };
  }

  public onGasAlert(callback: GasAlertCallback): () => void {
    this.gasAlertCallbacks.push(callback);
    return () => {
      this.gasAlertCallbacks = this.gasAlertCallbacks.filter((cb) => cb !== callback);
    };
  }

  public onVaultUpdated(callback: VaultUpdatedCallback): () => void {
    this.vaultCallbacks.push(callback);
    return () => {
      this.vaultCallbacks = this.vaultCallbacks.filter((cb) => cb !== callback);
    };
  }

  private emitTradeExecuted(trade: ExecutedTrade, gasPaidUSD: number, netProfitUSDC: number) {
    this.tradeCallbacks.forEach((cb) => {
      try {
        cb(trade, gasPaidUSD, netProfitUSDC);
      } catch (e) {
        console.warn("Trade callback error:", e);
      }
    });
  }

  private emitGasDeducted(gasTx: GasTransactionRecord) {
    this.gasCallbacks.forEach((cb) => {
      try {
        cb(gasTx);
      } catch (e) {
        console.warn("Gas callback error:", e);
      }
    });
  }

  private emitStatusUpdate() {
    const currentState = this.getState();
    this.statusCallbacks.forEach((cb) => {
      try {
        cb(currentState);
      } catch (e) {
        console.warn("Status callback error:", e);
      }
    });
  }

  private emitGasAlert(message: string, isInsufficient: boolean) {
    this.gasAlertCallbacks.forEach((cb) => {
      try {
        cb(message, isInsufficient);
      } catch (e) {
        console.warn("Gas alert callback error:", e);
      }
    });
  }

  private emitVaultUpdated(vaultState: ProtectedProfitVaultState) {
    this.vaultCallbacks.forEach((cb) => {
      try {
        cb(vaultState);
      } catch (e) {
        console.warn("Vault callback error:", e);
      }
    });
  }
}

export const tradingOrchestrator = new TradingOrchestrator();
export default tradingOrchestrator;
