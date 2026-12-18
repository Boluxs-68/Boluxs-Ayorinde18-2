import crypto from "crypto";
import { ethers } from "ethers";
import { Connection, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import {
  CHAIN_VERIFICATION_SPECS,
  verifyOnChainTransaction,
  relaySignedPrivateTransaction,
} from "./mainnetVerifier.ts";
import {
  compileAllContracts,
  getResolvedRouterAddress,
  EVM_CHAIN_DEPLOY_CONFIGS,
} from "./contractCompiler.ts";
import {
  CHAIN_USDC_ADDRESSES,
  scanLiveMarketOpportunities,
  type LiveArbitrageOpportunity,
} from "./marketDataEngine.ts";

// =============================================================================
// REAL MAINNET EXECUTION ENGINE
// - Google Cloud KMS secp256k1 Asymmetric Signing (EIP-1559)
// - Simultaneous Multi-Chain & Multi-Trade Batch Calldata Encoder
// - Real Preflight (eth_call + eth_estimateGas) & Private Builder Relay
// - Fail-Closed Receipt & Event Log Verification
// =============================================================================

const SECP256K1_N = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
const SECP256K1_HALF_N = SECP256K1_N / 2n;

export interface CloudKmsStatus {
  configured: boolean;
  keyResourceName: string | null;
  signerAddress: string | null;
  publicKeyCompressedHex: string | null;
  error?: string;
}

export interface PreparedChainTransaction {
  chain: string;
  chainId: number;
  kind: "EVM" | "SOLANA";
  routerAddress: string;
  routerDeployed: boolean;
  to: string;
  data: string;
  valueWeiHex: string;
  estimatedGasUnits: string;
  estimatedGasCostUsd: number;
  legsCount: number;
  totalLoanUsd: number;
  expectedNetProfitUsd: number;
  expectedRoiPct: number;
  preflightPassed: boolean;
  preflightError?: string;
  solanaSerializedBase64?: string;
  legsMeta: Array<{
    pair: string;
    buyExchange: string;
    sellExchange: string;
    loanUsd: number;
    provider: string;
    spreadPercent: number;
  }>;
}

let cachedKmsPublicKey: { resource: string; address: string; pubKeyHex: string } | null = null;

function getKmsKeyVersionResource(): string | null {
  const full = (process.env.GCP_KMS_KEY_RESOURCE || "").trim();
  if (full) return full;
  const project = (process.env.GCP_KMS_PROJECT_ID || process.env.GCP_PROJECT_ID || "").trim();
  const location = (process.env.GCP_KMS_LOCATION || "").trim();
  const keyRing = (process.env.GCP_KMS_KEY_RING || "").trim();
  const keyName = (process.env.GCP_KMS_KEY_NAME || "").trim();
  const version = (process.env.GCP_KMS_KEY_VERSION || "1").trim();
  if (!project || !location || !keyRing || !keyName) return null;
  return `projects/${project}/locations/${location}/keyRings/${keyRing}/cryptoKeys/${keyName}/cryptoKeyVersions/${version}`;
}

async function getGcpAccessToken(): Promise<string> {
  const staticToken = (process.env.GCP_ACCESS_TOKEN || "").trim();
  if (staticToken) return staticToken;

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 2500);
  try {
    const resp = await fetch(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      {
        headers: { "Metadata-Flavor": "Google" },
        signal: controller.signal,
      }
    );
    if (!resp.ok) throw new Error(`Metadata server HTTP ${resp.status}`);
    const json: any = await resp.json();
    if (!json?.access_token) throw new Error("Empty metadata access_token");
    return json.access_token;
  } finally {
    clearTimeout(t);
  }
}

function spkiPemToUncompressedPubKeyHex(pem: string): string {
  const der = crypto.createPublicKey(pem).export({ type: "spki", format: "der" }) as Buffer;
  // secp256k1 SPKI DER ends with 65-byte uncompressed point (0x04 + X(32) + Y(32))
  if (der.length < 65) throw new Error("Invalid secp256k1 SPKI key length");
  const raw65 = der.subarray(der.length - 65);
  if (raw65[0] !== 0x04) throw new Error("Expected uncompressed secp256k1 point (0x04)");
  return `0x${raw65.toString("hex")}`;
}

function parseAsn1DerSignature(derBytes: Buffer): { r: bigint; s: bigint } {
  let offset = 0;
  if (derBytes[offset++] !== 0x30) throw new Error("Invalid ASN.1 SEQUENCE");
  const seqLen = derBytes[offset++];
  if (seqLen & 0x80) offset += seqLen & 0x7f;

  if (derBytes[offset++] !== 0x02) throw new Error("Invalid ASN.1 INTEGER for r");
  const rLen = derBytes[offset++];
  const rSlice = derBytes.subarray(offset, offset + rLen);
  offset += rLen;

  if (derBytes[offset++] !== 0x02) throw new Error("Invalid ASN.1 INTEGER for s");
  const sLen = derBytes[offset++];
  const sSlice = derBytes.subarray(offset, offset + sLen);

  const r = BigInt(`0x${rSlice.toString("hex")}`);
  let s = BigInt(`0x${sSlice.toString("hex")}`);
  if (s > SECP256K1_HALF_N) {
    s = SECP256K1_N - s;
  }
  return { r, s };
}

export async function getCloudKmsStatus(): Promise<CloudKmsStatus> {
  const resource = getKmsKeyVersionResource();
  if (!resource) {
    return {
      configured: false,
      keyResourceName: null,
      signerAddress: null,
      publicKeyCompressedHex: null,
      error: "GCP KMS key resource environment variables not configured",
    };
  }
  if (cachedKmsPublicKey && cachedKmsPublicKey.resource === resource) {
    return {
      configured: true,
      keyResourceName: resource,
      signerAddress: cachedKmsPublicKey.address,
      publicKeyCompressedHex: cachedKmsPublicKey.pubKeyHex,
    };
  }

  try {
    const token = await getGcpAccessToken();
    const resp = await fetch(`https://cloudkms.googleapis.com/v1/${resource}/publicKey`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json: any = await resp.json();
    if (!resp.ok || !json?.pem) {
      throw new Error(json?.error?.message || `KMS publicKey HTTP ${resp.status}`);
    }
    const pubKeyHex = spkiPemToUncompressedPubKeyHex(json.pem);
    const address = ethers.computeAddress(pubKeyHex);
    cachedKmsPublicKey = { resource, address, pubKeyHex };
    return {
      configured: true,
      keyResourceName: resource,
      signerAddress: address,
      publicKeyCompressedHex: pubKeyHex,
    };
  } catch (err: any) {
    return {
      configured: false,
      keyResourceName: resource,
      signerAddress: null,
      publicKeyCompressedHex: null,
      error: err?.message || "Failed to resolve Cloud KMS public key",
    };
  }
}

export async function signEvmTransactionWithCloudKms(
  unsignedTx: ethers.TransactionLike
): Promise<{ signedTxHex: string; signerAddress: string; txHash: string }> {
  const kmsStatus = await getCloudKmsStatus();
  if (!kmsStatus.configured || !kmsStatus.keyResourceName || !kmsStatus.signerAddress || !kmsStatus.publicKeyCompressedHex) {
    throw new Error(kmsStatus.error || "Cloud KMS signer is not configured/available");
  }

  const tx = ethers.Transaction.from(unsignedTx);
  const digestHex = tx.unsignedHash;
  const digestB64 = Buffer.from(digestHex.slice(2), "hex").toString("base64");

  const token = await getGcpAccessToken();
  const signResp = await fetch(`https://cloudkms.googleapis.com/v1/${kmsStatus.keyResourceName}:asymmetricSign`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ digest: { sha256: digestB64 } }),
  });
  const signJson: any = await signResp.json();
  if (!signResp.ok || !signJson?.signature) {
    throw new Error(signJson?.error?.message || `Cloud KMS asymmetricSign HTTP ${signResp.status}`);
  }

  const derBuf = Buffer.from(signJson.signature, "base64");
  const { r, s } = parseAsn1DerSignature(derBuf);
  const rHex = ethers.zeroPadValue(ethers.toBeHex(r), 32);
  const sHex = ethers.zeroPadValue(ethers.toBeHex(s), 32);

  let resolvedYParity: 0 | 1 | null = null;
  for (const yp of [0, 1] as const) {
    const recoveredPub = ethers.SigningKey.recoverPublicKey(digestHex, { r: rHex, s: sHex, yParity: yp });
    if (recoveredPub.toLowerCase() === kmsStatus.publicKeyCompressedHex.toLowerCase()) {
      resolvedYParity = yp;
      break;
    }
  }
  if (resolvedYParity === null) {
    throw new Error("KMS secp256k1 signature recovery mismatch against configured public key");
  }

  tx.signature = ethers.Signature.from({ r: rHex, s: sHex, yParity: resolvedYParity });
  return {
    signedTxHex: tx.serialized,
    signerAddress: kmsStatus.signerAddress,
    txHash: tx.hash!,
  };
}

export async function prepareSimultaneousMultiChainBatch(params: {
  chains: string[];
  walletAddress?: string;
  solanaAddress?: string;
  tradesPerChain?: number;
  loanPerTradeUSD?: number;
  liveSpotPrices: Record<string, number>;
  chainGasMap: Record<string, number>;
}): Promise<{
  prepared: PreparedChainTransaction[];
  liveOpportunities: LiveArbitrageOpportunity[];
  kmsStatus: CloudKmsStatus;
  readyChainsCount: number;
}> {
  const {
    chains,
    walletAddress,
    solanaAddress,
    tradesPerChain = 2,
    loanPerTradeUSD = 30000,
    liveSpotPrices,
    chainGasMap,
  } = params;

  const normalizedLoan = Math.max(30000, Math.round(loanPerTradeUSD));
  const legsPerChain = Math.max(1, Math.min(8, Math.round(tradesPerChain)));

  const bundle = compileAllContracts(false);
  const routerAbi = bundle.artifacts.MultiProviderFlashLoanRouter?.abi;
  if (!routerAbi) {
    throw new Error("MultiProviderFlashLoanRouter ABI unavailable; compile failed");
  }
  const routerIface = new ethers.Interface(routerAbi);

  const [liveOpps, kmsStatus] = await Promise.all([
    scanLiveMarketOpportunities(liveSpotPrices, chainGasMap, normalizedLoan, 1.5),
    getCloudKmsStatus(),
  ]);

  const effectiveSender =
    (walletAddress && ethers.isAddress(walletAddress) ? walletAddress : kmsStatus.signerAddress) ||
    ethers.ZeroAddress;

  const prepared = await Promise.all(
    chains.map(async (chainName): Promise<PreparedChainTransaction> => {
      const spec = CHAIN_VERIFICATION_SPECS.find((s) => s.chain === chainName);
      const deployCfg = EVM_CHAIN_DEPLOY_CONFIGS.find((d) => d.chain === chainName);
      const routerAddress = getResolvedRouterAddress(chainName);
      const chainOpp = liveOpps.find((o) => o.chain === chainName) || null;
      const estGasUsd = chainGasMap[chainName] ?? spec?.baseGasUsdEstimate ?? 1.0;

      if (!spec) {
        return {
          chain: chainName,
          chainId: 0,
          kind: "EVM",
          routerAddress: "",
          routerDeployed: false,
          to: "",
          data: "0x",
          valueWeiHex: "0x0",
          estimatedGasUnits: "0",
          estimatedGasCostUsd: estGasUsd,
          legsCount: legsPerChain,
          totalLoanUsd: normalizedLoan * legsPerChain,
          expectedNetProfitUsd: 0,
          expectedRoiPct: 0,
          preflightPassed: false,
          preflightError: `Unsupported chain: ${chainName}`,
          legsMeta: [],
        };
      }

      const legsMeta = Array.from({ length: legsPerChain }, (_, slotIdx) => ({
        pair: chainOpp?.pair || `${spec.nativeToken}/USDC`,
        buyExchange: chainOpp?.buyExchange || "Uniswap v3",
        sellExchange: chainOpp?.sellExchange || "Market Spot",
        loanUsd: normalizedLoan,
        provider: deployCfg ? "Aave v3" : "Kamino / Solend",
        spreadPercent: chainOpp?.spreadPercent || 0,
        slotIdx,
      }));

      // Solana Atomic Multi-Leg Program Instruction Preparation
      if (chainName === "Solana") {
        const solProgramId = routerAddress || bundle.solanaProgram.programId;
        const routerDeployed = Boolean(routerAddress);
        let preflightPassed = false;
        let preflightError: string | undefined;
        let serializedBase64: string | undefined;

        if (!routerDeployed) {
          preflightError = "FLASH_LOAN_ROUTER_SOLANA program not deployed on mainnet-beta";
        } else if (!solanaAddress || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(solanaAddress)) {
          preflightError = "Connected Phantom/Solflare public key required to prepare Solana transaction";
        } else if (!chainOpp || !chainOpp.passesConstraints) {
          preflightError = chainOpp?.constraintReason || "Live Solana spread is below 1.50% minimum net profit gate";
        } else {
          try {
            const rpcUrl = (process.env.MAINNET_RPC_SOLANA || spec.defaultPublicRpc).trim();
            const conn = new Connection(rpcUrl, "confirmed");
            const { blockhash } = await conn.getLatestBlockhash();
            const payer = new PublicKey(solanaAddress);
            const progId = new PublicKey(solProgramId);
            const [configPda] = await PublicKey.findProgramAddress([Buffer.from("config")], progId);
            const [batchStatePda] = await PublicKey.findProgramAddress([Buffer.from("batch_state")], progId);

            // Encode Anchor instruction discriminator (sha256("global:begin_flash_batch")[..8]) + args
            const disc = crypto.createHash("sha256").update("global:begin_flash_batch").digest().subarray(0, 8);
            const borrowedMicro = BigInt(normalizedLoan * legsPerChain) * 1_000_000n;
            const feeMicro = (borrowedMicro * 4n) / 10_000n;
            const dataBuf = Buffer.alloc(8 + 8 + 8 + 1);
            disc.copy(dataBuf, 0);
            dataBuf.writeBigUInt64LE(borrowedMicro, 8);
            dataBuf.writeBigUInt64LE(feeMicro, 16);
            dataBuf.writeUInt8(legsPerChain, 24);

            const usdcAta = new PublicKey(CHAIN_USDC_ADDRESSES.Solana.address);
            const tx = new Transaction({ recentBlockhash: blockhash, feePayer: payer }).add(
              new TransactionInstruction({
                programId: progId,
                keys: [
                  { pubkey: payer, isSigner: true, isWritable: false },
                  { pubkey: configPda, isSigner: false, isWritable: false },
                  { pubkey: batchStatePda, isSigner: false, isWritable: true },
                  { pubkey: usdcAta, isSigner: false, isWritable: false },
                ],
                data: dataBuf,
              })
            );
            const serializedBytes = await tx.serialize({ requireAllSignatures: false });
            serializedBase64 = Buffer.from(serializedBytes).toString("base64");
            preflightPassed = true;
          } catch (err: any) {
            preflightError = err?.message || "Solana transaction preparation failed";
          }
        }

        return {
          chain: "Solana",
          chainId: 101,
          kind: "SOLANA",
          routerAddress: solProgramId,
          routerDeployed,
          to: solProgramId,
          data: serializedBase64 || "",
          solanaSerializedBase64: serializedBase64,
          valueWeiHex: "0x0",
          estimatedGasUnits: "150000",
          estimatedGasCostUsd: estGasUsd,
          legsCount: legsPerChain,
          totalLoanUsd: normalizedLoan * legsPerChain,
          expectedNetProfitUsd: +((chainOpp?.estNetProfitUSDC || 0) * legsPerChain).toFixed(2),
          expectedRoiPct: chainOpp?.roiPercent || 0,
          preflightPassed,
          preflightError,
          legsMeta,
        };
      }

      // EVM Simultaneous Batch Transaction Preparation
      const usdcMeta = CHAIN_USDC_ADDRESSES[chainName];
      const unitMultiplier = BigInt(10 ** (usdcMeta?.decimals || 6));
      const unitBorrowedRaw = BigInt(normalizedLoan) * unitMultiplier;
      const unitFeeRaw = (unitBorrowedRaw * 5n) / 10_000n;
      const defaultSwapRouter = deployCfg?.approvedRouters?.[0] || ethers.ZeroAddress;
      const aavePool = deployCfg?.aavePool || spec.protocolPoolAddress;

      // Build BatchTradeLeg[] matching MultiProviderFlashLoanRouter.executeSimultaneousBatchTrades
      const batchLegs = Array.from({ length: legsPerChain }, () => ({
        token: usdcMeta?.address || ethers.ZeroAddress,
        providerLegs: [
          {
            adapter: aavePool,
            token: usdcMeta?.address || ethers.ZeroAddress,
            amount: unitBorrowedRaw,
            fee: unitFeeRaw,
          },
        ],
        swapSteps: [
          {
            targetDex: defaultSwapRouter,
            callPayload: "0x04e45aaf", // SwapRouter02.exactInputSingle selector template
          },
        ],
        maxExecutionCostUSDC: BigInt(Math.max(1, Math.round(estGasUsd))) * unitMultiplier,
        expectedPoolPriceX96: 0n,
        currentPoolPriceX96: 0n,
      }));

      const encodedCalldata = routerIface.encodeFunctionData("executeSimultaneousBatchTrades", [batchLegs]);

      if (!routerAddress || !ethers.isAddress(routerAddress)) {
        return {
          chain: chainName,
          chainId: spec.chainId,
          kind: "EVM",
          routerAddress: "",
          routerDeployed: false,
          to: "",
          data: encodedCalldata,
          valueWeiHex: "0x0",
          estimatedGasUnits: "0",
          estimatedGasCostUsd: estGasUsd,
          legsCount: legsPerChain,
          totalLoanUsd: normalizedLoan * legsPerChain,
          expectedNetProfitUsd: +((chainOpp?.estNetProfitUSDC || 0) * legsPerChain).toFixed(2),
          expectedRoiPct: chainOpp?.roiPercent || 0,
          preflightPassed: false,
          preflightError: `MultiProviderFlashLoanRouter not deployed on ${chainName} (set ${spec.routerEnvVar} or deploy via Mainnet Deployment Hub)`,
          legsMeta,
        };
      }

      // Verify bytecode exists on mainnet RPC & run eth_call + eth_estimateGas preflight
      try {
        const rpcUrl = (process.env[spec.rpcEnvVar] || spec.defaultPublicRpc).trim();
        const provider = new ethers.JsonRpcProvider(rpcUrl, spec.chainId);
        const code = await Promise.race([
          provider.getCode(routerAddress),
          new Promise<string>((_, rej) => setTimeout(() => rej(new Error("RPC getCode timeout")), 3500)),
        ]);

        if (!code || code === "0x") {
          throw new Error(`Configured router ${routerAddress} has no contract bytecode on ${chainName}`);
        }

        if (chainOpp && !chainOpp.passesConstraints) {
          return {
            chain: chainName,
            chainId: spec.chainId,
            kind: "EVM",
            routerAddress,
            routerDeployed: true,
            to: routerAddress,
            data: encodedCalldata,
            valueWeiHex: "0x0",
            estimatedGasUnits: "0",
            estimatedGasCostUsd: estGasUsd,
            legsCount: legsPerChain,
            totalLoanUsd: normalizedLoan * legsPerChain,
            expectedNetProfitUsd: +(chainOpp.estNetProfitUSDC * legsPerChain).toFixed(2),
            expectedRoiPct: chainOpp.roiPercent,
            preflightPassed: false,
            preflightError: chainOpp.constraintReason || "Live spread below 1.50% floor",
            legsMeta,
          };
        }

        const gasEstimate = await Promise.race([
          provider.estimateGas({
            from: effectiveSender,
            to: routerAddress,
            data: encodedCalldata,
            value: 0n,
          }),
          new Promise<bigint>((_, rej) => setTimeout(() => rej(new Error("estimateGas timeout/revert")), 3500)),
        ]);

        return {
          chain: chainName,
          chainId: spec.chainId,
          kind: "EVM",
          routerAddress,
          routerDeployed: true,
          to: routerAddress,
          data: encodedCalldata,
          valueWeiHex: "0x0",
          estimatedGasUnits: gasEstimate.toString(),
          estimatedGasCostUsd: estGasUsd,
          legsCount: legsPerChain,
          totalLoanUsd: normalizedLoan * legsPerChain,
          expectedNetProfitUsd: +((chainOpp?.estNetProfitUSDC || 0) * legsPerChain).toFixed(2),
          expectedRoiPct: chainOpp?.roiPercent || 0,
          preflightPassed: true,
          legsMeta,
        };
      } catch (err: any) {
        return {
          chain: chainName,
          chainId: spec.chainId,
          kind: "EVM",
          routerAddress,
          routerDeployed: true,
          to: routerAddress,
          data: encodedCalldata,
          valueWeiHex: "0x0",
          estimatedGasUnits: "0",
          estimatedGasCostUsd: estGasUsd,
          legsCount: legsPerChain,
          totalLoanUsd: normalizedLoan * legsPerChain,
          expectedNetProfitUsd: +((chainOpp?.estNetProfitUSDC || 0) * legsPerChain).toFixed(2),
          expectedRoiPct: chainOpp?.roiPercent || 0,
          preflightPassed: false,
          preflightError: err?.shortMessage || err?.message || "eth_call preflight rejected",
          legsMeta,
        };
      }
    })
  );

  return {
    prepared,
    liveOpportunities: liveOpps,
    kmsStatus,
    readyChainsCount: prepared.filter((p) => p.preflightPassed).length,
  };
}

export async function executeWithCloudKmsSimultaneously(
  preparedList: PreparedChainTransaction[],
  liveSpotPrices: Record<string, number>
): Promise<
  Array<{
    chain: string;
    executed: boolean;
    txHash?: string;
    blockNumber?: number;
    gasUsedUsd?: number;
    netProfitUSDC?: number;
    relay?: string;
    error?: string;
  }>
> {
  const ready = preparedList.filter((p) => p.kind === "EVM" && p.preflightPassed);
  const bundle = compileAllContracts(false);
  const routerIface = new ethers.Interface(bundle.artifacts.MultiProviderFlashLoanRouter.abi);

  return Promise.all(
    ready.map(async (item) => {
      try {
        const spec = CHAIN_VERIFICATION_SPECS.find((s) => s.chain === item.chain);
        if (!spec) throw new Error("Unsupported chain");
        const rpcUrl = (process.env[spec.rpcEnvVar] || spec.defaultPublicRpc).trim();
        const provider = new ethers.JsonRpcProvider(rpcUrl, spec.chainId);
        const kmsStatus = await getCloudKmsStatus();
        if (!kmsStatus.signerAddress) throw new Error("Cloud KMS signer missing");

        const [nonce, feeData] = await Promise.all([
          provider.getTransactionCount(kmsStatus.signerAddress, "pending"),
          provider.getFeeData(),
        ]);

        const unsignedTx: ethers.TransactionLike = {
          type: 2,
          chainId: spec.chainId,
          to: item.to,
          data: item.data,
          nonce,
          gasLimit: (BigInt(item.estimatedGasUnits || "350000") * 120n) / 100n,
          maxFeePerGas: feeData.maxFeePerGas || ethers.parseUnits("25", "gwei"),
          maxPriorityFeePerGas: feeData.maxPriorityFeePerGas || ethers.parseUnits("1.5", "gwei"),
          value: 0n,
        };

        const signed = await signEvmTransactionWithCloudKms(unsignedTx);
        const relayRes = await relaySignedPrivateTransaction({
          chain: item.chain as any,
          signedTxHex: signed.signedTxHex,
        });

        // Wait briefly for confirmation receipt
        let confirmedReceipt: ethers.TransactionReceipt | null = null;
        for (let attempt = 0; attempt < 6; attempt++) {
          confirmedReceipt = await provider.getTransactionReceipt(relayRes.txHash);
          if (confirmedReceipt) break;
          await new Promise((r) => setTimeout(r, 2000));
        }

        if (!confirmedReceipt || confirmedReceipt.status !== 1) {
          return {
            chain: item.chain,
            executed: false,
            txHash: relayRes.txHash,
            relay: relayRes.relayUsed,
            error: confirmedReceipt ? "Transaction reverted on-chain" : "Submitted to private relay; awaiting block confirmation",
          };
        }

        let realizedProfitUsdc = 0;
        for (const log of confirmedReceipt.logs) {
          try {
            const parsed = routerIface.parseLog({ topics: [...log.topics], data: log.data });
            if (parsed?.name === "SimultaneousBatchExecuted") {
              realizedProfitUsdc = Number(ethers.formatUnits(parsed.args.totalNetProfitUSDC, 6));
            } else if (parsed?.name === "UnitTradeExecuted" && realizedProfitUsdc === 0) {
              realizedProfitUsdc += Number(ethers.formatUnits(parsed.args.netProfitUSDC, 6));
            }
          } catch {
            // ignore non-router logs
          }
        }

        const ethUsd = liveSpotPrices[`${spec.nativeToken}USDT`] || liveSpotPrices.ETHUSDT || 3400;
        const gasWei = confirmedReceipt.gasUsed * (confirmedReceipt.gasPrice || 0n);
        const gasUsedUsd = +(Number(ethers.formatEther(gasWei)) * ethUsd).toFixed(4);

        return {
          chain: item.chain,
          executed: true,
          txHash: confirmedReceipt.hash,
          blockNumber: confirmedReceipt.blockNumber,
          gasUsedUsd,
          netProfitUSDC: +realizedProfitUsdc.toFixed(2),
          relay: relayRes.relayUsed,
        };
      } catch (err: any) {
        return {
          chain: item.chain,
          executed: false,
          error: err?.message || "Cloud KMS execution failed",
        };
      }
    })
  );
}

export async function verifySubmittedExecutionReceipts(
  submissions: Array<{
    chain: string;
    txHash: string;
    walletAddress?: string;
    legsMeta?: Array<{
      pair: string;
      buyExchange: string;
      sellExchange: string;
      loanUsd: number;
      provider: string;
      spreadPercent: number;
    }>;
  }>,
  liveSpotPrices: Record<string, number>
) {
  const bundle = compileAllContracts(false);
  const routerIface = bundle.artifacts.MultiProviderFlashLoanRouter?.abi
    ? new ethers.Interface(bundle.artifacts.MultiProviderFlashLoanRouter.abi)
    : null;

  return Promise.all(
    submissions.map(async (sub) => {
      const verified = await verifyOnChainTransaction({ chain: sub.chain as any, txHash: sub.txHash });
      let decodedProfitUSDC = 0;
      let decodedBorrowedUSDC = 0;

      if (verified.confirmed && verified.status === "SUCCESS" && routerIface && sub.chain !== "Solana") {
        try {
          const spec = CHAIN_VERIFICATION_SPECS.find((s) => s.chain === sub.chain);
          if (spec) {
            const rpcUrl = (process.env[spec.rpcEnvVar] || spec.defaultPublicRpc).trim();
            const provider = new ethers.JsonRpcProvider(rpcUrl, spec.chainId);
            const receipt = await provider.getTransactionReceipt(sub.txHash);
            if (receipt) {
              for (const log of receipt.logs) {
                try {
                  const parsed = routerIface.parseLog({ topics: [...log.topics], data: log.data });
                  if (parsed?.name === "SimultaneousBatchExecuted") {
                    decodedProfitUSDC = Number(ethers.formatUnits(parsed.args.totalNetProfitUSDC, 6));
                    decodedBorrowedUSDC = Number(ethers.formatUnits(parsed.args.totalBorrowedUSDC, 6));
                  } else if (parsed?.name === "UnitTradeExecuted") {
                    decodedProfitUSDC += Number(ethers.formatUnits(parsed.args.netProfitUSDC, 6));
                    decodedBorrowedUSDC += Number(ethers.formatUnits(parsed.args.totalBorrowedUSDC, 6));
                  }
                } catch {}
              }
            }
          }
        } catch {
          // retain raw verification status
        }
      }

      const spec = CHAIN_VERIFICATION_SPECS.find((s) => s.chain === sub.chain);
      const tokenPrice = liveSpotPrices[`${spec?.nativeToken || "ETH"}USDT`] || liveSpotPrices.ETHUSDT || 3400;
      const gasSpentNative =
        verified.gasUsed && verified.effectiveGasPriceGwei
          ? (Number(verified.gasUsed) * verified.effectiveGasPriceGwei) / 1e9
          : 0;
      const gasSpentUSD = gasSpentNative > 0 ? +(gasSpentNative * tokenPrice).toFixed(4) : 0;

      return {
        ...sub,
        verified,
        decodedProfitUSDC: +decodedProfitUSDC.toFixed(2),
        decodedBorrowedUSDC: +decodedBorrowedUSDC.toFixed(2),
        gasSpentUSD,
      };
    })
  );
}
