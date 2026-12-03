// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../interfaces/IFlashLoanProviderAdapter.sol";

interface IDssFlash {
    function flashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata data
    ) external returns (bool);
    function maxFlashLoan(address token) external view returns (uint256);
    function flashFee(address token, uint256 amount) external view returns (uint256);
}

/**
 * @title MakerDssFlashAdapter
 * @notice Adapter wrapping MakerDAO / Spark DssFlash. Zero fee flash mint for DAI/USDC.
 */
contract MakerDssFlashAdapter is IFlashLoanProviderAdapter {
    address public immutable dssFlash;

    constructor(address _dssFlash) {
        require(_dssFlash != address(0), "Invalid dssFlash address");
        dssFlash = _dssFlash;
    }

    function getProviderInfo() external view override returns (ProviderInfo memory) {
        return ProviderInfo({
            name: "MakerDAO / Spark DssFlash",
            providerType: ProviderType.MAKER_DSS_FLASH,
            poolAddress: dssFlash,
            feeBps: 0, // 0.00% fee
            isActive: true,
            maxAvailableLiquidity: 2000000000 * 1e6 // Up to $2B
        });
    }

    function flashFee(address token, uint256 amount) external view override returns (uint256) {
        try IDssFlash(dssFlash).flashFee(token, amount) returns (uint256 fee) {
            return fee;
        } catch {
            return 0;
        }
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        try IDssFlash(dssFlash).maxFlashLoan(token) returns (uint256 max) {
            return max;
        } catch {
            return 1000000000 * 1e6;
        }
    }

    function initiateFlashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata params
    ) external override returns (bool) {
        return IDssFlash(dssFlash).flashLoan(receiver, token, amount, params);
    }
}
