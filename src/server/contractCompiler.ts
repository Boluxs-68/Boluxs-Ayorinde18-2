import fs from "fs";
import path from "path";
import solc from "solc";
import { ethers } from "ethers";

export interface CompiledContractArtifact {
  contractName: string;
  sourcePath: string;
  abi: any[];
  bytecode: string;
  deployedBytecode: string;
  bytecodeSizeBytes: number;
  constructorInputs: any[];
  bytecodeSha256: string;
}

export interface CompilationBundle {
  success: boolean;
  solcVersion: string;
  compiledAt: string;
  warnings: string[];
  errors: string[];
  artifacts: Record<string, CompiledContractArtifact>;
  solanaProgram: {
    programName: string;
    programId: string;
    anchorManifestPath: string;
    rustSourcePath: string;
    instructions: string[];
    verifiedSourcePresent: boolean;
  };
}

export interface ChainDeploymentRecord {
  chain: string;
  chainId: number;
  networkKey: string;
  routerAddress: string;
  aaveAdapterAddress?: string;
  balancerAdapterAddress?: string;
  makerAdapterAddress?: string;
  solvencyVerifierAddress?: string;
  crossChainCoordinatorAddress?: string;
  deployerAddress?: string;
  txHash?: string;
  deployedAt: string;
  verifiedBytecode?: boolean;
}

export const EVM_CHAIN_DEPLOY_CONFIGS = [
  {
    networkKey: "ethereum",
    chain: "Ethereum",
    chainId: 1,
    envRouterKey: "FLASH_LOAN_ROUTER_ETHEREUM",
    envRpcKey: "MAINNET_RPC_ETHEREUM",
    defaultRpc: "https://ethereum-rpc.publicnode.com",
    aavePool: "0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
    dssFlash: "0x60744434d6339a6B27d73d9Eda62b6F66a0a04FA",
    approvedRouters: [
      "0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45", // Uniswap SwapRouter02
      "0xE592427A0AEce92De3Edee1F18E0157C05861564", // Uniswap v3 Router
      "0x111111125421cA6dc452d289314280a0f8842A65", // 1inch Aggregation Router v6
    ],
    explorerBase: "https://etherscan.io",
  },
  {
    networkKey: "arbitrum",
    chain: "Arbitrum One",
    chainId: 42161,
    envRouterKey: "FLASH_LOAN_ROUTER_ARBITRUM",
    envRpcKey: "MAINNET_RPC_ARBITRUM",
    defaultRpc: "https://arbitrum-one-rpc.publicnode.com",
    aavePool: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
    approvedRouters: [
      "0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45",
      "0xc873fEcbd354f5A56E00E710B90EF4201db2448d", // Camelot Router
      "0x111111125421cA6dc452d289314280a0f8842A65",
    ],
    explorerBase: "https://arbiscan.io",
  },
  {
    networkKey: "optimism",
    chain: "Optimism",
    chainId: 10,
    envRouterKey: "FLASH_LOAN_ROUTER_OPTIMISM",
    envRpcKey: "MAINNET_RPC_OPTIMISM",
    defaultRpc: "https://optimism-rpc.publicnode.com",
    aavePool: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
    approvedRouters: [
      "0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45",
      "0xa062aE8A9c5e11aaA026fc2670B0D65cCc8B2858", // Velodrome Universal Router
    ],
    explorerBase: "https://optimistic.etherscan.io",
  },
  {
    networkKey: "polygon",
    chain: "Polygon PoS",
    chainId: 137,
    envRouterKey: "FLASH_LOAN_ROUTER_POLYGON",
    envRpcKey: "MAINNET_RPC_POLYGON",
    defaultRpc: "https://polygon-bor-rpc.publicnode.com",
    aavePool: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
    approvedRouters: [
      "0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45",
      "0xf5b509bB0909a69B1c207E495f687a596C168E12", // QuickSwap Algebra Router
    ],
    explorerBase: "https://polygonscan.com",
  },
  {
    networkKey: "base",
    chain: "Base",
    chainId: 8453,
    envRouterKey: "FLASH_LOAN_ROUTER_BASE",
    envRpcKey: "MAINNET_RPC_BASE",
    defaultRpc: "https://base-rpc.publicnode.com",
    aavePool: "0xA238Dd80C259a72e81d7e4664a9801593F98d1c5",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
    approvedRouters: [
      "0x2626664c2603336E57B271c5C0b26F421741e481", // Uniswap SwapRouter02 Base
      "0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43", // Aerodrome Router
    ],
    explorerBase: "https://basescan.org",
  },
  {
    networkKey: "avalanche",
    chain: "Avalanche C-Chain",
    chainId: 43114,
    envRouterKey: "FLASH_LOAN_ROUTER_AVALANCHE",
    envRpcKey: "MAINNET_RPC_AVALANCHE",
    defaultRpc: "https://avalanche-c-chain-rpc.publicnode.com",
    aavePool: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
    approvedRouters: [
      "0x60aE616a2155Ee3d9A68541Ba4544862310933d4", // TraderJoe Router
    ],
    explorerBase: "https://snowtrace.io",
  },
  {
    networkKey: "bnb",
    chain: "BNB Smart Chain",
    chainId: 56,
    envRouterKey: "FLASH_LOAN_ROUTER_BNB",
    envRpcKey: "MAINNET_RPC_BNB",
    defaultRpc: "https://bsc-rpc.publicnode.com",
    aavePool: "0x6807dc923806fE8Fd134338EABCA509979a7e0cB",
    balancerVault: "0x13f4EA83D0bd40E75C8222255bc855a974568Dd4",
    approvedRouters: [
      "0x13f4EA83D0bd40E75C8222255bc855a974568Dd4", // PancakeSwap SmartRouter
    ],
    explorerBase: "https://bscscan.com",
  },
  {
    networkKey: "zksync",
    chain: "zkSync Era",
    chainId: 324,
    envRouterKey: "FLASH_LOAN_ROUTER_ZKSYNC",
    envRpcKey: "MAINNET_RPC_ZKSYNC",
    defaultRpc: "https://mainnet.era.zksync.io",
    aavePool: "0x78e30497a3c7527d953c6B1E3541b021A98Ac43c",
    balancerVault: "0x621425a1Ef6abE91058E9712575dcc4258F8d091",
    approvedRouters: [
      "0x2da10A1e27bF85cEdD8FFb1AbBe97e53391C0295", // SyncSwap Router
    ],
    explorerBase: "https://explorer.zksync.io",
  },
  {
    networkKey: "linea",
    chain: "Linea",
    chainId: 59144,
    envRouterKey: "FLASH_LOAN_ROUTER_LINEA",
    envRpcKey: "MAINNET_RPC_LINEA",
    defaultRpc: "https://linea-rpc.publicnode.com",
    aavePool: "0x2f9bB73a8e98793e26Cb2F6C4ad037BDf1C6B269",
    balancerVault: "0x610D2f07b7EdC67565160F587F37636194C34E74",
    approvedRouters: [
      "0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a", // Lynex Router
    ],
    explorerBase: "https://lineascan.build",
  },
] as const;

let cachedBundle: CompilationBundle | null = null;

function collectSolidityFiles(dir: string, rootDir: string, out: Record<string, { content: string }>) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "solana") continue;
      collectSolidityFiles(fullPath, rootDir, out);
    } else if (entry.isFile() && entry.name.endsWith(".sol")) {
      const relKey = path.relative(rootDir, fullPath).replace(/\\/g, "/");
      out[relKey] = { content: fs.readFileSync(fullPath, "utf8") };
    }
  }
}

export function compileAllContracts(forceRecompile = false): CompilationBundle {
  if (cachedBundle && !forceRecompile) {
    return cachedBundle;
  }

  const contractsDir = path.join(process.cwd(), "contracts");
  const sources: Record<string, { content: string }> = {};
  collectSolidityFiles(contractsDir, contractsDir, sources);

  const solanaRustPath = path.join(
    contractsDir,
    "solana",
    "programs",
    "quantum_flash_arbitrage",
    "src",
    "lib.rs"
  );
  const solanaAnchorPath = path.join(contractsDir, "solana", "Anchor.toml");

  const input = {
    language: "Solidity",
    sources,
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"],
        },
      },
    },
  };

  const outputRaw = solc.compile(JSON.stringify(input));
  const output = JSON.parse(outputRaw);

  const errors: string[] = [];
  const warnings: string[] = [];

  if (Array.isArray(output.errors)) {
    for (const err of output.errors) {
      const msg = err.formattedMessage || err.message || String(err);
      if (err.severity === "error") {
        errors.push(msg);
      } else {
        warnings.push(msg);
      }
    }
  }

  const artifacts: Record<string, CompiledContractArtifact> = {};
  if (output.contracts && typeof output.contracts === "object") {
    for (const [sourcePath, contractMap] of Object.entries(output.contracts as Record<string, any>)) {
      for (const [contractName, compiled] of Object.entries(contractMap as Record<string, any>)) {
        const bytecodeHex = compiled?.evm?.bytecode?.object ? `0x${compiled.evm.bytecode.object}` : "0x";
        const deployedHex = compiled?.evm?.deployedBytecode?.object
          ? `0x${compiled.evm.deployedBytecode.object}`
          : "0x";
        if (bytecodeHex === "0x") continue; // Skip pure interfaces/libraries without deployable bytecode

        const abi = Array.isArray(compiled.abi) ? compiled.abi : [];
        const ctor = abi.find((item: any) => item.type === "constructor");
        artifacts[contractName] = {
          contractName,
          sourcePath,
          abi,
          bytecode: bytecodeHex,
          deployedBytecode: deployedHex,
          bytecodeSizeBytes: Math.floor((bytecodeHex.length - 2) / 2),
          constructorInputs: ctor?.inputs || [],
          bytecodeSha256: ethers.sha256(bytecodeHex),
        };
      }
    }
  }

  const bundle: CompilationBundle = {
    success: errors.length === 0 && Boolean(artifacts.MultiProviderFlashLoanRouter),
    solcVersion: typeof solc.version === "function" ? solc.version() : "0.8.x",
    compiledAt: new Date().toISOString(),
    warnings,
    errors,
    artifacts,
    solanaProgram: {
      programName: "quantum_flash_arbitrage",
      programId:
        process.env.FLASH_LOAN_ROUTER_SOLANA ||
        "QFLsh11111111111111111111111111111111111111",
      anchorManifestPath: "contracts/solana/Anchor.toml",
      rustSourcePath: "contracts/solana/programs/quantum_flash_arbitrage/src/lib.rs",
      instructions: [
        "initialize_config",
        "set_paused",
        "set_approved_dex_program",
        "begin_flash_batch",
        "execute_approved_swap_leg",
        "settle_flash_batch",
      ],
      verifiedSourcePresent: fs.existsSync(solanaRustPath) && fs.existsSync(solanaAnchorPath),
    },
  };

  if (bundle.success) {
    cachedBundle = bundle;
  }
  return bundle;
}

function getRegistryFilePath(): string {
  const stateDir = process.env.STATE_DATA_DIR || process.cwd();
  return path.join(stateDir, ".deployed_contracts.json");
}

export function loadDeployedContractsRegistry(): Record<string, ChainDeploymentRecord> {
  const result: Record<string, ChainDeploymentRecord> = {};
  const filePath = getRegistryFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (parsed && typeof parsed === "object") {
        Object.assign(result, parsed);
      }
    }
  } catch {
    // ignore corrupt cache
  }

  // Merge runtime environment overrides (always take precedence when explicitly provided)
  for (const cfg of EVM_CHAIN_DEPLOY_CONFIGS) {
    const envRouter = (process.env[cfg.envRouterKey] || "").trim();
    if (ethers.isAddress(envRouter)) {
      result[cfg.chain] = {
        ...(result[cfg.chain] || {
          chain: cfg.chain,
          chainId: cfg.chainId,
          networkKey: cfg.networkKey,
          deployedAt: new Date().toISOString(),
        }),
        chain: cfg.chain,
        chainId: cfg.chainId,
        networkKey: cfg.networkKey,
        routerAddress: ethers.getAddress(envRouter),
      };
    }
  }

  const solanaProgramId = (process.env.FLASH_LOAN_ROUTER_SOLANA || "").trim();
  if (solanaProgramId && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(solanaProgramId)) {
    result["Solana"] = {
      ...(result["Solana"] || {
        chain: "Solana",
        chainId: 101,
        networkKey: "solana",
        deployedAt: new Date().toISOString(),
      }),
      chain: "Solana",
      chainId: 101,
      networkKey: "solana",
      routerAddress: solanaProgramId,
    };
  }

  return result;
}

export function saveDeployedContractRecord(record: ChainDeploymentRecord): Record<string, ChainDeploymentRecord> {
  const existing = loadDeployedContractsRegistry();
  existing[record.chain] = record;
  const filePath = getRegistryFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), "utf8");
  } catch (err) {
    console.warn("[ContractRegistry] Failed saving deployed contract record:", err);
  }
  return existing;
}

export function getResolvedRouterAddress(chain: string): string {
  const registry = loadDeployedContractsRegistry();
  return registry[chain]?.routerAddress || "";
}
