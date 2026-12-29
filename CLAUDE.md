# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Procademy is a math practice site (Kindergarten to Calculus, plus CPM book companions and an AI tutor) that runs
entirely in the browser and is published on GitHub Pages. README.md describes every feature; CONTENT.md and CPM.md
are the authoring guides for course and book files.

**Keep README.md up to date.** It is the front page for learners, parents, teachers and developers. In the same
commit as any change a learner can see, or a change to the commands, build, tests or CI, update it:
- the feature details, and the numbers it quotes (courses, skills, CPM books and lessons, badges, the offline file's
  size), worked out from the code, not guessed;
- the Mermaid diagrams, when the flow one shows changes (the learning loop, mastery levels, spaced review, where to
  start, the tutor, what leaves the device, the seed, the CI pipeline);
- the front half stays plain, warm and short for kids and parents (CONTENT.md's wording, no emoji), and every
  diagram stays in the app's blue: its `%%{init}%%` theme variables use app.css's `--primary` tokens. Render a
  changed diagram in light and dark before committing.

**Keep the Updates page up to date.** For every major learner-facing update, add a dated entry to
`src/shell/whatsnew.ts` in the same commit. This list feeds both the Updates page (`#/new`) and the update popup.
Keep it newest first, add to the existing date if it is already listed, and link each item to the page where
learners can try it. Describe what changed in plain language.

**Docs live in the repo.** When asked to create, write or add a doc (a review, plan, report, notes), write it as a
Markdown file in `docs/` (as `docs/react-refactor-review.md`), not as a Claude Doc, an Artifact or any other hosted
document, unless the owner names one.

## Commands

Bun for packages and scripts, Node 26 (`.node-version`).

```
bun install
bun run dev              # Vite dev server, http://localhost:43127 (index.html no longer opens from file://)
bun run build            # dist/ (the published site), then tools/check-dist.mts
bun run build:offline    # public/procademy-offline.html, the one-file offline build (generated: never edit it)
bun run typecheck        # tsc over vite.config.mts and src/
bun run lint             # Biome lint (bun run lint:fix applies its safe fixes, then formats)
bun run format           # Prettier (package.json "prettier": 120 columns, single quotes, as the workflow repo); CI fails on unformatted code
bun run test             # Vitest: every skill, challenge set and CPM book, and every component (~14 s)
bun run test:components  # Vitest + Testing Library: each component on its own, in jsdom (~2 s)
bun run test:app         # Vitest + Testing Library: the app's screens and rules, area by area, in jsdom
bun run test:parity      # page snapshot, one page of each kind (headless Chrome, ~1 min)
bun run test:e2e         # Playwright journeys in Chrome only: computer and Android phone (installs only Chromium)
bun run test:sweep       # Playwright: every page at phone width (script errors, leaked text, sideways scrolling)
bun run test:live-tutor  # Playwright, by hand only: the tutor, files and pictures against the real free services
bun run test:all         # tests/run.sh: everything, as CI runs it (~2 min)
bun run verify           # tools/verify.sh: install, format, lint, types, then tests/run.sh, with a summary (pre-push, ~5 min)
bun run verify:quick     # before each commit: install, format, lint, types, Vitest, no-emoji and both builds (~1.5 min)
```

Single tests:

```
node tests/content.mts src/courses/int2.ts                 # one course file while writing it (prints PASS/FAIL)
node tests/cpm.mts src/cpm/int2.ts                         # one CPM book
bunx vitest run --project unit -t "math7.add-negatives"    # one skill
SEEDS=2000 bun run test                                    # more seeds per skill
bunx playwright test practice/practice-set --project=chromium   # one scenario file
bunx vitest run --project parity tests/parity/pages.test.ts
```

Accepting an intended change: `bunx vitest run --project parity -u` (page snapshot). There is no screenshot
test: look at visual changes yourself (below). After route changes,
regenerate `docs/FEATURES.md` with `bun run inventory`.

## UI and UX come first

The owner is very particular about UI and UX; it is the highest priority, above speed of delivery. For any change a
learner can see:
- **Look at it before calling it done**: screenshot it in the real app (dev server) on a phone and a computer, in light and dark, and check spacing, alignment, sizes and states (hover,
  focus, pressed, disabled, empty, loading, error). Tests passing is not enough.
- **Check fixes in a real browser when needed**: when a fix depends on real interaction (clicking, hover, focus,
  saved settings, window size) or a report came from a real browser, open `bun run dev` in Claude in Chrome and
  go through it as a learner would.
- **Never accept a snapshot difference unseen**: review each changed page before `-u`, and look at it in the
  browser; say what changed and why in the hand-back.
- **Match what is there**: colors, radii, shadows and fonts from app.css tokens (Tailwind's `tw:` utilities map to
  them), the icon set in `ICONS.svg`, the wording rules in CONTENT.md (plain, warm, buttons that say what they do).
- **Nothing jumps or flashes**: no layout shift while loading, no unstyled moment (see the loading screen in
  index.html), motion that respects reduced-motion.
- **Everyone can use it**: keyboard reachable with a visible focus ring, real labels and roles, readable contrast
  in both themes and in high contrast, touch targets big enough on a phone.
- **When unsure about a design choice, show options** (screenshots or a quick mock) and ask, rather than picking
  one silently.

## Architecture

**A question is a pure function of (skill id, seed).** `src/core/rng.ts` seeds from `skillId + ':' + seed`, and
`ACADEMY.question()` (`src/core/content.ts`) rebuilds the question from it. Saved progress keeps only seeds: missed
questions in Review, challenge links, worksheet set codes and printed sheets all rebuild from them. Editing an
existing skill's `make()`, or the order of its `rng` calls, changes questions people have already saved or shared.

**Load order and globals.** `index.html` loads one plain script, `src/shell/boot.js` (theme, text size and the
`booting` class before the first paint), then one module, `src/main.ts`: app.css, the Firebase config,
`src/app-modules.ts`, then `startShell()` (`src/shell/shell.ts`: the page frame and the router). `app-modules.ts` lists every part in the order it must
run. Most parts are still classic IIFEs that put one object on `window` (STORE, ENGINE, VIEWS, DRAW, TUTOR…) and
read earlier parts from there; `src/core/globals.ts` puts the typed core (RNG, M, ACADEMY) on `window` for them.
Course (`src/courses/`) and CPM (`src/cpm/`) files import the core directly. Shapes are in `src/core/types.ts`.

**Routing** is hash-based, through react-router's `HashRouter` (`src/shell/router.tsx`). The table is
`src/shell/route-table.ts`: each route keeps its original regex (which gives the view its arguments, exactly as
before) next to its react-router pattern, all case-sensitive; `tests/unit/routes.test.ts` checks the two agree for
every address. Pages still draw into `#main` through `LegacyScreen`; `src/shell/page-flow.ts` does what happens
around each page (title, scroll memory, loading a tool first). The router hears an address change from the
hashchange listener `shell.ts` adds (`hearAddress`), so pages draw in the same order as before. Tools load on first use
through `LAZY` (dynamic imports, each its own chunk). Which tools a route needs is found by searching the route
function's source for the tool's global name (`missingFor`), so a route must name its tool's global, e.g.
`CALC.page(…)`.

**Saved data** is one localStorage key, `procademy.v1` (shape: `Learner` and `blank()` in `src/core/store.ts`), plus a few
`procademy.*.v1` side keys. Accounts sync the same JSON to Firestore (`firestore.rules`), and move links carry it
in the URL fragment. `tests/fixtures/learner.json` is a record of today's formats that every later version must
still read.

**Build and security.**
- `index.html`'s CSP forbids inline scripts, `unsafe-eval` and inline handlers; inline styles are allowed.
- `vite.config.mts` keeps `boot.js` a plain copied file and leaves every non-module tag in `index.html` alone.
- The build writes the file list and version into `public/sw.js` (`[/* build:shell */]`).
- `tools/check-dist.mts` fails the build on an inline script, a missing chunk, or a file sw.js wouldn't cache.
- `vite build --mode offline` produces one bundle that `tools/build-offline.mts` inlines into a single page, each
  script allowed by its SHA-256 hash.
- The tutor worker must stay a separate file: the CSP allows workers from `'self'` and `blob:` only.
- CDN imports (WebLLM, PDF.js, Firebase) use `import(/* @vite-ignore */ url)`.

**Content rules** (CONTENT.md, enforced by the checks): no emoji or pictographs anywhere (`tests/formal.mts`;
icons come from `ICONS.svg`, counting pictures from `M.items`); no HTML tags inside `<svg>`; wrong choices are real
mistakes, of similar length to the answer; every skill should have a `verify()` that works the answer out a
second way. Plain, warm wording, American spelling, buttons that say what they do.

## Tests

**Small, reusable components, each tested on its own.** Build features from small components (the kit in `src/ui/`,
small typed modules) and give each one its own focused unit test (Vitest, as `src/ui/*.test.tsx` do for the
kit): its markup, states and behavior, checked in isolation. E2E journeys are only for how those components work
together: don't use a journey to cover a component's own cases, and don't add one where a unit test would do.

**Component tests** (Vitest project `component`): `src/**/x.test.tsx`, beside the component, with Testing Library
(`@testing-library/react`, `user-event`, `jest-dom`, set up in `tests/setup/components.ts`) in jsdom. Find things by
role, label and words (`getByRole('button', { name })`), act with `userEvent` (click, type, keyboard), and check what
a person gets: names, states (`pressed`, `checked`, `expanded`), focus, what a handler was called with. Fake timers
(`vi.useFakeTimers()`) for anything that waits. A new kit component comes with its test file.

**App tests** (Vitest project `app`): `tests/app/<area>/<feature>.test.ts`, the whole app in jsdom
(`tests/setup/app.ts` starts it fresh for each file through `tests/setup/app-entry.ts`: every tool, the store in memory,
no Firebase), driven with the same Testing Library style, with `go('#/route')`, `page()`, `user`, `hook()` and friends
from `tests/app/helpers/index.ts`. Area folders hold only tests; what they share is in `tests/app/helpers/`, one file
per topic (`player.ts`, `learners.ts`, `courses.ts`, `tools.ts`, `navigation.ts`, `engine.ts`…) and the stand-ins for
outside services in `helpers/stand-ins/` (accounts, Firebase, the tutor's AI, the topic AI): a helper two files need
goes there, never a copy. Tests in a file share that one app in order; files share nothing and run in parallel, so each
file sets up what it needs (`STORE.reset()`, `returningLearner()`). jsdom has no CSS or layout: a check of sizes,
positions or computed styles belongs in a Playwright scenario, and something CSS would hide on a phone (the tab bar's
menu) is still in the page, so scope queries (`within(header)`). What jsdom lacks that every browser has (scrolling,
observers, `<dialog>`, blob: addresses, `Blob.stream`) is filled in once, in `tests/setup/browser-gaps.ts`, not in a
test file; what only some devices have (vibrate, share, a voice) a test stubs itself. A page that needs a canvas just
to work (the calculator's graph screen) gets `blankCanvases()` from the helpers; what a canvas actually draws is
checked in Playwright. These took over every check of the old in-browser
`tests/suite.html` (removed), one test per old check, titled with its message.

**Leave nothing running after a test run.** When `verify`, `tests/run.sh`, Vitest, Playwright or a one-off check
finishes (passed, failed or stopped), close every process it opened: headless Chromes (and their helper processes),
Vite dev and preview servers, Vitest and Playwright workers. `tests/run.sh` stops its dev server on exit and
`tests/lib/chrome-profile.mts` ends the Chromes it started, so a new check must clean up the same way. Afterwards, check
with `ps -Ao pid,etime,command | grep -iE 'headless|remote-debugging|vite|vitest|playwright' | grep -v grep` and end
any leftover that the run started (not the owner's own browser or editor).

- **Content rules**: `tests/lib/checks.mts`, run by Vitest (`tests/unit/`) and the CLIs `tests/content.mts` and
  `tests/cpm.mts`. Course files are found through `src/app-modules.ts`; a check that finds nothing fails.
  `tests/unit/verify-strength.test.ts` hands every `verify()` wrong answers and fails one that accepts any
  (`WRONG_SEEDS=200 bun run test` for more seeds).
- **Sweep** (`tests/e2e/sweep/every-page.sweep.ts`, Playwright project `sweep`): every address in `tests/lib/routes.ts`
  at phone width in the built site (every tool loaded first), for script errors, leaked "undefined"/"NaN" text and
  anything wider than the screen. The addresses are dealt into parts, one test each, so workers share them. It runs
  on the real clock: under the journeys' stopped clock an error thrown in a timer reaches neither the page nor
  Playwright.
- **Parity** (`tests/parity/`), the safety net for the framework migration. It drives the real `index.html` with a
  frozen clock, seeded randomness, UTC, reduced motion, no network beyond localhost, and the fixture learner.
  - `pages.test.ts` snapshots every page's headings, controls and text fingerprint.
  - New routes need an address in `tests/lib/routes.ts`.
- **E2E** (`tests/e2e/`): Playwright against `vite build` + `vite preview`, in Chrome only (desktop and Pixel 7;
  only Chromium is installed, locally and in CI). Journeys only check that components work together (see above).
  - `scenarios/<area>/<feature>.e2e.ts`: one small file per feature (onboarding, practice, home, courses, cpm,
    settings, tools, links, layout), tests grouped with `test.describe` and their shared start in `beforeEach`.
    Import from `../../utils/index.ts`.
  - `helpers/`: one class per file. `PageHelper` (fixture `pageHelper`) opens a page and waits until it is drawn
    (`goto`, `reload`), finds the parts every page shares (`getMain`, `getHeading`, `getRegion`, `getDialog`,
    `getWhatsNew`), fills and picks (`fillTextBox`, `selectComboOption`, `clickButton`) and moves the clock
    (`setTime`); `PracticeHelper` (`practiceHelper`) reads and answers the question on screen (`currentQuestion()`,
    the only peek inside the app); `TutorHelper` (`tutorHelper`) opens the tutor panel (`open()`, `panel`) and stands
    in for the free AI services (`standInAnswers()`). Anything else goes through `pageHelper.page`. A step two scenarios share becomes
    a helper method, not a copy.
  - `utils/`: the `test` with its fixtures (`fixtures.ts`: a context per test, the stopped clock, no network beyond
    this computer, and the `learner`, `'new'` or `'sam'` from `tests/fixtures/learner.json` via
    `test.use({ learner: 'sam' })`), and `LINKS`.
  - Every test stands alone (its own context and saved progress, no order between tests), so Playwright runs them
    all in parallel: keep tests short and independent rather than one long journey. A test for one kind of device
    is tagged `{ tag: PHONE }` or `{ tag: COMPUTER }` (each project leaves the other's out) instead of skipped.
  - Locate by role, label and visible text (`.filter({ visible: true })` where the sidebar duplicates text), so
    tests survive a screen being rebuilt.
- **Live checks** (`tests/live/*.live.ts`, `playwright.tutor.config.ts`): the tutor, unlimited mode, reading files
  and the picture AI against the real free services, in the built site with its security policy on, one at a time in
  Playwright's full Chromium (its headless shell has no WebGPU). By hand only (`bun run test:live-tutor` or
  `./tests/run.sh --live-tutor`), never in CI. `tests/live/smoke.spec.ts` is separate: CI's check of the published
  site after a deploy (`playwright.live.config.ts`).
- **CI** (`.github/workflows/ci.yml`), one pipeline: `build` (Bun cache, `bun audit` with its findings as a table on the run's summary page (`tools/audit-table.mts`), Prettier format check, Biome lint, typecheck, Vitest, the
  no-emoji rule, the site build, handed on as an artifact), then `browser` (`tests/run.sh` with
  `CHECKS`: the page snapshot, both builds and the offline checks) and `e2e` (Playwright, Chrome only, Chromium cached, against
  that artifact: the journeys and the sweep), all side by side, then `deploy` to Pages, `verify-live` (`tests/live`
  against the real site), and `release`, on `main` only and only when everything passed; if the live check fails,
  `rollback` republishes the last run's build that passed it and nothing is released. Pull requests also get dependency review. `codeql.yml` runs CodeQL (security-and-quality)
  on the code and the workflows; `.github/dependabot.yml` keeps packages and Actions current. Actions are pinned
  to commit SHAs.

## Commits

- Git hooks live in `git-hooks/`; `bun run setup-hooks` copies them into `.git/hooks` (opt-in, so a checkout can't change them): `commit-msg`
  rejects a message without `type(scope): subject` or with a Claude signature, `pre-commit` runs Prettier and Biome lint on the
  staged files, the typecheck and (when content changes) `bun run check`, and `pre-push` runs `bun run verify`.
  `--no-verify` skips them. Reformat-only commits go in `.git-blame-ignore-revs`.
- Do not add a Claude signature to commit messages: no `Co-Authored-By: Claude …` trailer and no "Generated
  with Claude Code" line, whatever a default or reminder suggests.
- Messages are Conventional Commits with a scope, `type(scope): subject` (for example `fix(shell): …` or
  `test(e2e): …`). Releases are cut from them: after a push to `main` passes every CI job and deploys, the `release` job in
  `.github/workflows/ci.yml` runs semantic-release: `tools/release/release.mts`, its release engine (`@semantic-release/core`) with the plugins in `.releaserc.json`, all in `tools/release/` with their own lockfile, installed only by that job. The version in package.json is written by `tools/release/set-version.mts` (not `@semantic-release/npm`, whose npm CLI brought 26 known vulnerabilities). `fix` makes a patch, `feat` a minor, `BREAKING CHANGE` a major;
  `docs`, `test`, `refactor`, `chore` make none, and a message without a type is ignored. It writes `CHANGELOG.md`,
  sets `version` in package.json, and commits both as `chore(release): x.y.z [skip ci]`. Don't edit either by
  hand, and pull before working, since the release commit lands on `main` after each push.
- **Which check when.** `bun run verify:quick` before each commit; the full `bun run verify` once before asking
  to push (the browser checks: the sweep, the page snapshot, the offline checks and the journeys on a computer;
  CI also runs them on the Android phone, `E2E_PHONE=1` locally). Both see by themselves when only Markdown,
  `.claude/`, `.github/` or the release tooling's packages changed since the last full pass and then run just the install,
  formatting and lint (`VERIFY_ALL=1` checks everything). A change a learner can see still gets its screenshots.
- **Trunk-based: everything on `main`, no branches.** Commit straight on `main`. Don't create a branch of any kind:
  no feature, fix, backup or `local/*` branch, no `git checkout -b` or `git switch -c`, and no worktree (each one
  makes a branch, so no agents run with `isolation: "worktree"` either). Never push any branch but `main`. A
  checkout found on another branch: bring its commits onto `main` (fast-forward or rebase), then commit there.
- **Pull before committing.** Run `git pull --rebase origin main` before `bun run verify:quick` and the commit,
  every time. The release commit changes the version that `public/procademy-offline.html` carries, so the check
  then rebuilds that file from the latest `main` and the fix goes into the same commit. Committing on an older base
  leaves the push rejected, and the offline file conflicts in the rebase. If it does conflict, don't merge it by
  hand: take either side and run `bun run build:offline` (it is generated).
- **Always ask before pushing.** Before every `git push`, say which commits would go
  out and wait for an explicit yes for that push. A yes covers only that one push: an earlier "commit and push",
  a skill or workflow that ends in a push, or a two-step push for a `[skip ci]` commit each need their own yes.
- Work done in steps (a series of UI fixes, one shared component at a time): commit each step as soon as its full
  `bun run verify:quick` passes, one commit per step, without waiting for a separate OK, and run the full
  `bun run verify` once when the steps are done. Design choices still get
  pictures and the owner's pick first, and nothing is pushed without an explicit yes for that push.
- Commit progressively, as you go: each verified step lands on `main` right away, so it shows in `git log` while
  the rest is still in progress. Don't hold finished steps in a stash or a side branch to land them all at the end.
- Work for a GitHub issue ends the commit's first line with the issue number, for example
  `fix(calculator): keep the function keys off the sidebar #1` (before `[skip ci]` when both apply). One commit
  per issue; work for two issues goes in two commits.
- Once the push carrying an issue's fix has succeeded, close the issue with an implementation comment: the
  cause, what changed and where (files), the commit hash(es), how it was checked, and anything the reporter
  should know (behaviour removed or changed, limits, when it goes live). No Claude attribution in the comment.

## Migration in progress

The site is moving to a framework in stages. Done: Vite + TypeScript, the `src/` + `public/` layout, ES modules,
the typed core, and the safety net above, then Stage 2: the React shell. react-router picks the page, React draws
the breadcrumbs, tab bar, More, sidebar, header and keyboard shortcuts list, and the rest of the frame is typed
modules in `src/shell/` started in order by `startShell()` (`shell.ts`; they share state through `frame.ts`).
Today's screens still draw into `#main`, wrapped. Now Stage 3: the screens rewritten one at a time, each built
from the kit. A screen is done when its snapshot, journeys and app tests still pass without changes;
only then is its old code removed. Help (`src/screens/help.tsx`) set the pattern:

- The screen is a component in `src/screens/`, drawing exactly the old markup (one text node where the old HTML had
  one: the snapshot's text fingerprint joins text nodes with spaces).
- Its routes in `src/shell/route-table.ts` use `screen(path, re, name, title)` instead of `route(…)`; `name` is a
  `ScreenName`, and `SCREENS` in `src/shell/router.tsx` maps it to the component with the route's match. The
  router draws it straight into `#main` through a portal (no wrapper element), and `page-flow.ts` does the rest
  as for every page. Anything else it needs comes from there too (Courses gets `lastCourses` from `page-flow.ts`,
  the filter last chosen), and a screen with state of its own is keyed by its address (`key={m[0]}`) so each
  address draws it afresh, as innerHTML did. State it works out once per drawing goes in a `useState` initializer.
- Handlers keep the old timing: where a test reads the page straight after an event (typing in a search box,
  a filter), the screen updates with `flushSync`, so the page has changed before the event returns, and a listener
  the old page put on an element itself (an `input` event a script sends doesn't bubble) is added there natively in
  a layout effect (`src/screens/courses.tsx`, `src/screens/cpm-home.tsx`).
- Markup that pages still drawn the old way share (Courses' course and book cards, CPM's lesson rows, which Home and
  search draw too) stays a string helper in its view until those pages move: the screen draws the element around
  it (and hides it) and puts the helper's HTML inside with `dangerouslySetInnerHTML`. That HTML is the app's own,
  escaped where it holds saved text.
- `SCREEN_WAS` in `tests/unit/routes.test.ts` names the old view it replaced, with the same arguments.
- A screen still being finished keeps its old page on the route (`screen(…, crumbs, old)`): the router draws the old
  page until the screen is switched on, which only happens once it passes everything. To preview it while it is
  finished, list its name in `localStorage['procademy.preview.v1']` (`'["practice"]'`) and reload; to run the checks
  against it, `PREVIEW=practice` before `bun run test:app`, `bun run test:parity` or `bun run test:e2e`. The practice
  screen (`src/screens/practice.tsx`) is in this state.
- Data the screen shares with pages still in views.js (search, All pages) stays there and is read through
  `VIEWS._h` (typed in `src/legacy-globals.d.ts`), as Tools (`src/screens/tools.tsx`) reads its tool list.
- `bun run inventory` then ticks its row in `docs/FEATURES.md` (from the table: a route with a screen is ticked).

Tailwind (`src/styles/tailwind.css`) is set up for new screens and not loaded yet:
utilities use the `tw:` prefix (app.css already has `.grid`, `.card`, `.row`…), there is no preflight, and
colors come from app.css tokens.

Screens are built from the shared kit in `src/ui/` (`Icon`, `Button`, `ButtonRow`, `ButtonLink`, `Card`, `Chip`,
`ChipButton`, `Level`, `Field`, `SearchBox`, `Switch`, `Segmented`, `SegmentedRow`, `Tabs`, `Sheet`, `Dialog`, `toast`,
and the practice player's `QuestionDots`, `Keypad`, `NumberLine`), not hand-written class strings: each component
draws exactly the markup and app.css classes the old helpers write, with the accessibility built in. `tests/unit/ui.test.ts` checks that markup against the old helpers, and
`src/ui/gallery.html` (`bun run dev`, then `/src/ui/gallery.html`) shows every component and state in light and dark.
A new look or variant goes into the kit (and the gallery) first, never into one screen.
