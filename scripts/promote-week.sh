#!/bin/bash
# Moves a finished draft week into content/weeks after a clean QC run, then rebuilds.
# Usage: scripts/promote-week.sh 13
set -euo pipefail
cd "$(dirname "$0")/.."
W=$(printf "%02d" "$1")
npx tsx scripts/qc/run.ts --draft "content/drafts/w$W"
mv "content/drafts/w$W" "content/weeks/w$W"
npx tsx scripts/content/build.ts
npx tsx scripts/qc/run.ts || { mv "content/weeks/w$W" "content/drafts/w$W"; npx tsx scripts/content/build.ts; exit 1; }
