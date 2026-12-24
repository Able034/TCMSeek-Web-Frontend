#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
root="${TCMSEEK_DEPLOY_DIR:-/opt/tcmseek/production}"
tag="${1:-}"
[[ "$tag" =~ ^[0-9a-f]{40}$ || "$tag" =~ ^[0-9a-f]{64}$ ]] || { echo "Invalid image SHA" >&2; exit 64; }
cd "$root"
exec 9>"${TCMSEEK_LOCK_FILE:-/var/lock/tcmseek-deploy.lock}"
flock -w 900 9 || exit 75
compose=(docker compose --env-file images.env -f compose.yml)
services=(frontend)
"${compose[@]}" config -q
[[ -x ./smoke.sh ]] || exit 1
mkdir -p backups
backup=$(mktemp -d "$root/backups/$(date -u +%Y%m%dT%H%M%SZ)-frontend.XXXXXX")
cp -a images.env "$backup/images.env.before"
cp -a compose.yml "$backup/"
if [[ -f /usr/local/nginx/conf/nginx.conf ]]; then cp -a /usr/local/nginx/conf/nginx.conf "$backup/"; fi
changed=()
restore() {
  local status=$?
  trap - EXIT
  if ((status)); then
    cp -a "$backup/images.env.before" images.env
    echo 'Restored previous manifest' >&2
    if ((${#changed[@]})); then
      "${compose[@]}" up --pull never --wait --wait-timeout 180 -d "${changed[@]}" && ./smoke.sh frontend || {
        echo "Rollback check failed. Backup: $backup" >&2; exit 70;
      }
    fi
  fi
  exit "$status"
}
trap restore EXIT
trap 'exit 130' INT TERM HUP
[[ $(grep -c '^FRONTEND_TAG=' images.env) == 1 ]]
sed -i "s/^FRONTEND_TAG=.*/FRONTEND_TAG=$tag/" images.env
"${compose[@]}" config -q
if [[ "${TCMSEEK_SKIP_PULL:-0}" != 1 ]]; then
  "${compose[@]}" pull "${services[@]}"
fi
for service in "${services[@]}"; do
  changed+=("$service")
  "${compose[@]}" up -d --pull never --no-deps --wait --wait-timeout 180 "$service"
done
./smoke.sh frontend
trap - EXIT
printf 'frontend deployment completed for %s\n' "$tag"
