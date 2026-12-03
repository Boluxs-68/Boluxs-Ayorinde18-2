# Multi-Chain Flash Loan Arbitrage Platform — Operator Guide

## 1. Operational Overview
The platform continuously scans decentralized exchanges and lending pools across 10 major blockchains:
- Ethereum, Arbitrum One, Optimism, Polygon PoS, Base, Avalanche C-Chain, Solana, BNB Smart Chain, zkSync Era, Linea.

Each blockchain runs an independent **Per-Chain Execution Worker** managed by the **Global Coordinator**.

---

## 2. Mandatory Trading Rules
1. **Unit Trade Size**: **$30,000/chain Minimum ($300,000 Simultaneous Fleet Minimum)**
   - The platform strictly rejects any trade plan with a borrow size below $30,000 on any blockchain.
   - If combining loans across providers (e.g. Aave $18k + Balancer $12k), the sum must be $\ge \$30,000$.
   - Across all 10 blockchains simultaneously, the fleet minimum is **$300,000 per cycle**.
2. **Minimum Net Profit Target**: **1.50% ($450 Minimum on $30,000 Unit Trade)**
   - The platform strictly rejects any trade plan whose expected net profit after all deductions (fees, gas, slippage, bridge, MEV relays) is below 1.50% (150 bps).
   - On a $30,000 unit trade, this equates to a guaranteed minimum expected profit of **$450** ($4,500+ across a full 10-chain simultaneous sweep).

---

## 3. Emergency Procedures

### Triggering Emergency Pause
If anomalous market volatility, oracle divergence, or bridge congestion occurs:
1. In the Web UI: Click the red **"EMERGENCY PAUSE"** button on the top status header or in the Risk Controls tab.
2. Via API:
   ```bash
   curl -X POST http://localhost:3000/api/trading/emergency-pause -H "Content-Type: application/json" -d '{"paused": true}'
   ```
3. Via Smart Contract:
   Call `setEmergencyPause(true)` on `MultiProviderFlashLoanRouter.sol`.

### Running Verification Tests
Operators can execute the comprehensive test suite directly from the UI tab **"Verification & Tests"** or via terminal:
```bash
npx tsx -e "import('./tests/testRunner.ts').then(m => m.runCompleteTestSuite().then(console.log))"
```

---

## 4. Multi-Provider Router Configuration
Providers can be dynamically allowlisted or denylisted without contract redeployment:
- `maker_dss_flash` (0% fee, Ethereum)
- `balancer_v2` (0% fee, Multi-chain)
- `aave_v3` (0.05% fee, Multi-chain)
- `uniswap_v3` (0.05% fee, Multi-chain)
- `morpho_blue` (0% fee, Base/Ethereum)
- `solend_kamino` (0.02% fee, Solana)
