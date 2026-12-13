#!/bin/bash
# Runs every check: the page loads without console errors, the browser suite passes, the content passes, no emojis,
# it rebuilds public/procademy-offline.html (the one-file build), builds the website (dist/), checks both with no
# internet, compares every page with the snapshot and the pictures, and runs a learner's journeys (Playwright).
# The pages are ES modules, so the browser checks run over http on the Vite dev server this script starts.
# Checks run at the same time, each as soon as what it needs is ready (the built-site checks need the builds); each
# writes its own log, prints how long it took, and the results are printed in a fixed order.
#   ./tests/run.sh            everything
#   SEEDS=1500 ./tests/run.sh more seeds per skill in the content check
#   SKIP_E2E=1 ./tests/run.sh without the Playwright journeys (CI runs them in their own job)
#   E2E_WORKERS=4 ./tests/run.sh  Playwright browsers at a time (default 4, or 2 under 16 GB of memory)
#   CHECKS="suite" ./tests/run.sh   only the named checks (CI splits them over parallel jobs); the built-site
#                             checks need builds among them
#   ./tests/run.sh --live-tutor  also ask the real cloud tutor, then check unlimited mode on this device (downloads ~350 MB once)
# Set CHROME to point at another browser binary if needed. Exits non-zero if anything fails.
set -u
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -x "$CHROME" ] || { echo "Chrome not found at: $CHROME (set CHROME=/path/to/chrome)"; exit 2; }
[ -x node_modules/.bin/vite ] || { echo "Vite not found: run bun install first"; exit 2; }
TMP="$(mktemp -d)"
STARTED=$SECONDS
# a small machine (CI's runners have 4 CPUs) runs the checks one at a time: side by side they starve each other
CPUS=$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)
SERIAL=${SERIAL:-$([ "$CPUS" -lt 8 ] && echo 1 || echo "")}
# under 16 GB, Playwright runs two browsers at a time, not four: with the other checks' Chromes alongside, four pushed
# an 8 GB laptop deep into swap. E2E_WORKERS=4 ./tests/run.sh overrides it.
MEM_GB=$(( $(sysctl -n hw.memsize 2>/dev/null || awk '/^MemTotal:/ { print $2 * 1024 }' /proc/meminfo 2>/dev/null || echo 0) / 1073741824 ))
E2E_WORKERS=${E2E_WORKERS:-$([ "$MEM_GB" -lt 16 ] && echo 2 || echo 4)}
# a server on port 0 takes a port nobody holds and prints it (choosing a free port first let a second run take it
# in between, and the checks then quietly tested that run's code); other dev servers may be running (Vite 8.4 locks by default)
url_in() { sed 's/\x1b\[[0-9;]*m//g' "$1" | grep -oE 'http://127\.0\.0\.1:[0-9]+' | head -1; }
node_modules/.bin/vite --port 0 --strictPort --host 127.0.0.1 --bypass-lock >"$TMP/dev.log" 2>&1 & DEV_PID=$!
# the full logs of every check are kept in .parity/logs (CI uploads them when something fails)
keep_logs() { rm -rf .parity/logs; mkdir -p .parity/logs; cp "$TMP"/*.out "$TMP"/*.report .parity/logs/ 2>/dev/null; }
trap 'kill "$DEV_PID" 2>/dev/null; keep_logs; rm -rf "$TMP"' EXIT
for _ in $(seq 1 100); do DEV=$(url_in "$TMP/dev.log"); [ -n "$DEV" ] && curl -sf "$DEV/" >/dev/null && break; sleep 0.1; done
[ -n "$DEV" ] && curl -sf "$DEV/" >/dev/null || { echo "the dev server did not start:"; cat "$TMP/dev.log"; exit 2; }
FLAGS=(--headless=new --disable-gpu --no-first-run --hide-scrollbars --enable-logging=stderr --v=0 --window-size=1300,1500)
[ -n "${CI:-}" ] && FLAGS+=(--no-sandbox)        # GitHub's Ubuntu runners can't give Chrome its sandbox

# Each check prints its lines to $TMP/<name>.report and leaves $TMP/<name>.failed when it fails.
failed() { : >"$TMP/$1.failed"; }

loads_page() {   # $1: name, $2: base url, $3: label
  for route in "" "#/courses" "#/course/math-7" "#/progress" "#/settings"; do
    # a minute at most (perl's alarm: macOS has no timeout command), so a Chrome that hangs fails this check, not the run
    # its own profile, deleted after: left to itself, headless Chrome on macOS keeps one per launch for good
    profile=$(mktemp -d "$TMP/chrome.XXXXXX")
    perl -e 'alarm shift; exec @ARGV' 60 "$CHROME" "${FLAGS[@]}" --user-data-dir="$profile" --virtual-time-budget=6000 --dump-dom "$2/$route" >"$TMP/$1.dom" 2>"$TMP/$1.err"
    rm -rf "$profile"
    errs=$(grep "CONSOLE" "$TMP/$1.err" | grep -iE "error|uncaught|not defined|undefined|failed|refused|content security policy" | grep -v favicon)
    if [ -n "$errs" ]; then failed "$1"; echo "  ✗ $3$route"; echo "$errs" | sed 's/^\[[^]]*\] /    /' | head -5
    elif ! grep -q 'class="card' "$TMP/$1.dom"; then failed "$1"; echo "  ✗ $3$route rendered nothing"
    else echo "  ✓ $3$route"; fi
  done
}

smoke() { echo "▶ index.html loads without console errors (dev server)"; loads_page smoke "$DEV" "index.html"; }

policy() {
  echo "▶ security policy (index.html)"
  csp=$(grep -o 'http-equiv="Content-Security-Policy" content="[^"]*"' index.html)
  if [ -z "$csp" ]; then failed policy; echo "  ✗ index.html has no Content-Security-Policy"
  elif echo "$csp" | grep -qE "script-src[^;]*'(unsafe-inline|unsafe-eval)'"; then failed policy; echo "  ✗ the policy lets inline scripts or eval run"
  elif grep -qE "<script>|<script [^>]*>[^<]" index.html; then failed policy; echo "  ✗ index.html has an inline script"
  elif grep -qE " on[a-z]+=\"" index.html; then failed policy; echo "  ✗ index.html has an inline event handler"
  elif ! echo "$csp" | grep -qE "frame-src ('none'|https://[a-z0-9-]+\.firebaseapp\.com)(;|\"|$)"; then failed policy; echo "  ✗ frames are allowed from more than the sign-in helper"
  else echo "  ✓ scripts only from this site and pinned libraries; no inline scripts, eval or plug-ins; frames only for sign-in"; fi
}

suite() {
  echo "▶ browser suite (tests/suite.html)"
  CHROME="$CHROME" node tests/cdp.mts "$DEV/tests/suite.html" 900000 "RESULTS" >"$TMP/suite.out" 2>&1
  summary=$(grep -oE "RESULTS [0-9]+ failed of [0-9]+" "$TMP/suite.out" | tail -1)
  bad=$(grep -E "^(FAIL|EXCEPTION)" "$TMP/suite.out")
  if [ -n "$bad" ]; then failed suite; echo "  ${summary:-no summary}"; echo "$bad" | sed 's/^/    /' | head -40
  elif [ -z "$summary" ]; then failed suite; echo "  ✗ the suite did not finish"; tail -5 "$TMP/suite.out" | sed 's/^/    /'
  else echo "  ✓ ${summary#RESULTS 0 failed of } checks passed"; fi
}

sweep() {
  echo "▶ every page at phone width (tests/sweep.html)"
  WINDOW=390,844 CHROME="$CHROME" node tests/cdp.mts "$DEV/tests/sweep.html" 600000 "RESULTS" >"$TMP/sweep.out" 2>&1
  sw=$(grep -oE "RESULTS [0-9]+ failed of [0-9]+" "$TMP/sweep.out" | tail -1)
  if [ -z "$sw" ]; then failed sweep; echo "  ✗ the sweep did not finish"; tail -5 "$TMP/sweep.out" | sed 's/^/    /'
  elif [ "$(echo "$sw" | awk '{print $2}')" != "0" ]; then failed sweep; echo "  ✗ ${sw#RESULTS }"; grep -E "^  (error|text|wide):" "$TMP/sweep.out" | head -12 | sed 's/^/  /'
  else echo "  ✓ $(echo "$sw" | awk '{print $5}') pages: no script errors, no leaked text, nothing wider than the screen"; fi
}

unit() {
  echo "▶ content and CPM books (Vitest: tests/unit)"
  if node_modules/.bin/vitest run --project unit >"$TMP/unit.out" 2>&1; then echo "  ✓ $(grep -E 'Tests +[0-9]+ passed' "$TMP/unit.out" | sed -E 's/ +/ /g; s/^ //') : every skill, challenge set and CPM book"
  else failed unit; grep -E "FAIL|×|AssertionError|Expected|Received" "$TMP/unit.out" | head -25 | sed 's/^/    /'; fi
}

lint() {
  echo "▶ format and lint (prettier --check, biome lint)"
  if ./node_modules/.bin/prettier --check . >"$TMP/lint.out" 2>&1 && ./node_modules/.bin/biome lint --diagnostic-level=error . >>"$TMP/lint.out" 2>&1; then echo "  ✓ formatted, no lint errors"
  else failed lint; head -30 "$TMP/lint.out" | sed 's/^/  /'; fi
}

formal() {
  echo "▶ formal (node tests/formal.mts)"
  if node tests/formal.mts >"$TMP/formal.out" 2>&1; then echo "  ✓ $(tail -1 "$TMP/formal.out" | sed 's/^PASS: //')"
  else failed formal; head -12 "$TMP/formal.out" | sed 's/^/  /'; fi
}

builds() {   # the offline file first: the website build copies it into dist/
  echo "▶ offline file (tools/build-offline.mts)"
  if out=$(node tools/build-offline.mts 2>&1); then echo "  ✓ built $out"; else failed builds; echo "$out" | sed 's/^/    /'; fi
  echo "▶ website build (vite build, then tools/check-dist.mts)"
  if out=$(node_modules/.bin/vite build --logLevel error 2>&1 && node tools/check-dist.mts 2>&1); then echo "  ✓ $(echo "$out" | tail -1)"
  else failed builds; echo "$out" | tail -12 | sed 's/^/    /'; fi
}

built_site() {
  echo "▶ the built site over http (vite preview)"
  node_modules/.bin/vite preview --port 0 --strictPort --host 127.0.0.1 --bypass-lock >"$TMP/preview.log" 2>&1 & local pid=$!
  local url=''
  for _ in $(seq 1 50); do url=$(url_in "$TMP/preview.log"); [ -n "$url" ] && curl -sf "$url/" >/dev/null && break; sleep 0.1; done
  loads_page built_site "$url" "dist/"
  kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null
}

offline() {
  echo "▶ offline checks (tests/offline.mts: the one-file build, and dist/ kept by the service worker)"
  if out=$(CHROME="$CHROME" node tests/offline.mts 2>&1); then echo "  ✓ $(echo "$out" | grep -oE 'RESULTS .*' | sed 's/RESULTS 0 failed of //') checks: the one-file build works from disk with the network cut off, and the website still opens once its server is gone"
  else failed offline; echo "$out" | grep -E "FAIL|RESULTS" | sed 's/^/    /' | head -12; fi
}

pages() {
  echo "▶ every page keeps what it offers (Vitest: tests/parity/pages.test.ts)"
  if node_modules/.bin/vitest run --project parity tests/parity/pages.test.ts >"$TMP/pages.out" 2>&1; then echo "  ✓ $(grep -c '^exports\[' tests/parity/__snapshots__/pages.test.ts.snap) snapshot entries: the headings, controls and text of every page, and the shared frame, match"
  else failed pages; sed -E 's/\x1b\[[0-9;]*m//g' "$TMP/pages.out" | grep -E "mismatched|AssertionError|Error|Tests |hook|timed out|^\s+[-+]\s+\"" | head -60 | sed 's/^/    /'; echo "    full log: .parity/logs/pages.out; accept intended changes with: bun run test:parity -u"; fi
}

screens() {
  [ -d .parity/screens/baseline ] || return 0
  echo "▶ every route looks as it did (Vitest: tests/parity/screens.test.ts)"
  if node_modules/.bin/vitest run --project parity tests/parity/screens.test.ts >"$TMP/screens.out" 2>&1; then echo "  ✓ phone and computer, light and dark: every picture matches the baseline"
  else failed screens; sed -E 's/\x1b\[[0-9;]*m//g' "$TMP/screens.out" | grep -E "% of pixels|size [0-9]|no baseline|Error|Tests |hook|timed out" | head -15 | sed 's/^/    /'; echo "    see .parity/report.html"; fi
}

e2e() {
  echo "▶ a learner's journeys in Chrome, Safari and Firefox, computer and phone (Playwright: tests/e2e)"
  if [ -n "${SKIP_E2E:-}" ]; then echo "  - skipped (SKIP_E2E): CI runs them in their own job"; return 0; fi
  if E2E_PREBUILT=1 node_modules/.bin/playwright test --reporter=line --workers="$E2E_WORKERS" >"$TMP/e2e.out" 2>&1; then echo "  ✓ $(grep -oE '[0-9]+ passed' "$TMP/e2e.out" | tail -1) ($(grep -oE '[0-9]+ skipped' "$TMP/e2e.out" | tail -1 || echo '0 skipped') on the other kind of device)"
  else failed e2e; grep -E "✘|Error:|failed" "$TMP/e2e.out" | grep -v CVDisplayLink | head -15 | sed 's/^/    /'; echo "    see .playwright/report (bunx playwright show-report .playwright/report)"; fi
}

# Each check runs in the background as soon as what it needs is ready, and its report is printed afterwards in a
# fixed order. Only the checks on the built site wait, for the builds (about 5 s), not for the long browser suite.
picked() { [ -z "${CHECKS:-}" ] || [[ " $CHECKS " == *" $1 "* ]]; }
timed() { local t=$SECONDS; "$1" >"$TMP/$1.report" 2>&1; echo "$(( SECONDS - t ))" >"$TMP/$1.secs"; }
begin() { for c in "$@"; do picked "$c" || continue; if [ -n "$SERIAL" ]; then timed "$c"; else timed "$c" & echo $! >"$TMP/$c.pid"; fi; done; }
finish() { for c in "$@"; do [ -e "$TMP/$c.pid" ] && wait "$(cat "$TMP/$c.pid")"; rm -f "$TMP/$c.pid"; done; }
show() { for c in "$@"; do [ -e "$TMP/$c.report" ] || continue; cat "$TMP/$c.report"; echo "    ($(cat "$TMP/$c.secs")s)"; done; }

# about a dozen browsers at a time at most: more than that and pages start missing their timeouts, so the
# picture comparison waits for the quick page checks, and the journeys for the page snapshot
EARLY=(smoke policy suite sweep unit lint formal builds)
LATE=(built_site offline pages screens e2e)
if [ -n "$SERIAL" ]; then
  begin "${EARLY[@]}"
  [ -e "$TMP/builds.failed" ] || begin "${LATE[@]}"
else
  begin suite smoke policy unit lint formal
  begin builds; finish builds
  begin sweep
  if [ ! -e "$TMP/builds.failed" ]; then
    begin pages offline
    finish smoke # two Chromes dumping a page at once can hang: the built site waits for the dev server's turn
    begin built_site
    finish sweep built_site offline
    begin screens
    finish pages
    begin e2e
  fi
  finish "${EARLY[@]}" "${LATE[@]}"
fi
if [ -e "$TMP/builds.failed" ]; then show "${EARLY[@]}"; echo "  (the checks that need the builds are skipped)"
else show "${EARLY[@]}" "${LATE[@]}"; fi

if [ "${1:-}" = "--live-tutor" ]; then
  echo "▶ live tutor (the free cloud tutor and unlimited mode; needs the internet and WebGPU)"
  EXTRA_FLAGS="--enable-unsafe-webgpu" CHROME="$CHROME" node tests/cdp.mts "$DEV/tests/tutor-live.html?unlimited" 900000 "RESULTS" >"$TMP/tutor.out" 2>&1
  if grep -q "RESULTS 0 failed" "$TMP/tutor.out"; then echo "  ✓ $(grep -oE 'RESULTS .*' "$TMP/tutor.out" | sed 's/RESULTS 0 failed of //') checks passed"; else failed tutor; grep -E "FAIL|RESULTS" "$TMP/tutor.out" | sed 's/^/    /' | head -10; fi
  echo "▶ live extras (the real site with its security policy: reading a photo and a PDF, a picture, the tutor drawing)"
  EXTRA_FLAGS="--enable-unsafe-webgpu" CHROME="$CHROME" node tests/cdp.mts "$DEV/tests/live-extras.html" 600000 "RESULTS" >"$TMP/extras.out" 2>&1
  if grep -q "RESULTS 0 failed" "$TMP/extras.out"; then echo "  ✓ $(grep -oE 'RESULTS .*' "$TMP/extras.out" | sed 's/RESULTS 0 failed of //') checks passed"; grep -E "^PASS (files|pictures|tutor)" "$TMP/extras.out" | sed 's/^PASS /    /' | cut -c1-150; else failed extras; grep -E "FAIL|RESULTS|CSP" "$TMP/extras.out" | sed 's/^/    /' | head -12; fi
fi

took="$(( (SECONDS - STARTED) / 60 ))m $(( (SECONDS - STARTED) % 60 ))s"
if ls "$TMP"/*.failed >/dev/null 2>&1; then echo "❌ something failed ($took)"; exit 1; fi
echo "✅ everything passed ($took)"
