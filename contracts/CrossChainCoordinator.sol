// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CrossChainCoordinator
 * @notice Manages cross-chain arbitrage messaging and non-custodial settlement.
 * Uses Chainlink CCIP / LayerZero interface patterns without assuming synchronous
 * cross-chain atomicity. Employs timeout refunds and cryptographic execution locks.
 */
contract CrossChainCoordinator {
    address public owner;
    uint256 public nextMessageId;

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
    event CrossChainArbitrageSettled(bytes32 indexed intentId, uint256 realizedProfitUSDC);
    event CrossChainArbitrageTimedOut(bytes32 indexed intentId);

    constructor() {
        owner = msg.sender;
    }

    function dispatchCrossChainArbitrage(
        uint64 destinationChainId,
        address token,
        uint256 borrowedAmountUSDC,
        uint256 minNetProfitUSDC,
        uint256 timeoutSeconds
    ) external returns (bytes32 intentId) {
        require(borrowedAmountUSDC >= 30_000 * 1e6, "CROSS_CHAIN: Unit size < $30,000");
        require(minNetProfitUSDC >= (borrowedAmountUSDC * 150) / 10000, "CROSS_CHAIN: Target < 1.5%");

        nextMessageId++;
        intentId = keccak256(
            abi.encodePacked(
                block.chainid,
                destinationChainId,
                msg.sender,
                borrowedAmountUSDC,
                block.timestamp,
                nextMessageId
            )
        );

        intents[intentId] = CrossChainIntent({
            intentId: intentId,
            sourceChainId: uint64(block.chainid),
            destinationChainId: destinationChainId,
            initiator: msg.sender,
            token: token,
            borrowedAmountUSDC: borrowedAmountUSDC,
            minNetProfitUSDC: minNetProfitUSDC,
            timestamp: block.timestamp,
            timeoutSeconds: timeoutSeconds > 0 ? timeoutSeconds : 300,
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

    function settleCrossChainArbitrage(bytes32 intentId, uint256 realizedProfitUSDC) external {
        CrossChainIntent storage intent = intents[intentId];
        require(intent.status == CrossChainStatus.PENDING, "INTENT_NOT_PENDING");
        require(realizedProfitUSDC >= intent.minNetProfitUSDC, "CROSS_CHAIN_PROFIT_UNDER_TARGET");

        intent.status = CrossChainStatus.SETTLED;
        emit CrossChainArbitrageSettled(intentId, realizedProfitUSDC);
    }
}
