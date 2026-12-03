# Production Security Specification & Architecture Notes

## 1. Executive Summary & Core Constraints
This document specifies the security architecture for the production-grade multi-chain flash-loan arbitrage platform.

### Invariant Trading Constraints
1. **Unit Trade Size ($240,000 Minimum)**:
   - Every unit trade must borrow at least **$240,000 equivalent** in total.
   - If multiple flash loans are combined for one unit trade, the total borrowed for that unit trade must be at least $240,000 equivalent, and each provider loan must be tracked separately.
   - Opportunities below this unit-trade size must be skipped.
   - If protocol/provider rules require rounding, round up to meet the $240,000 unit-trade requirement; never execute below it.
2. **Minimum Profit Target (3.5% / $8,400 Minimum)**:
   - Each unit trade must target a minimum expected profit of **3.5% of the borrowed amount**.
   - On a $240,000 unit trade, this means a minimum expected profit target of **at least $8,400**.
   - This profit threshold must be calculated net of flash-loan fees, gas, slippage, bridge/messaging costs, MEV protection costs, and other execution costs.
   - Opportunities that do not meet the 3.5% minimum expected profit target must be skipped.

---

## 2. Security Architecture & Threat Model

### A. Non-Custodial Guarantee
- The platform never holds custody of collateral or user principal. Flash loans are zero-collateral, borrowed within a single transaction callback.
- Net arbitrage profits are transferred immediately to the authorized recipient address.
- Smart contracts (`MultiProviderFlashLoanRouter.sol`) enforce that if proceeds cannot repay borrowed amounts plus fees and achieve $\ge 3.5\%$ profit, the entire transaction reverts atomically.

### B. Same-Block / Same-Transaction Atomicity
- Flash loan repayment rules dictate that borrowed amounts plus provider premiums must be returned before the execution transaction concludes.
- If a swap yields less than expected due to frontrunning or pool fluctuation, the router invokes an explicit `require(netProfit >= requiredNetProfit)` check, triggering an atomic revert that leaves no debt.

### C. Multi-Provider Flash-Loan Adapters
- Standardized adapter interface (`IFlashLoanProviderAdapter.sol`) isolates protocol-specific callback logic.
- Provider fees are dynamically computed:
  - MakerDAO / Spark DssFlash: `0 bps (0.00%)`
  - Balancer v2: `0 bps (0.00%)`
  - Morpho Blue: `0 bps (0.00%)`
  - Aave v3: `5 bps (0.05%)`
  - Uniswap v3 Flash: `5 bps (0.05%)`
  - Solend / Kamino: `2 bps (0.02%)`

### D. Private Mempool & MEV Protection
- Public mempools expose large trades ($240,000+) to toxic sandwich attacks and front-running.
- The platform routes transactions exclusively through private builder endpoints:
  - Ethereum: Flashbots Protect, Titan Builder, beaverbuild, rsync-builder
  - Arbitrum: Offchain Labs Sequencer Feed
  - Base: Coinbase Private Sequencer
  - Solana: Jito-Solana Block Engine (MEV Shred Relay)

### E. Key Management (KMS / HSM Enclave)
- Zero plaintext private keys in application memory, environment variables, or disk logs.
- Signing requests are routed to Hardware Security Modules (HSM) or Cloud KMS (Google Cloud KMS / AWS KMS) using EIP-712 structured payload digests.

### F. Compliance & Sanctions Screening
- Integrated `ComplianceEngine` screens wallet addresses against the OFAC Specially Designated Nationals (SDN) list and FinCEN restricted jurisdictions prior to dispatching any trade plan.
