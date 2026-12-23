#!/bin/sh
# Run from a dedicated checkout. Keep the same project name across releases.
set -eu
umask 077
cd "$(dirname "$0")"
test -s .env && test -s certs/fullchain.pem && test -s certs/privkey.pem || {
  echo "Missing server configuration or TLS files" >&2; exit 1;
}
docker compose config --quiet
case "${1:-update}" in
  install)
    if [ -n "$(docker compose ps -aq db)" ]; then
      echo "Database service already exists. Use update." >&2; exit 1
    fi
    ;;
  update)
    test -n "$(docker compose ps -q db)" && test -n "$(docker compose ps -q app)" || {
      echo "Existing app and db not found. Check the Compose project name and services." >&2; exit 1;
    }
    ;;
  *) echo "Usage: sh deploy.sh install|update" >&2; exit 1 ;;
esac
docker compose build app
docker compose run --rm --no-deps app node production-check.cjs
if [ "${1:-update}" = update ]; then
  sh backup.sh
fi
docker compose up -d --no-build --wait --wait-timeout 600
docker compose exec -T web nginx -t
docker compose exec -T web nginx -s reload
docker compose exec -T cache redis-cli ping | grep -qx PONG
docker compose exec -T db pg_isready -U balerin
docker compose exec -T app node catalog-release/import.cjs --status
docker compose ps
