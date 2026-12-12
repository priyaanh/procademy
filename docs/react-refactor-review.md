# React refactor review

Procademy has migrated eight screens across ten route entries to React. CPM book and lesson pages supply
breadcrumb data to the shell. CPM landing-page search reuses the book page’s lesson rows, and the lesson page
renders its class controls, homework hints, practice links, and print summary in React. The CPM landing page
and Courses share a React book card.
[Route inventory](FEATURES.md#routes) · [UI kit](../src/ui/index.ts)

Check off each item after implementation and verification. Regenerate the route inventory when a screen moves.

## Technical debt to fix first

1. [ ] **Protect saved progress across tabs.** Each store instance caches a learner in memory and writes that whole
   snapshot back to one shared key. Two independent instances using the same storage reproduced progress loss.
   The second saved a different skill and discarded the first skill. Serialize writes per learner and apply
   each update to the latest persisted state. Verify that progress from both tabs survives a reload and that
   switching learners cannot redirect an older tab’s writes.
   [Store load](../src/core/store.ts#L635) · [Store save](../src/core/store.ts#L687) ·
   [Learner switch](../src/account/learners.ts#L212)

2. [ ] **Normalize saved learner profiles before using them.** A saved `profile: null` throws on load. A partial
   profile with only a name loses the default theme and text size because the profile is overwritten before the
   defaults are merged. Build the profile from a fresh set of defaults and validate fields before replacing live
   state. Add fixtures that preserve valid progress alongside missing, partial, or malformed preferences.
   [Save migration](../src/core/store.ts#L664) · [Backup import](../src/core/store.ts#L981)

3. [ ] **Keep lazy-loaded tools working across deployments.** The service worker immediately removes old build caches,
   while a tab can keep running code that references those builds. A local worker simulation returned a 404 for
   an old calculator chunk online and the app’s HTML offline. Keep the assets used by open tabs through the
   update, and use the HTML fallback for navigation requests. Test two successive builds with the original tab
   left open and a tool opened for the first time after the update.
   [Service worker activation](../public/sw.js#L15) · [Offline fallback](../public/sw.js#L50) ·
   [Existing offline test](../tests/offline.mts#L199)

## Prioritized improvements

1. **Give each route control of its own DOM.**

   - [x] Guard both outcomes of a lazy import so a delayed calculator error can’t replace the next page.
     [Page flow](../src/shell/page-flow.ts#L203) · [Regression test](../tests/e2e/settings-tools.spec.ts#L27)
   - [x] Pass CPM book breadcrumbs to the shell as data so the shell leaves React-owned elements in place.
     [Route definition](../src/shell/route-table.ts#L140)
   - [ ] Give legacy pages a dedicated mount element inside `#main` and let React render loading and error
     states. [Router](../src/shell/router.tsx#L65)

2. **Make saved courses and the current class lesson reactive.** Saving Kindergarten math changed the button text
   to “Saved” and set `aria-pressed` to `true`. Its accessible label still said “Save Kindergarten math to your home
   page.” [Save handler](../src/views/views.js#L659)

   - [x] Subscribe to the saved status and current class lesson on the CPM book page. Its Save button updates its
     visible text, accessible label, and pressed state together. [Book page](../src/screens/cpm-book.tsx)
   - [x] Update class selection and pacing in place on the CPM lesson page, using the shared weekday pacing logic.
     [Lesson page](../src/screens/cpm-lesson.tsx) · [CPM data](../src/cpm/book-data.ts)
   - [x] Update the Courses Saved tab from the learner store so it reflects book and course saves immediately.
     [Courses screen](../src/screens/courses.tsx#L237)
   - [ ] Expose shared learner-state snapshots and notify UI subscribers on quiet account sync and learner
     switches. Replace the CPM picker’s full-screen remount. [Store subscriptions](../src/core/store.ts#L1004)

3. **Migrate one feature across its related routes.**

   - [x] Migrate the individual CPM book page and reuse its typed lesson rows in CPM landing-page search.
     [Book page](../src/screens/cpm-book.tsx) · [Lesson row](../src/screens/cpm-lesson-row.tsx)
   - [x] Migrate the individual CPM lesson page, including its homework hints, glossary controls, and print summary.
     [Lesson page](../src/screens/cpm-lesson.tsx) · [Print summary](../src/screens/cpm-lesson-print.tsx)
   - [x] Share `CpmBookCard` between the CPM landing page and Courses. Filter books from typed catalog data.
     [Book card](../src/screens/cpm-book-card.tsx) · [Catalog filtering](../src/screens/courses.tsx#L269)
   - [ ] Extract `CourseCard` for Courses and Home. Adopt the shared CPM card when Home migrates, with its
     Continue link and drag-to-reorder controls. Move course filtering fields into typed data.
     [Course card bridge](../src/screens/courses.tsx#L21)
   - [ ] Migrate the practice player with coverage for saving a session when a learner leaves.
     [Practice persistence](../src/views/views.js#L4497)

4. [ ] **Declare lazy dependencies in the route table.** The loader scans the source of each `draw` function for global
   names such as `CALCULATOR`. Give routes explicit loader metadata so extracting a helper or renaming a global
   can’t silently break first load. Use the existing route tests to preserve hash links and aliases while
   simplifying the router. [Lazy loader](../src/shell/page-flow.ts#L49) ·
   [Route tests](../tests/unit/routes.test.ts)

5. **Test the browser behavior that each migration needs to preserve.**

   - [x] Cover leaving a slow-loading route and verify book saving, filtering, and navigation in Playwright.
     [Calculator regression](../tests/e2e/settings-tools.spec.ts#L27) · [CPM book journey](../tests/e2e/cpm.spec.ts#L70)
   - [x] Verify lesson pacing and persistence, the Spanish class label, opening the glossary and tutor, and
     generating the print summary in Playwright. [CPM journeys](../tests/e2e/cpm.spec.ts#L4)
   - [ ] Replace the remaining non-bubbling test events with browser interactions so Courses and the CPM landing
     page can drop their compatibility listeners and `flushSync` calls. [Browser suite](../tests/suite.html#L519)
   - [ ] Add targeted screenshot comparisons to CI for screens changed in migration pull requests.
     [CI browser checks](../.github/workflows/ci.yml#L104)

6. [ ] **Track the startup bundle as features move.** The production build ships about **1.59 MB of gzipped entry
   JavaScript**. Measure the impact of deferring a feature or a group of courses during the next migration. Use the
   existing offline build checks to verify that the downloadable single-file version still works.
   [Startup imports](../src/app-modules.ts#L8) · [Offline build configuration](../vite.config.mts#L128)

## What’s left to migrate

The route inventory lists **112 legacy route entries out of 122**. The eight React screens are Courses, the CPM
books landing page, individual CPM book and lesson pages, the Tools directory, Updates, All pages, and Help.
The counts below follow the inventory. Some entries cover several URLs or modes. [Route inventory](FEATURES.md#routes)

| Feature area | Screens and flows still on legacy rendering | Route entries |
| --- | --- | ---: |
| Home and course discovery | Home and first-visit setup, course, unit and skill pages, full search results | 5 |
| Progress and achievements | Progress dashboard and report, My notes, Mastered skills, Trophy room, certificates, Treasure map | 7 |
| Profile, settings and family | Profile and sign-in, Settings, progress transfer, Family and class including setup and invitations, family calendar, family leagues | 11 |
| Practice and assessments | Skill practice, unit tests, course and mastery challenges, CPM lesson and chapter practice, Today’s practice, friend challenges, sprints and races, Review and quick five, placement, Unlimited practice, timed quizzes, Boss level, Beat your best, weekly challenge, mental math warm-up, summer review, high-school readiness | 23 |
| Study tools and print | Word problems to equations, Step checker, CPM chapter test prep and its modes, skill/unit/lesson worksheets, study timer | 9 |
| Tutor | Tutor chats, shared chats, Check the tutor | 4 |
| Interactive math tools | Calculator, Graphing calculator, Number explorer, place-value blocks, multiplication table, data and statistics, Shapes and space, Geometry lab, Units and scale, Probability simulator, Algebra tiles, Fraction lab, Integer tiles, percents, Ratio table, Counting money | 30 |
| Vocabulary and enrichment | Math words and formulas, math and Hindi flashcards, typing, Science lab, Piano practice log and note flashcards, metronome, merit badge tracker | 12 |
| Puzzles and games | Puzzles hub and archive, Target, Cages, Cross-number, Daily three, Factor grab, Leap, Balance | 11 |

### Shared work beyond the routes

- [ ] **Finish the React shell.** Bring the router, header, sidebar, breadcrumbs, and mobile navigation under one
  app root. Move the generic Not found page and loading and error states into that tree. Keep scroll restoration,
  focus, remembered tabs, and practice save-on-leave working as the legacy navigation hooks go away.
  [Shell startup](../src/shell/shell.ts#L156) · [Router](../src/shell/router.tsx#L63)
- [ ] **Move the shared interactive UI.** Convert the quick-search suggestions, learner switcher, tutor panel,
  and toast host along with the features that use them. Render translated labels and messages from React while
  limiting the DOM translation observer to legacy markup.
  [Quick search](../src/shell/quicksearch.ts) · [Learner menu](../src/shell/learner-menu.ts) ·
  [Tutor panel](../src/tutor/tutor-ui.ts) · [Toasts](../src/ui/toast.tsx) · [Translation](../src/shell/lang.ts#L1441)
- [ ] **Finish the partially migrated screens.** Replace the generated course cards in Courses and reuse React
  lesson rows when full site search migrates. Move the tool catalog out of `VIEWS._h` so Tools and Search can
  import the same data. Remove legacy renderers and global declarations when their last callers move. Keep
  question generation, grading, storage, sync, and offline caching in ordinary modules that the UI calls.
  [Course card bridge](../src/screens/courses.tsx#L21) · [CPM lesson results](../src/screens/cpm-home.tsx#L175) ·
  [Tools directory](../src/screens/tools.tsx#L1) · [Legacy startup imports](../src/app-modules.ts#L1)
- [ ] **Close the parity gap before removing the old screens.** Add `#/review/five` to the route fixtures. For each
  migration, check the existing page and visual baselines and the relevant browser journeys. Include saved learner
  data, shared links, offline loading, keyboard navigation, and print output where the feature uses them.
  [Uncovered route](FEATURES.md#routes-nothing-checks-yet) · [Manual checks](FEATURES.md#checks-only-a-person-can-do)

## Verification

The CPM book migration passed the production build, type checking, lint, 1,616 unit tests, 1,769 browser suite
checks, the 2,181-route phone-width sweep, 133 page and shell snapshots, and 30 focused Playwright checks.
The CPM book screenshots exactly matched the existing phone and desktop baselines in light and dark themes.

The CPM lesson migration passed 20 focused Playwright checks, 1,769 browser suite checks, the 2,181-route
phone-width sweep, and all 133 page and shell snapshots. The lesson screenshots exactly matched the existing
phone and desktop baselines in light and dark themes.

The shared CPM card passed 40 focused Playwright checks, all 1,769 browser suite checks on an isolated run,
the 2,181-route phone-width sweep, and all 133 page and shell snapshots. Screenshots matched the phone and
desktop baselines in light and dark themes. The browser journeys cover saving from the CPM landing page,
filtering the Courses catalog, continuing a class lesson from Home, and removing the book from Saved.
The production and single-file offline builds also succeeded.

The original review reproduced the late calculator load failure and the stale accessible label on course save.
The technical debt checks used independent store instances with shared test storage, malformed profile fixtures,
and the service worker’s activation and fetch handlers with simulated caches and network responses.
