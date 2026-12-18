// SPDX-License-Identifier: MIT
pragma solidity >=0.8.20 <0.10.0;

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
 * @notice Hardened adapter wrapping MakerDAO / Spark DssFlash with router authorization & pause guard.
 */
contract MakerDssFlashAdapter is IFlashLoanProviderAdapter {
    address public immutable dssFlash;
    address public owner;
    bool public paused;
    mapping(address => bool) public authorizedRouters;

    event AuthorizedRouterUpdated(address indexed router, bool authorized);
    event AdapterPauseToggled(bool paused);

    modifier onlyOwner() {
        require(msg.sender == owner, "UNAUTHORIZED");
        _;
    }

    modifier onlyAuthorizedRouter() {
        require(authorizedRouters[msg.sender] || msg.sender == owner, "UNAUTHORIZED_ROUTER");
        _;
    }

    constructor(address _dssFlash) {
        require(_dssFlash != address(0) && _dssFlash.code.length > 0, "Invalid dssFlash address");
        dssFlash = _dssFlash;
        owner = msg.sender;
        authorizedRouters[msg.sender] = true;
    }

    function setAuthorizedRouter(address router, bool authorized) external onlyOwner {
        require(router != address(0), "Invalid router");
        authorizedRouters[router] = authorized;
        emit AuthorizedRouterUpdated(router, authorized);
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit AdapterPauseToggled(_paused);
    }

    function getProviderInfo() external view override returns (ProviderInfo memory) {
        return ProviderInfo({
            name: "MakerDAO / Spark DssFlash",
            providerType: ProviderType.MAKER_DSS_FLASH,
            poolAddress: dssFlash,
            feeBps: 0, // 0.00% fee
            isActive: !paused,
            maxAvailableLiquidity: 2000000000 * 1e6
        });
    }

    function flashFee(address token, uint256 amount) external view override returns (uint256) {
        if (token == address(0)) return 0;
        try IDssFlash(dssFlash).flashFee(token, amount) returns (uint256 fee) {
            return fee;
        } catch {
            return 0;
        }
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        if (paused || token == address(0)) return 0;
        try IDssFlash(dssFlash).maxFlashLoan(token) returns (uint256 max) {
            return max;
        } catch {
            return 0;
        }
    }

    function initiateFlashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata params
    ) external override onlyAuthorizedRouter returns (bool) {
        require(!paused, "ADAPTER_PAUSED");
        require(receiver != address(0) && receiver.code.length > 0, "Invalid receiver");
        require(token != address(0), "Invalid token");
        require(amount > 0, "Invalid amount");
        return IDssFlash(dssFlash).flashLoan(receiver, token, amount, params);
    }
}
