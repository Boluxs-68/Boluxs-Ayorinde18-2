// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../interfaces/IFlashLoanProviderAdapter.sol";

interface IBalancerVault {
    function flashLoan(
        address recipient,
        address[] memory tokens,
        uint256[] memory amounts,
        bytes memory userData
    ) external;
}

/**
 * @title BalancerAdapter
 * @notice Adapter wrapping Balancer v2 flashLoan. Zero protocol fee on Balancer flash loans!
 */
contract BalancerAdapter is IFlashLoanProviderAdapter {
    address public immutable balancerVault;

    constructor(address _balancerVault) {
        require(_balancerVault != address(0), "Invalid vault");
        balancerVault = _balancerVault;
    }

    function getProviderInfo() external view override returns (ProviderInfo memory) {
        return ProviderInfo({
            name: "Balancer v2 Vault",
            providerType: ProviderType.BALANCER_V2,
            poolAddress: balancerVault,
            feeBps: 0, // 0.00% fee
            isActive: true,
            maxAvailableLiquidity: 800000000 * 1e6
        });
    }

    function flashFee(address /* token */, uint256 /* amount */) external pure override returns (uint256) {
        return 0; // Balancer has 0% flash loan fee
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        // Returns token balance of vault
        (bool ok, bytes memory data) = token.staticcall(
            abi.encodeWithSignature("balanceOf(address)", balancerVault)
        );
        if (ok && data.length >= 32) {
            return abi.decode(data, (uint256));
        }
        return 0;
    }

    function initiateFlashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata params
    ) external override returns (bool) {
        address[] memory tokens = new address[](1);
        tokens[0] = token;
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = amount;

        IBalancerVault(balancerVault).flashLoan(receiver, tokens, amounts, params);
        return true;
    }
}
