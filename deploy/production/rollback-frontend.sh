#!/usr/bin/env bash
set -Eeuo pipefail
exec "${TCMSEEK_DEPLOY_DIR:-/opt/tcmseek/production}/deploy-frontend.sh" "${1:-}"
