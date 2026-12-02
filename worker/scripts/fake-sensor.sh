#!/bin/sh
set -eu

url="${1:-http://localhost:8787}/api/beat"

while true; do
  curl -fsS -X POST -H "Authorization: Bearer ${BEAT_TOKEN:?}" "$url" && echo "beat $(date +%T)"
  sleep 30
done
