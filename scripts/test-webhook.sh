#!/usr/bin/env bash
#
# Mock test script for the Auto Body Intake webhook.
# Sends a sample intake payload (customer details + public vehicle damage
# image URLs) to the local server.
#
# Usage:
#   ./scripts/test-webhook.sh                 # hits http://localhost:3000
#   BASE_URL=http://localhost:8080 ./scripts/test-webhook.sh
#
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"

curl -sS -X POST "${BASE_URL}/api/webhook" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Jane Doe",
    "phone_number": "+1-555-0142",
    "vehicle_info": "2019 Honda Civic LX, silver, ~62k miles",
    "image_urls": [
      "https://upload.wikimedia.org/wikipedia/commons/9/95/Car_crash_1.jpg",
      "https://upload.wikimedia.org/wikipedia/commons/2/2a/Rear-end_collision_damage.jpg"
    ]
  }' | (command -v jq >/dev/null 2>&1 && jq . || cat)

echo
