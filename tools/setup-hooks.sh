#!/bin/sh
# Installs the hooks in git-hooks/ (commit-msg, pre-commit, pre-push) into this clone's .git/hooks, and points
# git blame at .git-blame-ignore-revs. They are copies, not a link to git-hooks/: checking out another branch can't
# change what runs on your commits. Run it again after the hooks change (and only from a tree you trust).
# Usage: bun run setup-hooks        Remove: rm .git/hooks/commit-msg .git/hooks/pre-commit .git/hooks/pre-push

cd "$(dirname "$0")/.." || exit 1
git config --unset core.hooksPath 2>/dev/null # an earlier setup pointed git at git-hooks/ itself
HOOKS=$(git rev-parse --git-path hooks) || exit 1
mkdir -p "$HOOKS"
for h in commit-msg pre-commit pre-push; do
  cp "git-hooks/$h" "$HOOKS/$h" && chmod +x "$HOOKS/$h" || exit 1
done
git config blame.ignoreRevsFile .git-blame-ignore-revs
echo "Installed the git hooks (commit-msg, pre-commit, pre-push) in $HOOKS."
