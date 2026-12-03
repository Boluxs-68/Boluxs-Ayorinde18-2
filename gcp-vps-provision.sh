#!/usr/bin/env bash
# ==============================================================================
# Google Cloud Compute Engine VPS Creation Script
# Provisions an e2-medium / e2-standard VM on Google Cloud with Ubuntu 22.04 LTS
# ==============================================================================

set -e

PROJECT_ID=$(gcloud config get-value project 2>/dev/null || echo "")
ZONE="${GCP_ZONE:-europe-west2-a}"
INSTANCE_NAME="quantum-arbitrage-vps"
MACHINE_TYPE="e2-medium" # 2 vCPU, 4GB RAM (optimal for multi-chain 24/7 scanning)

echo "=========================================================="
echo " Google Cloud Compute Engine VPS Provisioning"
echo " Instance: ${INSTANCE_NAME}"
echo " Machine Type: ${MACHINE_TYPE}"
echo " Zone: ${ZONE}"
echo "=========================================================="

if [ -z "$PROJECT_ID" ]; then
  echo "Error: No GCP project active. Run: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

# 1. Enable required APIs
echo "[1/4] Enabling Compute Engine API..."
gcloud services enable compute.googleapis.com

# 2. Configure firewall rules for HTTP/HTTPS/SSH
echo "[2/4] Configuring GCP Firewall Rules for Web Traffic..."
gcloud compute firewall-rules create allow-http-https \
  --direction=INGRESS \
  --priority=1000 \
  --network=default \
  --action=ALLOW \
  --rules=tcp:80,tcp:443,tcp:3000 \
  --source-ranges=0.0.0.0/0 \
  --target-tags=http-server,https-server \
  || echo "Firewall rule already exists."

# 3. Create the Compute Engine VM
echo "[3/4] Creating Compute Engine Instance: ${INSTANCE_NAME}..."
gcloud compute instances create "$INSTANCE_NAME" \
  --project="$PROJECT_ID" \
  --zone="$ZONE" \
  --machine-type="$MACHINE_TYPE" \
  --network-interface=network-tier=PREMIUM,subnet=default \
  --maintenance-policy=MIGRATE \
  --provisioning-model=STANDARD \
  --tags=http-server,https-server \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=30GB \
  --boot-disk-type=pd-balanced \
  --boot-disk-device-name="${INSTANCE_NAME}-disk"

# 4. Fetch the external IP
echo "[4/4] Fetching External IP..."
EXTERNAL_IP=$(gcloud compute instances describe "$INSTANCE_NAME" --zone="$ZONE" --format='get(networkInterfaces[0].accessConfigs[0].natIP)')

echo "=========================================================="
echo " Google Cloud VPS Provisioned Successfully!"
echo " Public IP Address: ${EXTERNAL_IP}"
echo ""
echo " Connect to your new VPS via SSH:"
echo "   gcloud compute ssh ${INSTANCE_NAME} --zone=${ZONE}"
echo ""
echo " Run the 1-click 24/7 setup script on the VPS:"
echo "   sudo bash setup-gcp-vps.sh"
echo "=========================================================="
