#!/bin/sh
set -eu
umask 077
mkdir -p backups
file="backups/$(date +%Y%m%d-%H%M%S).dump"
docker compose exec -T db pg_dump -U balerin -Fc balerin > "$file.tmp"
docker compose exec -T db pg_restore -l < "$file.tmp" >/dev/null
mv "$file.tmp" "$file"
docker compose exec -T app tar -czf - uploads > "$file.images.tar.gz"
