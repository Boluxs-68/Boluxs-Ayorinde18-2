// SPDX-License-Identifier: MIT
pragma solidity >=0.8.20 <0.10.0;

/**
 * @title CrossChainCoordinator
 * @notice Manages cross-chain arbitrage messaging and non-custodial settlement.
 *
 * Security Hardening:
 * - Authenticated `onlyAuthorizedBridge` settlement gate (prevents unauthorized third-party intent settlement).
 * - Implemented `refundTimedOutIntent` enforcing timeout window expiry and initiator/bridge auth.
 * - 2-step ownership transfer (`transferOwnership` / `acceptOwnership`), pause circuit breaker, & reentrancy guard.
 * - Strict token != address(0), destinationChainId != block.chainid, & sanctions guard.
 */
contract CrossChainCoordinator {
    uint256 public constant MIN_UNIT_SIZE_USDC = 30_000 * 1e6;
    uint256 public constant MIN_PROFIT_BPS = 150;
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MIN_TIMEOUT_SECONDS = 60;
    uint256 public constant MAX_TIMEOUT_SECONDS = 7 days;

    address public owner;
    address public pendingOwner;
    bool public emergencyPaused;
    uint256 public nextMessageId;

    uint256 private _status;
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;

    mapping(address => bool) public isAuthorizedBridge;
    mapping(address => bool) public sanctionedAddresses;
    mapping(uint64 => bool) public isSupportedDestinationChain;
    bool public enforceSupportedChainAllowlist;

    enum CrossChainStatus {
        PENDING,
        COMMITTED,
        SETTLED,
        TIMED_OUT_REFUNDED
    }

    struct CrossChainIntent {
        bytes32 intentId;
        uint64 sourceChainId;
        uint64 destinationChainId;
        address initiator;
        address token;
        uint256 borrowedAmountUSDC;
        uint256 minNetProfitUSDC;
        uint256 timestamp;
        uint256 timeoutSeconds;
        CrossChainStatus status;
    }

    mapping(bytes32 => CrossChainIntent) public intents;

    event CrossChainArbitrageDispatched(
        bytes32 indexed intentId,
        uint64 sourceChainId,
        uint64 destinationChainId,
        uint256 borrowedAmountUSDC,
        uint256 minNetProfitUSDC
    );
    event CrossChainArbitrageSettled(bytes32 indexed intentId, uint256 realizedProfitUSDC, address indexed settledBy);
    event CrossChainArbitrageTimedOut(bytes32 indexed intentId, address indexed refundedBy);
    event BridgeAuthorizationUpdated(address indexed bridge, bool authorized);
    event SupportedChainUpdated(uint64 indexed chainId, bool supported);
    event SanctionStatusUpdated(address indexed target, bool sanctioned);
    event EmergencyPauseToggled(bool paused);
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        require(msg.sender == owner, "UNAUTHORIZED");
        _;
    }

    modifier onlyAuthorizedBridge() {
        require(msg.sender == owner || isAuthorizedBridge[msg.sender], "UNAUTHORIZED_BRIDGE");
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

    constructor() {
        owner = msg.sender;
        isAuthorizedBridge[msg.sender] = true;
        _status = _NOT_ENTERED;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "INVALID_NEW_OWNER");
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "NOT_PENDING_OWNER");
        address prev = owner;
        owner = pendingOwner;
        pendingOwner = address(0);
        isAuthorizedBridge[owner] = true;
        emit OwnershipTransferred(prev, owner);
    }

    function setEmergencyPause(bool paused) external onlyOwner {
        emergencyPaused = paused;
        emit EmergencyPauseToggled(paused);
    }

    function setAuthorizedBridge(address bridge, bool authorized) external onlyOwner {
        require(bridge != address(0), "INVALID_BRIDGE");
        isAuthorizedBridge[bridge] = authorized;
        emit BridgeAuthorizationUpdated(bridge, authorized);
    }

    function setSupportedDestinationChain(uint64 chainId, bool supported) external onlyOwner {
        require(chainId != 0 && chainId != uint64(block.chainid), "INVALID_DEST_CHAIN");
        isSupportedDestinationChain[chainId] = supported;
        emit SupportedChainUpdated(chainId, supported);
    }

    function setEnforceSupportedChainAllowlist(bool enforce) external onlyOwner {
        enforceSupportedChainAllowlist = enforce;
    }

    function setSanctionStatus(address target, bool sanctioned) external onlyOwner {
        sanctionedAddresses[target] = sanctioned;
        emit SanctionStatusUpdated(target, sanctioned);
    }

    function dispatchCrossChainArbitrage(
        uint64 destinationChainId,
        address token,
        uint256 borrowedAmountUSDC,
        uint256 minNetProfitUSDC,
        uint256 timeoutSeconds
    ) external nonReentrant whenNotPaused returns (bytes32 intentId) {
        require(!sanctionedAddresses[msg.sender], "SANCTIONED_CALLER");
        require(destinationChainId != 0 && destinationChainId != uint64(block.chainid), "INVALID_DEST_CHAIN");
        if (enforceSupportedChainAllowlist) {
            require(isSupportedDestinationChain[destinationChainId], "UNSUPPORTED_DEST_CHAIN");
        }
        require(token != address(0), "INVALID_TOKEN");
        require(borrowedAmountUSDC >= MIN_UNIT_SIZE_USDC, "CROSS_CHAIN: Unit size < $30,000");
        require(minNetProfitUSDC >= (borrowedAmountUSDC * MIN_PROFIT_BPS) / BPS_DENOMINATOR, "CROSS_CHAIN: Target < 1.5%");

        uint256 resolvedTimeout = timeoutSeconds > 0 ? timeoutSeconds : 300;
        require(
            resolvedTimeout >= MIN_TIMEOUT_SECONDS && resolvedTimeout <= MAX_TIMEOUT_SECONDS,
            "CROSS_CHAIN: Invalid timeout window"
        );

        nextMessageId++;
        intentId = keccak256(
            abi.encode(
                block.chainid,
                destinationChainId,
                msg.sender,
                token,
                borrowedAmountUSDC,
                block.timestamp,
                nextMessageId
            )
        );
        require(intents[intentId].timestamp == 0, "DUPLICATE_INTENT_ID");

        intents[intentId] = CrossChainIntent({
            intentId: intentId,
            sourceChainId: uint64(block.chainid),
            destinationChainId: destinationChainId,
            initiator: msg.sender,
            token: token,
            borrowedAmountUSDC: borrowedAmountUSDC,
            minNetProfitUSDC: minNetProfitUSDC,
            timestamp: block.timestamp,
            timeoutSeconds: resolvedTimeout,
            status: CrossChainStatus.PENDING
        });

        emit CrossChainArbitrageDispatched(
            intentId,
            uint64(block.chainid),
            destinationChainId,
            borrowedAmountUSDC,
            minNetProfitUSDC
        );
    }

    function settleCrossChainArbitrage(
        bytes32 intentId,
        uint256 realizedProfitUSDC
    ) external nonReentrant whenNotPaused onlyAuthorizedBridge {
        CrossChainIntent storage intent = intents[intentId];
        require(intent.timestamp != 0, "UNKNOWN_INTENT");
        require(intent.status == CrossChainStatus.PENDING, "INTENT_NOT_PENDING");
        require(block.timestamp <= intent.timestamp + intent.timeoutSeconds, "INTENT_EXPIRED");
        require(realizedProfitUSDC >= intent.minNetProfitUSDC, "CROSS_CHAIN_PROFIT_UNDER_TARGET");

        intent.status = CrossChainStatus.SETTLED;
        emit CrossChainArbitrageSettled(intentId, realizedProfitUSDC, msg.sender);
    }

    function refundTimedOutIntent(bytes32 intentId) external nonReentrant whenNotPaused {
        CrossChainIntent storage intent = intents[intentId];
        require(intent.timestamp != 0, "UNKNOWN_INTENT");
        require(intent.status == CrossChainStatus.PENDING, "INTENT_NOT_PENDING");
        require(block.timestamp > intent.timestamp + intent.timeoutSeconds, "TIMEOUT_NOT_ELAPSED");
        require(
            msg.sender == intent.initiator || msg.sender == owner || isAuthorizedBridge[msg.sender],
            "UNAUTHORIZED_REFUND"
        );

        intent.status = CrossChainStatus.TIMED_OUT_REFUNDED;
        emit CrossChainArbitrageTimedOut(intentId, msg.sender);
    }
}
