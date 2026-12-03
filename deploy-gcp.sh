#!/usr/bin/env bash
set -e

# ==============================================================================
# Google Cloud Platform Automated Deployment Script
# Ayorinde18 Flash Loan Trading Platform - 24/7 Multi-Chain Arbitrage
# ==============================================================================

BOLD='\033[1m'
CYAN='\033[0;36m'
GREEN='\033[0;32m'
AMBER='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${CYAN}${BOLD}"
echo "========================================================================"
echo "      AYORINDE18 FLASH LOAN TRADING PLATFORM - GOOGLE CLOUD DEPLOY      "
echo "        24/7 Multi-Chain Simultaneous Flash Loan Arbitrage Engine       "
echo "========================================================================"
echo -e "${NC}"

# Check gcloud CLI installation
if ! command -v gcloud &> /dev/null; then
  echo -e "${RED}[ERROR] Google Cloud SDK (gcloud) is not installed.${NC}"
  echo "Please install it from: https://cloud.google.com/sdk/docs/install"
  exit 1
fi

# Detect or prompt for Google Cloud Project ID
PROJECT_ID=$(gcloud config get-value project 2>/dev/null || echo "")
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "(unset)" ]; then
  PROJECT_ID="argon-respect-rq6d2"
  echo -e "${AMBER}[NOTICE] No active project set. Using default: ${PROJECT_ID}${NC}"
fi

REGION="${CLOUD_RUN_REGION:-europe-west2}"
SERVICE_NAME="${CLOUD_RUN_SERVICE:-quantum-flashloan-platform}"

echo -e "${BOLD}Target Configuration:${NC}"
echo "  • Project ID:    ${PROJECT_ID}"
echo "  • GCP Region:    ${REGION} (London)"
echo "  • Service Name:  ${SERVICE_NAME}"
echo "  • Cloud Memory:  2Gi"
echo "  • CPU Allocation: 2 vCPUs (Dedicated, No Throttling)"
echo "  • Min Instances: 1 (Guarantees 24/7 Non-Stop Background Trading)"
echo "  • Max Instances: 10"
echo "  • Unit Trade:    Min $30,000/chain ($300,000 fleet across 10 chains)"
echo "  • Net Profit:    Min 1.50% target ($450+ per unit trade)"
echo ""

# Enable required Google Cloud APIs
echo -e "${CYAN}[1/3] Enabling Google Cloud Services...${NC}"
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  containerregistry.googleapis.com \
  artifactregistry.googleapis.com \
  firestore.googleapis.com \
  secretmanager.googleapis.com \
  --project="$PROJECT_ID" --quiet

SECRET_FLAGS=()
for SECRET_PAIR in "ADMIN_ACCESS_SECRET=admin-access-secret" "GEMINI_API_KEY=gemini-api-key" "GCP_WEBHOOK_SECRET=gcp-webhook-secret"; do
  ENV_KEY="${SECRET_PAIR%%=*}"
  SECRET_NAME="${SECRET_PAIR#*=}"
  if gcloud secrets describe "$SECRET_NAME" --project="$PROJECT_ID" &>/dev/null; then
    SECRET_FLAGS+=("--set-secrets=${ENV_KEY}=${SECRET_NAME}:latest")
  fi
done

# Build and deploy directly to Cloud Run
echo -e "${CYAN}[2/3] Building container and deploying to Google Cloud Run...${NC}"
gcloud run deploy "$SERVICE_NAME" \
  --source . \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --port 3000 \
  --memory 2Gi \
  --cpu 2 \
  --min-instances 1 \
  --max-instances 10 \
  --concurrency 1000 \
  --timeout 300 \
  --session-affinity \
  --no-cpu-throttling \
  "${SECRET_FLAGS[@]}" \
  --set-env-vars \
NODE_ENV=production,\
PORT=3000,\
STATE_DATA_DIR="/app/data",\
EXECUTION_MODE="MAINNET_GUARDED",\
GCP_PROJECT_ID="${PROJECT_ID}",\
GCP_REGION="${REGION}",\
GCP_DAILY_BUDGET_USD="500",\
GCP_BUDGET_ALERT_THRESHOLD_PCT="80",\
WS_HEARTBEAT_INTERVAL_MS="15000",\
ENABLE_LIVE_UPSTREAM_FEEDS="true",\
MAX_PRIORITY_FEE_GWEI="4.5",\
MIN_BUILDER_QUORUM="2",\
BUNDLE_SIMULATION_STRICT="true",\
MEV_PROTECTION_ENABLED="true",\
CLOUD_VM_REGION="europe-west2-london",\
HARD_INVARIANT_MIN_BORROW_USD="30000",\
HARD_INVARIANT_MIN_NET_PROFIT_BPS="150",\
HOT_GAS_RESERVE_REPLENISH_PCT="15",\
PROTECTED_PROFIT_VAULT_SWEEP_PCT="85",\
MAX_GAS_SPIKE_THRESHOLD_GWEI="45",\
MIN_PROFIT_SPREAD_BPS="25",\
MAX_SLIPPAGE_TOLERANCE_BPS="15",\
QUANTUM_ANNEALING_STEPS="256",\
DAILY_LOSS_LIMIT_USD="1000",\
MAX_CONSECUTIVE_REVERTS="3",\
MAX_ACTIVE_EXCHANGES="30",\
EXCHANGE_POLL_TIMEOUT_MS="4500",\
ZK_SOLVENCY_VERIFICATION_ENABLED="true",\
QUOTE_TTL_MS="2500",\
MAX_ADAPTIVE_SLIPPAGE_BPS="15"

# Fetch deployed service URL
echo -e "${CYAN}[3/3] Verifying deployment health...${NC}"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --format='value(status.url)' 2>/dev/null || echo "")

if [ -n "$SERVICE_URL" ]; then
  echo -e "${GREEN}${BOLD}"
  echo "========================================================================"
  echo "           DEPLOYMENT SUCCESSFUL ON GOOGLE CLOUD RUN!                   "
  echo "========================================================================"
  echo -e "${NC}"
  echo -e "🚀 Live URL: ${BOLD}${SERVICE_URL}${NC}"
  echo -e "🩺 Health Check: ${SERVICE_URL}/api/health"
  echo -e "⚡ Auto-Trader Status: ${SERVICE_URL}/api/cloud-trader/status"
  echo -e "🛡️ Security Readiness: ${SERVICE_URL}/api/mainnet/deployment-readiness"
  echo -e "🔐 ZK Solvency Proofs: ${SERVICE_URL}/api/zk/proofs"
  if command -v curl &> /dev/null; then
    echo -e "${CYAN}Probing live Cloud Run /api/health endpoint...${NC}"
    curl -fsS "${SERVICE_URL}/api/health" || true
    echo ""
  fi
  echo ""
  echo -e "${AMBER}To view live streaming logs, run:${NC}"
  echo "  gcloud beta run services logs tail ${SERVICE_NAME} --project ${PROJECT_ID} --region ${REGION}"
  echo ""
else
  echo -e "${AMBER}Deployment command executed. Verify your Cloud Run service in the Google Cloud Console:${NC}"
  echo "https://console.cloud.google.com/run?project=${PROJECT_ID}"
fi
