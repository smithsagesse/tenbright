#!/usr/bin/env bash
# Tenbright full quality gate (TENBRIGHT_QUALITY_STANDARDS.md, section 11): build, then every test suite.
# Suites are discovered (test/*.test.js and test/*_test.py), so a new suite is never left out. Three run at a time.
# Usage: bash tools/qa/run_all.sh [log-dir]      Exit code 0 only when the build and every suite pass.
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; SRC="$ROOT/source/tenbright-mvp"
LOG="${1:-$ROOT/.qa-logs}"; mkdir -p "$LOG"; rm -f "$LOG"/*.log
cd "$SRC" || exit 2
node build.js > "$LOG/build.log" 2>&1 || { echo "BUILD FAILED (see $LOG/build.log)"; exit 1; }
run() { case $1 in *.js) c="node test/$1";; *) c="python3 test/$1";; esac; s=$(date +%s); timeout 5000 $c > "$LOG/$1.log" 2>&1; echo "EXIT $? $(( $(date +%s)-s ))s" >> "$LOG/$1.log"; }
export -f run; export LOG
( cd test && ls *.test.js *_test.py e2e.py ) | xargs -P 3 -I{} bash -c 'run {}'
pass=0; fail=0
for f in "$LOG"/*.log; do [ "$(basename "$f")" = build.log ] && continue
  if tail -1 "$f" | grep -q "^EXIT 0 "; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $(basename "$f" .log)"; fi; done
echo "suites passed: $pass, failed: $fail (logs in $LOG)"
[ "$fail" -eq 0 ]
