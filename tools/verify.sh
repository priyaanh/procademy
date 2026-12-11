#!/bin/sh
# Everything CI checks, on this computer, before a push (the pre-push hook runs it, once `bun run setup-hooks` is on): the lockfile installs,
# formatting (Prettier), lint (Biome), types, then tests/run.sh (the content rules, the browser suite, every page at phone width, both
# builds, the offline file, the page snapshot, the screenshots and the Playwright journeys). It stops at the first
# step that fails and ends with a table of what passed and how long each step took.
# Usage: bun run verify

cd "$(dirname "$0")/.." || exit 1

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
DIM='\033[2m'
NC='\033[0m'

STEPS='install format lint types checks release'
TOTAL=6
ROWS=''
FAILED=''
N=0

label() {
  case "$1" in
    install) echo 'Install (lockfile)' ;;
    format) echo 'Formatting (Prettier)' ;;
    lint) echo 'Lint (Biome)' ;;
    types) echo 'Types (tsc)' ;;
    checks) echo 'Every check (run.sh)' ;;
    release) echo 'Next release' ;;
  esac
}

command_for() {
  case "$1" in
    install) bun install --frozen-lockfile --ignore-scripts ;;
    format) ./node_modules/.bin/prettier --check . ;;
    lint) ./node_modules/.bin/biome lint . ;;
    types) bun run typecheck ;;
    checks) ./tests/run.sh ;;
    release) echo "This commit releases as v$(node tools/next-version.mts) (the version the sidebar shows)." ;;
  esac
}

duration() {
  if [ "$1" -lt 60 ]; then printf '%6ds' "$1"; else printf '%3dm %02ds' $(($1 / 60)) $(($1 % 60)); fi
}

row() { ROWS="${ROWS}$(printf '%s|%s|%s' "$1" "$2" "$3")
"; }

START=$(date +%s)
printf "\n${BOLD}Procademy: verify before pushing${NC}\n"
for s in $STEPS; do
  N=$((N + 1))
  if [ -n "$FAILED" ]; then
    row "$(label "$s")" skip 0
    continue
  fi
  printf "\n${BOLD}${CYAN}[%d/%d] %s${NC}\n" "$N" "$TOTAL" "$(label "$s")"
  t0=$(date +%s)
  if command_for "$s"; then
    row "$(label "$s")" pass $(($(date +%s) - t0))
  else
    row "$(label "$s")" fail $(($(date +%s) - t0))
    FAILED=$s
  fi
done

printf "\n${BOLD}%-24s %-6s %10s${NC}\n" 'Step' 'Result' 'Time'
printf '%s' "$ROWS" | while IFS='|' read -r name result secs; do
  [ -z "$name" ] && continue
  case "$result" in
    pass) mark="${GREEN}pass${NC}  " ;;
    fail) mark="${RED}FAIL${NC}  " ;;
    *) mark="${YELLOW}skip${NC}  " ;;
  esac
  printf "%-24s %b %s\n" "$name" "$mark" "$(duration "$secs")"
done
printf "${DIM}%-31s %s${NC}\n" 'Total' "$(duration $(($(date +%s) - START)))"

if [ -n "$FAILED" ]; then
  printf "\n${RED}${BOLD}%s failed: fix it before pushing.${NC}\n" "$(label "$FAILED")"
  exit 1
fi
# what was checked, as a git tree of every file here (untracked ones too), so the pre-push hook can skip checking the
# same files again
TMPIDX=$(mktemp)
cp "$(git rev-parse --git-path index)" "$TMPIDX" 2>/dev/null
GIT_INDEX_FILE=$TMPIDX git add -A . 2>/dev/null && GIT_INDEX_FILE=$TMPIDX git write-tree >"$(git rev-parse --git-path procademy-verified)" 2>/dev/null
rm -f "$TMPIDX"
printf "\n${GREEN}${BOLD}Everything passed: ready to push.${NC}\n"
