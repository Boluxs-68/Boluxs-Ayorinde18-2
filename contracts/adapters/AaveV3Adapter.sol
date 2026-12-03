// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../interfaces/IFlashLoanProviderAdapter.sol";

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
}

interface IAaveV3Pool {
    function flashLoanSimple(
        address receiverAddress,
        address asset,
        uint256 amount,
        bytes calldata params,
        uint16 referralCode
    ) external;
    function FLASHLOAN_PREMIUM_TOTAL() external view returns (uint128);
}

/**
 * @title AaveV3Adapter
 * @notice Adapter wrapping Aave v3 flashLoanSimple with standard interface.
 * Typical fee: 5 bps (0.05%).
 */
contract AaveV3Adapter is IFlashLoanProviderAdapter {
    address public immutable aavePool;
    string public constant overrideName = "Aave v3 Pool";

    constructor(address _aavePool) {
        require(_aavePool != address(0), "Invalid pool");
        aavePool = _aavePool;
    }

    function getProviderInfo() external view override returns (ProviderInfo memory) {
        return ProviderInfo({
            name: "Aave v3",
            providerType: ProviderType.AAVE_V3,
            poolAddress: aavePool,
            feeBps: 5, // 0.05%
            isActive: true,
            maxAvailableLiquidity: 1000000000 * 1e6 // Up to $1B USDC
        });
    }

    function flashFee(address /* token */, uint256 amount) public pure override returns (uint256) {
        // Aave v3 standard fee is 0.05% (5 bps)
        return (amount * 5) / 10000;
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        return IERC20(token).balanceOf(aavePool);
    }

    function initiateFlashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata params
    ) external override returns (bool) {
        IAaveV3Pool(aavePool).flashLoanSimple(receiver, token, amount, params, 0);
        return true;
    }
}
