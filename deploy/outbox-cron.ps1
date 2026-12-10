$ErrorActionPreference = "Stop"
$DerbyUrl = if ($env:DERBY_URL) { $env:DERBY_URL } else { "http://localhost:3001" }
$CronSecret = $env:OUTBOX_CRON_SECRET
if (-not $CronSecret) {
  Write-Error "OUTBOX_CRON_SECRET is required."
  exit 1
}

Invoke-RestMethod -Method Post -Uri "$DerbyUrl/api/v1/admin/outbox/process" `
  -Headers @{ "x-cron-secret" = $CronSecret } `
  -ContentType "application/json"
