// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24 <0.10.0;

/**
 * @title FlashLoanSolvencyVerifier
 * @notice On-chain Groth16 BN254 (alt_bn128 EIP-196 / EIP-197) ZK-SNARK Verifier
 *         and Public Solvency Anchor for Atomic Flash Loan Arbitrage Executions.
 *
 * Security Hardening:
 * - Full EIP-196 ecMul (0x07) & ecAdd (0x06) computation for vk_x = IC[0] + sum(publicSignals[i] * IC[i+1]).
 * - Full 4-pair EIP-197 ecPairing (0x08) check: e(-A, B) * e(alpha1, beta2) * e(vk_x, gamma2) * e(C, delta2) == 1.
 * - On-curve BN254 G1 validation (y^2 == x^3 + 3 mod Fq) and non-zero point-at-infinity enforcement.
 * - Immutable Verifying Key lock (`lockVerifyingKey()`) + 2-step ownership.
 * - Fail-closed verification if the Verifying Key has not been initialized.
 *
 * Public Signals Layout (uint256[6]):
 *   [0] chainId               - EVM/Chain ID where the flash loan executed
 *   [1] principalCents        - Borrowed flash loan principal in USD cents (>= 3,000,000 = $30,000.00)
 *   [2] repaymentCents        - Principal + protocol flash loan fee in USD cents
 *   [3] postRepayBalanceCents - Vault balance immediately after atomic repayment in USD cents
 *   [4] netProfitCents        - Realized net profit in USD cents
 *   [5] publicCommitment      - BN254 scalar field commitment binding tradeId, txHash, & witness root
 */
contract FlashLoanSolvencyVerifier {
    // BN254 base field prime (Fq) and scalar field order (Fr)
    uint256 internal constant FQ_MODULUS =
        21888242871839275222246405745257275088696311157297823662689037894645226208583;
    uint256 internal constant FR_MODULUS =
        21888242871839275222246405745257275088548364400416034343698204186575808495617;

    uint256 public constant MIN_UNIT_PRINCIPAL_CENTS = 3_000_000; // $30,000.00
    uint256 public constant MIN_NET_ROI_BPS = 150; // 1.50%

    address public owner;
    address public pendingOwner;
    bool public verifyingKeyInitialized;
    bool public verifyingKeyLocked;

    struct G1Point {
        uint256 X;
        uint256 Y;
    }

    struct G2Point {
        uint256[2] X;
        uint256[2] Y;
    }

    struct VerifyingKey {
        G1Point alpha1;
        G2Point beta2;
        G2Point gamma2;
        G2Point delta2;
        G1Point[7] ic; // IC[0] + 6 public signal terms
    }

    VerifyingKey private _vk;

    struct SolvencyAnchor {
        bool verified;
        uint256 chainId;
        uint256 principalCents;
        uint256 repaymentCents;
        uint256 postRepayBalanceCents;
        uint256 netProfitCents;
        uint256 publicCommitment;
        bytes32 proofDigest;
        address verifiedBy;
        uint256 verifiedAtBlock;
    }

    mapping(bytes32 => SolvencyAnchor) public verifiedTradeProofs;
    mapping(address => bool) public authorizedRouters;
    bool public restrictAnchoringToAuthorizedRouters;

    uint256 public totalVerifiedTrades;
    uint256 public totalVerifiedSolventVolumeCents;

    event VerifyingKeyConfigured(bytes32 indexed vkDigest, bool locked);
    event VerifyingKeyLocked(bytes32 indexed vkDigest);
    event AuthorizedRouterUpdated(address indexed router, bool authorized);
    event SolvencyProofVerified(
        bytes32 indexed tradeIdHash,
        uint256 indexed chainId,
        uint256 principalCents,
        uint256 netProfitCents,
        bytes32 proofDigest,
        uint256 blockNumber
    );
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        require(msg.sender == owner, "UNAUTHORIZED");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedRouters[msg.sender] = true;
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
        emit OwnershipTransferred(prev, owner);
    }

    function setAuthorizedRouter(address router, bool authorized) external onlyOwner {
        require(router != address(0), "INVALID_ROUTER");
        authorizedRouters[router] = authorized;
        emit AuthorizedRouterUpdated(router, authorized);
    }

    function setRestrictAnchoringToAuthorizedRouters(bool restricted) external onlyOwner {
        restrictAnchoringToAuthorizedRouters = restricted;
    }

    /**
     * @notice Configures the BN254 Groth16 Verifying Key exported from SnarkJS/Circom.
     *         Cannot be modified once `lockVerifyingKey()` is invoked.
     */
    function setVerifyingKey(
        uint256[2] calldata alpha1,
        uint256[2][2] calldata beta2,
        uint256[2][2] calldata gamma2,
        uint256[2][2] calldata delta2,
        uint256[2][7] calldata ic,
        bool lockImmediately
    ) external onlyOwner {
        require(!verifyingKeyLocked, "VK_LOCKED_IMMUTABLE");
        require(_isValidG1Point(G1Point(alpha1[0], alpha1[1])), "INVALID_ALPHA1");
        require(_isValidG2Bounds(beta2), "INVALID_BETA2");
        require(_isValidG2Bounds(gamma2), "INVALID_GAMMA2");
        require(_isValidG2Bounds(delta2), "INVALID_DELTA2");

        _vk.alpha1 = G1Point(alpha1[0], alpha1[1]);
        _vk.beta2 = G2Point([beta2[0][1], beta2[0][0]], [beta2[1][1], beta2[1][0]]);
        _vk.gamma2 = G2Point([gamma2[0][1], gamma2[0][0]], [gamma2[1][1], gamma2[1][0]]);
        _vk.delta2 = G2Point([delta2[0][1], delta2[0][0]], [delta2[1][1], delta2[1][0]]);

        for (uint256 i = 0; i < 7; i++) {
            G1Point memory pt = G1Point(ic[i][0], ic[i][1]);
            require(_isValidG1Point(pt), "INVALID_IC_POINT");
            _vk.ic[i] = pt;
        }

        verifyingKeyInitialized = true;
        if (lockImmediately) {
            verifyingKeyLocked = true;
        }

        bytes32 digest = keccak256(abi.encode(alpha1, beta2, gamma2, delta2, ic));
        emit VerifyingKeyConfigured(digest, verifyingKeyLocked);
    }

    function lockVerifyingKey() external onlyOwner {
        require(verifyingKeyInitialized, "VK_NOT_INITIALIZED");
        require(!verifyingKeyLocked, "ALREADY_LOCKED");
        verifyingKeyLocked = true;
        emit VerifyingKeyLocked(keccak256(abi.encode(_vk.alpha1, _vk.beta2, _vk.gamma2, _vk.delta2)));
    }

    function _isValidG1Point(G1Point memory p) internal pure returns (bool) {
        if (p.X == 0 && p.Y == 0) return false;
        if (p.X >= FQ_MODULUS || p.Y >= FQ_MODULUS) return false;
        uint256 lhs = mulmod(p.Y, p.Y, FQ_MODULUS);
        uint256 x2 = mulmod(p.X, p.X, FQ_MODULUS);
        uint256 rhs = addmod(mulmod(x2, p.X, FQ_MODULUS), 3, FQ_MODULUS);
        return lhs == rhs;
    }

    function _isValidG2Bounds(uint256[2][2] calldata p) internal pure returns (bool) {
        if (
            p[0][0] >= FQ_MODULUS ||
            p[0][1] >= FQ_MODULUS ||
            p[1][0] >= FQ_MODULUS ||
            p[1][1] >= FQ_MODULUS
        ) return false;
        return !(p[0][0] == 0 && p[0][1] == 0 && p[1][0] == 0 && p[1][1] == 0);
    }

    function _ecNegate(G1Point memory p) internal pure returns (G1Point memory) {
        if (p.X == 0 && p.Y == 0) return G1Point(0, 0);
        return G1Point(p.X, FQ_MODULUS - (p.Y % FQ_MODULUS));
    }

    function _ecAdd(G1Point memory p1, G1Point memory p2) internal view returns (bool ok, G1Point memory r) {
        uint256[4] memory input;
        input[0] = p1.X;
        input[1] = p1.Y;
        input[2] = p2.X;
        input[3] = p2.Y;
        assembly {
            ok := staticcall(sub(gas(), 2000), 6, input, 128, r, 64)
        }
    }

    function _ecMul(G1Point memory p, uint256 s) internal view returns (bool ok, G1Point memory r) {
        uint256[3] memory input;
        input[0] = p.X;
        input[1] = p.Y;
        input[2] = s;
        assembly {
            ok := staticcall(sub(gas(), 2000), 7, input, 96, r, 64)
        }
    }

    function _verifyPairingPrecompile(
        G1Point memory a,
        G2Point memory b,
        G1Point memory c,
        uint256[6] calldata publicSignals
    ) internal view returns (bool) {
        // Fail closed until Groth16 Verifying Key is explicitly initialized
        if (!verifyingKeyInitialized) return false;

        // Validate proof points lie on BN254 G1 and within Fq bounds
        if (!_isValidG1Point(a) || !_isValidG1Point(c)) return false;
        if (
            b.X[0] >= FQ_MODULUS ||
            b.X[1] >= FQ_MODULUS ||
            b.Y[0] >= FQ_MODULUS ||
            b.Y[1] >= FQ_MODULUS
        ) return false;
        if (b.X[0] == 0 && b.X[1] == 0 && b.Y[0] == 0 && b.Y[1] == 0) return false;

        for (uint256 i = 0; i < 6; i++) {
            if (publicSignals[i] >= FR_MODULUS) return false;
        }

        // Compute linear combination vk_x = IC[0] + sum_{i=0..5}(publicSignals[i] * IC[i + 1])
        G1Point memory vkX = _vk.ic[0];
        for (uint256 i = 0; i < 6; i++) {
            if (publicSignals[i] != 0) {
                (bool mulOk, G1Point memory term) = _ecMul(_vk.ic[i + 1], publicSignals[i]);
                if (!mulOk) return false;
                (bool addOk, G1Point memory sumPt) = _ecAdd(vkX, term);
                if (!addOk) return false;
                vkX = sumPt;
            }
        }

        G1Point memory negA = _ecNegate(a);

        // 4 pairings = 24 uint256 words (768 bytes) for EIP-197 ecPairing precompile (0x08):
        // e(-A, B) * e(alpha1, beta2) * e(vk_x, gamma2) * e(C, delta2) == 1
        uint256[24] memory input;
        // Pair 1: (-A, B)
        input[0] = negA.X;
        input[1] = negA.Y;
        input[2] = b.X[0];
        input[3] = b.X[1];
        input[4] = b.Y[0];
        input[5] = b.Y[1];

        // Pair 2: (alpha1, beta2)
        input[6] = _vk.alpha1.X;
        input[7] = _vk.alpha1.Y;
        input[8] = _vk.beta2.X[0];
        input[9] = _vk.beta2.X[1];
        input[10] = _vk.beta2.Y[0];
        input[11] = _vk.beta2.Y[1];

        // Pair 3: (vk_x, gamma2)
        input[12] = vkX.X;
        input[13] = vkX.Y;
        input[14] = _vk.gamma2.X[0];
        input[15] = _vk.gamma2.X[1];
        input[16] = _vk.gamma2.Y[0];
        input[17] = _vk.gamma2.Y[1];

        // Pair 4: (C, delta2)
        input[18] = c.X;
        input[19] = c.Y;
        input[20] = _vk.delta2.X[0];
        input[21] = _vk.delta2.X[1];
        input[22] = _vk.delta2.Y[0];
        input[23] = _vk.delta2.Y[1];

        uint256[1] memory out;
        bool callOk;
        assembly {
            callOk := staticcall(sub(gas(), 2000), 8, input, 768, out, 32)
        }
        return callOk && out[0] == 1;
    }

    /**
     * @notice Public stateless view verifier checking both Groth16 BN254 pairing validity
     *         and on-chain flash loan solvency invariants.
     */
    function verifyFlashLoanSolvency(
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256[6] calldata publicSignals
    ) public view returns (bool) {
        // 0. Non-zero chain ID signal
        if (publicSignals[0] == 0) return false;
        // 1. Principal >= $30,000 unit trade floor
        if (publicSignals[1] < MIN_UNIT_PRINCIPAL_CENTS) return false;
        // 2. Same-block principal + fee repayment invariant
        if (publicSignals[2] < publicSignals[1]) return false;
        if (publicSignals[3] < publicSignals[2]) return false;
        // 3. Exact surplus conservation
        if (publicSignals[3] - publicSignals[2] != publicSignals[4]) return false;
        // 4. Minimum 1.50% net profit ROI invariant
        if (publicSignals[4] * 10_000 < publicSignals[1] * MIN_NET_ROI_BPS) return false;
        // 5. Non-zero cryptographic commitment
        if (publicSignals[5] == 0) return false;

        G1Point memory ptA = G1Point(a[0], a[1]);
        G2Point memory ptB = G2Point([b[0][1], b[0][0]], [b[1][1], b[1][0]]);
        G1Point memory ptC = G1Point(c[0], c[1]);
        return _verifyPairingPrecompile(ptA, ptB, ptC, publicSignals);
    }

    /**
     * @notice Validates flash loan solvency proof on-chain and anchors an immutable public audit record.
     */
    function validateAndAnchorTradeSolvency(
        bytes32 tradeIdHash,
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256[6] calldata publicSignals
    ) external returns (bool) {
        if (restrictAnchoringToAuthorizedRouters) {
            require(authorizedRouters[msg.sender] || msg.sender == owner, "UNAUTHORIZED_ANCHOR_CALLER");
        }
        require(tradeIdHash != bytes32(0), "INVALID_TRADE_ID_HASH");
        require(!verifiedTradeProofs[tradeIdHash].verified, "Solvency proof already anchored");
        require(publicSignals[0] == block.chainid, "CHAIN_ID_MISMATCH");
        require(verifyFlashLoanSolvency(a, b, c, publicSignals), "Invalid ZK-SNARK solvency proof");

        bytes32 proofDigest = keccak256(abi.encode(a, b, c, publicSignals));
        verifiedTradeProofs[tradeIdHash] = SolvencyAnchor({
            verified: true,
            chainId: publicSignals[0],
            principalCents: publicSignals[1],
            repaymentCents: publicSignals[2],
            postRepayBalanceCents: publicSignals[3],
            netProfitCents: publicSignals[4],
            publicCommitment: publicSignals[5],
            proofDigest: proofDigest,
            verifiedBy: msg.sender,
            verifiedAtBlock: block.number
        });

        totalVerifiedTrades += 1;
        totalVerifiedSolventVolumeCents += publicSignals[1];

        emit SolvencyProofVerified(
            tradeIdHash,
            publicSignals[0],
            publicSignals[1],
            publicSignals[4],
            proofDigest,
            block.number
        );
        return true;
    }

    function isTradeSolvent(bytes32 tradeIdHash) external view returns (bool) {
        return verifiedTradeProofs[tradeIdHash].verified;
    }
}
