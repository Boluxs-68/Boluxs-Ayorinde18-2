// SPDX-License-Identifier: MIT
pragma solidity >=0.8.20 <0.10.0;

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
 * @notice Hardened adapter wrapping Aave v3 flashLoanSimple with router access control & pause guard.
 * Typical fee: 5 bps (0.05%).
 */
contract AaveV3Adapter is IFlashLoanProviderAdapter {
    address public immutable aavePool;
    address public owner;
    bool public paused;
    mapping(address => bool) public authorizedRouters;
    string public constant overrideName = "Aave v3 Pool";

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

    constructor(address _aavePool) {
        require(_aavePool != address(0) && _aavePool.code.length > 0, "Invalid pool");
        aavePool = _aavePool;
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
            name: "Aave v3",
            providerType: ProviderType.AAVE_V3,
            poolAddress: aavePool,
            feeBps: 5, // 0.05%
            isActive: !paused,
            maxAvailableLiquidity: 1000000000 * 1e6
        });
    }

    function flashFee(address /* token */, uint256 amount) public view override returns (uint256) {
        try IAaveV3Pool(aavePool).FLASHLOAN_PREMIUM_TOTAL() returns (uint128 bps) {
            return (amount * uint256(bps)) / 10000;
        } catch {
            return (amount * 5) / 10000;
        }
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        if (paused || token == address(0)) return 0;
        return IERC20(token).balanceOf(aavePool);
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
        IAaveV3Pool(aavePool).flashLoanSimple(receiver, token, amount, params, 0);
        return true;
    }
}
