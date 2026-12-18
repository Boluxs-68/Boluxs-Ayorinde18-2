// SPDX-License-Identifier: MIT
pragma solidity >=0.8.20 <0.10.0;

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
 * @notice Hardened adapter wrapping Balancer v2 flashLoan with router authorization & pause guard.
 */
contract BalancerAdapter is IFlashLoanProviderAdapter {
    address public immutable balancerVault;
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

    constructor(address _balancerVault) {
        require(_balancerVault != address(0) && _balancerVault.code.length > 0, "Invalid vault");
        balancerVault = _balancerVault;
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
            name: "Balancer v2 Vault",
            providerType: ProviderType.BALANCER_V2,
            poolAddress: balancerVault,
            feeBps: 0, // 0.00% fee
            isActive: !paused,
            maxAvailableLiquidity: 800000000 * 1e6
        });
    }

    function flashFee(address /* token */, uint256 /* amount */) external pure override returns (uint256) {
        return 0;
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        if (paused || token == address(0)) return 0;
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
    ) external override onlyAuthorizedRouter returns (bool) {
        require(!paused, "ADAPTER_PAUSED");
        require(receiver != address(0) && receiver.code.length > 0, "Invalid receiver");
        require(token != address(0), "Invalid token");
        require(amount > 0, "Invalid amount");

        address[] memory tokens = new address[](1);
        tokens[0] = token;
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = amount;

        IBalancerVault(balancerVault).flashLoan(receiver, tokens, amounts, params);
        return true;
    }
}
