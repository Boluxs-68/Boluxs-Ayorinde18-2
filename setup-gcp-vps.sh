#!/usr/bin/env bash
# ==============================================================================
# All-In-One Google Cloud VPS (Compute Engine VM) Automated Setup Script
# Quantum-Enhanced Multi-Chain Flash Loan Arbitrage Trading Engine
# Target OS: Ubuntu 22.04 LTS / 24.04 LTS or Debian 12 on Google Cloud Compute Engine
# ==============================================================================

set -e

# Terminal Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}================================================================${NC}"
echo -e "${GREEN}  GOOGLE CLOUD VPS AUTOMATED PROVISIONING & 24/7 SETUP${NC}"
echo -e "${GREEN}  Quantum Flash Loan Arbitrage Platform v4.2${NC}"
echo -e "${CYAN}================================================================${NC}"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}Please run as root or with sudo: sudo bash setup-gcp-vps.sh${NC}"
  exit 1
fi

APP_DIR="/var/www/quantum-flashloan"
APP_USER="flashloan"
NODE_VERSION="22"

echo -e "\n${YELLOW}[1/8] Updating system packages...${NC}"
apt-get update -y && apt-get upgrade -y
apt-get install -y curl wget git build-essential ufw nginx certbot python3-certbot-nginx dumb-init htop jq

echo -e "\n${YELLOW}[2/8] Installing Node.js ${NODE_VERSION} LTS and PM2 / npm...${NC}"
curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
apt-get install -y nodejs
npm install -g npm@latest pm2 tsx

echo -e "${GREEN}Node version: $(node -v)${NC}"
echo -e "${GREEN}NPM version: $(npm -v)${NC}"

echo -e "\n${YELLOW}[3/8] Setting up dedicated system user '${APP_USER}' and app directory...${NC}"
if ! id "$APP_USER" &>/dev/null; then
  useradd -m -s /bin/bash "$APP_USER"
  echo -e "${GREEN}Created dedicated user ${APP_USER}.${NC}"
fi

mkdir -p "$APP_DIR" "$APP_DIR/data"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

echo -e "\n${YELLOW}[4/8] Installing and building platform dependencies...${NC}"
cd "$APP_DIR"

if [ -f "package.json" ]; then
  echo "Installing node dependencies..."
  sudo -u "$APP_USER" npm install --production=false
  echo "Building production bundles..."
  sudo -u "$APP_USER" npm run build
else
  echo -e "${YELLOW}Notice: Please copy your project files into ${APP_DIR} if not already present.${NC}"
fi

echo -e "\n${YELLOW}[5/8] Configuring 24/7 systemd Daemon Service...${NC}"
cat << 'EOF' > /etc/systemd/system/quantum-flashloan.service
[Unit]
Description=Quantum Flash Loan Arbitrage Platform 24/7 Trading Daemon
After=network.target network-online.target
Wants=network-online.target

[Service]
Type=simple
User=flashloan
WorkingDirectory=/var/www/quantum-flashloan
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOST=0.0.0.0
Environment=STATE_DATA_DIR=/var/www/quantum-flashloan/data
Environment=EXECUTION_MODE=MAINNET_GUARDED
Environment=GCP_PROJECT_ID=argon-respect-rq6d2
Environment=GCP_REGION=europe-west2
Environment=HARD_INVARIANT_MIN_BORROW_USD=30000
Environment=HARD_INVARIANT_MIN_NET_PROFIT_BPS=150
Environment=HOT_GAS_RESERVE_REPLENISH_PCT=15
Environment=PROTECTED_PROFIT_VAULT_SWEEP_PCT=85
Environment=MAX_GAS_SPIKE_THRESHOLD_GWEI=45
Environment=DAILY_LOSS_LIMIT_USD=1000
Environment=MAX_CONSECUTIVE_REVERTS=3
Environment=MAX_ACTIVE_EXCHANGES=30
Environment=EXCHANGE_POLL_TIMEOUT_MS=4500
Environment=ZK_SOLVENCY_VERIFICATION_ENABLED=true
Environment=QUOTE_TTL_MS=2500
Environment=MAX_ADAPTIVE_SLIPPAGE_BPS=15
ExecStart=/usr/bin/node /var/www/quantum-flashloan/server.ts
Restart=always
RestartSec=5s
LimitNOFILE=65536
StandardOutput=journal
StandardError=journal
SyslogIdentifier=quantum-flashloan

# Security sandbox directives
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=read-only
ReadWritePaths=/var/www/quantum-flashloan/data

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable quantum-flashloan.service
echo -e "${GREEN}systemd service 'quantum-flashloan' created and enabled.${NC}"

echo -e "\n${YELLOW}[6/8] Configuring Nginx Reverse Proxy with WebSocket / SSE support...${NC}"
cat << 'EOF' > /etc/nginx/sites-available/quantum-flashloan
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    client_max_body_size 50M;

    # Gzip compression for high-speed delivery
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Proxy to Node.js backend
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts for real-time SSE streaming and WebSocket connections
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
}
EOF

# Enable Nginx site
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/quantum-flashloan /etc/nginx/sites-enabled/
nginx -t && systemctl restart nginx
echo -e "${GREEN}Nginx reverse proxy configured and active.${NC}"

echo -e "\n${YELLOW}[7/8] Configuring Firewall (UFW) on Google Cloud VPS...${NC}"
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable
echo -e "${GREEN}Firewall active: Ports 22, 80, 443 open.${NC}"

echo -e "\n${YELLOW}[8/8] Starting 24/7 Quantum Arbitrage Platform...${NC}"
if [ -f "$APP_DIR/dist/server.cjs" ]; then
  systemctl restart quantum-flashloan.service
  sleep 2
  systemctl status quantum-flashloan.service --no-pager
else
  echo -e "${YELLOW}Build bundle dist/server.cjs not found yet. Run 'npm run build' inside ${APP_DIR} and restart service.${NC}"
fi

PUBLIC_IP=$(curl -s -4 icanhazip.com || curl -s -4 ifconfig.me || echo "YOUR_VPS_IP")

echo -e "\n${CYAN}================================================================${NC}"
echo -e "${GREEN}  GOOGLE CLOUD VPS PROVISIONING COMPLETE!${NC}"
echo -e "${CYAN}================================================================${NC}"
echo -e "Your platform is accessible at: ${GREEN}http://${PUBLIC_IP}${NC}"
echo -e "Health Check:                   ${GREEN}http://${PUBLIC_IP}/api/health${NC}"
echo -e "To view live logs:             ${YELLOW}journalctl -u quantum-flashloan -f${NC}"
echo -e "To restart service:            ${YELLOW}systemctl restart quantum-flashloan${NC}"
echo -e "To configure free SSL:         ${YELLOW}certbot --nginx -d yourdomain.com${NC}"
echo -e "${CYAN}================================================================${NC}"
