#!/usr/bin/env bash
# Re-runs the Tenbright content inventory (Dec 10, 2026). Reads the source and a test build; changes nothing in the app.
# Usage (from the repository root): bash docs/content-audit/tools/run_audit.sh [output.xlsx]
# Needs: node, python3 with playwright, openpyxl and wordfreq (pip install wordfreq), Chrome at /usr/bin/google-chrome.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; SRC="$ROOT/source/tenbright-mvp"; T="$(dirname "$0")"
W="$(mktemp -d)"; mkdir -p "$W/audit"; cp "$T"/*.py "$T"/*.js "$T"/sect.json "$W/audit/"
OUT="${1:-$ROOT/docs/content-audit/tenbright-content-inventory.xlsx}"
cd "$SRC" && node build.js > /dev/null
node "$W/audit/applits.js" "$SRC" "$W/audit/applits.json" > /dev/null
node "$W/audit/inventory.js" "$SRC" "$W/audit/inv.json" "$W/audit/sect.json" "$W/audit/applits.json"
node -e "const E=require('$SRC/src/engine.js'),fs=require('fs');const v=[...fs.readFileSync('$SRC/src/app/28-views.js','utf8').matchAll(/^    ([a-zA-Z]+)\(\) \{/gm)].map(m=>m[1]);fs.writeFileSync('$W/audit/meta.json',JSON.stringify({ids:E.SKILL_ORDER,games:Object.keys(E.GAMES),advs:Object.keys(E.ADVENTURES),projs:Object.keys(E.PROJECTS),views:v,levels:E.WB_LEVELS.map(x=>x.id||x)}))"
python3 "$W/audit/spoken.py" "$SRC" "$W/audit/spoken.json"
python3 "$W/audit/crawl.py" "$SRC" "$W/audit/screens.json" "$W/audit/meta.json"
python3 "$W/audit/score.py" "$W" "$SRC" > /dev/null
# lines read by hand are not re-marked on a rerun: every item shows "Automated checks"
: > "$W/audit/charlines.txt"; : > "$W/audit/revise2.txt"
python3 "$W/audit/build_xlsx.py" "$W" "$OUT" "$SRC"
echo "wrote $OUT"
