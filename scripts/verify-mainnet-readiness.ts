import dotenv from "dotenv";
import { evaluateMainnetReadiness } from "../src/server/mainnetVerifier.ts";
import { zkSnarkVerifier } from "../src/server/zkSnarkVerifier.ts";

import { CANONICAL_EXCHANGES } from "../src/lib/mainnetCatalog.ts";

dotenv.config({ quiet: true });

async function main() {
  const zkInfo = zkSnarkVerifier.getVerifierKeyInfo();
  const audit = await evaluateMainnetReadiness(
    {
      executionMode: process.env.EXECUTION_MODE || "MAINNET_GUARDED",
      adminSecretConfigured: Boolean((process.env.ADMIN_ACCESS_SECRET || "").trim()),
      corsRestricted: Boolean((process.env.ALLOWED_CORS_ORIGINS || "").trim()),
      stateDataDirWritable: true,
      zkVerifierReady: zkInfo.nPublic === 6 && Boolean(zkInfo.vkHash),
      zkVkHash: zkInfo.vkHash || "",
      connectedExchanges: CANONICAL_EXCHANGES,
      circuitBreakerActive: false,
    },
    true
  );

  console.log("\n=== MAINNET DEPLOYMENT READINESS AUDIT ===");
  console.log(`Verdict:        ${audit.readinessVerdict}`);
  console.log(`Readiness:      ${audit.readinessScore}% (${audit.passedChecksCount} PASS, ${audit.warningChecksCount} WARN, ${audit.failedChecksCount} FAIL)`);
  console.log(`Chains Online:  ${audit.chainsOnlineCount}/10 (${audit.dedicatedRpcChainsCount} dedicated RPCs)`);
  console.log(`WSS Sockets:    ${audit.wssOnlineCount}/10 live wss:// streams verified`);
  console.log(`Pool Bytecode:  ${audit.protocolBytecodeVerifiedCount}/10 verified via eth_getCode`);
  console.log(`Custom Routers: ${audit.customRoutersVerifiedCount}/10 deployed & verified via eth_getCode`);
  console.log(`KMS / Signer:   ${audit.kmsConfigured ? "CONFIGURED" : "MISSING (browser EIP-1193 only)"}`);
  console.log(`Flashbots Auth: ${audit.flashbotsAuthConfigured ? "CONFIGURED" : "UNSET"}`);

  console.log("\n--- Per-Chain Live Probes ---");
  for (const c of audit.chains) {
    console.log(
      `  ${c.chain.padEnd(18)} | Block: ${String(c.blockHeight).padEnd(10)} | Tier: ${c.rpcProviderTier.padEnd(15)} | PoolCode: ${c.protocolBytecodeVerified ? "OK" : "FAIL"} | WSS: ${c.wssReachable ? `${c.wssLatencyMs}ms` : "FAIL"} | Router: ${c.customRouterBytecodeVerified ? "DEPLOYED" : "UNSET"} | ${c.rpcLatencyMs}ms`
    );
  }

  if (audit.blockers.length > 0) {
    console.log("\n--- BLOCKERS ---");
    for (const b of audit.blockers) console.log(`  [X] ${b}`);
  }
  if (audit.actionableNextSteps.length > 0) {
    console.log("\n--- ACTIONABLE NEXT STEPS ---");
    for (const s of audit.actionableNextSteps) console.log(`  -> ${s}`);
  }

  process.exit(audit.isLiveBroadcastEligible ? 0 : 1);
}

main().catch((err) => {
  console.error("Preflight audit crashed:", err);
  process.exit(1);
});
