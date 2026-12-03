import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distServerPath = path.join(__dirname, "dist", "server.cjs");

async function bootstrap() {
  const isRunningUnderTsx = process.execArgv.some((arg) => arg.includes("tsx"));
  const isProd = process.env.NODE_ENV === "production";

  // When started in Cloud Run / production via `node server.ts` (`npm start`),
  // execute the pre-built CommonJS server bundle (`dist/server.cjs`) directly on Node 22.
  if ((isProd || !isRunningUnderTsx) && fs.existsSync(distServerPath)) {
    const require = createRequire(import.meta.url);
    require(distServerPath);
    return;
  }

  // If started with plain `node server.ts` before `dist/server.cjs` was built,
  // register tsx/esm dynamically if available so TypeScript extensionless imports resolve.
  if (!isRunningUnderTsx) {
    try {
      await import("tsx/esm");
    } catch {
      // Proceed to direct import if running with a loader or TypeScript-compatible runtime
    }
  }

  // In local development (`npm run dev` with `tsx server.ts`), load TypeScript app directly.
  await import("./src/server/app.ts");
}

bootstrap().catch((err) => {
  console.error("[Server Bootstrap Error]", err);
  process.exit(1);
});
