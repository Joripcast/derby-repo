#!/usr/bin/env bash
set -euo pipefail

DERBY_URL="${DERBY_URL:-http://localhost:3001}"
OUTBOX_CRON_SECRET="${OUTBOX_CRON_SECRET:?OUTBOX_CRON_SECRET is required}"

curl -fsS -X POST "${DERBY_URL}/api/v1/admin/outbox/process" \
  -H "x-cron-secret: ${OUTBOX_CRON_SECRET}" \
  -H "Content-Type: application/json"
