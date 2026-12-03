# Firestore Security Specification & Invariants

## 1. Overview & Database Architecture
- **Target Database**: `ai-studio-quantumflashloan-a7307411-7986-4434-bf58-cf0ce649f4d9`
- **Application Context**: Quantum Flash Loan Arbitrage Platform with Sovereign Profit Vault and Web3 Non-Custodial External Wallets.
- **Primary Administrator**: `ayorinde18@gmail.com`
- **Registered Retail User**: `boluxscryptoworld@gmail.com`

---

## 2. Collections & Data Invariants

### 2.1 `/users/{userId}`
- **Purpose**: Stores trader account profiles, role definitions, and external wallet link metadata.
- **Invariants**:
  - `id` must equal `{userId}` and match alphanumeric identifier constraints.
  - `email` must be a valid email string (length <= 120).
  - `role` must be one of `['admin', 'institutional', 'retail']`.
  - Non-admin users cannot mutate `role`, `allocatedCapital`, or `totalProfitUSDC` during updates.
  - Required fields on create: `id`, `name`, `email`, `role`, `walletAddress`.
- **Authorization**:
  - `get`/`list`: Authenticated users or authorized platform agents.
  - `create`/`update`: Admins can write any user; users can update their own non-privileged fields (e.g. `externalWalletAddress`, `externalWalletProvider`, `externalWalletBalanceUSDC`, `riskTolerance`).
  - `delete`: Admin only.

### 2.2 `/externalWallets/{walletId}`
- **Purpose**: Non-custodial Web3 external wallet linkages (MetaMask, Coinbase, Phantom, Enclave Keypairs, Hardware keys).
- **Invariants**:
  - `address` must be a non-empty string <= 128 characters.
  - `provider` must be non-empty <= 100 characters.
  - `chain` must be non-empty <= 60 characters.
  - `connected` must be a boolean.
- **Authorization**:
  - `read`: Public read or authenticated read for portfolio monitoring.
  - `create`/`update`: Allowed if valid payload provided and bound to the operating user or admin.
  - `delete`: Owner or Admin.

### 2.3 `/trades/{tradeId}`
- **Purpose**: Append-only execution ledger for flash loan arbitrage transactions.
- **Invariants**:
  - `id` must equal `{tradeId}`.
  - `flashLoanAmount` must be a positive number.
  - `netProfitUSDC` must be a valid number.
  - `chain` and `pair` must be non-empty.
  - **Immutable**: Trades cannot be edited or deleted once recorded (append-only ledger).
- **Authorization**:
  - `read`: Public ledger read.
  - `create`: Authenticated trader or automated system execution.
  - `update`/`delete`: Strictly forbidden (`false`).

### 2.4 `/opportunities/{oppId}`
- **Purpose**: Ephemeral mempool arbitrage opportunities.
- **Invariants**:
  - `spreadPercent` must be a number.
  - `pair` and `chain` required.
- **Authorization**:
  - `read`: Public read.
  - `write`: System trader / Admin.

### 2.5 `/gasTransactions/{txId}`
- **Purpose**: Continuous automated gas deduction and gas station refill ledger.
- **Invariants**:
  - `gasCostUSD` >= 0.
  - `walletAddress` and `chain` required.
  - Append-only ledger; no update or deletion.
- **Authorization**:
  - `read`: Read allowed.
  - `create`: Allowed with valid schema.
  - `update`/`delete`: Strictly forbidden (`false`).

### 2.6 `/platformSettings/{settingId}`
- **Purpose**: Global system controls, circuit breaker, 24/7 continuous trading toggles.
- **Invariants**:
  - `circuitBreakerActive` and `continuousTrading247` must be booleans.
- **Authorization**:
  - `read`: Public read for bot state.
  - `write`: Admin only or authorized manager.

### 2.7 `/profitVault/{vaultId}`
- **Purpose**: Sovereign cold enclave profit vault state and anti-drain defenses.
- **Invariants**:
  - `totalProtectedProfitsUSDC` >= 0.
  - `vaultStatus` must be non-empty.
- **Authorization**:
  - `read`: Public read for telemetry.
  - `create`/`update`: Allowed for vault sync engine with validated schema.
  - `delete`: Strictly forbidden (`false`).

### 2.8 `/drainAttacks/{attackId}`
- **Purpose**: Blocked malicious mempool front-runners, sandwich attacks, and allowance drainer audit log.
- **Invariants**:
  - `attackerType` and `vectorBlocked` required.
  - `attemptedDrainUSD` >= 0.
  - Append-only audit log; no deletion or updates.
- **Authorization**:
  - `read`: Public audit read.
  - `create`: Allowed when attack blocked.
  - `update`/`delete`: Forbidden.

### 2.9 `/withdrawals/{withdrawalId}`
- **Purpose**: Profit distribution events to external cold/Web3 wallets.
- **Invariants**:
  - `amountUSDC` must be strictly positive (> 0).
  - `recipientAddress`, `chain`, and `status` required.
  - Cannot delete withdrawal records.
- **Authorization**:
  - `read`: Permitted to inspect payouts.
  - `create`: Allowed with valid withdrawal payload.
  - `update`: Admin only.
  - `delete`: Forbidden.

---

## 3. Dirty Dozen Adversarial Test Matrix

1. **Test Payload 1: Privilege Escalation**: Retail user modifying `role: "admin"`.
   - *Outcome*: DENIED.
2. **Test Payload 2: Negative Withdrawal Drain**: User requesting withdrawal with `amountUSDC: -5000`.
   - *Outcome*: DENIED (`amountUSDC > 0`).
3. **Test Payload 3: Trade Tampering**: Client attempting to overwrite past `netProfitUSDC` on confirmed trade.
   - *Outcome*: DENIED (Trade updates disabled).
4. **Test Payload 4: Arbitrary Collection Write**: Client attempting to write to unmapped `/shadowCollection/test`.
   - *Outcome*: DENIED by Master Gate catch-all `match /{document=**} { allow read, write: if false; }`.
5. **Test Payload 5: ID Path Mismatch**: Doc ID in path `/users/user-123` but body payload `id: "user-999"`.
   - *Outcome*: DENIED (`request.resource.data.id == userId`).
6. **Test Payload 6: Spoofed Email Injection**: Document containing email of admin without authorization.
   - *Outcome*: Validated against authenticated claims or admin privilege.
7. **Test Payload 7: Gas Manipulation**: Submitting negative gas fee deduction `gasCostUSD: -50`.
   - *Outcome*: DENIED (`gasCostUSD >= 0`).
8. **Test Payload 8: Settings Sabotage**: Unauthorized caller trying to delete platform settings.
   - *Outcome*: DENIED.
9. **Test Payload 9: Vault Negative Balance**: Attempting to set `totalProtectedProfitsUSDC: -100`.
   - *Outcome*: DENIED.
10. **Test Payload 10: External Wallet Null Address**: Injecting empty address external wallet.
    - *Outcome*: DENIED.
11. **Test Payload 11: Oversized Metadata**: Injecting multi-megabyte string into user name.
    - *Outcome*: DENIED (String length capped <= 150).
12. **Test Payload 12: Withdrawal Deletion**: Attempting to purge withdrawal history.
    - *Outcome*: DENIED (Deletes forbidden).
