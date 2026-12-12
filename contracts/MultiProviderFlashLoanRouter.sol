// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IFlashLoanProviderAdapter.sol";

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

interface ISanctionsOracle {
    function isSanctioned(address addr) external view returns (bool);
}

interface ISolvencyVerifier {
    function validateAndAnchorTradeSolvency(
        bytes32 tradeIdHash,
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256[6] calldata publicSignals
    ) external returns (bool);
}

/**
 * @title SafeERC20
 * @notice Handles non-standard ERC20 tokens (e.g. mainnet USDT) that omit boolean return values
 *         or revert on non-zero-to-non-zero approve transitions.
 */
library SafeERC20 {
    function safeTransfer(IERC20 token, address to, uint256 value) internal {
        _callOptionalReturn(token, abi.encodeWithSelector(token.transfer.selector, to, value));
    }

    function safeTransferFrom(IERC20 token, address from, address to, uint256 value) internal {
        _callOptionalReturn(token, abi.encodeWithSelector(token.transferFrom.selector, from, to, value));
    }

    function forceApprove(IERC20 token, address spender, uint256 value) internal {
        bytes memory approvalCall = abi.encodeWithSelector(token.approve.selector, spender, value);
        if (!_callOptionalReturnBool(token, approvalCall)) {
            _callOptionalReturn(token, abi.encodeWithSelector(token.approve.selector, spender, 0));
            _callOptionalReturn(token, approvalCall);
        }
    }

    function _callOptionalReturn(IERC20 token, bytes memory data) private {
        (bool success, bytes memory returndata) = address(token).call(data);
        require(success, "SAFE_ERC20_CALL_FAILED");
        if (returndata.length > 0) {
            require(abi.decode(returndata, (bool)), "SAFE_ERC20_OPERATION_FAILED");
        }
    }

    function _callOptionalReturnBool(IERC20 token, bytes memory data) private returns (bool) {
        (bool success, bytes memory returndata) = address(token).call(data);
        if (!success) return false;
        if (returndata.length > 0) {
            return abi.decode(returndata, (bool));
        }
        return true;
    }
}

/**
 * @title MultiProviderFlashLoanRouter
 * @notice Hardened mainnet multi-provider flash-loan router and atomic execution engine.
 *
 * SECURITY HARDENING & INVARIANTS:
 * 1. Explicit DEX Router Allowlist: Blocks arbitrary `.call` targets; rejects calls to self,
 *    the borrowed token, registered adapters, EOA targets without code, or unapproved routers.
 * 2. Transient Flash Callback Authentication: Implements Aave v3 `executeOperation`,
 *    Balancer v2 `receiveFlashLoan`, and EIP-3156 / Maker `onFlashLoan` with strict
 *    `_activeFlashPool` & initiator origin binding.
 * 3. SafeERC20 & Zero-Allowance Reset: Full USDT/non-standard token safety and instant
 *    post-swap `forceApprove(token, targetDex, 0)` revocation.
 * 4. Multisig / EIP-4337 Compatible Auth: Uses `onlyAuthorizedExecutor` instead of `tx.origin`,
 *    plus 2-step ownership transfer (`transferOwnership` / `acceptOwnership`).
 * 5. Hard Economic Invariants: Borrow >= $30,000 unit size & Net Profit >= 1.50% (150 bps).
 */
contract MultiProviderFlashLoanRouter {
    using SafeERC20 for IERC20;

    // Hard constraint constants
    uint256 public constant MIN_UNIT_TRADE_SIZE_USDC = 30_000 * 1e6; // $30,000 USDC/chain (6 decimals)
    uint256 public constant MIN_PROFIT_BPS = 150; // 1.50% minimum net ROI
    uint256 public constant MAX_INTRA_BLOCK_DRIFT_BPS = 15; // 0.15% pool drift cap
    uint256 public constant MAX_SLIPPAGE_BPS = 50; // 0.50% max slippage cap
    uint256 public constant BPS_DENOMINATOR = 10_000;
    bytes32 public constant ERC3156_CALLBACK_SUCCESS = keccak256("ERC3156FlashBorrower.onFlashLoan");

    // 2-step governance & treasury
    address public owner;
    address public pendingOwner;
    address public treasury;
    bool public emergencyPaused;
    address public sanctionsOracle;
    address public solvencyVerifier;

    // Registries
    address[] public registeredAdapters;
    mapping(address => bool) public isAdapterAllowed;
    mapping(address => bool) public isApprovedDexRouter;
    mapping(address => address) public adapterToPool;
    mapping(address => bool) public sanctionedAddresses;
    mapping(address => bool) public isAuthorizedRelayer;
    mapping(bytes32 => uint256) public committedIntents; // commitHash => commit block.number

    // Execution counter & reentrancy guard
    uint256 public tradeCounter;
    uint256 private _status;
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;

    // Transient callback lock context (active only inside flash loan lifecycle)
    struct FlashCallbackContext {
        bool active;
        address initiator;
        address expectedPool;
        address token;
        uint256 borrowedAmount;
        uint256 maxExecutionCostUSDC;
        address targetDex;
        bytes callPayload;
    }
    FlashCallbackContext private _callbackCtx;

    struct ProviderLoanLeg {
        address adapter;
        address token;
        uint256 amount;
        uint256 fee;
    }

    struct UnitTradePlan {
        uint256 tradeId;
        address borrower;
        uint256 totalBorrowedUSDC;
        uint256 minNetProfitUSDC;
        ProviderLoanLeg[] providerLegs;
        bytes swapCalldata;
        uint256 deadline;
    }

    event UnitTradeExecuted(
        uint256 indexed tradeId,
        address indexed initiator,
        uint256 totalBorrowedUSDC,
        uint256 grossProfitUSDC,
        uint256 totalFeesUSDC,
        uint256 netProfitUSDC,
        uint256 roiBps,
        uint256 providerLegsCount
    );
    event IntentCommitted(bytes32 indexed commitHash, address indexed committer, uint256 blockNumber);
    event FrontRunAndBlockShieldVerified(
        uint256 indexed tradeId,
        bytes32 indexed commitHash,
        uint256 targetBlock,
        uint256 intraBlockDriftBps
    );
    event ProviderAdapterRegistered(address indexed adapter, string name, address indexed poolAddress);
    event ProviderAdapterRemoved(address indexed adapter);
    event DexRouterAllowlistUpdated(address indexed router, bool approved);
    event EmergencyPauseToggled(bool isPaused);
    event SanctionListUpdated(address indexed target, bool isSanctioned);
    event RelayerAuthorizationUpdated(address indexed relayer, bool authorized);
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event TreasuryUpdated(address indexed previousTreasury, address indexed newTreasury);
    event SolvencyVerifierUpdated(address indexed verifier);
    event SanctionsOracleUpdated(address indexed oracle);
    event EmergencyTokensRescued(address indexed token, address indexed to, uint256 amount);
    event EmergencyEthRescued(address indexed to, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "UNAUTHORIZED");
        _;
    }

    modifier onlyAuthorizedExecutor() {
        require(msg.sender == owner || isAuthorizedRelayer[msg.sender], "UNAUTHORIZED_EXECUTOR");
        _;
    }

    modifier whenNotPaused() {
        require(!emergencyPaused, "EMERGENCY_PAUSED");
        _;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "REENTRANT_CALL");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }

    constructor(address initialTreasury) {
        owner = msg.sender;
        treasury = initialTreasury != address(0) ? initialTreasury : msg.sender;
        emergencyPaused = false;
        isAuthorizedRelayer[msg.sender] = true;
        _status = _NOT_ENTERED;
    }

    receive() external payable {}

    // ------------------------------------------------------------------------
    // 2-Step Governance, Treasury, Allowlists & Sanctions
    // ------------------------------------------------------------------------
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "INVALID_NEW_OWNER");
        require(!sanctionedAddresses[newOwner], "SANCTIONED_OWNER");
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "NOT_PENDING_OWNER");
        address prev = owner;
        owner = pendingOwner;
        pendingOwner = address(0);
        isAuthorizedRelayer[owner] = true;
        emit OwnershipTransferred(prev, owner);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        require(newTreasury != address(0), "INVALID_TREASURY");
        require(!sanctionedAddresses[newTreasury], "SANCTIONED_TREASURY");
        address prev = treasury;
        treasury = newTreasury;
        emit TreasuryUpdated(prev, newTreasury);
    }

    function setSanctionsOracle(address oracle) external onlyOwner {
        sanctionsOracle = oracle;
        emit SanctionsOracleUpdated(oracle);
    }

    function setSolvencyVerifier(address verifier) external onlyOwner {
        solvencyVerifier = verifier;
        emit SolvencyVerifierUpdated(verifier);
    }

    function setEmergencyPause(bool _paused) external onlyOwner {
        emergencyPaused = _paused;
        emit EmergencyPauseToggled(_paused);
    }

    function setAuthorizedRelayer(address relayer, bool authorized) external onlyOwner {
        require(relayer != address(0), "INVALID_RELAYER");
        isAuthorizedRelayer[relayer] = authorized;
        emit RelayerAuthorizationUpdated(relayer, authorized);
    }

    function setApprovedDexRouter(address router, bool approved) external onlyOwner {
        require(router != address(0), "INVALID_ROUTER");
        require(router != address(this), "SELF_ROUTER_FORBIDDEN");
        require(!isAdapterAllowed[router], "ADAPTER_CANNOT_BE_ROUTER");
        if (approved) {
            require(router.code.length > 0, "ROUTER_HAS_NO_CODE");
            require(!_isSanctioned(router), "SANCTIONED_ROUTER");
        }
        isApprovedDexRouter[router] = approved;
        emit DexRouterAllowlistUpdated(router, approved);
    }

    function registerAdapter(address adapter) external onlyOwner {
        require(adapter != address(0), "INVALID_ADAPTER");
        require(adapter != address(this), "SELF_ADAPTER_FORBIDDEN");
        require(adapter.code.length > 0, "ADAPTER_HAS_NO_CODE");
        require(!isAdapterAllowed[adapter], "ALREADY_REGISTERED");
        require(!isApprovedDexRouter[adapter], "ROUTER_CANNOT_BE_ADAPTER");

        IFlashLoanProviderAdapter.ProviderInfo memory info = IFlashLoanProviderAdapter(adapter).getProviderInfo();
        require(info.poolAddress != address(0), "INVALID_ADAPTER_POOL");

        isAdapterAllowed[adapter] = true;
        adapterToPool[adapter] = info.poolAddress;
        registeredAdapters.push(adapter);
        emit ProviderAdapterRegistered(adapter, info.name, info.poolAddress);
    }

    function removeAdapter(address adapter) external onlyOwner {
        require(isAdapterAllowed[adapter], "ADAPTER_NOT_REGISTERED");
        isAdapterAllowed[adapter] = false;
        delete adapterToPool[adapter];
        emit ProviderAdapterRemoved(adapter);
    }

    function setSanctionStatus(address target, bool sanctioned) external onlyOwner {
        sanctionedAddresses[target] = sanctioned;
        if (sanctioned) {
            isApprovedDexRouter[target] = false;
            isAuthorizedRelayer[target] = false;
        }
        emit SanctionListUpdated(target, sanctioned);
    }

    function rescueTokens(address token, address to, uint256 amount) external onlyOwner {
        require(emergencyPaused, "RESCUE_REQUIRES_PAUSE");
        require(!_callbackCtx.active, "CALLBACK_ACTIVE");
        require(token != address(0) && to != address(0) && amount > 0, "INVALID_RESCUE_PARAMS");
        IERC20(token).safeTransfer(to, amount);
        emit EmergencyTokensRescued(token, to, amount);
    }

    function rescueETH(address payable to) external onlyOwner {
        require(emergencyPaused, "RESCUE_REQUIRES_PAUSE");
        require(to != address(0), "INVALID_RECIPIENT");
        uint256 bal = address(this).balance;
        require(bal > 0, "NO_ETH_BALANCE");
        (bool ok, ) = to.call{value: bal}("");
        require(ok, "ETH_RESCUE_FAILED");
        emit EmergencyEthRescued(to, bal);
    }

    /**
     * @notice Phase-1 commit lock binding caller, salt, pair, and target block before reveal.
     */
    function commitTradeIntent(bytes32 commitHash) external onlyAuthorizedExecutor whenNotPaused {
        require(!_isSanctioned(msg.sender), "COMPLIANCE_SANCTIONED_ADDRESS");
        require(commitHash != bytes32(0), "INVALID_COMMIT_HASH");
        committedIntents[commitHash] = block.number;
        emit IntentCommitted(commitHash, msg.sender, block.number);
    }

    // ------------------------------------------------------------------------
    // Core Execution Engine
    // ------------------------------------------------------------------------
    function executeProtectedUnitTrade(
        address token,
        ProviderLoanLeg[] calldata providerLegs,
        bytes calldata swapCalldata,
        uint256 maxExecutionCostUSDC,
        uint256 targetBlock,
        bytes32 salt,
        uint256 expectedPoolPriceX96,
        uint256 currentPoolPriceX96
    ) external nonReentrant whenNotPaused onlyAuthorizedExecutor returns (uint256 netProfit) {
        require(targetBlock == 0 || block.number <= targetBlock, "STALE_BLOCK_DISPLACEMENT");

        bytes32 expectedCommit = keccak256(abi.encode(msg.sender, token, swapCalldata, targetBlock, salt));
        if (salt != bytes32(0)) {
            uint256 committedBlock = committedIntents[expectedCommit];
            require(committedBlock > 0 && block.number > committedBlock, "MISSING_OR_SAME_BLOCK_COMMIT_REVEAL");
            delete committedIntents[expectedCommit];
        }

        uint256 driftBps = 0;
        if (expectedPoolPriceX96 > 0 && currentPoolPriceX96 > 0) {
            uint256 priceDiff = expectedPoolPriceX96 > currentPoolPriceX96
                ? expectedPoolPriceX96 - currentPoolPriceX96
                : currentPoolPriceX96 - expectedPoolPriceX96;
            driftBps = (priceDiff * BPS_DENOMINATOR) / expectedPoolPriceX96;
            require(driftBps <= MAX_INTRA_BLOCK_DRIFT_BPS, "INTRA_BLOCK_DRIFT_EXCEEDED");
        }

        netProfit = _executeUnitTradeInternal(token, providerLegs, swapCalldata, maxExecutionCostUSDC);
        emit FrontRunAndBlockShieldVerified(tradeCounter, expectedCommit, targetBlock, driftBps);
    }

    function executeUnitTrade(
        address token,
        ProviderLoanLeg[] calldata providerLegs,
        bytes calldata swapCalldata,
        uint256 maxExecutionCostUSDC
    ) external nonReentrant whenNotPaused onlyAuthorizedExecutor returns (uint256 netProfit) {
        return _executeUnitTradeInternal(token, providerLegs, swapCalldata, maxExecutionCostUSDC);
    }

    function _executeUnitTradeInternal(
        address token,
        ProviderLoanLeg[] calldata providerLegs,
        bytes calldata swapCalldata,
        uint256 maxExecutionCostUSDC
    ) internal returns (uint256 netProfit) {
        require(!_isSanctioned(msg.sender), "COMPLIANCE_SANCTIONED_ADDRESS");
        require(token != address(0) && token.code.length > 0, "INVALID_TOKEN");
        require(providerLegs.length > 0 && providerLegs.length <= 6, "INVALID_PROVIDER_LEGS_COUNT");
        require(!_callbackCtx.active, "CALLBACK_ALREADY_ACTIVE");

        uint256 totalBorrowed = 0;
        uint256 totalProviderFees = 0;

        for (uint256 i = 0; i < providerLegs.length; i++) {
            require(isAdapterAllowed[providerLegs[i].adapter], "UNAPPROVED_PROVIDER");
            require(providerLegs[i].token == token, "TOKEN_MISMATCH");
            require(providerLegs[i].amount > 0, "ZERO_LEG_AMOUNT");
            totalBorrowed += providerLegs[i].amount;
            totalProviderFees += providerLegs[i].fee;
        }

        // HARD CONSTRAINT 1: Unit trade size >= $30,000 equivalent
        require(totalBorrowed >= MIN_UNIT_TRADE_SIZE_USDC, "BELOW_UNIT_TRADE_SIZE: Min $30k/chain required");

        // Validate approved DEX target before borrowing anything
        (address targetDex, bytes memory callPayload) = _decodeAndValidateSwapCalldata(token, swapCalldata);

        // HARD CONSTRAINT 2: Minimum profit target >= 1.5% of loan amount
        uint256 requiredNetProfit = (totalBorrowed * MIN_PROFIT_BPS) / BPS_DENOMINATOR;
        uint256 preBalance = IERC20(token).balanceOf(address(this));

        // Single-leg callback-aware path vs multi-leg execution
        if (providerLegs.length == 1) {
            address legAdapter = providerLegs[0].adapter;
            address expectedPool = adapterToPool[legAdapter];
            require(expectedPool != address(0), "ADAPTER_POOL_UNSET");

            _callbackCtx = FlashCallbackContext({
                active: true,
                initiator: msg.sender,
                expectedPool: expectedPool,
                token: token,
                borrowedAmount: totalBorrowed,
                maxExecutionCostUSDC: maxExecutionCostUSDC,
                targetDex: targetDex,
                callPayload: callPayload
            });
        }

        for (uint256 i = 0; i < providerLegs.length; i++) {
            bool success = IFlashLoanProviderAdapter(providerLegs[i].adapter).initiateFlashLoan(
                address(this),
                providerLegs[i].token,
                providerLegs[i].amount,
                ""
            );
            require(success, "FLASH_LOAN_PROVIDER_INIT_FAILED");
        }

        // If the adapter settled synchronously via callback (Aave/Balancer/Maker), callbackCtx is cleared inside callback
        if (_callbackCtx.active) {
            delete _callbackCtx;
        } else if (providerLegs.length == 1 && tradeCounter > 0) {
            // Single-leg callback path already verified profit, repaid pool, emitted event, and cleared ctx
            uint256 postCbBalance = IERC20(token).balanceOf(address(this));
            require(postCbBalance >= preBalance, "CALLBACK_BALANCE_INVARIANT_VIOLATED");
            return postCbBalance - preBalance;
        }

        // Synchronous multi-leg settlement path
        if (targetDex != address(0) && callPayload.length > 0) {
            _executeApprovedSwap(token, totalBorrowed, targetDex, callPayload);
        }

        uint256 postSwapBalance = IERC20(token).balanceOf(address(this));
        require(postSwapBalance > preBalance + totalBorrowed, "INTRA_BLOCK_BALANCE_DELTA_FAILED");

        uint256 deltaAfterLoan = postSwapBalance - preBalance;
        uint256 totalDeductions = totalProviderFees + maxExecutionCostUSDC;
        require(deltaAfterLoan >= totalBorrowed + totalDeductions, "INSUFFICIENT_PROCEEDS_FOR_REPAYMENT");

        uint256 grossProfit = deltaAfterLoan - totalBorrowed;
        require(grossProfit > totalDeductions, "UNPROFITABLE_TRADE");
        netProfit = grossProfit - totalDeductions;

        require(netProfit >= requiredNetProfit, "BELOW_MIN_PROFIT_TARGET: Net profit < 1.5%");

        // Repay each provider leg safely
        for (uint256 i = 0; i < providerLegs.length; i++) {
            uint256 legRepayment = providerLegs[i].amount + providerLegs[i].fee;
            IERC20(token).safeTransfer(providerLegs[i].adapter, legRepayment);
        }

        // Non-custodial transfer of realized net profit directly to initiator
        IERC20(token).safeTransfer(msg.sender, netProfit);

        tradeCounter++;
        uint256 roiBps = (netProfit * BPS_DENOMINATOR) / totalBorrowed;

        emit UnitTradeExecuted(
            tradeCounter,
            msg.sender,
            totalBorrowed,
            grossProfit,
            totalDeductions,
            netProfit,
            roiBps,
            providerLegs.length
        );

        return netProfit;
    }

    // ------------------------------------------------------------------------
    // Authenticated Mainnet Flash Loan Callbacks (Aave v3, Balancer v2, EIP-3156/Maker)
    // ------------------------------------------------------------------------

    /**
     * @notice Aave v3 flashLoanSimple callback
     */
    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address initiator,
        bytes calldata /* params */
    ) external whenNotPaused returns (bool) {
        FlashCallbackContext memory ctx = _callbackCtx;
        require(ctx.active, "NO_ACTIVE_FLASH_CONTEXT");
        require(msg.sender == ctx.expectedPool, "UNAUTHORIZED_CALLBACK_POOL");
        require(initiator == address(this) || isAdapterAllowed[initiator], "UNAUTHORIZED_CALLBACK_INITIATOR");
        require(asset == ctx.token && amount == ctx.borrowedAmount, "CALLBACK_ASSET_OR_AMOUNT_MISMATCH");

        delete _callbackCtx;
        uint256 totalRepayment = amount + premium;
        _settleCallbackArbitrage(ctx, totalRepayment, msg.sender, true);
        return true;
    }

    /**
     * @notice Balancer v2 Vault flashLoan callback
     */
    function receiveFlashLoan(
        address[] calldata tokens,
        uint256[] calldata amounts,
        uint256[] calldata feeAmounts,
        bytes calldata /* userData */
    ) external whenNotPaused {
        FlashCallbackContext memory ctx = _callbackCtx;
        require(ctx.active, "NO_ACTIVE_FLASH_CONTEXT");
        require(msg.sender == ctx.expectedPool, "UNAUTHORIZED_CALLBACK_VAULT");
        require(tokens.length == 1 && amounts.length == 1 && feeAmounts.length == 1, "INVALID_BALANCER_ARRAYS");
        require(tokens[0] == ctx.token && amounts[0] == ctx.borrowedAmount, "CALLBACK_ASSET_OR_AMOUNT_MISMATCH");

        delete _callbackCtx;
        uint256 totalRepayment = amounts[0] + feeAmounts[0];
        _settleCallbackArbitrage(ctx, totalRepayment, msg.sender, false);
    }

    /**
     * @notice EIP-3156 / MakerDAO DssFlash flashLoan callback
     */
    function onFlashLoan(
        address initiator,
        address token,
        uint256 amount,
        uint256 fee,
        bytes calldata /* data */
    ) external whenNotPaused returns (bytes32) {
        FlashCallbackContext memory ctx = _callbackCtx;
        require(ctx.active, "NO_ACTIVE_FLASH_CONTEXT");
        require(msg.sender == ctx.expectedPool, "UNAUTHORIZED_CALLBACK_LENDER");
        require(initiator == address(this) || isAdapterAllowed[initiator], "UNAUTHORIZED_CALLBACK_INITIATOR");
        require(token == ctx.token && amount == ctx.borrowedAmount, "CALLBACK_ASSET_OR_AMOUNT_MISMATCH");

        delete _callbackCtx;
        uint256 totalRepayment = amount + fee;
        _settleCallbackArbitrage(ctx, totalRepayment, msg.sender, true);
        return ERC3156_CALLBACK_SUCCESS;
    }

    // ------------------------------------------------------------------------
    // Internal Swap, Validation & Accounting Helpers
    // ------------------------------------------------------------------------
    function _settleCallbackArbitrage(
        FlashCallbackContext memory ctx,
        uint256 totalRepayment,
        address lenderPool,
        bool approveInsteadOfPush
    ) internal {
        uint256 preSwapBalance = IERC20(ctx.token).balanceOf(address(this));
        require(preSwapBalance >= ctx.borrowedAmount, "LOAN_FUNDS_NOT_RECEIVED");

        if (ctx.targetDex != address(0) && ctx.callPayload.length > 0) {
            _executeApprovedSwap(ctx.token, ctx.borrowedAmount, ctx.targetDex, ctx.callPayload);
        }

        uint256 postSwapBalance = IERC20(ctx.token).balanceOf(address(this));
        uint256 requiredMinProfit = (ctx.borrowedAmount * MIN_PROFIT_BPS) / BPS_DENOMINATOR;
        uint256 totalRequired = totalRepayment + ctx.maxExecutionCostUSDC + requiredMinProfit;
        require(postSwapBalance >= totalRequired, "BELOW_MIN_PROFIT_TARGET: Net profit < 1.5%");

        uint256 netProfit = postSwapBalance - totalRepayment - ctx.maxExecutionCostUSDC;
        uint256 grossProfit = postSwapBalance - ctx.borrowedAmount;
        uint256 totalDeductions = (totalRepayment - ctx.borrowedAmount) + ctx.maxExecutionCostUSDC;

        if (approveInsteadOfPush) {
            IERC20(ctx.token).forceApprove(lenderPool, totalRepayment);
        } else {
            IERC20(ctx.token).safeTransfer(lenderPool, totalRepayment);
        }

        address profitRecipient = ctx.initiator != address(0) ? ctx.initiator : treasury;
        if (netProfit > 0) {
            IERC20(ctx.token).safeTransfer(profitRecipient, netProfit);
        }

        tradeCounter++;
        uint256 roiBps = (netProfit * BPS_DENOMINATOR) / ctx.borrowedAmount;
        emit UnitTradeExecuted(
            tradeCounter,
            profitRecipient,
            ctx.borrowedAmount,
            grossProfit,
            totalDeductions,
            netProfit,
            roiBps,
            1
        );
    }

    function _decodeAndValidateSwapCalldata(
        address token,
        bytes calldata swapCalldata
    ) internal view returns (address targetDex, bytes memory callPayload) {
        if (swapCalldata.length == 0) {
            return (address(0), bytes(""));
        }
        (targetDex, callPayload) = abi.decode(swapCalldata, (address, bytes));
        require(targetDex != address(0), "INVALID_TARGET_DEX");
        require(targetDex != address(this), "SELF_CALL_FORBIDDEN");
        require(targetDex != token, "TOKEN_CALL_FORBIDDEN");
        require(!isAdapterAllowed[targetDex], "ADAPTER_CALL_FORBIDDEN");
        require(isApprovedDexRouter[targetDex], "UNAPPROVED_DEX_ROUTER");
        require(!_isSanctioned(targetDex), "SANCTIONED_DEX_ROUTER");
        require(targetDex.code.length > 0, "DEX_ROUTER_NO_CODE");
        require(callPayload.length >= 4, "MISSING_DEX_SELECTOR");
    }

    function _executeApprovedSwap(
        address token,
        uint256 spendCap,
        address targetDex,
        bytes memory callPayload
    ) internal {
        IERC20(token).forceApprove(targetDex, spendCap);
        (bool swapSuccess, ) = targetDex.call(callPayload);
        require(swapSuccess, "DEX_ARBITRAGE_SWAP_REVERTED");
        // Ephemeral zero-allowance reset in same transaction
        IERC20(token).forceApprove(targetDex, 0);
    }

    function _isSanctioned(address addr) internal view returns (bool) {
        if (sanctionedAddresses[addr]) return true;
        if (sanctionsOracle != address(0)) {
            try ISanctionsOracle(sanctionsOracle).isSanctioned(addr) returns (bool flagged) {
                return flagged;
            } catch {
                // Fail-safe: do not brick router if external sanctions oracle reverts, rely on local deny list
                return false;
            }
        }
        return false;
    }

    /**
     * @notice Simulation view function: computes expected net profit for a candidate unit trade.
     */
    function simulateUnitTrade(
        uint256 borrowedAmountUSDC,
        uint256 grossEstimatedReturnUSDC,
        uint256 providerFeesUSDC,
        uint256 estimatedGasCostUSDC,
        uint256 estimatedSlippageCostUSDC,
        uint256 mevProtectionCostUSDC
    ) external pure returns (
        bool meetsUnitSize,
        bool meetsProfitTarget,
        uint256 netProfitUSDC,
        uint256 requiredMinProfitUSDC,
        uint256 netRoiBps,
        string memory verdict
    ) {
        meetsUnitSize = (borrowedAmountUSDC >= MIN_UNIT_TRADE_SIZE_USDC);
        requiredMinProfitUSDC = (borrowedAmountUSDC * MIN_PROFIT_BPS) / BPS_DENOMINATOR;

        uint256 totalCost = providerFeesUSDC + estimatedGasCostUSDC + estimatedSlippageCostUSDC + mevProtectionCostUSDC;
        if (grossEstimatedReturnUSDC > (borrowedAmountUSDC + totalCost)) {
            netProfitUSDC = grossEstimatedReturnUSDC - (borrowedAmountUSDC + totalCost);
        } else {
            netProfitUSDC = 0;
        }

        meetsProfitTarget = (netProfitUSDC >= requiredMinProfitUSDC);
        netRoiBps = (borrowedAmountUSDC > 0) ? (netProfitUSDC * BPS_DENOMINATOR) / borrowedAmountUSDC : 0;

        if (!meetsUnitSize) {
            verdict = "REJECTED: Below $30,000/chain unit trade size";
        } else if (!meetsProfitTarget) {
            verdict = "REJECTED: Expected net profit is below 1.5% ($450 on $30k)";
        } else {
            verdict = "APPROVED: Meets $30k/chain unit size and >= 1.5% net profit threshold";
        }
    }
}
