import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const rulesPath = path.join(rootDir, "firestore.rules");
const blueprintPath = path.join(rootDir, "firebase-blueprint.json");

const rulesText = fs.readFileSync(rulesPath, "utf8");
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, "utf8"));

console.log("[Firestore Security Spec & Rules Test Suite] Running verification...");

// 1. Structural & Blueprint Synchronization Checks
const blueprintPaths = Object.keys(blueprint.firestore || {}).map((p) => p.split("/")[1]);
for (const col of blueprintPaths) {
  assert(
    rulesText.includes(`match /${col}/{`),
    `Missing Firestore rules match block for blueprint collection: ${col}`
  );
}
console.log(`PASS [Blueprint Sync]: All ${blueprintPaths.length} blueprint collections have explicit match blocks.`);

// 2. Dirty Dozen Static Rule Guarantees
const tests: Array<{ name: string; check: () => void }> = [
  {
    name: "1. Catch-all default deny present",
    check: () => {
      assert(/match \/\{document=\*\*\}[\s\S]*?allow read, write: if false;/.test(rulesText));
    },
  },
  {
    name: "2. No blanket 'if true' read or write rules remain",
    check: () => {
      assert(!/allow\s+(read|get|list|write|create|update|delete)[^;]*:\s*if\s+true\s*;/.test(rulesText));
    },
  },
  {
    name: "3. Custom auth token claim (request.auth.token.admin) eliminated",
    check: () => {
      assert(!rulesText.includes("request.auth.token.admin"));
      assert(!rulesText.includes("request.auth.token.role"));
    },
  },
  {
    name: "4. Regex ID poisoning guard enforced",
    check: () => {
      assert(rulesText.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
    },
  },
  {
    name: "5. Email verification required alongside token email checks",
    check: () => {
      const emailChecks = rulesText.match(/request\.auth\.token\.email\s*==/g) || [];
      const verifiedChecks = rulesText.match(/request\.auth\.token\.email_verified\s*==\s*true/g) || [];
      assert(emailChecks.length > 0 && verifiedChecks.length >= emailChecks.length);
    },
  },
  {
    name: "6. Immutable ledgers forbid updates and deletes (trades, gasTransactions, drainAttacks, circuitBreakerAudit)",
    check: () => {
      for (const col of ["trades", "gasTransactions", "drainAttacks", "circuitBreakerAudit"]) {
        const blockMatch = rulesText.match(new RegExp(`match /${col}/\\{[^}]+\\}[\\s\\S]*?allow update, delete: if false;`));
        assert(blockMatch, `${col} must enforce 'allow update, delete: if false;'`);
      }
    },
  },
  {
    name: "7. Shadow field protection (keys().hasOnly) enforced across entity validators",
    check: () => {
      const hasOnlyCount = (rulesText.match(/incoming\(\)\.keys\(\)\.hasOnly\(/g) || []).length;
      assert(hasOnlyCount >= 16, `Expected >= 16 entity keys().hasOnly() guards, found ${hasOnlyCount}`);
    },
  },
  {
    name: "8. Action-based diff().affectedKeys().hasOnly() guards all user-updatable collections",
    check: () => {
      const diffGuards = (rulesText.match(/incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/g) || []).length;
      assert(diffGuards >= 10, `Expected >= 10 affectedKeys().hasOnly() guards, found ${diffGuards}`);
    },
  },
  {
    name: "9. Withdrawal terminal state lock and positive amountUSDC enforced",
    check: () => {
      assert(rulesText.includes('existing().status != "CONFIRMED"'));
      assert(rulesText.includes("incoming().amountUSDC is number && incoming().amountUSDC > 0"));
      assert(rulesText.includes('incoming().asset in ["USDT", "USDC", "BTC", "BNB"]'));
    },
  },
  {
    name: "10. Minimum $30,000 unit trade size enforced on-database in isValidTrade",
    check: () => {
      assert(rulesText.includes("incoming().flashLoanAmount is number && incoming().flashLoanAmount >= 30000"));
    },
  },
  {
    name: "11. External wallet secrets blocked from Firestore schema",
    check: () => {
      assert(!rulesText.includes('"mnemonicPhrase"'));
      assert(!rulesText.includes('"privateKeyPreview"'));
    },
  },
  {
    name: "12. Zero get()/exists() inside allow list rules (Cost-Optimization Clause)",
    check: () => {
      const listLines = rulesText.match(/allow list:[^;]+;/g) || [];
      assert(listLines.length >= 16);
      for (const line of listLines) {
        assert(!line.includes("isAdmin()"), `allow list rule must not invoke DB-reading isAdmin(): ${line}`);
        assert(!line.includes("get(") && !line.includes("exists("), `allow list rule must not invoke get/exists: ${line}`);
      }
    },
  },
];

for (const t of tests) {
  t.check();
  console.log(`PASS [${t.name}]`);
}

console.log(`\nALL ${tests.length + 1} FIRESTORE SECURITY & DIRTY DOZEN VERIFICATIONS PASSED.`);
