# React refactor review

Procademy has migrated nine screens across eleven route entries to React. Home’s dashboard uses React for its
layout, greeting, saved cards, goal and badge tiles, parent replies, and notices. Its first-visit form and Today
planner also run in React. CPM book and lesson pages supply breadcrumb data to the shell. CPM landing-page
search reuses the book page’s lesson rows. The lesson page renders its class controls, homework hints, practice
links, and print summary in React. Courses renders its course and CPM book cards in React and shares the book
card with the CPM landing page.
[Route inventory](FEATURES.md#routes) · [UI kit](../src/ui/index.ts)

Check off each item after implementation and verification. Regenerate the route inventory when a screen moves.

## Technical debt to fix first

1. [ ] **Protect saved progress across tabs.** Each store instance caches a learner in memory and writes that whole
   snapshot back to one shared key. Two independent instances using the same storage reproduced progress loss.
   The second saved a different skill and discarded the first skill. Serialize writes per learner and apply
   each update to the latest persisted state. Verify that progress from both tabs survives a reload and that
   switching learners cannot redirect an older tab’s writes.
   [Store load](../src/core/store.ts#L662) · [Store save](../src/core/store.ts#L714) ·
   [Learner switch](../src/account/learners.ts#L212)

2. [ ] **Normalize saved learner profiles before using them.** A saved `profile: null` throws on load. A partial
   profile with only a name loses the default theme and text size because the profile is overwritten before the
   defaults are merged. Build the profile from a fresh set of defaults and validate fields before replacing live
   state. Add fixtures that preserve valid progress alongside missing, partial, or malformed preferences.
   [Save migration](../src/core/store.ts#L691) · [Backup import](../src/core/store.ts#L1008)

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
     [Page flow](../src/shell/page-flow.ts#L203) · [Regression test](../tests/e2e/scenarios/tools/lazy-loading.e2e.ts)
   - [x] Pass CPM book breadcrumbs to the shell as data so the shell leaves React-owned elements in place.
     [Route definition](../src/shell/route-table.ts#L140)
   - [ ] Give legacy pages a dedicated mount element inside `#main` and let React render loading and error
     states. [Router](../src/shell/router.tsx#L65)

2. **Make saved courses and the current class lesson reactive.** The legacy Save button changes its text and
   pressed state. On screens that use the legacy handler, its accessible label retains the initial action.
   [Save handler](../src/views/views.js#L663)

   - [x] Subscribe to the saved status and current class lesson on the CPM book page. Its Save button updates its
     visible text, accessible label, and pressed state together. [Book page](../src/screens/cpm-book.tsx)
   - [x] Update class selection and pacing in place on the CPM lesson page, using the shared weekday pacing logic.
     [Lesson page](../src/screens/cpm-lesson.tsx) · [CPM data](../src/cpm/book-data.ts)
   - [x] Update the Courses Saved tab from the learner store so it reflects book and course saves immediately.
     [Courses screen](../src/screens/courses.tsx#L208)
   - [x] Share the Save button across React course and CPM cards so its text, accessible label, and pressed
     state change together. Reflect archive restores in the Saved list immediately.
     [Save button](../src/ui/course-card-parts.tsx#L41)
   - [ ] Expose shared learner-state snapshots and notify UI subscribers on quiet account sync and learner
     switches. Replace the CPM picker’s full-screen remount. [Store subscriptions](../src/core/store.ts#L1032)

3. **Migrate one feature across its related routes.**

   - [x] Migrate the individual CPM book page and reuse its typed lesson rows in CPM landing-page search.
     [Book page](../src/screens/cpm-book.tsx) · [Lesson row](../src/screens/cpm-lesson-row.tsx)
   - [x] Migrate the individual CPM lesson page, including its homework hints, glossary controls, and print summary.
     [Lesson page](../src/screens/cpm-lesson.tsx) · [Print summary](../src/screens/cpm-lesson-print.tsx)
   - [x] Share `CpmBookCard` between the CPM landing page and Courses. Filter books from typed catalog data.
     [Book card](../src/screens/cpm-book-card.tsx) · [Catalog filtering](../src/screens/courses.tsx#L246)
   - [x] Render `CourseCard` in Courses and filter courses from typed catalog fields. Use the same course data
     for the cards on Home and in Search.
     [Course card](../src/screens/course-card.tsx) · [Course data](../src/core/course-data.ts)
   - [x] Migrate the Home route and share the React course and CPM book cards there. Preserve Continue links,
     keyboard and drag reordering, and the saved dashboard layout.
     [Home screen](../src/screens/home.tsx) · [Saved courses](../src/screens/home-courses.tsx)
   - [x] Migrate Home’s first-visit form. Restore saved drafts and preserve the paths into practice, placement,
     CPM, the tutor, and Family and class.
     [First-visit form](../src/screens/home-welcome.tsx) · [Browser journeys](../tests/e2e/scenarios/onboarding/welcome.e2e.ts)
   - [x] Render Today’s planner in React, including the daily activities, weekly streak details, goal controls,
     homework deadlines, and test dates. Keep saved plans and the Home goal tile in sync.
     [Today card](../src/screens/home-today.tsx) · [Planner forms](../src/screens/today-plans.tsx) ·
     [Browser journeys](../tests/e2e/scenarios/home/today.e2e.ts)
   - [x] Render the weekly recap, test-prep reminder, progress introduction, updates, and install offer in React.
     Keep notice dismissals and open the full report on last week from the recap.
     [Home notices](../src/screens/home-notices.tsx) · [Weekly recap journey](../tests/e2e/scenarios/home/whats-new.e2e.ts) ·
     [Test-prep journey](../tests/e2e/scenarios/home/today.e2e.ts)
   - [ ] Migrate the practice player to React.
     [React screen](../src/screens/practice.tsx) · [Shared legacy player](../src/views/views.js#L3748)
     - [ ] Switch the single-skill practice route to the React screen. Until it passes the old player's app tests,
       snapshot and journeys unchanged, the route keeps the old player (`old` in
       [the route table](../src/shell/route-table.ts)); preview it with `localStorage['procademy.preview.v1'] =
       '["practice"]'` and a reload.
     - [x] Draw the single-skill practice route in React, keeping engine scoring, question retries, hints, skip, pause,
       save and resume, and the result summary.
       [React screen](../src/screens/practice.tsx) · [Browser journeys](../tests/e2e/scenarios/practice/practice-set.e2e.ts)
     - [x] Add the numeric keypad and number-line answer control, retaining the per-device keypad choice.
       [React controls](../src/screens/practice.tsx) · [Browser journey](../tests/e2e/scenarios/practice/practice-set.e2e.ts)
     - [x] Add question flags with reason and optional note, preserving the existing progress format used by review and
       family reports.
       [React screen](../src/screens/practice.tsx)
     - [ ] Port remaining controls and exercise routes, including ordered/grid answers, worked examples, scratch work,
       player options, coach help, and timed or relaxed sets.
     - [x] Cover leaving a partly answered set and resuming at the saved question.
       [Browser journey](../tests/e2e/scenarios/practice/practice-set.e2e.ts)

4. [ ] **Declare lazy dependencies in the route table.** The loader scans the source of each `draw` function for global
   names such as `CALCULATOR`. Give routes explicit loader metadata so extracting a helper or renaming a global
   can’t silently break first load. Use the existing route tests to preserve hash links and aliases while
   simplifying the router. [Lazy loader](../src/shell/page-flow.ts#L49) ·
   [Route tests](../tests/unit/routes.test.ts)

5. **Test the browser behavior that each migration needs to preserve.**

   - [x] Cover leaving a slow-loading route and verify book saving, filtering, and navigation in Playwright.
     [Calculator regression](../tests/e2e/scenarios/tools/lazy-loading.e2e.ts) · [CPM book journey](../tests/e2e/scenarios/cpm/books.e2e.ts)
   - [x] Verify lesson pacing and persistence, the Spanish class label, opening the glossary and tutor, and
     generating the print summary in Playwright. [CPM journeys](../tests/e2e/scenarios/cpm/class-lesson.e2e.ts)
   - [ ] Replace the remaining non-bubbling test events with browser interactions so Courses and the CPM landing
     page can drop their compatibility listeners and `flushSync` calls. [Courses tests](../tests/app/courses/saved-courses.test.ts)
   - [ ] Add targeted screenshot comparisons to CI for screens changed in migration pull requests.
     [CI browser checks](../.github/workflows/ci.yml#L104)

6. [ ] **Track the startup bundle as features move.** The production build ships about **1.59 MB of gzipped entry
   JavaScript**. Measure the impact of deferring a feature or a group of courses during the next migration. Use the
   existing offline build checks to verify that the downloadable single-file version still works.
   [Startup imports](../src/app-modules.ts#L8) · [Offline build configuration](../vite.config.mts#L128)

## What’s left to migrate

The route inventory lists **111 legacy route entries out of 122**. The nine React screens are Home, Courses,
the CPM books landing page, individual CPM book and lesson pages, the Tools directory, Updates, All pages, and Help.
The counts below follow the inventory. Some entries cover several URLs or modes. [Route inventory](FEATURES.md#routes)

| Feature area | Screens and flows still on legacy rendering | Route entries |
| --- | --- | ---: |
| Course discovery | Course, unit and skill pages, full search results | 4 |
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
- [ ] **Finish migrating the shared catalog components.** Reuse React course cards and lesson rows when full
  site search migrates. Move the tool catalog out of `VIEWS._h` so Tools and Search can import the same data.
  Remove legacy renderers and global declarations when their last callers move. Keep question generation,
  grading, storage, sync, and offline caching in ordinary modules that the UI calls.
  [Course card](../src/screens/course-card.tsx) · [CPM lesson results](../src/screens/cpm-home.tsx#L175) ·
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

The standard course card passed 45 focused Playwright checks, all 1,769 browser suite checks, the 2,181-route
phone-width sweep, and all 133 page and shell snapshots. Home, Courses, and the CPM landing page matched their
phone and desktop screenshots in light and dark themes. All 13 offline browser checks passed. The production
entry grew by 0.26 kB gzip, from 1,588.36 kB to 1,588.62 kB.

The Home migration passed 88 focused Playwright checks, all 1,769 browser suite checks, the 2,181-route
phone-width sweep, all 133 page and shell snapshots, and all 13 offline checks. Home matched the existing phone
and desktop screenshots in both themes. The tests cover first-visit setup, resuming a practice set, arranging
Home, and persisting the order of saved courses and CPM books after keyboard and drag reordering.

The first-visit form passed 53 focused Playwright checks, all 1,769 browser suite checks, the 2,181-route
phone-width sweep, all 133 page and shell snapshots, and all 13 offline checks. The focused journeys cover
resuming an unfinished setup, placement, choosing a CPM lesson, and updating a goal after switching to Spanish.
Screenshots of the initial form, practice preview, and CPM results exactly matched the previous form on phone
and desktop in both themes.

The Today planner passed the full Playwright run with 165 checks across five browser projects, all 1,769 browser
suite checks, the 2,181-route phone-width sweep, all 133 page and shell snapshots, and all 13 offline checks.
The focused journeys cover reopening saved plans, handing in homework, canceling with focus restored, saving
a rest day, and updating the goal tile. Today, its expanded streak details, and both planner forms matched the
previous version pixel for pixel on phone and desktop in light and dark themes.

The dashboard notices passed `bun run verify`, including 170 Playwright checks, 1,770 browser suite checks,
the 2,181-route phone-width sweep, 133 page and shell snapshots, and 13 offline checks. The browser journeys
verify that the recap opens last week’s report, stays dismissed until the following week, and that the test-prep
reminder switches to the warm-up on test day. The notices matched the previous version pixel for pixel on phone
and desktop in light and dark themes.

The original review reproduced the late calculator load failure and the stale accessible label on course save.
The technical debt checks used independent store instances with shared test storage, malformed profile fixtures,
and the service worker’s activation and fetch handlers with simulated caches and network responses.
