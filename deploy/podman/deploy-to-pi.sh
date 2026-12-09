#!/usr/bin/env bash
set -euo pipefail

PI_HOST="${PI_HOST:-pi@192.168.4.10}"
REMOTE_DIR="${REMOTE_DIR:-/home/pi/ugcc-parish}"

echo "Syncing repository to ${PI_HOST}:${REMOTE_DIR}..."
rsync -avz --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude 'web/.next' \
  --exclude 'ios/.build' \
  --exclude 'android/.gradle' \
  --exclude 'backend/__pycache__' \
  --exclude 'deploy/podman/.env' \
  "$(cd "$(dirname "$0")/../.." && pwd)/" \
  "${PI_HOST}:${REMOTE_DIR}/"

echo "Starting Podman stack on Raspberry Pi..."
ssh "${PI_HOST}" "cd ${REMOTE_DIR}/deploy/podman && podman-compose up -d --build"
echo "Done! Web & Admin: http://192.168.4.10 | Admin: http://192.168.4.10/admin | API Docs: http://192.168.4.10/docs"
