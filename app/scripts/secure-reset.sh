#!/bin/sh
# Replace all login codes and sign every device out. Run from your own terminal,
# so the new codes appear only on your screen.
set -e
cd "$(dirname "$0")/.."
npx --yes @railway/cli ssh --service dganit-quality-app -- node scripts/rotate-codes.mjs --yes
npx --yes @railway/cli variables --service dganit-quality-app --set "SESSION_SECRET=$(openssl rand -hex 32)" >/dev/null
echo "Done. The app restarts in a minute or two and everyone signs in again with the new codes."
