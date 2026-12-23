#!/bin/sh
# Everything CI checks, on this computer, before a push (the pre-push hook runs it, once `bun run setup-hooks` is on): the lockfile installs,
# formatting (Prettier), lint (Biome), types, then tests/run.sh (the Vitest tests, every page at phone width, both
# builds, the offline file, the page snapshot and the Playwright journeys in Chrome on a computer; the Android phone
# runs are CI's). It stops at the first step that fails and ends with a table of what passed and how long each step
# took.
#   bun run verify          before a push (about 5 minutes)
#   bun run verify:quick    before a commit (about 1.5 minutes): the same up to the types, then only the Vitest
#                           tests, the no-emoji rule and both builds (the offline file is rebuilt for the commit)
#   VERIFY_ALL=1 bun run verify   check everything even when little changed (below)
# When the only files changed since the last full pass never reach the site or its checks (Markdown, .claude/,
# .github/, the release tooling's package.json and lockfile), either one runs just the install, formatting and lint: the rest would check the same
# files again.

cd "$(dirname "$0")/.." || exit 1

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
DIM='\033[2m'
NC='\033[0m'

QUICK=''
[ "${1:-}" = "--quick" ] && QUICK=1
STEPS='install format lint types checks release'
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
    format) ./node_modules/.bin/prettier --check --cache --cache-strategy content . ;;
    lint) ./node_modules/.bin/biome lint . ;;
    types) bun run typecheck ;;
    # run.sh's own format and lint pass is left out: the steps before it just did that
    checks)
      if [ -n "$QUICK" ]; then CHECKS='policy unit formal builds' ./tests/run.sh
      else CHECKS='smoke policy unit formal builds sweep built_site offline pages e2e' ./tests/run.sh; fi
      ;;
    release) echo "This commit releases as v$(node tools/next-version.mts) (the version the sidebar shows)." ;;
  esac
}

duration() {
  if [ "$1" -lt 60 ]; then printf '%6ds' "$1"; else printf '%3dm %02ds' $(($1 / 60)) $(($1 % 60)); fi
}

row() { ROWS="${ROWS}$(printf '%s|%s|%s' "$1" "$2" "$3")
"; }

# the files here now, as a git tree (untracked ones too, ignored ones left out)
tree_now() {
  idx=$(mktemp)
  cp "$(git rev-parse --git-path index)" "$idx" 2>/dev/null
  GIT_INDEX_FILE=$idx git add -A . 2>/dev/null && GIT_INDEX_FILE=$idx git write-tree 2>/dev/null
  rm -f "$idx"
}
VERIFIED=$(git rev-parse --git-path procademy-verified)

START=$(date +%s)
if [ -n "$QUICK" ]; then printf "\n${BOLD}Procademy: quick check before a commit${NC}\n"
else printf "\n${BOLD}Procademy: verify before pushing${NC}\n"; fi

# what changed since the last full pass: when none of it reaches the site or its checks, only the install, formatting
# and lint run, and the files count as verified for the pre-push hook
SITE_SAFE=''
last=$(cat "$VERIFIED" 2>/dev/null)
if [ -z "${VERIFY_ALL:-}" ] && [ -n "$last" ] && git cat-file -e "$last^{tree}" 2>/dev/null; then
  changed=$(git diff-tree -r --name-only "$last" "$(tree_now)")
  if [ -z "$changed" ]; then
    printf "${GREEN}Nothing changed since the last full pass: already verified.${NC}\n"
    exit 0
  fi
  if ! printf '%s\n' "$changed" | grep -qvE '\.md$|^\.claude/|^\.github/|^tools/release/(package\.json|bun\.lock)$'; then
    SITE_SAFE=1
    STEPS='install format lint'
    printf "${DIM}Only files that never reach the site changed since the last full pass (VERIFY_ALL=1 checks everything):${NC}\n"
    printf '%s\n' "$changed" | head -8 | sed 's/^/  /'
  fi
fi
TOTAL=$(echo $STEPS | wc -w | tr -d ' ')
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
# what was checked, as a git tree of every file here, so the pre-push hook (and the next run) can skip checking the
# same files again; a quick check doesn't count, since it leaves the browser checks out
if [ -n "$QUICK" ] && [ -z "$SITE_SAFE" ]; then
  printf "\n${GREEN}${BOLD}The quick check passed: ready to commit.${NC} ${DIM}(bun run verify checks everything before a push)${NC}\n"
  exit 0
fi
tree_now >"$VERIFIED"
printf "\n${GREEN}${BOLD}Everything passed: ready to push.${NC}\n"
