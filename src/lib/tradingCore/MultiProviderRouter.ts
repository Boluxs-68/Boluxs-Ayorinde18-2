import {
  MIN_UNIT_TRADE_SIZE_USD,
  MIN_PROFIT_TARGET_PERCENT,
  MIN_PROFIT_TARGET_ON_UNIT_TRADE_USD,
  FLASH_LOAN_PROVIDERS,
  type FlashLoanProviderSpec,
  type SupportedChainId,
} from "./constants.ts";
import type { ProviderLoanLeg, UnitTradePlan } from "./types.ts";

export interface ProviderAdapterInterface {
  id: string;
  name: string;
  getFeeBps(): number;
  getAvailableLiquidity(chain: SupportedChainId): number;
  isChainSupported(chain: SupportedChainId): boolean;
}

export class MultiProviderFlashLoanRouter {
  private adapters: Map<string, FlashLoanProviderSpec> = new Map();
  private allowlistedProviders: Set<string> = new Set();
  private denylistedProviders: Set<string> = new Set();

  constructor() {
    // Register standard provider adapters
    Object.values(FLASH_LOAN_PROVIDERS).forEach((spec) => {
      this.adapters.set(spec.id, spec);
      this.allowlistedProviders.add(spec.id);
    });
  }

  public registerCustomAdapter(adapterSpec: FlashLoanProviderSpec) {
    this.adapters.set(adapterSpec.id, adapterSpec);
    this.allowlistedProviders.add(adapterSpec.id);
  }

  public setProviderAllowlist(providerId: string, allowed: boolean) {
    if (allowed) {
      this.allowlistedProviders.add(providerId);
      this.denylistedProviders.delete(providerId);
    } else {
      this.allowlistedProviders.delete(providerId);
      this.denylistedProviders.add(providerId);
    }
  }

  public getAvailableProviders(chain: SupportedChainId): FlashLoanProviderSpec[] {
    return Array.from(this.adapters.values()).filter(
      (p) =>
        p.supportedChains.includes(chain) &&
        this.allowlistedProviders.has(p.id) &&
        !this.denylistedProviders.has(p.id)
    );
  }

  /**
   * Plans and constructs a multi-provider flash loan borrow package for a unit trade.
   * Hard constraints:
   * 1. Must borrow at least $30,000 equivalent per blockchain.
   * 2. If multiple flash loans are combined, total >= $30,000 and each loan is tracked separately.
   * 3. If rounding is required, round UP to meet the $30,000 unit-trade requirement.
   * 4. Calculates exact flash loan fees across all legs.
   */
  public planUnitTradeBorrow(
    chain: SupportedChainId,
    requestedAmountUSD: number = MIN_UNIT_TRADE_SIZE_USD,
    preferredProviderIds?: string[]
  ): {
    totalBorrowedUSD: number;
    providerLegs: ProviderLoanLeg[];
    totalFeeUSD: number;
    effectiveFeePercent: number;
    meetsUnitSizeRequirement: boolean;
  } {
    // Ensure unit trade size is at least $30,000. If lower or rounded, round UP.
    let targetAmount = Math.max(MIN_UNIT_TRADE_SIZE_USD, requestedAmountUSD);
    // Round up to nearest whole thousand if fractional
    targetAmount = Math.ceil(targetAmount / 1000) * 1000;

    const available = this.getAvailableProviders(chain);
    if (available.length === 0) {
      throw new Error(`No available flash loan providers registered for chain: ${chain}`);
    }

    // Sort providers: prefer lowest fee first (e.g. Maker 0%, Balancer 0%, Morpho 0%, then Aave 0.05%)
    const sorted = [...available].sort((a, b) => a.feePercent - b.feePercent);

    const legs: ProviderLoanLeg[] = [];
    let remainingToBorrow = targetAmount;

    // Check if we can combine or if specific preference exists
    const useMultiBorrow = preferredProviderIds && preferredProviderIds.length > 1;

    if (useMultiBorrow) {
      // Divide among requested providers while ensuring total >= targetAmount
      const splitPerProvider = Math.ceil(targetAmount / preferredProviderIds.length);
      for (const provId of preferredProviderIds) {
        const spec = this.adapters.get(provId);
        if (spec && spec.supportedChains.includes(chain)) {
          const legAmount = Math.min(remainingToBorrow, splitPerProvider);
          const feeUSD = +(legAmount * (spec.feePercent / 100)).toFixed(2);
          legs.push({
            providerId: spec.id,
            providerName: spec.name,
            amountUSD: legAmount,
            feePercent: spec.feePercent,
            feeUSD: feeUSD,
            repaymentAmountUSD: +(legAmount + feeUSD).toFixed(2),
            repaymentStatus: "PENDING",
          });
          remainingToBorrow -= legAmount;
        }
      }
    }

    // If still remaining (or single/optimal mode), allocate from sorted providers
    if (remainingToBorrow > 0) {
      for (const spec of sorted) {
        if (remainingToBorrow <= 0) break;
        // Don't exceed available provider pool or cap leg
        const legAmount = Math.min(remainingToBorrow, targetAmount);
        const feeUSD = +(legAmount * (spec.feePercent / 100)).toFixed(2);
        legs.push({
          providerId: spec.id,
          providerName: spec.name,
          amountUSD: legAmount,
          feePercent: spec.feePercent,
          feeUSD: feeUSD,
          repaymentAmountUSD: +(legAmount + feeUSD).toFixed(2),
          repaymentStatus: "PENDING",
        });
        remainingToBorrow -= legAmount;
      }
    }

    const totalBorrowed = legs.reduce((sum, leg) => sum + leg.amountUSD, 0);
    const totalFee = legs.reduce((sum, leg) => sum + leg.feeUSD, 0);
    const effectiveFeePct = totalBorrowed > 0 ? (totalFee / totalBorrowed) * 100 : 0;

    return {
      totalBorrowedUSD: totalBorrowed,
      providerLegs: legs,
      totalFeeUSD: +totalFee.toFixed(2),
      effectiveFeePercent: +effectiveFeePct.toFixed(4),
      meetsUnitSizeRequirement: totalBorrowed >= MIN_UNIT_TRADE_SIZE_USD,
    };
  }

  /**
   * Helper to evaluate a candidate trade against $30,000 unit size and 1.5% net profit threshold.
   */
  public evaluateTradeEconomics(
    totalBorrowedUSD: number,
    grossProfitUSD: number,
    executionCosts: {
      flashLoanFeeUSD: number;
      gasUSD: number;
      slippageUSD: number;
      bridgeUSD: number;
      mevProtectionUSD: number;
    }
  ): {
    totalCostsUSD: number;
    netProfitUSD: number;
    netProfitPercent: number;
    meetsUnitSize: boolean;
    meetsProfitTarget: boolean;
    requiredMinProfitUSD: number;
    verdict: string;
  } {
    const meetsUnitSize = totalBorrowedUSD >= MIN_UNIT_TRADE_SIZE_USD;
    const requiredMinProfitUSD = +(totalBorrowedUSD * (MIN_PROFIT_TARGET_PERCENT / 100)).toFixed(2);

    const totalCostsUSD = +(
      executionCosts.flashLoanFeeUSD +
      executionCosts.gasUSD +
      executionCosts.slippageUSD +
      executionCosts.bridgeUSD +
      executionCosts.mevProtectionUSD
    ).toFixed(2);

    const netProfitUSD = +(grossProfitUSD - totalCostsUSD).toFixed(2);
    const netProfitPercent = totalBorrowedUSD > 0 ? +((netProfitUSD / totalBorrowedUSD) * 100).toFixed(2) : 0;
    const meetsProfitTarget = netProfitUSD >= requiredMinProfitUSD && netProfitPercent >= MIN_PROFIT_TARGET_PERCENT;

    let verdict = "APPROVED";
    if (!meetsUnitSize) {
      verdict = `SKIPPED: Total borrowed ($${totalBorrowedUSD.toLocaleString()}) below $${MIN_UNIT_TRADE_SIZE_USD.toLocaleString()} unit trade minimum.`;
    } else if (!meetsProfitTarget) {
      verdict = `SKIPPED: Expected net profit ($${netProfitUSD.toLocaleString()}, ${netProfitPercent}%) below ${MIN_PROFIT_TARGET_PERCENT}% target (minimum $${requiredMinProfitUSD.toLocaleString()} required).`;
    }

    return {
      totalCostsUSD,
      netProfitUSD,
      netProfitPercent,
      meetsUnitSize,
      meetsProfitTarget,
      requiredMinProfitUSD,
      verdict,
    };
  }
}

export const multiProviderRouter = new MultiProviderFlashLoanRouter();
