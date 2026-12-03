# Google Cloud Deployment Guide: Ayorinde18 Flash Loan Trading Platform

This repository is fully configured, audited, and production-ready for deployment across **Google Cloud Platform (Google Cloud Run, Google Cloud Build, Compute Engine VPS, and App Engine)** with built-in **Firebase Firestore** backend integration.

---

## 1. Quick Deploy: Google Cloud Run (Serverless Container with 24/7 Background Trading)

Google Cloud Run provides auto-scaling, containerized execution with zero downtime, built-in HTTPS SSL certificates, and WebSocket support on `/ws/live-feed`.

### Prerequisites:
- Google Cloud CLI (`gcloud`) installed
- Authenticated with your GCP account: `gcloud auth login`
- Target project set: `gcloud config set project argon-respect-rq6d2` (or your GCP Project ID)

### Option A: All-In-One Automated Deployment Script (Recommended)
```bash
chmod +x deploy-gcp.sh
./deploy-gcp.sh
```

*This automated script:*
1. Enables required GCP APIs (`run.googleapis.com`, `cloudbuild.googleapis.com`, `artifactregistry.googleapis.com`, `firestore.googleapis.com`).
2. Builds the multi-stage Docker container directly from source on Google Cloud.
3. Deploys to Google Cloud Run in `europe-west2` (London) with **2 vCPUs**, **2Gi RAM**, and `--no-cpu-throttling` (guaranteeing continuous 24/7 background trade execution even with zero active web visitors).
4. Configures minimum 1 instance (`--min-instances 1`) to eliminate cold starts.
5. Injects all required hard invariant thresholds ($30,000/chain unit trade = $300,000 fleet, 1.50% net profit target, 15% gas replenishment, 85% vault sweep) and enables `--session-affinity` for `/ws/live-feed`.
6. Tests the live health endpoints and returns your live Cloud Run URL.

### Option B: Deploy Declaratively with `service.yaml`
```bash
# Build and deploy using the Knative service definition
gcloud run services replace service.yaml --region europe-west2
```

### Option C: Direct `gcloud run` Command
```bash
gcloud run deploy quantum-flashloan-platform \
  --source . \
  --project argon-respect-rq6d2 \
  --region europe-west2 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --memory 2Gi \
  --cpu 2 \
  --min-instances 1 \
  --max-instances 10 \
  --concurrency 1000 \
  --timeout 300 \
  --session-affinity \
  --no-cpu-throttling \
  --set-env-vars NODE_ENV=production,PORT=8080,STATE_DATA_DIR=/app/data,GCP_PROJECT_ID=argon-respect-rq6d2,GCP_REGION=europe-west2,HARD_INVARIANT_MIN_BORROW_USD=30000,HARD_INVARIANT_MIN_NET_PROFIT_BPS=150,HOT_GAS_RESERVE_REPLENISH_PCT=15,PROTECTED_PROFIT_VAULT_SWEEP_PCT=85,MAX_GAS_SPIKE_THRESHOLD_GWEI=45,DAILY_LOSS_LIMIT_USD=1000,MAX_CONSECUTIVE_REVERTS=3
```

---

## 2. Deploy via Google Cloud Build (CI/CD Pipeline)

To submit an automated build to Google Cloud Build using `cloudbuild.yaml`:
```bash
# Submit build to Cloud Build
gcloud builds submit --config=cloudbuild.yaml
```

---

## 3. Dedicated Google Cloud Compute Engine VPS (24/7 Ubuntu VM)

If deploying to a dedicated Compute Engine VM instance in `europe-west2` (London):

### Step 1: Provision the VM
```bash
chmod +x gcp-vps-provision.sh
./gcp-vps-provision.sh
```

### Step 2: SSH into the VM and Run Automated Setup
```bash
gcloud compute ssh quantum-arbitrage-vps --zone=europe-west2-a
sudo bash setup-gcp-vps.sh
```

*This installs Node.js 22 LTS, Nginx reverse proxy with WebSocket support on `/ws/live-feed`, Certbot SSL, systemd auto-restart service, and UFW firewall.*

---

## 4. Alternative: Google App Engine (Node.js 22)

Using the included `app.yaml`:
```bash
npm run build
gcloud app deploy app.yaml
```

---

## 5. Production Secrets & 30-Venue API Configuration (Google Cloud Secret Manager)

Store sensitive keys in **Google Cloud Secret Manager** rather than plaintext `.env` files in container images:
```bash
# Example secret provisioning for Cloud Run
echo -n "YOUR_STRONG_HMAC_SECRET" | gcloud secrets create admin-access-secret --data-file=- --project=argon-respect-rq6d2
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=- --project=argon-respect-rq6d2
echo -n "YOUR_WEBHOOK_SECRET" | gcloud secrets create gcp-webhook-secret --data-file=- --project=argon-respect-rq6d2
```
When `./deploy-gcp.sh` runs, it automatically attaches any provisioned secrets alongside the 30-venue DEX/CEX routing defaults (`MAX_ACTIVE_EXCHANGES=30`, `ZK_SOLVENCY_VERIFICATION_ENABLED=true`, `QUOTE_TTL_MS=2500`, `MAX_ADAPTIVE_SLIPPAGE_BPS=15`). Restrict cross-origin access in production via `ALLOWED_CORS_ORIGINS=https://your-service-url.run.app`.

---

## 6. Local Docker Container Testing

To test the container locally before deploying:
```bash
# Build and run with Docker Compose
docker compose up --build

# Or build directly with Docker
docker build -t quantum-flashloan-platform .
docker run -p 8080:8080 -e PORT=8080 quantum-flashloan-platform
```
Open `http://localhost:8080` in your browser (or `http://localhost:3000` with Docker Compose).

---

## 7. Deployment Files Manifest

| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage Docker container build (Node.js 22 Alpine, dumb-init, non-root user, `contracts/`, port 8080 healthcheck). |
| `service.yaml` | Knative declarative Google Cloud Run service spec with 2 vCPUs, 2Gi RAM, `--no-cpu-throttling`, and probes. |
| `cloudbuild.yaml` | Google Cloud Build CI/CD pipeline definition for automated builds and deployment. |
| `deploy-gcp.sh` | Shell script for 1-command deployment to Google Cloud Run with Secret Manager binding. |
| `app.yaml` | Google App Engine Node.js 22 configuration (`entrypoint: node server.ts`). |
| `.dockerignore` & `.gcloudignore` | Excludes `node_modules`, `.runtime/`, `.env`, and local state while retaining `contracts/`. |
| `docker-compose.yml` | Local containerized testing, volume persistence, and health checks. |
| `firestore.rules` | Hardened Firebase Firestore security rules for persistent user accounts and trades. |
| `firebase-applet-config.json` | Project configuration for Firestore DB `ai-studio-quantumflashloan-a7307411-7986-4434-bf58-cf0ce649f4d9`. |

---

## 8. Live Health & Telemetry Verification Endpoints

Once deployed to Google Cloud, verify that the service is operational:

- **System Health**: `GET https://YOUR-CLOUD-RUN-URL/api/health`
- **24/7 Autonomous Trader**: `GET https://YOUR-CLOUD-RUN-URL/api/cloud-trader/status`
- **Mainnet Readiness & Container Runtime**: `GET https://YOUR-CLOUD-RUN-URL/api/mainnet/deployment-readiness`
- **Profitability & Quote TTL Guardrails**: `GET https://YOUR-CLOUD-RUN-URL/api/mainnet/profit-guard`
- **ZK-SNARK Solvency Proofs & Verifier**: `GET https://YOUR-CLOUD-RUN-URL/api/zk/proofs` & `GET https://YOUR-CLOUD-RUN-URL/api/zk/solidity-verifier`
- **Native WebSockets**: `wss://YOUR-CLOUD-RUN-URL/ws/live-feed`
- **ZK-Enclave Attestation**: `GET https://YOUR-CLOUD-RUN-URL/api/mainnet/zk-enclave-attestation`
