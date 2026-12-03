# ==============================================================================
# Production Multi-Stage Dockerfile for Google Cloud Run (Containerized Deployment)
# Explicitly configures PORT=3000 and 0.0.0.0 binding for fast startup probes
# ==============================================================================

# Stage 1: Build the Vite frontend and bundle the Express server with esbuild
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies (works cleanly without package-lock.json)
COPY package.json ./
RUN npm install --no-audit --no-fund

# Copy application source code & ZK Solidity verifier contracts
COPY . .

# Run production build (Vite bundle -> dist/ + esbuild server.ts -> dist/server.cjs)
RUN npm run build

# ==============================================================================
# Stage 2: Minimal & Hardened Production Runner
# ==============================================================================
FROM node:22-alpine AS runner

WORKDIR /app

LABEL maintainer="Ayorinde18 Flash Loan Trading Platform"
LABEL description="24/7 Simultaneous Multi-Chain Flash Loan Arbitrage on Google Cloud"

# Explicitly bind container and Cloud Run health probes to port 3000
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV STATE_DATA_DIR=/app/data
ENV EXECUTION_MODE=MAINNET_GUARDED
ENV GCP_PROJECT_ID=argon-respect-rq6d2
ENV GCP_REGION=europe-west2
ENV HARD_INVARIANT_MIN_BORROW_USD=30000
ENV HARD_INVARIANT_MIN_NET_PROFIT_BPS=150
ENV HOT_GAS_RESERVE_REPLENISH_PCT=15
ENV PROTECTED_PROFIT_VAULT_SWEEP_PCT=85
ENV MAX_GAS_SPIKE_THRESHOLD_GWEI=45
ENV DAILY_LOSS_LIMIT_USD=1000
ENV MAX_CONSECUTIVE_REVERTS=3
ENV MAX_ACTIVE_EXCHANGES=30
ENV EXCHANGE_POLL_TIMEOUT_MS=4500
ENV ZK_SOLVENCY_VERIFICATION_ENABLED=true
ENV QUOTE_TTL_MS=2500
ENV MAX_ADAPTIVE_SLIPPAGE_BPS=15
ENV NODE_OPTIONS="--max-old-space-size=1536"

# Install dumb-init for graceful Unix signal handling (SIGTERM/SIGINT) in Cloud Run
RUN apk add --no-cache dumb-init wget

# Copy package manifests and install only production runtime dependencies
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# Copy built distribution bundle, contracts, and Node 22 entrypoint from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/contracts ./contracts
COPY --from=builder /app/server.ts ./server.ts

# Copy firebase config & runtime metadata needed by server
COPY --from=builder /app/firebase-applet-config.json ./firebase-applet-config.json
COPY --from=builder /app/metadata.json ./metadata.json

# Create writable data directory and enforce non-root ownership
RUN mkdir -p /app/data && chown -R node:node /app

# Fast HTTP GET health probe verifying /api/health on PORT=3000 within Cloud Run startup timeouts
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-3000}/api/health" > /dev/null 2>&1 || exit 1

# Switch to standard non-root node user for container security hardening
USER node

# Expose port 3000 for Cloud Run ingress & health checks
EXPOSE 3000

# Initialize with dumb-init to ensure Cloud Run zero-downtime rolling deploys
ENTRYPOINT ["/usr/bin/dumb-init", "--"]

# Start server.ts (immediately binds 0.0.0.0:3000 via compiled dist/server.cjs before async warmup)
CMD ["node", "server.ts"]
