#!/bin/bash
# Runs every check: the page loads without console errors, the browser suite passes, the content passes, no emojis,
# it rebuilds public/procademy-offline.html (the one-file build), builds the website (dist/), and checks both with no internet.
# The pages are ES modules, so the browser checks run over http on the Vite dev server this script starts.
#   ./tests/run.sh            everything
#   SEEDS=1500 ./tests/run.sh more seeds per skill in the content check
#   ./tests/run.sh --live-tutor  also ask the real cloud tutor, then check unlimited mode on this device (downloads ~350 MB once)
# Set CHROME to point at another browser binary if needed. Exits non-zero if anything fails.
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -x "$CHROME" ] || { echo "Chrome not found at: $CHROME (set CHROME=/path/to/chrome)"; exit 2; }
TMP="$(mktemp -d)"
[ -x node_modules/.bin/vite ] || { echo "Vite not found: run bun install first"; exit 2; }
DEV_PORT=8780; while lsof -i :$DEV_PORT >/dev/null 2>&1; do DEV_PORT=$((DEV_PORT+1)); done
node_modules/.bin/vite --port "$DEV_PORT" --strictPort --host 127.0.0.1 >"$TMP/dev.log" 2>&1 & DEV_PID=$!
trap 'kill "$DEV_PID" 2>/dev/null; rm -rf "$TMP"' EXIT
DEV="http://127.0.0.1:$DEV_PORT"
for _ in $(seq 1 100); do curl -sf "$DEV/" >/dev/null && break; sleep 0.1; done
curl -sf "$DEV/" >/dev/null || { echo "the dev server did not start:"; cat "$TMP/dev.log"; exit 2; }
# NB: never pass --user-data-dir here, it makes headless Chrome hang on macOS.
FLAGS=(--headless=new --disable-gpu --no-first-run --hide-scrollbars --enable-logging=stderr --v=0 --window-size=1300,1500)
[ -n "${CI:-}" ] && FLAGS+=(--no-sandbox)        # GitHub's Ubuntu runners can't give Chrome its sandbox
fail=0

echo "▶ index.html loads without console errors (dev server)"
for route in "" "#/courses" "#/course/math-7" "#/progress" "#/settings"; do
  "$CHROME" "${FLAGS[@]}" --virtual-time-budget=6000 --dump-dom "$DEV/$route" >"$TMP/dom.html" 2>"$TMP/page.err"
  errs=$(grep "CONSOLE" "$TMP/page.err" | grep -iE "error|uncaught|not defined|undefined|failed|refused|content security policy" | grep -v favicon)
  if [ -n "$errs" ]; then fail=1; echo "  ✗ index.html$route"; echo "$errs" | sed 's/^\[[^]]*\] /    /' | head -5
  elif ! grep -q 'class="card' "$TMP/dom.html"; then fail=1; echo "  ✗ index.html$route rendered nothing"
  else echo "  ✓ index.html$route"; fi
done

echo "▶ security policy (index.html)"
csp=$(grep -o 'http-equiv="Content-Security-Policy" content="[^"]*"' index.html)
if [ -z "$csp" ]; then fail=1; echo "  ✗ index.html has no Content-Security-Policy"
elif echo "$csp" | grep -qE "script-src[^;]*'(unsafe-inline|unsafe-eval)'"; then fail=1; echo "  ✗ the policy lets inline scripts or eval run"
elif grep -qE "<script>|<script [^>]*>[^<]" index.html; then fail=1; echo "  ✗ index.html has an inline script"
elif grep -qE " on[a-z]+=\"" index.html; then fail=1; echo "  ✗ index.html has an inline event handler"
elif ! echo "$csp" | grep -qE "frame-src ('none'|https://[a-z0-9-]+\.firebaseapp\.com)(;|\"|$)"; then fail=1; echo "  ✗ frames are allowed from more than the sign-in helper"
else echo "  ✓ scripts only from this site and pinned libraries; no inline scripts, eval or plug-ins; frames only for sign-in"; fi

echo "▶ browser suite (tests/suite.html)"
CHROME="$CHROME" node tests/cdp.js "$DEV/tests/suite.html" 900000 "RESULTS" >"$TMP/suite.out" 2>&1
summary=$(grep -oE "RESULTS [0-9]+ failed of [0-9]+" "$TMP/suite.out" | tail -1)
bad=$(grep -E "^(FAIL|EXCEPTION)" "$TMP/suite.out")
if [ -n "$bad" ]; then fail=1; echo "  ${summary:-no summary}"; echo "$bad" | sed 's/^/    /' | head -40
elif [ -z "$summary" ]; then fail=1; echo "  ✗ the suite did not finish"; tail -5 "$TMP/suite.out" | sed 's/^/    /'
else echo "  ✓ ${summary#RESULTS 0 failed of } checks passed"; fi

echo "▶ every page at phone width (tests/sweep.html)"
WINDOW=390,844 CHROME="$CHROME" node tests/cdp.js "$DEV/tests/sweep.html" 600000 "RESULTS" >"$TMP/sweep.out" 2>&1
sw=$(grep -oE "RESULTS [0-9]+ failed of [0-9]+" "$TMP/sweep.out" | tail -1)
if [ -z "$sw" ]; then fail=1; echo "  ✗ the sweep did not finish"; tail -5 "$TMP/sweep.out" | sed 's/^/    /'
elif [ "$(echo "$sw" | awk '{print $2}')" != "0" ]; then fail=1; echo "  ✗ ${sw#RESULTS }"; grep -E "^  (error|text|wide):" "$TMP/sweep.out" | head -12 | sed 's/^/  /'
else echo "  ✓ $(echo "$sw" | awk '{print $5}') pages: no script errors, no leaked text, nothing wider than the screen"; fi

echo "▶ content and CPM books (Vitest: tests/unit)"
if node_modules/.bin/vitest run --project unit >"$TMP/unit.out" 2>&1; then echo "  ✓ $(grep -E 'Tests +[0-9]+ passed' "$TMP/unit.out" | sed -E 's/ +/ /g; s/^ //') : every skill, challenge set and CPM book"
else fail=1; grep -E "FAIL|×|AssertionError|Expected|Received" "$TMP/unit.out" | head -25 | sed 's/^/    /'; fi

echo "▶ formal (node tests/formal.js)"
if node tests/formal.js >"$TMP/formal.out" 2>&1; then echo "  ✓ $(tail -1 "$TMP/formal.out" | sed 's/^PASS: //')"
else fail=1; head -12 "$TMP/formal.out" | sed 's/^/  /'; fi

echo "▶ offline file (tools/build-offline.js)"
if out=$(node tools/build-offline.js 2>&1); then echo "  ✓ built $out"; else fail=1; echo "$out" | sed 's/^/    /'; fi

echo "▶ website build (vite build, then the built site over http)"
if ! out=$(node_modules/.bin/vite build --logLevel error 2>&1 && node tools/check-dist.js 2>&1); then fail=1; echo "$out" | tail -12 | sed 's/^/    /'
else
  echo "  ✓ $(echo "$out" | tail -1)"
  PORT=8790; while lsof -i :$PORT >/dev/null 2>&1; do PORT=$((PORT+1)); done
  node_modules/.bin/vite preview --port "$PORT" --strictPort >/dev/null 2>&1 & PREVIEW_PID=$!
  for _ in $(seq 1 50); do curl -sf "http://localhost:$PORT/" >/dev/null && break; done
  for route in "" "#/courses" "#/course/math-7" "#/progress" "#/settings"; do
    "$CHROME" "${FLAGS[@]}" --virtual-time-budget=4000 --dump-dom "http://localhost:$PORT/$route" >"$TMP/dom.html" 2>"$TMP/page.err"
    errs=$(grep "CONSOLE" "$TMP/page.err" | grep -iE "error|uncaught|not defined|undefined|failed|refused|content security policy" | grep -v favicon)
    if [ -n "$errs" ]; then fail=1; echo "  ✗ dist/$route"; echo "$errs" | sed 's/^\[[^]]*\] /    /' | head -5
    elif ! grep -q 'class="card' "$TMP/dom.html"; then fail=1; echo "  ✗ dist/$route rendered nothing"
    else echo "  ✓ dist/$route over http"; fi
  done
  kill "$PREVIEW_PID" 2>/dev/null; wait "$PREVIEW_PID" 2>/dev/null
fi

echo "▶ offline checks (tests/offline.js: the one-file build, and dist/ kept by the service worker)"
if out=$(CHROME="$CHROME" node tests/offline.js 2>&1); then echo "  ✓ $(echo "$out" | grep -oE 'RESULTS .*' | sed 's/RESULTS 0 failed of //') checks: the one-file build works from disk with the network cut off, and the website still opens once its server is gone"
else fail=1; echo "$out" | grep -E "FAIL|RESULTS" | sed 's/^/    /' | head -12; fi

echo "▶ every page keeps what it offers (Vitest: tests/parity/pages.test.ts)"
if node_modules/.bin/vitest run --project parity tests/parity/pages.test.ts >"$TMP/pages.out" 2>&1; then echo "  ✓ $(grep -c '^exports\[' tests/parity/__snapshots__/pages.test.ts.snap) snapshot entries: the headings, controls and text of every page, and the shared frame, match"
else fail=1; grep -E "mismatched|AssertionError|FAIL|Error|Tests |hook|timed out" "$TMP/pages.out" | head -15 | sed 's/^/    /'; echo "    review the differences; accept them on purpose with: bun run test:parity -u"; fi

if [ -d .parity/screens/baseline ]; then
  echo "▶ every route looks as it did (Vitest: tests/parity/screens.test.ts)"
  if node_modules/.bin/vitest run --project parity tests/parity/screens.test.ts >"$TMP/screens.out" 2>&1; then echo "  ✓ phone and computer, light and dark: every picture matches the baseline"
  else fail=1; grep -E "% of pixels|size [0-9]|no baseline" "$TMP/screens.out" | head -12 | sed 's/^/    /'; grep -E "Error|Tests |hook|timed out" "$TMP/screens.out" | head -8 | sed 's/^/    /'; echo "    see .parity/report.html"; fi
fi

echo "▶ a learner's journeys in Chrome, Safari and Firefox, computer and phone (Playwright: tests/e2e)"
if node_modules/.bin/playwright test --reporter=line >"$TMP/e2e.out" 2>&1; then echo "  ✓ $(grep -oE '[0-9]+ passed' "$TMP/e2e.out" | tail -1) ($(grep -oE '[0-9]+ skipped' "$TMP/e2e.out" | tail -1 || echo '0 skipped') on the other kind of device)"
else fail=1; grep -E "✘|Error:|failed" "$TMP/e2e.out" | head -15 | sed 's/^/    /'; echo "    see .playwright/report (bunx playwright show-report .playwright/report)"; fi

if [ "${1:-}" = "--live-tutor" ]; then
  echo "▶ live tutor (the free cloud tutor and unlimited mode; needs the internet and WebGPU)"
  EXTRA_FLAGS="--enable-unsafe-webgpu" CHROME="$CHROME" node tests/cdp.js "$DEV/tests/tutor-live.html?unlimited" 900000 "RESULTS" >"$TMP/tutor.out" 2>&1
  if grep -q "RESULTS 0 failed" "$TMP/tutor.out"; then echo "  ✓ $(grep -oE 'RESULTS .*' "$TMP/tutor.out" | sed 's/RESULTS 0 failed of //') checks passed"; else fail=1; grep -E "FAIL|RESULTS" "$TMP/tutor.out" | sed 's/^/    /' | head -10; fi
  echo "▶ live extras (the real site with its security policy: reading a photo and a PDF, a picture, the tutor drawing)"
  EXTRA_FLAGS="--enable-unsafe-webgpu" CHROME="$CHROME" node tests/cdp.js "$DEV/tests/live-extras.html" 600000 "RESULTS" >"$TMP/extras.out" 2>&1
  if grep -q "RESULTS 0 failed" "$TMP/extras.out"; then echo "  ✓ $(grep -oE 'RESULTS .*' "$TMP/extras.out" | sed 's/RESULTS 0 failed of //') checks passed"; grep -E "^PASS (files|pictures|tutor)" "$TMP/extras.out" | sed 's/^PASS /    /' | cut -c1-150; else fail=1; grep -E "FAIL|RESULTS|CSP" "$TMP/extras.out" | sed 's/^/    /' | head -12; fi
fi

[ $fail -eq 0 ] && echo "✅ everything passed" || echo "❌ something failed"
exit $fail
