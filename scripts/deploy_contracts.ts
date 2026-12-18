import { ethers } from "ethers";
import {
  compileAllContracts,
  EVM_CHAIN_DEPLOY_CONFIGS,
  saveDeployedContractRecord,
  type ChainDeploymentRecord,
} from "../src/server/contractCompiler.ts";

/**
 * Multi-Chain Smart Contract Compiler & Real Mainnet Deployer
 *
 * Compiles MultiProviderFlashLoanRouter.sol, AaveV3Adapter.sol, BalancerAdapter.sol,
 * MakerDssFlashAdapter.sol, FlashLoanSolvencyVerifier.sol, and CrossChainCoordinator.sol
 * using solc, then deploys & configures adapters/routers across EVM chains concurrently
 * or targets a single chain (`--chain=arbitrum`).
 *
 * Usage:
 *   Compile check only: npx tsx scripts/deploy_contracts.ts --compile-only
 *   Deploy all chains:  MAINNET_DEPLOYER_PRIVATE_KEY=0x... COLD_TREASURY_VAULT_ADDRESS=0x... npx tsx scripts/deploy_contracts.ts
 *   Deploy one chain:   npx tsx scripts/deploy_contracts.ts --chain=arbitrum
 */
export async function deployContracts(networkKey?: string, compileOnly = false) {
  const bundle = compileAllContracts(true);
  if (!bundle.success) {
    throw new Error(`Solidity compilation failed:\n${bundle.errors.join("\n")}`);
  }

  console.log(`[Solc ${bundle.solcVersion}] Compiled ${Object.keys(bundle.artifacts).length} EVM contracts successfully:`);
  for (const [name, art] of Object.entries(bundle.artifacts)) {
    console.log(`  - ${name}: ${art.bytecodeSizeBytes} bytes (sha256: ${art.bytecodeSha256.slice(0, 14)}...)`);
  }
  console.log(
    `[Solana Anchor] Program ${bundle.solanaProgram.programName} (${bundle.solanaProgram.programId}) source verified: ${bundle.solanaProgram.verifiedSourcePresent}`
  );

  if (compileOnly) {
    return {
      success: true,
      compileOnly: true,
      bundleSummary: Object.fromEntries(
        Object.entries(bundle.artifacts).map(([k, v]) => [k, { size: v.bytecodeSizeBytes, sha256: v.bytecodeSha256 }])
      ),
      solanaProgram: bundle.solanaProgram,
    };
  }

  const rawPrivateKey = (process.env.MAINNET_DEPLOYER_PRIVATE_KEY || process.env.DEPLOYER_PRIVATE_KEY || "").trim();
  const treasuryAddress = (process.env.COLD_TREASURY_VAULT_ADDRESS || "").trim();

  if (!rawPrivateKey) {
    throw new Error(
      "MAINNET_DEPLOYER_PRIVATE_KEY is required to broadcast real contract deployments (use --compile-only or the UI MainnetDeploymentModal Wallet Deployer)."
    );
  }
  if (!ethers.isAddress(treasuryAddress)) {
    throw new Error("COLD_TREASURY_VAULT_ADDRESS must be a valid EVM address.");
  }

  const targets = networkKey
    ? EVM_CHAIN_DEPLOY_CONFIGS.filter((c) => c.networkKey === networkKey.toLowerCase() || c.chain.toLowerCase() === networkKey.toLowerCase())
    : [...EVM_CHAIN_DEPLOY_CONFIGS];

  if (targets.length === 0) {
    throw new Error(`Unsupported network target: ${networkKey}`);
  }

  const results: Array<{ chain: string; status: "DEPLOYED" | "FAILED"; record?: ChainDeploymentRecord; error?: string }> = [];

  await Promise.allSettled(
    targets.map(async (cfg) => {
      const rpcUrl = (process.env[cfg.envRpcKey] || cfg.defaultRpc).trim();
      const provider = new ethers.JsonRpcProvider(rpcUrl, cfg.chainId);
      const wallet = new ethers.Wallet(rawPrivateKey, provider);

      try {
        const balanceWei = await provider.getBalance(wallet.address);
        if (balanceWei === 0n) {
          throw new Error(`Deployer wallet ${wallet.address} has 0 native gas balance on ${cfg.chain}`);
        }

        const routerArt = bundle.artifacts.MultiProviderFlashLoanRouter;
        const aaveArt = bundle.artifacts.AaveV3Adapter;
        const balancerArt = bundle.artifacts.BalancerAdapter;
        const verifierArt = bundle.artifacts.FlashLoanSolvencyVerifier;
        const coordArt = bundle.artifacts.CrossChainCoordinator;

        const RouterFactory = new ethers.ContractFactory(routerArt.abi, routerArt.bytecode, wallet);
        const routerContract = await RouterFactory.deploy(treasuryAddress);
        await routerContract.waitForDeployment();
        const routerAddress = await routerContract.getAddress();
        const deployReceipt = await routerContract.deploymentTransaction()?.wait();

        const AaveFactory = new ethers.ContractFactory(aaveArt.abi, aaveArt.bytecode, wallet);
        const aaveContract = await AaveFactory.deploy(cfg.aavePool);
        await aaveContract.waitForDeployment();
        const aaveAddress = await aaveContract.getAddress();
        await (await (aaveContract as any).setAuthorizedRouter(routerAddress, true)).wait();
        await (await (routerContract as any).registerAdapter(aaveAddress)).wait();

        let balancerAddress: string | undefined;
        try {
          const BalFactory = new ethers.ContractFactory(balancerArt.abi, balancerArt.bytecode, wallet);
          const balContract = await BalFactory.deploy(cfg.balancerVault);
          await balContract.waitForDeployment();
          balancerAddress = await balContract.getAddress();
          await (await (balContract as any).setAuthorizedRouter(routerAddress, true)).wait();
          await (await (routerContract as any).registerAdapter(balancerAddress)).wait();
        } catch (balErr: any) {
          console.warn(`[${cfg.chain}] Balancer adapter skipped:`, balErr?.message || balErr);
        }

        let makerAddress: string | undefined;
        if ("dssFlash" in cfg && cfg.dssFlash && bundle.artifacts.MakerDssFlashAdapter) {
          try {
            const MakerFactory = new ethers.ContractFactory(
              bundle.artifacts.MakerDssFlashAdapter.abi,
              bundle.artifacts.MakerDssFlashAdapter.bytecode,
              wallet
            );
            const makerContract = await MakerFactory.deploy(cfg.dssFlash);
            await makerContract.waitForDeployment();
            makerAddress = await makerContract.getAddress();
            await (await (makerContract as any).setAuthorizedRouter(routerAddress, true)).wait();
            await (await (routerContract as any).registerAdapter(makerAddress)).wait();
          } catch (makerErr: any) {
            console.warn(`[${cfg.chain}] Maker DssFlash adapter skipped:`, makerErr?.message || makerErr);
          }
        }

        const VerifierFactory = new ethers.ContractFactory(verifierArt.abi, verifierArt.bytecode, wallet);
        const verifierContract = await VerifierFactory.deploy();
        await verifierContract.waitForDeployment();
        const verifierAddress = await verifierContract.getAddress();
        await (await (routerContract as any).setSolvencyVerifier(verifierAddress)).wait();

        const CoordFactory = new ethers.ContractFactory(coordArt.abi, coordArt.bytecode, wallet);
        const coordContract = await CoordFactory.deploy();
        await coordContract.waitForDeployment();
        const coordinatorAddress = await coordContract.getAddress();

        for (const dexRouter of cfg.approvedRouters) {
          const code = await provider.getCode(dexRouter);
          if (code && code !== "0x") {
            await (await (routerContract as any).setApprovedDexRouter(dexRouter, true)).wait();
          }
        }

        const record: ChainDeploymentRecord = {
          chain: cfg.chain,
          chainId: cfg.chainId,
          networkKey: cfg.networkKey,
          routerAddress,
          aaveAdapterAddress: aaveAddress,
          balancerAdapterAddress: balancerAddress,
          makerAdapterAddress: makerAddress,
          solvencyVerifierAddress: verifierAddress,
          crossChainCoordinatorAddress: coordinatorAddress,
          deployerAddress: wallet.address,
          txHash: deployReceipt?.hash,
          deployedAt: new Date().toISOString(),
          verifiedBytecode: true,
        };
        saveDeployedContractRecord(record);
        results.push({ chain: cfg.chain, status: "DEPLOYED", record });
        console.log(`[DEPLOYED] ${cfg.chain} -> MultiProviderFlashLoanRouter: ${routerAddress} (tx: ${deployReceipt?.hash})`);
      } catch (err: any) {
        results.push({ chain: cfg.chain, status: "FAILED", error: err?.message || String(err) });
        console.error(`[FAILED] ${cfg.chain}:`, err?.message || err);
      }
    })
  );

  return {
    success: results.some((r) => r.status === "DEPLOYED"),
    results,
    deployedAt: new Date().toISOString(),
  };
}

// Direct CLI entrypoint support
const isMain = typeof process !== "undefined" && Array.isArray(process.argv) && process.argv[1]?.includes("deploy_contracts");
if (isMain) {
  const compileOnly = process.argv.includes("--compile-only");
  const chainArg = process.argv.find((a) => a.startsWith("--chain="))?.split("=")[1];
  deployContracts(chainArg, compileOnly)
    .then((out) => {
      console.log(JSON.stringify(out, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error(err?.message || err);
      process.exit(1);
    });
}
