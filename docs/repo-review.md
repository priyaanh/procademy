# Repo review

Review of the whole repository at `c12ab80` (main, level with origin), 16 December 2026: 516 tracked files, 210 of
them in `src/`. It covers correctness bugs, security and privacy, build, tests and CI, drift from the project's own
rules, browser checks still outside Playwright, and what to optimize or refactor. Each finding was traced in the
code or shown by a run; anything that could not be confirmed is marked so.

**Status on 17 December (`2669583`, pushed):** Done: the layout fixes (merged, below), leftover row 10, and row 5
in part. Correctness row 14 is fixed on `fix/bug-sweep-2`, which is not merged. Everything else is still open: the
code those rows point to has not changed since `c12ab80`. Build, tests and CI row 3 will show again: this push
releases 1.9.0, and the offline file it ships says 1.8.1.

## Summary

The foundations are sound: no path runs an attacker's script, Firestore lets each user reach only their own
document, CI is pinned and least-privilege, and README and `docs/FEATURES.md` match the code. The problems are
recent and fixable. Fix these first:

1. **The Data tool gives wrong numbers or hangs** (Correctness 1, 2): comma lists merge into huge numbers with no
   warning, and large equal values freeze the tab. Both are live in v1.8.1.
2. **The tutor rewrites code and paths** (Correctness 3 to 5): the new LaTeX cleanup strips braces and backslashes
   from learners' messages, unlabeled code blocks and copied code.
3. **CI hides its own failure logs** (Build, tests and CI 1): a one-line fix in two upload steps.
4. **The privacy promise is broader than the tutor's behavior** (Security 2, 3): the tutor's memory and "Explain
   this page" send progress and names that README and the privacy page say never leave.
5. **Procademy shares its web address with MathLab** (Security 1): either site's scripts can reach the other's
   saved progress and sign-in.
6. **The offline download lags the site** (Build, tests and CI 3): the live site is v1.8.1, and its offline file
   still says 1.8.0.

## Correctness bugs

Rows 1 to 13 came in with the 16 commits released as v1.8.1 (the Data tool's pairs and the tutor's math and
markdown), so they are live now; row 14 is older. "Run" means the shipped function was called in Node and showed
the failure; "read" means traced in the code only.

| # | Severity | Where | Problem | Fix |
| ---: | --- | --- | --- | --- |
| 1 | High | `src/tools/data.ts:95` (`read`) | Comma lists of three-digit numbers are merged into huge numbers, with no note, as soon as the text holds any whitespace: `120,135,150` then a new line then `160,175,190` reads as `[120135150, 160175190]`; `Heights: 152,160,148,155` as `[152160148155]`. Mean, plots and line are then wrong, and lists saved or shared before read differently. Run. | Treat a comma as a thousands separator only when no token is a bare comma list, and say so when groups are joined. |
| 2 | High | `src/tools/data.ts:229-230`, `span()` at `:430` | The tab freezes when the values are equal and large. At 1e16 or more (`10000000000000000`), adding and subtracting 1 changes nothing, the step is 0 and the tick loop runs from Infinity forever (new). Near 2^53 (`5000000000000000`), `i++` stops changing `i` (older, same loop). Run. | Draw no ticks when the step is not finite and above 0 or `i1 - i0` is not finite; cap the tick count. |
| 3 | Medium | `src/tutor/math-text.ts:368` (`plainLatex`) | Rewrites non-math text: once any `\command` appears it drops every `{` and `}`, drops the backslash of unknown commands, and unwraps `$…$`. It runs on the learner's own message (`src/tutor/tutor.ts:833`), AI topic questions (`src/practice/topics.ts:111`) and chat titles. `Open C:\Users\me` becomes `Open C:Usersme`; `The set {1, 2, 3} and \pi` becomes `The set 1, 2, 3 and π`; `echo $HOME/$USER` becomes `echo HOME/USER`. Run. | Replace only known commands; remove braces only inside LaTeX constructs; keep code spans out, as `clean()` does with `apart()`. |
| 4 | Medium | `src/tutor/tutor.ts:847` (`drawing()`) | A code fence with no language label is treated as a possible drawing and goes through `plainLatex`, so C, JS or Python loses its braces and `\n`: `int main() { printf("%d\n", x); }` shows as `int main()  printf("%dn", x);`. This contradicts README's "any code exactly as written". Read. | For an empty label return `!!D.kindOf(lang, body)`, as for other labels. |
| 5 | Medium | `src/tutor/math-text.ts:106` (`mathPlain`), used by `copyMath` at `tutor.ts:889` | Copying a selection that holds any laid-out math also flattens its code: leading indentation and blank lines go, so pasted Python breaks. Read. | Protect PRE and CODE text from the whitespace normalizing in `walk()`. |
| 6 | Medium | `src/tutor/tutor.ts:329` (emoji filter) | The narrowed filter keeps text-style pictographs sent without U+FE0F (☺ ☹ ❤ ✈ ☀ ✌ ✏ ☠) and about 90 from U+1F300 up (🌡 🗺 🛠 🕊). The project's no-emoji rule (`tests/formal.mts`, CONTENT.md) counts these as pictographs. Run. | Strip U+2600–27BF, U+1F000–1FAFF and U+2B00–2BFF again, allowing only the notation meant to stay (♭ ♯ suits, ♀ ♂, chess, shapes, arrows, ✓ ✗ ★). |
| 7 | Medium | `src/tutor/tutor-ui.ts:775` (calculation check) | A right statement with a repeating decimal on the left, `0.666... = 2/3` or `0.6̅ = 2/3`, is marked as a slip: only the right side is checked for "…". The tests cover only `2/3 = 0.666...`. Read. | Treat the left piece as cut off too when it ends in `...`, `…` or `⋯`, and pass that on after the sides are swapped. |
| 8 | Low | `src/tools/data.ts:230`, `:430` | Ticks are rounded with `toPrecision(12)`, so data needing more digits collapses every tick to one value: timestamps `1700000000001 1700000000005` draw nine overlapping `1,700,000,000,000` labels outside the plot. Read. | Round each tick relative to the step (`toFixed` from the step's size), or `toPrecision(15)`. |
| 9 | Low | `src/tools/fit.ts:52` (`bestFit`) | The `sxx === 0` guard became an "every x equal" check, so x values that differ but whose spread underflows give `slope: Infinity`: `bestFit([1e-170, 2e-170, 3e-170], [1, 2, 3])` shows `ŷ = ∞x + 0` with Infinity in the SVG. The `syy === 0` guard for r went the same way. Run. | Keep `if (!(sxx > 0)) return null` after the new check; make r null when `!(syy > 0)`. |
| 10 | Low | `src/tools/data.ts:189` (`fmt`) | `fmt(NaN)` now throws (`maximumFractionDigits` out of range) where it used to print "NaN", so the summary never draws. Four 308-digit numbers give a NaN IQR. Run in part. | Return "–" or "too large" for a value that isn't finite; reject values that overflow when summed. |
| 11 | Low | `src/tutor/math-text.ts:62` (`subEnd`) | Subscripts now drop into bare URLs and identifiers: `page?id=a_1` shows `a₁`; `COVID_19` and `API_1` get subscripts. Run. | Skip bare http(s) URLs as links are skipped; accept capitals only for element-like formulas. |
| 12 | Low | `src/tools/data.ts:545` | The worked intercept says `b = ȳ − m·x̄ = 70.9 − 4.836 × 4.2` with `=` though the slope shown is rounded. Read. | Use `≈` when the shown slope differs from the exact one (the test `is()` already uses). |
| 13 | Low | `src/tutor/tutor-ui.ts:1076` (`runsOf`) | "Copy as a picture" and the answer picture paint subscripts flat: `x₁ + x₂ = 5` as `x1 + x2 = 5`. Read. | Add `sub` to `runsOf` and to this file's `mathPlain`. |
| 14 | Low | `src/core/engine.ts:2075` (`ENGINE.unpack`) | A paused set drops items whose skill no longer exists (or whose spot question no longer builds), but keeps their entries in `results` and keeps the saved position `i` (packed with `PACKED_FIELDS`, `:1851`). After an update that renames or removes a skill, earlier answers show against the wrong questions and the set can resume one question too far. Read. | Filter `items` and `results` together, and lower `i` by the number of dropped items before it. |

## Security and privacy

No path was found that runs an attacker's script: untrusted text is escaped or drawn by React, links people send
are rebuilt field by field, and the Firestore rules let each user reach only their own document. The real risks
are a shared web address and privacy wording that promises more than the tutor keeps.

| # | Severity | Where | Problem | Fix |
| ---: | --- | --- | --- | --- |
| 1 | Medium | `index.html:9` (CSP), GitHub Pages setup | Procademy shares its web origin, `https://priyaanh.github.io`, with MathLab (Pages on, checked with `gh api`) and `procademy-models`. A script running on either can read and write `procademy.v1` (progress, names, tutor chats, Family summaries), use the saved Firebase sign-in, and plant files in the `procademy-*` caches `sw.js` serves offline. The CSP also trusts every script on that address. | Give Procademy an address of its own: a custom domain, or a separate org's `*.github.io`. |
| 2 | Medium | `src/tutor/tutor-ui.ts:1567-1612`, `:1768-1776`; `src/tutor/tutor.ts:647-651` | The tutor's "memory" is on unless switched off (`pref().memory !== false`) and goes with every cloud question: the three most-missed skills with counts, the last two weeks' chat titles, the class lesson, preferences from ratings. `README.md:192`, `public/privacy.html` and `src/account/family.ts:1536` say the free AI sees "never a name or progress". The tutor's own settings card does disclose it. | Make memory opt-in for cloud services, or correct the privacy page, README and Family text. |
| 3 | Low to medium | `src/tutor/tutor-ui.ts:270-300`, `:2728-2732` | "Explain this page" sends up to 1,000 characters of visible page text, scrubbing only the current learner's name and `@username`. On `#/profile` the email's first part goes out; on `#/family` other children's names and help notes; on `#/vs` the friend's name. The learner starts it, but it contradicts "never a name". | Leave out emails, `[data-raw]` text and every learner's name, or don't offer it on Profile, Family, Report, League and challenge pages. |
| 4 | Low | `src/tutor/math-text.ts:220`; `src/tutor/tutor.ts:931-940` | Freeze. The placeholder swap loops forever when the text itself holds U+0000 n U+0001 inside `sqrt(...)` (or U+0002 n U+0003 in a code span or link text). Reproduced: `mathText('sqrt(\u00000\u0001)')` never returns. The text can come from a model reply, the learner's message or topic-AI questions, and chats are saved, so a bad chat can freeze the tab each time it is drawn. | Strip U+0000 to U+0003 on input, and fill the placeholders in one pass. |
| 5 | Low | `src/core/store.ts:1008-1025`, `migrate` at `:691-708` | A loaded progress file goes through `migrate`, which accepts any types, unlike `MOVE.clean()`. A file with `profile.name: 5` crashes Home (`src/screens/home.tsx:24` calls `.trim()`), and loading also starts an account upload. | Run file imports and account pulls through the same field-by-field check as move links. |
| 6 | Low | `src/account/move.ts:448-455`, `src/account/account.ts:742-758` | "Use only the link's progress" also overwrites the online copy: `S.replace` fires the change listener, which uploads without merging. The dialog says only "this computer's" progress, and no backup is taken. | Say it replaces the online copy too, and keep a local copy first. |
| 7 | Low | `index.html:9` | The CSP trusts whole hosts: `cdn.jsdelivr.net`, `www.gstatic.com`, `apis.google.com`, and `connect-src https:`. jsDelivr serves any npm package, so the CSP would not stop an injected `<script src>` (none was found). | Limit to the pinned paths (WebLLM, PDF.js, tesseract.js, qrcode-generator, `firebasejs/12.19.0/`, `apis.google.com/js/`), testing WebLLM's own extra imports. |
| 8 | Low | `src/account/move.ts:291-305`, `src/tutor/files.ts:264-276` | CDN code is pinned to exact versions, but the qrcode and tesseract script tags carry no `integrity` hash. | Add `integrity` and `crossorigin` to both. |
| 9 | Low | `src/practice/sprint.ts:658` | `${e.unit \|\| ''}` is written unescaped. It can come from a move link, capped at 4 characters, so no working payload fits today. | Escape it anyway. |
| 10 | Low (unconfirmed) | `src/account/account.ts:717-758` | Nothing checks size before an online save; the rules refuse `state` of 900,000 characters or more. Lesson notes are uncapped, so a large state would fail every save with only "not saved yet". | Check the size before saving and say what is too big. |

Checked and sound: the escape helpers (`M.esc`, `VIEWS._h.esc` escape `& < > " '`); challenge, league, family,
class, worksheet and move links (typed, length-limited, a 3 MB unpack cap, no `__proto__` keys); tutor output
(escaped before markdown, http(s) links only, `rel=noopener`); no `message` listeners on the page; Firestore rules
match exactly what `pack()` writes; `sw.js` caches only same-scope GETs that succeeded; the workflows use
`pull_request` (not `pull_request_target`), no `${{ github.event.* }}` in `run:` lines, per-job permissions, actions
pinned to SHAs.

## Build, tests and CI

| # | Severity | Where | Problem | Fix |
| ---: | --- | --- | --- | --- |
| 1 | High | `.github/workflows/ci.yml` (both "when something failed" uploads) | Failure logs never upload. `actions/upload-artifact` skips hidden folders by default, and both paths are hidden: `.playwright/` and `.parity/logs/`. The weekly run on 15 December failed and logged "No files were found with the provided path: .playwright/". | Add `include-hidden-files: true` to both upload steps. |
| 2 | Medium | `tests/e2e/scenarios/practice/practice-set.e2e.ts:57` | Flaky journey. "number input supports the keypad and number-line answer" failed both tries on the phone in that weekly run (expected `-2`, got `-1`; expected `-22`, got `-23`), yet passed on the push run of the same commit (`f2e7bbe`). It clicks a computed pixel on a line 340 units wide, where one step is a few pixels, so a rounding of the click lands on the next step. | Click near the answer, then reach it exactly with the slider's arrow keys; or check the marker is within one step and correct it with keys. |
| 3 | Medium | `public/procademy-offline.html`, CI build job | The offline file that ships is whatever was last committed. CI deploys it as is; nothing rebuilds it or compares it with the code. It already shows: the live site is v1.8.1, and the offline file it serves says `1.8.0`. A Dependabot merge, a `--no-verify` commit or an edit on GitHub ships it stale. | Build it in the CI build job (with `APP_VERSION`) before `vite build`, and stop tracking it in git. That also ends the rebase conflicts CLAUDE.md warns about. At least: fail the browser job when the rebuilt file differs. |
| 4 | Medium | `ci.yml` workflow `concurrency` | A push to main cancels the run still going, including its deploy and release jobs. A cancel during `semantic-release` can stop after the tag is pushed and before the GitHub release and issue notes. | Cancel only on branches: `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`, or give deploy and release job-level groups that never cancel. |
| 5 | Medium | `tests/run.sh:37` (the `EXIT` trap) | Killed from outside (an agent's timeout, `kill`), the script stops only the dev server. Its background checks (Vitest, Playwright, `vite preview`, Chrome) keep running as orphans. Reproduced with the same trap pattern: the background child was left with parent 1. This breaks CLAUDE.md's "leave nothing running". | In the trap, end every job too: `trap 'kill $(jobs -p) "$DEV_PID" 2>/dev/null; ...' EXIT INT TERM`. |
| 6 | Low | `ci.yml` browser job | It makes its own website build (no `APP_VERSION`) instead of using the build job's artifact, so the offline and built-site checks test a build that is never deployed, and the job spends a build doing it. | Download the `site` artifact for `built_site` and the service-worker check; build only the offline file. |
| 7 | Low | `tools/verify.sh` | `bun audit` runs first in CI but not in verify, so a push that passed verify can still fail CI's first step. | Add an audit step to verify. |

## Project rules

The rules CLAUDE.md asks to keep are holding:

- README's numbers match the code: 27 courses, 703 skills, 571 CPM lessons, a 5.8 MB offline file (the 41 badges
  were not recounted).
- `docs/FEATURES.md` is current: `bun run inventory` made no change (122 routes, 11 on React screens).
- Every commit since the hooks arrived is `type(scope): subject`; the last 60 carry no Claude trailer.
- Learner-facing text uses American spelling. The British forms found are internal names only (`'centre'` as a
  question kind in `src/courses/precalc.ts` and `geo.ts`, a `centre()` helper in `src/tools/shapes.ts`).
- CLAUDE.md's status notes are still true: Tailwind is wired into Vite but no file loads `tailwind.css`, and the
  React practice screen is still behind the preview switch.

One slip: the Data-tool commits `79023a3`, `1659dcf`, `502c679` and `e1f22c2` changed what the Data page shows
without a passing full verify. The `#/data` page snapshot was accepted only later, in `c12ab80`, and the offline
file was rebuilt only in `3e1d201`, so those commits fail the page snapshot and carry a stale offline file. CLAUDE.md
asks for each step to be committed once its full `bun run verify` passes, with the snapshot and the rebuilt offline
file in the same commit.

## Browser checks still outside Playwright

The journeys and the sweep are in Playwright. Four checks still drive Chrome by hand, and two HTML files have no
browser check at all.

| HTML file or check | How it is checked today | Gap | Move it to |
| --- | --- | --- | --- |
| `public/procademy-offline.html` | `tests/offline.mts` part 1: its own DevTools-protocol client over a WebSocket (267 lines, with `tests/lib/chrome-profile.mts`) | Its own launcher, timeouts and cleanup to maintain; no traces or reports on failure | A Playwright project that opens the file from `file://` with every request aborted, listens for console errors and `securitypolicyviolation`, and checks practice, drawings and progress across a reload |
| `dist/` kept by `sw.js` | `tests/offline.mts` part 2: serves `dist/`, stops the server, reopens | Overlaps `tests/e2e/scenarios/links/offline.e2e.ts`, which uses `setOffline` instead of a stopped server | Fold into that scenario (stop the preview server or block the origin with `page.route`), then delete part 2 |
| `index.html` smoke (`smoke`, `built_site` in `tests/run.sh`) | `chrome --dump-dom` on five routes, grepping Chrome's log for errors | Mostly covered by the sweep (every page, script errors); the dev-server path is the only thing it adds | Delete `built_site`; keep a five-route Playwright smoke against the dev server, or drop it |
| Page snapshot (`tests/parity/`) | `tests/parity/chrome.mts`: a hand-rolled Chrome launcher (180 lines) with its own clock, timezone and network rules | Duplicates what Playwright gives built in (`clock`, `timezoneId`, `reducedMotion`, `route`) | Playwright's Chromium; do it after Stage 3, since the snapshot is the migration's safety net |
| `src/ui/gallery.html` | Nothing | The kit's visual reference can break unseen | One Playwright test: loads with no console errors, in light and dark, each component's section present |
| `public/privacy.html` | Only the no-emoji rule | Never opened in a browser; not in the sweep (which covers hash routes) | Add it to the sweep: phone width, no script errors, nothing wider than the screen |

Once these move, `tests/run.sh` shrinks to running Vitest and the Playwright projects.

## How questions are stored

No question's text or answer is ever saved. A question is a pure function of (skill id, seed), and everything
that remembers a question keeps only that pair and rebuilds it.

### Building a question

`ACADEMY.question(skillId, seed)` (`src/core/content.ts:202`):

1. hashes `skillId + ':' + seed` with FNV-1a (`src/core/rng.ts:23`) and starts a seeded random-number generator
   from it;
2. calls the skill's `make(rng)`, so every random choice (the numbers, the wrong choices, their order) comes from
   that generator; a seed marked by `challengeSeed()` calls the harder `challenge(rng)` instead;
3. checks the result (a prompt, hints, an answer of the right type, the answer exactly once among the choices) and
   shuffles the choices with the same generator.

The same pair always gives the same question:

| Skill | Seed | Question | Answer |
| --- | --- | --- | ---: |
| `math7.add-negatives` | `mj4k2p9xq1-3` | 1 + (−8) = ? | −7 |
| `math7.add-negatives` | `mj4k2p9xq1-3` | 1 + (−8) = ? | −7 |
| `math7.add-negatives` | `mj4k2p9xq1-4` | −10 + 14 = ? | 4 |

### Where seeds come from

`src/core/engine.ts`:

- A practice set gets a session seed: the time in base 36 plus five random characters (`newSeed()`, `:201`).
  Question k uses `<session seed>-k`; `distinctItems()` (`:219`) skips a seed whose question repeats one already
  in the set.
- The weekly challenge uses `weekly-<week>-<k>-<j>`, so everyone gets the same questions that week.
- A challenge (harder) question's seed carries the prefix `challengeSeed()` adds.

### What is saved

All of it sits in one localStorage key, `procademy.v1` (types in `src/core/store.ts`). Firestore
(`users/{uid}.state`, one string) and move links carry the same JSON.

| What | Where | What it keeps |
| --- | --- | --- |
| Missed questions, for Review | `missed`, at most 200 (`store.ts:926`) | `{ skill, seed, t, said?, slip?, wins?, set? }` |
| A set paused on purpose | `profile.paused` | each item's `{ skillId, seed, … }`, the results so far and the position `i` (`ENGINE.pack`, `engine.ts:2054`) |
| Mistake journal, flagged questions, missed sets | profile fields | skill and seed |
| Skill progress | `skills` | level, tries, right, the next review date: no questions |
| Challenge links, worksheet codes, printed sheets | the link or code itself | the seed |

### How a question comes back

- Review rebuilds each `missed` entry with `ACADEMY.question(m.skill, m.seed)`.
- A paused set goes through `ENGINE.unpack()`, which rebuilds every item from its seed (see Correctness bugs #1).
- A friend opening a challenge link gets exactly the same questions from the same seed.

### What follows

- Saved data stays small, links stay short, and no answer is stored where a learner could read it.
- Generators are not versioned. Changing a skill's `make()`, or the order of its `rng` calls, changes every saved
  Review item, paused set, challenge link and printed sheet for that skill, and the saved `said` no longer matches
  the rebuilt question. CLAUDE.md warns about this, but no test catches it (Optimize and refactor #7).

## Optimize and refactor

| # | Area | Today | Suggestion |
| ---: | --- | --- | --- |
| 1 | First load | One main chunk, 4.8 MB raw and 1.57 MB gzipped, holds all 27 courses, the 6 CPM books, `views.js` and the tutor. Course and CPM files are 4.2 MB of the 8.2 MB of source. Every first visit downloads all of it before the first page. | Load each course and CPM book on first use through `LAZY`, as tools already are, keeping the course list (`course-data.ts`) up front; load the tutor when it opens. The offline build stays one bundle. |
| 2 | Stylesheet | `app.css` is 26,064 lines (369 KB raw, 72 KB gzipped), all loaded up front. | Move each tool's and screen's rules into its chunk; drop selectors that only migrated pages used. |
| 3 | Offline file | Committed, regenerated by hand, a source of rebase conflicts. | Generate it in CI and stop tracking it (Build, tests and CI #3). |
| 4 | CI setup | Four jobs repeat the same five steps (checkout, Node, Bun, cache, install). | One composite action, `.github/actions/setup`. |
| 5 | Legacy screens | 111 of 122 routes still draw through `views.js` (11,067 lines) and other IIFE modules; `src/` has 502 `innerHTML` assignments, each a place escaping can be missed. | Keep going with Stage 3 in the order `docs/react-refactor-review.md` gives; each screen moved removes its `innerHTML` writes. |
| 6 | Test orchestration | `tests/run.sh` is 200 lines of bash juggling Chromes, servers and rounds. | Shrinks once the checks above move to Playwright. |
| 7 | Saved questions | Progress stores only (skill id, seed); `ACADEMY.question()` rebuilds each question. Changing a skill's `make()` or the order of its `rng` calls silently changes every saved Review item, challenge link and printed sheet for that skill. The "determinism" check (`tests/lib/checks.mts:93`) only builds a question twice in one run, so it cannot see a change between commits. | A snapshot test pinning a few (skill, seed) → prompt and answer per skill, so a generator change fails CI unless it is accepted on purpose. |

## Leftover bugs from the 16 December bug hunt

A hunt on 15 and 16 December found 111 bugs: 10 in where the tutor's and the learner's text shows up raw, 29 in
the tutor's math and markdown, 31 in its calculation check, 19 in the Data tool and 22 in layout. The first 89
are fixed and pushed in `c12ab80` (released as v1.8.1). The 22 layout fixes are merged and pushed too (below). These
are still open, picked up from the helpers' reports and checked against the code:

| # | Severity | Where | Problem | Fix |
| ---: | --- | --- | --- | --- |
| 1 | Medium | `src/tutor/tutor-ui.ts:681` (calculation check) | A mistake the tutor shows on purpose is flagged as a slip: "A common mistake is 2 + 3 × 4 = 20" turns the summary under the answer red, though the tutor is told to explain mistakes (`src/tutor/tutor.ts:339`). Only struck-through text (`~~…~~`) is skipped. | Skip a sentence that calls its math a mistake, wrong, not or incorrect, and test that a right line beside it is still checked. |
| 2 | Medium (seen in screenshots, cause not traced) | Worksheet tables, dark theme | Table headers are dark text on dark navy, hard to read. | Give the header cells the dark theme's ink and surface tokens; check high contrast too. |
| 3 | Low | `src/tools/chance.ts:77`, `:90`, `:102` | Experiment names are cut on phones: "Draw two marbles (without p…", "Roll two number cubes (find the s…", "Draw a marble from a bag (then pu…". A native menu can't wrap. | Shorter names, such as "Draw two marbles, no putting back" (a wording choice for the owner). |
| 4 | Low | `src/tools/lab.ts:159-164`, `:591` | Lab menus are cut: "Mercury (melts at −39 °C, boils at 357 °C)" on phones and at 1024 px, "Rubbing alcohol (0.79 g/cm³)" by 17 px at 1024. | Name only the substance in the menu and give its numbers on a line under it. The lab redraws its controls only when the object changes, so that line needs its own update. |
| 5 | Low (in part done) | Course, unit and skill menus (Family, Courses, CPM) | Long chapter, unit and skill names end in "…" on phones, and the CPM chapter menu does at 820 px. Native menus can't wrap. | Leave as is, or a custom list box that wraps (a design choice). **Done where there was room** (`da80641`): the CPM chapter menu has a row of its own, and Family's unit menu sits beside the course with room for a long name. On phones they still end in "…". |
| 6 | Low | `src/shell/crumbs.tsx`, skill pages on phones | The unit crumb is cut ("Counting an…"). On unit pages the cut crumb repeated the Course button and is now hidden; on a skill page it goes somewhere else, so it was left. | Hide the unit crumb on phones, or show the Course button as an icon only (the owner's pick). |
| 7 | Low (seen in screenshots, cause not traced) | Tiles equation box (`#/tiles`), Probability bag inputs, dark theme | Unstyled native grey boxes in dark mode. | Use the app's input styles. |
| 8 | Low | `src/tutor/tutor-ui.ts:656-667` (`agrees`, `roundedAgain`) | Rounding written with "=" is counted right: `1/8 = 0.1` and `0.5 + 0.25 = 0.8`. Kept on purpose to avoid false alarms. | When the right side has fewer places than the value needs, say "rounded" beside it instead of "right", or ask for "≈". |
| 9 | Low | `src/tutor/tutor-ui.ts` (calculation check) | Lines it skips, shown neither right nor wrong: a lone number right after a word ("So 12 = 3 × 4", the cost of a false-alarm fix), absolute value `\|x\|`, fourth roots `⁴√`, and trig (`sin(30) = 1/2`, since `DRAW` works in radians). | Check them where it's safe: degrees for trig when the text says °, `abs()` for `\|x\|`, `^(1/4)` for `⁴√`. |
| 10 | Done | One worksheet two-way table at 820 px, non-touch screen | 17 px wider than its 322 px column, so it scrolls inside its box (the app's pattern for wide tables); nothing is cut. | **Done** (`0c4c072`): tables in worksheet questions, samples, cheat sheets and review now use the phone's tighter padding at every width, and still scroll inside the box if too wide. Not re-measured at 820 px. |

### Layout fixes (done)

**Done:** merged into main as `bd56906` to `9e740bc`, the six snapshots accepted after screenshots in `76df53c`, the
offline file rebuilt in `819df30`, and pushed on 17 December. The five choices below went out as described.

Branch `fix/layout-2` (worktree `~/Documents/Procademy-work/wt/fix-layout`, on `e6a34e0`) has the 22 layout fixes in
6 commits, each with a Playwright or app test that failed before it. The phone sweep, 1,742 app tests and 294
journeys passed there. Before it merges:

- **Six page snapshots change, not yet accepted:** `#/tutor` and `#/tutor/new` (the "Ask about" lesson drops the
  book's name, "Course 2"), `#/piano` (a help line under the box), `#/chance/draw2` (bar labels in full) and
  `#/leap/daily` and `#/leap/day/2026-10-14` (a tick number touching a labeled point is left out).
- **Five choices took the most conservative option, for the owner to confirm:**
  - two-draw probability bars on two lines ("Red" over "then Blue")
  - shorter box hints, such as "Find a course or grade"
  - the repeated course crumb hidden on a phone's unit page
  - the header search as a round button from 761 to 999 px
  - the tutor's class lesson without the book's name

  Before and after screenshots are in `~/Documents/Procademy-work/recover/layout/shots-ba/`.

### Unfinished work, not committed

The "make the learner's life easier" changes from another session (14 items: typo catcher, equivalent answers,
catch-up after a break, the screen staying awake and more) sit uncommitted in 9 worktrees under
`.claude/worktrees/agent-*`, based on `62fcc56`. None is merged or tested together.

## How the review was done

- **Correctness:** an xhigh-effort code review of the 16 commits since v1.8.0 (`62fcc56..c12ab80`), the only code
  not yet reviewed when this began; the older code was not re-reviewed line by line. Findings marked "run" were
  confirmed by calling the shipped function in Node; the top ones (rows 1, 3, 9) were run again for this doc.
- **Security and privacy:** a separate read-only pass over every place untrusted text reaches the page, the CSP,
  Firestore rules, what leaves the device, `sw.js`, link parsing and the workflows. The shared address and the
  math-text freeze were confirmed again for this doc.
- **Build, tests and CI:** `ci.yml`, `codeql.yml`, Dependabot, `tests/run.sh`, `tools/verify.sh`, the git hooks, the
  Playwright config, and the logs of the last failed CI run.
- **Project rules and numbers:** counted from the code (courses and skills by loading every course file),
  `bun run inventory`, git history, a spelling search of `src/`.
- **Not covered:** visual checks in a browser (nothing was changed, so nothing was screenshotted), the live tutor
  services, Firebase console settings, and a full test run.
