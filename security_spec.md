# Firestore Security Specification & Invariants

## 1. Overview & Database Architecture
- **Target Database**: `ai-studio-quantumflashloan-a7307411-7986-4434-bf58-cf0ce649f4d9`
- **Application Context**: Quantum Flash Loan Arbitrage Platform with Sovereign Profit Vault and Web3 Non-Custodial External Wallets.
- **Primary Administrator**: `ayorinde18@gmail.com` (`4q0vRfk3c7OKBsfxl7rOGmDRkgW2`)
- **Registered Retail User**: `boluxscryptoworld@gmail.com`

---

## 2. Collections & Data Invariants (Synchronized with `firebase-blueprint.json`)

### 2.1 `/users/{userId}`
- **Invariants**:
  - `{userId}` matches `^[a-zA-Z0-9_\-]+$` and `id` matches `{userId}`.
  - Strict field allowlist (`keys().hasOnly(...)`) blocking shadow fields.
  - Non-admin users cannot mutate `role`, `status`, `allocatedCapital`, `totalProfitUSDC`, `gasBalanceUSD`, `withdrawnProfitUSDC`, `tradeCount`, `walletAddress`, `createdAt`, or `firebaseUid`.
  - Requires verified email (`email_verified == true`) or verified phone number for writes.
- **Authorization**:
  - `get`: Owner or DB-verified Admin.
  - `list`: Bootstrapped Admin or resource-matched owner (`firebaseUid == request.auth.uid` or verified `email == request.auth.token.email`).

### 2.2 `/externalWallets/{walletId}`
- **Invariants**:
  - Never permits `mnemonicPhrase` or `privateKeyPreview` fields in Firestore (`keys().hasOnly(...)` blocks secrets).
  - Non-admin creates require `ownerUid == request.auth.uid`.
  - Updates restricted to non-ownership metadata (`provider`, `chain`, `chainId`, `connected`, `walletCategory`, `androidAppName`, `lastSyncTimestamp`, `updatedAt`).
- **Authorization**:
  - `get`/`list`: Owner (`ownerUid`/`userId`/verified `userEmail`) or Admin.
  - `delete`: Owner or Admin.

### 2.3 `/trades/{tradeId}` & `/gasTransactions/{txId}` & `/drainAttacks/{attackId}`
- **Invariants**:
  - Append-only immutable ledgers (`update` and `delete` strictly forbidden).
  - `trades.flashLoanAmount >= 30000` (v5.0 $30,000 unit trade invariant).
  - `gasTransactions.gasCostUSD >= 0` and `drainAttacks.attemptedDrainUSD >= 0`.
- **Authorization**:
  - `get`/`list`/`create`: Owner (`ownerUid == request.auth.uid`) or Admin.

### 2.4 `/withdrawals/{withdrawalId}`
- **Invariants**:
  - `amountUSDC > 0`, `asset in ['USDT', 'USDC', 'BTC', 'BNB']`.
  - Non-admin creates forced to `status == 'PROCESSING'` and `ownerUid == request.auth.uid`.
  - Terminal state lock: once `status == 'CONFIRMED'`, updates are denied; admin transitions preserve `userId`, `amountUSDC`, `recipientAddress`, and `ownerUid`.
  - `delete` strictly forbidden (`false`).

### 2.5 Operational & Security Collections
- `/opportunities/{oppId}`, `/platformSettings/{settingId}`, `/profitVault/{vaultId}`, `/gasOptimization/{configId}`: Authenticated reads; Admin-only writes with strict schema validation and bounded arrays (`activeChains.size() <= 20`).
- `/decisions/{decisionId}`, `/telemetry/{telemetryId}`: Owner or Admin scoped reads/creates; Admin updates.
- `/deny_list/{itemId}`, `/runtime_nodes/{nodeId}`, `/honeytokens/{tokenId}`, `/safe_mode_state/{docId}`, `/budgetAlerts/{alertId}`, `/circuitBreakerAudit/{auditId}`: Admin-only access with strict field allowlists; `circuitBreakerAudit` is append-only; `safe_mode_state` and `profitVault` cannot be deleted.
- `/test/connection`, `/health/ping`: Single-document `get` only for authenticated users; writes denied.

---

## 3. Dirty Dozen Adversarial Test Matrix

1. **Privilege Escalation**: Retail user setting `role: "admin"` or mutating `allocatedCapital` -> **DENIED**.
2. **Negative Withdrawal Drain**: Submitting withdrawal with `amountUSDC: -5000` -> **DENIED**.
3. **Trade / Audit Tampering**: Updating or deleting an existing `/trades` or `/circuitBreakerAudit` doc -> **DENIED**.
4. **Arbitrary Shadow Collection Write**: Writing to `/shadowCollection/test` -> **DENIED** by catch-all default deny.
5. **ID Path Mismatch / ID Poisoning**: `/users/user-123` with body `id: "user-999"` or invalid characters `../admin` -> **DENIED**.
6. **Spoofed Unverified Email Admin Claim**: Unverified email token claiming `email: "ayorinde18@gmail.com"` (`email_verified: false`) -> **DENIED**.
7. **Shadow Ghost Field Injection**: Creating/updating a doc with extra field `isVerified: true` or `mnemonicPhrase` -> **DENIED** by `keys().hasOnly(...)`.
8. **Blanket Unauthenticated PII Read**: Unauthenticated `get`/`list` on `/users`, `/externalWallets`, `/withdrawals` -> **DENIED**.
9. **Cross-User Query Enumeration**: Retail user A querying `/withdrawals` without owner filter or reading User B's document -> **DENIED**.
10. **Terminal Withdrawal Mutation**: Attempting to alter `amountUSDC` or `status` after `status == "CONFIRMED"` -> **DENIED**.
11. **Oversized String / Unbounded Array Exhaustion**: Injecting >150 char `name` or >20 item `activeChains` -> **DENIED**.
12. **Custom Token Claim Forgery**: Relying on `request.auth.token.admin == true` without DB/UID/verified-email check -> **DENIED** (custom claim check removed).
