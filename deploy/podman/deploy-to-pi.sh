#!/usr/bin/env bash
set -euo pipefail

PI_HOST="${PI_HOST:-pi@192.168.4.10}"
REMOTE_DIR="${REMOTE_DIR:-/home/pi/ugcc-parish/deploy/podman}"

echo "Syncing Podman compose & Caddyfile to ${PI_HOST}:${REMOTE_DIR} (no building on Pi!)..."
rsync -avz \
  --exclude '.env' \
  "$(cd "$(dirname "$0")" && pwd)/" \
  "${PI_HOST}:${REMOTE_DIR}/"

echo "Pulling prebuilt ARM64 images from GHCR and restarting containers..."
ssh "${PI_HOST}" "cd ${REMOTE_DIR} && podman-compose pull && podman-compose up -d --force-recreate && podman ps"
echo "Done! HEUCC Portal: http://192.168.4.10 | Admin: http://192.168.4.10/admin"
