---
name: bun-update
description: Routine dependency and security upkeep for Procademy. Bumps the npm packages in every package.json (with Bun) to their newest minor and patch releases, bumps the SHA-pinned GitHub Actions, fixes vulnerable packages and CodeQL code-scanning alerts so they close, keeps README.md's version badges in step, closes the open Dependabot pull requests, and ends with a table of every `bun audit` finding and a list of the breaking (major) updates it left for the owner to weigh. Use it when the owner types /bun-update, or asks to update, bump or refresh packages, dependencies or GitHub Actions, to clear security, vulnerability, `bun audit` or code-scanning alerts, or to deal with Dependabot PRs, or to see which packages have breaking updates waiting, even if they ask for only one of these parts.
---

# bun-update

One pass of upkeep in five parts: packages, GitHub Actions, vulnerabilities and code scanning, Dependabot's pull
requests, then a list of the breaking updates left for the owner. Do them all unless the request names fewer.
README.md's version badges follow whatever changed. Each finished part becomes its own commit on `main`. Nothing
is pushed: the owner pushes when they choose.

The repo's CLAUDE.md rules still apply throughout. The ones this skill hits most: pull before committing, a full
`bun run verify:quick` before each commit (and a full `bun run verify` before the hand-back), Conventional Commits with a scope and no Claude signature, never touching the
order of `rng` calls in a skill's `make()`, and never pushing without the owner's word.

The helper scripts print a report on their own, and change files only with `--write`:

- `node .claude/skills/bun-update/scripts/npm-bumps.mts`: every package.json git tracks (`.`, `relay`, `tools/release`)
- `node .claude/skills/bun-update/scripts/action-bumps.mts`: every `uses:` line under `.github/`
- `node .claude/skills/bun-update/scripts/readme-badges.mts`: README.md's version badges (`node-26`, `bun-1.4`, and
  any badge named after a package), checked against `.node-version`, CI's `bun-version` and the package.json files
- `node tools/audit-table.mts` (in the repo's `tools/`, since CI writes the same table to each run's summary
  page): `bun audit` in every folder with a bun.lock, as one Markdown table, one row per advisory. It shows the
  version installed, which of the folder's own dependencies brings the package in, and what would fix it. It never
  changes anything. `--save=<file>` keeps the findings and `--since=<file>` adds the ones gone since then as "fixed
  this run"

The first two hold back releases less than 3 days old, so a hijacked release has time to be found and pulled
before it lands here. `--allow=<name>` skips that wait for one package or action (`owner/repo` for an action), and
`--min-age-days=N` changes it. Use `--allow` when a held-back release fixes a security problem. Neither takes a
major. For a 0.x package a minor counts as a major, since semver treats it as breaking. Each report ends with a
"Breaking updates not taken" section, which part 5 turns into the owner's list.

## 0. Take stock first

Look at everything before changing anything, so the questions for the owner can go in one message instead of
several interruptions.

```sh
git status --short                 # anything listed that isn't yours: see the first point below, before pulling
git pull --rebase origin main
node .claude/skills/bun-update/scripts/npm-bumps.mts
node .claude/skills/bun-update/scripts/action-bumps.mts
node .claude/skills/bun-update/scripts/readme-badges.mts
node tools/audit-table.mts --save="${TMPDIR:-/tmp}/bun-update-audit.json"
gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open&per_page=100' --jq '.[] | {n: .number, pkg: .dependency.package.name, manifest: .dependency.manifest_path, sev: .security_advisory.severity, ghsa: .security_advisory.ghsa_id, fixed_in: .security_vulnerability.first_patched_version.identifier}'
gh api --paginate 'repos/{owner}/{repo}/code-scanning/alerts?state=open&per_page=100' --jq '.[] | {n: .number, rule: .rule.id, sev: (.rule.security_severity_level // .rule.severity), path: .most_recent_instance.location.path, line: .most_recent_instance.location.start_line, msg: .most_recent_instance.message.text}'
gh pr list --author app/dependabot --state open --json number,title,url
```

- **Changes in the working tree that aren't yours** (another session's work): stop and ask the owner to
  commit or finish it first (no worktree: CLAUDE.md keeps all work on `main`, with no branches). `verify` rebuilds
  `public/procademy-offline.html` from the working tree, so it would bake their unfinished code into your commit.
  Never stash, reset or commit their files, and stage your own files by path, never with `git add -A`.
- **Dependabot alerts answering 403 "disabled"**: the repository has them turned off. `bun audit` is then the
  source for vulnerable packages. Say so once in the hand-back; don't change repository settings.
- **A badge that is already wrong** before you change anything: fix it on its own with
  `readme-badges.mts --write`, committed as `docs(readme): match the version badges to the versions in use`.
- **Questions for the owner**, asked together in one AskUserQuestion: each vulnerability that has no fix (whether
  to ignore it in `bun audit`), and each code-scanning alert you believe is a false positive. Carry on with
  everything else while they decide. Majors are not a question here: they go in the list at the end (part 5), so
  the owner can weigh them all at once.

## 1. Packages: minor and patch

```sh
node .claude/skills/bun-update/scripts/npm-bumps.mts --write
AGE=--minimum-release-age=259200                                  # 3 days, as the scripts hold back
bun install $AGE                                                  # the site
bun install $AGE --cwd relay                                      # the tutor relay, if its package.json changed
bun install $AGE --cwd tools/release --ignore-scripts             # the release tooling, if it changed (as CI installs it)
```

Exact pins stay exact and `^` ranges keep their `^`: the script only rewrites the version. The
`--minimum-release-age` matters: a `^` range (as in `relay`) resolves to the newest release in range, and the
packages that come in through an updated one are resolved afresh, so without it `bun install` would take releases
the script held back. A package taken with `--allow` goes in `--minimum-release-age-excludes=<name>` as well.

- When `@playwright/test` moved, run `bunx playwright install chromium` before verify, or the browser tests run
  against a browser the new version doesn't know.
- When `verify` fails after the bumps, find the package that caused it by putting half of them back at a time.
  Keep the rest, and report the one held back with the error it gave. An offline check failing with a Content
  Security Policy hash error comes from the bundle: `tools/build-offline.mts` inlines it under a SHA-256 hash, and
  the HTML parser rewrites some characters before hashing (a NUL becomes U+FFFD), so look for those first. A
  small, clearly correct fix to the code is fine, such as a real problem a newer Biome or TypeScript catches.
  Don't bend the code around a package for a routine bump.
- When a Prettier bump changes formatting: run `bun run format`, commit the result on its own as
  `style(format): reformat for prettier x.y.z`, then add that commit's hash to `.git-blame-ignore-revs` in the next
  commit, as CLAUDE.md asks for reformat-only commits.

One commit per folder that changed, each after `bun run verify:quick` passes, staging `package.json`, `bun.lock`
and the offline build if the check rebuilt it. A change only to `tools/release`'s package.json and lockfile, or to
`.github/`, needs just the install, formatting and lint, and verify sees that by itself. `tools/release` runs
`release.mts` (the release engine, `@semantic-release/core`), not the `semantic-release` command, whose default npm
plugin would bring the npm CLI and its bundled vulnerabilities back: don't add either. Once every part is committed, run the full
`bun run verify` (the browser checks) before the hand-back; if it fails, find the commit that caused it and fix
it in a new one. Put each package's old and new version in the body:

```
chore(deps): bump the site's packages to their latest minor and patch releases

- vite 8.4.2 -> 8.4.4
- typescript 7.0.2 -> 7.1.2
```

Use the scope `deps` for the site, `relay` for `relay/` and `release` for `tools/release/`. If README.md quotes
the offline file's size and the bumps moved it, update the number in the same commit.

## 2. GitHub Actions

```sh
node .claude/skills/bun-update/scripts/action-bumps.mts --write
git diff .github
```

Each action moves to the newest release in its own major, pinned to the commit its tag points at, with the
`# vX.Y.Z` comment updated to match. The script reads that commit through `gh`, so it comes from the action's own
repository and never from a fork. Nothing local can run a workflow, so read each updated action's release notes
(`gh release view <tag> -R <owner/repo>`) for removed inputs or runtime changes before committing. The push's CI run
is the real test. After `bun run verify:quick` passes (for workflows alone it runs only install, format and lint):

```
ci(deps): bump GitHub Actions to their latest minor and patch releases

- github/codeql-action v4.39.6 -> v4.39.7 (fixes GHSA-r4rr-x8p7-qv2x)
- actions/upload-pages-artifact v5.0.0 -> v5.0.1
```

## README.md's version badges, with every commit that moves a version

Before each commit in parts 1 to 3, run `node .claude/skills/bun-update/scripts/readme-badges.mts --write`. If it
changed README.md, check `git diff README.md` and put it in that same commit, as CLAUDE.md asks for README
numbers. It fixes the badge and the same version written in the text after the badge's name ("Node 26 and Bun
1.4"). Badges whose value moves by itself (CI, CodeQL, the release, the site) need nothing. It says "no source
found" for a version badge it can't match to anything. Check that one by hand.

## 3. Vulnerabilities and code scanning

The goal is alerts that close because the problem is gone, not alerts dismissed to bring a number down.

### Vulnerable packages

Work through the rows of the audit table from part 0. Its Fix column says which of the cases below each one is.
CI's `bun audit` at the root fails the build, so the site must end clean:

1. Run `bun audit fix --dry-run --cwd <dir>` first. Apply `bun audit fix --cwd <dir>` only if the dry run fixes
   something and lists no downgrade.
2. If a direct dependency has a fixed release in its own line, take it, without the 3-day wait:
   `npm-bumps.mts --write --allow=<name>`.
3. If the vulnerable package comes in through another package (it is transitive), pin the patched version, in the
   same major, under `"overrides"` in that folder's package.json. Then `bun install` and run `bun audit` again.
4. Some can't be fixed this way: a package bundled inside another one (no override reaches it), a fix that only
   exists in a new major, or no fix published at all. First ask whether this repo needs the package that brings it
   (`bun why <pkg>` shows the chain). `tools/release` once carried 26 advisories in `tar`, `glob`, `minimatch` and
   `promzard`, bundled inside the npm CLI that `@semantic-release/npm` brought only to write one line of
   package.json; dropping that plugin for `tools/release/set-version.mts` cleared them all. That is a change of
   approach, so it goes in part 5's list for the owner, not in this run. Otherwise leave these as they are. When a
   major would fix one, note the advisories against that major for part 5's list. When there is no fix, it goes in
   the owner's questions: `bun audit --ignore <GHSA>` needs their yes.

Commit as `fix(deps): ...` with the advisory IDs in the body, so the release notes record the fix. If Dependabot
alerts are on, they close by themselves once `main`'s lockfile no longer holds the vulnerable version, which
happens after the push. Dismiss one only with the owner's yes, giving the reason and a sentence on why:
`gh api -X PATCH repos/{owner}/{repo}/dependabot/alerts/<n> -f state=dismissed -f dismissed_reason=<fix_started|inaccurate|no_bandwidth|not_used|tolerable_risk> -f dismissed_comment='...'`.

### Code-scanning (CodeQL) alerts

Group the open alerts by rule, read each location, and fix the code. CodeQL skips `tests/`, `tools/`, `dist/` and
the offline build (`.github/workflows/codeql.yml`), so alerts only ever point at shipped code. Make one commit per
rule, or per area when one rule spans several areas, as
`fix(<area>): <what changed> (code scanning: <rule id>)`. Two rules this repo has already met:

- **`js/useless-assignment-to-local`**, usually a `let x = 10` that a `do … while` loop always overwrites in a
  course's `make()`. Drop the starting value (`let x: number;`) and leave the loop alone. Questions are rebuilt
  from seeds, so the diff must not add, remove or move any `rng` call, or every saved and shared question for that
  skill changes. Check with `node tests/content.mts src/courses/<file>.ts`.
- **`js/incomplete-multi-character-sanitization`**, a one-pass tag strip such as `.replace(/<[^>]*>/g, '')`. Use
  `M.untag` from `src/core/math.ts` (or `untag` imported from it in typed modules). It strips until nothing changes.
  Wrap it in `M.esc` when the result goes into HTML or an attribute. What the learner reads must not change.

A security fix shouldn't change what learners see. If the page snapshot (`test:parity`) changes, stop and look at
the page before going on (CLAUDE.md: never accept a snapshot difference unseen).

Fixed alerts close by themselves when CodeQL next analyzes `main`, which happens after the push. They can't be
closed by hand as fixed. Dismiss only a real false positive, after the owner agrees, with the reason and one
sentence on why the code is safe:
`gh api -X PATCH repos/{owner}/{repo}/code-scanning/alerts/<n> -f state=dismissed -f 'dismissed_reason=false positive' -f dismissed_comment='...'`
(the other reasons are `won't fix` and `used in tests`).

If an open GitHub issue is about one of these alerts or packages, end the fixing commit's first line with `#<n>`.
The issue is closed after the push, as CLAUDE.md describes.

## 4. Dependabot pull requests

Once the commits above exist, close every open Dependabot PR with a comment saying what happened to it, so its
history makes sense later:

```sh
gh pr close <n> --comment "<comment>"
```

- **Its updates were taken** (or newer ones were): "Superseded by `<short sha>` (bun-update): vite 8.4.2 -> 8.4.4,
  .... It reaches main with the next push." If one of its versions was held back by the 3-day wait, say so. A
  later run or a later Dependabot PR brings it.
- **A major**: close it with "Major update, not taken by bun-update; it is in the list of breaking updates for the
  owner to weigh." Dependabot won't offer that version again, but it will offer the next one. Note the PR's number
  against its row in part 5's list, so the owner can reopen it.

## 5. Breaking updates for the owner

Once everything above is committed, run the two version scripts again in report mode. Their "Breaking updates not
taken" sections now list exactly what is left: majors, and minors of 0.x packages, for packages and actions. Turn
them into one list the owner can think through. For each row:

- **What breaks**: read the release notes or changelog for every major it crosses, not only the newest
  (`gh release view v26.0.0 -R semantic-release/semantic-release`, or the repo's CHANGELOG.md through
  `gh api repos/<owner>/<repo>/contents/CHANGELOG.md --jq .content | base64 -d`). Keep only what matters here:
  a newer Node or Bun required, and options, APIs or defaults that changed. Search this repo for each one
  (`grep -rn`), so the row says whether Procademy uses it.
- **Why take it**: vulnerabilities it would fix (from part 3), anything this repo is waiting on, or "nothing
  pressing".
- **Effort**: "drop-in" (nothing here uses what changed), "small" (name the files to touch), or "real work"
  (say why).

Change nothing in this part: the owner decides. If they later pick one, make it its own commit
(`chore(release): bump @semantic-release/github to 14.0.0`) after a full verify. A major of a tool is not a breaking
change for the site, so the message gets no `!` and no `BREAKING CHANGE:` footer: those would cut a major release
of Procademy.

## Hand-back

Keep the summary short and in plain words, then end with the two tables:

- packages and actions moved (from -> to), and those held back by the 3-day wait;
- README badges changed, if any;
- vulnerabilities fixed, with the commit (the **bun audit** table below has every finding);
- code-scanning alerts fixed (they close after the push and CodeQL's run), and any dismissed, with why;
- the Dependabot PRs closed, by number;
- the commits not yet pushed (`git log --oneline origin/main..main`). Pushing is the owner's call: don't push, and
  don't press for one;
- then, under the heading **bun audit**, the audit table as it stands after the run:
  `node tools/audit-table.mts --since="${TMPDIR:-/tmp}/bun-update-audit.json"`. Above
  it, write one plain sentence on where things stand (which folders are clean, and why the rest can't be fixed
  yet). Paste the script's table and its summary lines as they are, every row, since the owner asked for the
  detail. If a part 5 major would clear some rows, say which;
- last, under the heading **Breaking updates to think about**, part 5's list as a table, packages first, then
  actions. If there are none, say so in one line:

| Package | Where | Now -> newest | What breaks | Why take it | Effort |
| --- | --- | --- | --- | --- | --- |
| @semantic-release/github | tools/release | 13.0.2 -> 14.0.0 | (the changes this repo would feel) | (advisories it fixes); was PR #16 | drop-in, small: (files), or real work: (why) |

Then stop whatever the checks left running: `ps -Ao pid,etime,command | grep -iE 'headless|remote-debugging|vite|vitest|playwright' | grep -v grep`.
End only what this run started. Leave the always-on dev server (launchd `com.procademy.dev`, port 43127) and the
owner's own apps alone.

## After the owner pushes

If the owner asks for a check after the push, or a later run finds this one's commits on `origin/main`:

- watch CI and CodeQL on `main` (`gh run list --branch main --limit 5`, then `gh run watch <id>`);
- list the code-scanning alerts again. Every alert this run fixed should now be `fixed`. One that is still open
  wasn't really fixed: go back to it;
- close any GitHub issue the fixes covered, with an implementation comment: the cause, what changed and where, the
  commit hashes, how it was checked, and when it goes live.
