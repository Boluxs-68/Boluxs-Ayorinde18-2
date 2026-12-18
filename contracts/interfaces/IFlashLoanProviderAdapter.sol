// SPDX-License-Identifier: MIT
pragma solidity >=0.8.20 <0.10.0;

/**
 * @title IFlashLoanProviderAdapter
 * @notice Standardized adapter interface for zero-collateral flash loan providers.
 * Allows adding new providers without rewriting the core execution engine.
 */
interface IFlashLoanProviderAdapter {
    enum ProviderType {
        MAKER_DSS_FLASH,
        AAVE_V3,
        BALANCER_V2,
        UNISWAP_V3,
        MORPHO_BLUE,
        SOLEND_CUSTOM
    }

    struct LoanRequest {
        address token;
        uint256 amount;
        bytes extraData;
    }

    struct ProviderInfo {
        string name;
        ProviderType providerType;
        address poolAddress;
        uint16 feeBps; // 1 bps = 0.01% (e.g. 5 = 0.05%, 0 = 0%)
        bool isActive;
        uint256 maxAvailableLiquidity;
    }

    function getProviderInfo() external view returns (ProviderInfo memory);

    function flashFee(address token, uint256 amount) external view returns (uint256);

    function maxFlashLoan(address token) external view returns (uint256);

    /**
     * @notice Initiates flash loan with callback to target executor
     * @param receiver Contract receiving the flash-borrowed tokens
     * @param token Asset to borrow (e.g. USDC, WETH)
     * @param amount Amount to borrow (must be >= $30,000 unit trade per blockchain equivalent)
     * @param params Calldata forwarded to receiver callback
     */
    function initiateFlashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata params
    ) external returns (bool);
}
