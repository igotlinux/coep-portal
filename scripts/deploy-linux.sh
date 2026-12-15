#!/usr/bin/env bash
set -euo pipefail

# One-command Linux deployment script for COEP Internship & Placement Portal
# Tested on Ubuntu 22.04/24.04 & Debian 12. Run as root or with sudo:
#   sudo bash scripts/deploy-linux.sh

if [ "$(id -u)" -ne 0 ]; then
  echo "Please run with sudo: sudo bash scripts/deploy-linux.sh"
  exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "=== COEP Internship Portal — Linux Automated Setup ==="

# 1. Install base tools + Docker + Caddy if missing
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates openssl ufw gnupg lsb-release apt-transport-https

if ! command -v docker >/dev/null 2>&1; then
  echo "[1/5] Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
fi

if ! docker compose version >/dev/null 2>&1; then
  apt-get install -y -qq docker-compose-plugin
fi

if ! command -v caddy >/dev/null 2>&1; then
  echo "[2/5] Installing Caddy (automatic HTTPS reverse proxy)..."
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -qq
  apt-get install -y -qq caddy
fi

# 2. Gather configuration (unless .env already exists and user keeps it)
WRITE_ENV=true
if [ -f ".env" ]; then
  read -r -p ".env already exists. Keep existing .env? [Y/n] " KEEP_ENV
  if [[ ! "${KEEP_ENV:-Y}" =~ ^[Nn]$ ]]; then
    WRITE_ENV=false
  fi
fi

if [ "$WRITE_ENV" = true ]; then
  echo ""
  echo "[3/5] Configure portal settings:"
  read -r -p "Domain name (e.g. internships.coeptech.ac.in, leave blank for HTTP by IP): " DOMAIN
  DOMAIN="$(echo "$DOMAIN" | xargs)"

  if [ -n "$DOMAIN" ]; then
    CLIENT_ORIGIN="https://${DOMAIN}"
    COOKIE_SECURE="true"
  else
    PUBLIC_IP="$(curl -4 -fsS ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"
    CLIENT_ORIGIN="http://${PUBLIC_IP}"
    COOKIE_SECURE="false"
  fi

  read -r -p "Admin username [coep_admin]: " ADMIN_USER
  ADMIN_USER="${ADMIN_USER:-coep_admin}"

  while true; do
    read -r -s -p "Admin password (min 10 chars): " ADMIN_PASS
    echo ""
    if [ "${#ADMIN_PASS}" -ge 10 ]; then
      break
    fi
    echo "Password must be at least 10 characters."
  done

  read -r -p "Gmail SMTP address (optional, press Enter to skip): " SMTP_USER
  SMTP_PASS=""
  if [ -n "$SMTP_USER" ]; then
    read -r -s -p "Gmail App Password (16 chars): " SMTP_PASS
    echo ""
  fi

  PG_PASS="$(openssl rand -hex 24)"
  JWT_SECRET="$(openssl rand -hex 48)"

  # Create temporary .env so docker compose build succeeds, then hash password using the built image
  cat > .env <<EOF
CLIENT_ORIGIN=${CLIENT_ORIGIN}
NODE_ENV=production
COOKIE_SECURE=${COOKIE_SECURE}
POSTGRES_PASSWORD=${PG_PASS}
DATABASE_URL=postgres://coep:${PG_PASS}@db:5432/coepportal
PGSSL=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER="${SMTP_USER}"
SMTP_PASS="${SMTP_PASS}"
MAIL_FROM=COEP Placement Cell <${SMTP_USER:-noreply@coeptech.ac.in}>
ADMIN_USERNAME=${ADMIN_USER}
ADMIN_PASSWORD_HASH=pending
JWT_SECRET=${JWT_SECRET}
STORAGE_DIR=/app/storage
EOF
  chmod 600 .env

  echo "[4/5] Building Docker image and hashing admin password..."
  docker compose build
  RAW_HASH="$(docker compose run --rm --no-deps -T -e PW="$ADMIN_PASS" web node -e 'import("bcryptjs").then(b=>console.log(b.default.hashSync(process.env.PW,12)))')"
  ESCAPED_HASH="${RAW_HASH//$/\\$}"
  { grep -v '^ADMIN_PASSWORD_HASH=' .env; printf 'ADMIN_PASSWORD_HASH=%s\n' "$ESCAPED_HASH"; } > .env.tmp
  mv .env.tmp .env && chmod 600 .env
else
  # Read CLIENT_ORIGIN from existing .env for Caddy
  CLIENT_ORIGIN="$(grep -E '^CLIENT_ORIGIN=' .env | head -n1 | cut -d= -f2-)"
  DOMAIN=""
  if [[ "$CLIENT_ORIGIN" == https://* ]]; then
    DOMAIN="${CLIENT_ORIGIN#https://}"
    DOMAIN="${DOMAIN%%/*}"
  fi
  echo "[4/5] Building Docker image..."
  docker compose build
fi

# 3. Firewall & Caddy reverse proxy
echo "[5/5] Configuring firewall, Caddy, and starting services..."
ufw allow 22/tcp >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null

mkdir -p storage
chown -R 1000:1000 storage

if [ -n "${DOMAIN:-}" ]; then
  cat > /etc/caddy/Caddyfile <<EOF
${DOMAIN} {
    reverse_proxy 127.0.0.1:3000
}
EOF
else
  cat > /etc/caddy/Caddyfile <<EOF
:80 {
    reverse_proxy 127.0.0.1:3000
}
EOF
fi
systemctl enable --now caddy
systemctl reload caddy

docker compose up -d

echo "Waiting for portal health check..."
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

if ! curl -fsS http://127.0.0.1:3000/api/health; then
  echo ""
  echo "Portal did not become healthy in time. Check logs with: docker compose logs -f"
  exit 1
fi
echo ""

read -r -p "Seed 3 sample companies and 5 internship roles? [y/N] " DO_SEED
if [[ "${DO_SEED:-N}" =~ ^[Yy]$ ]]; then
  docker compose exec -T web npm run seed
fi

echo ""
echo "=== Deployment complete! ==="
echo "Portal URL: ${CLIENT_ORIGIN}"
echo "Admin URL:  ${CLIENT_ORIGIN}/admin/login"
echo "Logs:       docker compose logs -f"
