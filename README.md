# Procademy

**Practice with Purpose. Perfect Practice Makes Perfect.**

[![CI status](https://img.shields.io/github/actions/workflow/status/priyaanh/procademy/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white)](https://github.com/priyaanh/procademy/actions/workflows/ci.yml)
[![CodeQL status](https://img.shields.io/github/actions/workflow/status/priyaanh/procademy/codeql.yml?branch=main&label=CodeQL&logo=github&logoColor=white)](https://github.com/priyaanh/procademy/actions/workflows/codeql.yml)
[![Latest release](https://img.shields.io/github/v/release/priyaanh/procademy?label=release&color=1865f2)](https://github.com/priyaanh/procademy/releases)
[![Site status](https://img.shields.io/website?url=https%3A%2F%2Fpriyaanh.github.io%2Fprocademy%2F&label=site&up_message=online&up_color=1865f2&down_message=offline)](https://priyaanh.github.io/procademy/)
[![Node 26](https://img.shields.io/badge/node-26-1865f2?logo=nodedotjs&logoColor=white)](.node-version)
[![Bun 1.4](https://img.shields.io/badge/bun-1.4-1865f2?logo=bun&logoColor=white)](https://bun.sh)
[![Conventional Commits](https://img.shields.io/badge/commits-conventional-1865f2?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org)
**Free math practice for every grade, from Kindergarten to Calculus.** Learn a skill in a few minutes, practice it
with questions that never run out, and get help the moment you're stuck. There's nothing to install, no sign-up and
no ads, and it works without the internet too.

**[Start practicing](https://priyaanh.github.io/procademy/)** · [Why Procademy](#why-procademy) ·
[What's inside](#whats-inside) · [How it works](#how-learning-works-here) · [Where to start](#where-to-start) ·
[For parents and teachers](#for-parents-and-teachers) · [For developers](#for-developers) ·
[Updates](https://priyaanh.github.io/procademy/#/new)

## Why Procademy?

Getting good at math takes practice, and practice works best when it's never boring, never stuck and never wasted.
Procademy is built around that.

| What you get                                   | Why it helps                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Questions that never run out**               | Every practice set is new, so you learn the idea instead of remembering answers.                                   |
| **Hints, one step at a time**                  | When you're stuck, a hint shows the next step, not the whole answer.                                               |
| **A coach for your mistakes**                  | A wrong answer names the likely slip, such as a lost minus sign or a flipped fraction, so you know what to fix.    |
| **Your steps, checked line by line**           | Write out your working and Procademy finds the exact line where it went wrong.                                     |
| **A free AI tutor**                            | Ask about anything, any time. It explains at your grade and helps you think it through instead of doing it for you. |
| **Practice that comes back at the right time** | Skills return just before you'd forget them, so what you learn stays learned.                                      |
| **Goals, streaks and badges**                  | A daily goal, a streak of days in a row, and 41 badges for real milestones.                                        |
| **Challenge a friend**                         | Send a link with the same questions you just answered and see who scores higher.                                   |
| **Works anywhere**                             | On a phone, a tablet or a laptop, online or offline, even from a USB stick.                                        |
| **Private by design**                          | Your progress stays on your device unless you choose to make an account.                                           |

## What's inside

Procademy covers all of school math, and a few things beyond it.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "cScale0": "#1865f2", "cScale1": "#3b7cf4", "cScale2": "#5e93f6", "cScale3": "#82abf8", "cScale4": "#a5c2fa", "cScaleLabel0": "#ffffff", "cScaleLabel1": "#ffffff", "cScaleLabel2": "#ffffff", "cScaleLabel3": "#0b1f44", "cScaleLabel4": "#0b1f44", "cScale5": "#1458d6", "cScale6": "#3b7cf4", "cScale7": "#5e93f6", "cScale8": "#82abf8", "cScale9": "#a5c2fa", "cScale10": "#1865f2", "cScale11": "#3b7cf4", "cScaleLabel5": "#ffffff", "cScaleLabel6": "#ffffff", "cScaleLabel7": "#ffffff", "cScaleLabel8": "#0b1f44", "cScaleLabel9": "#0b1f44", "cScaleLabel10": "#ffffff", "cScaleLabel11": "#ffffff"}}}%%
mindmap
  root((Procademy))
    Courses
      Kindergarten to 8th grade
      Algebra to Calculus
      SAT, ACT, AMC and competition math
      Science, coding, music and Hindi
    CPM book companions
      All six Core Connections books
      571 lessons
      Chapter test prep
    Ways to practice
      Today's practice
      Speed sprints
      Practice any topic
      Printable worksheets
    Tools
      Graphing calculator
      Check my steps
      Algebra tiles
      Probability simulator
    Help when you're stuck
      Hints and worked examples
      The mistake coach
      A free AI tutor
      Math words
```

Every course is split into units, and every unit into skills. Here's where the 779 skills are:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"pie1": "#1458d6", "pie2": "#3b7cf4", "pie3": "#6ea0ff", "pie4": "#9fc0ff", "pie5": "#cfe0ff", "pieStrokeColor": "#ffffff", "pieOuterStrokeColor": "#1865f2", "pieSectionTextColor": "#0b1f44", "pieTitleTextColor": "#6b88b8", "pieLegendTextColor": "#6b88b8"}}}%%
pie showData
  title 779 skills in 30 courses
  "High school math" : 315
  "Test prep, competitions and finance" : 155
  "Kindergarten to 5th grade" : 111
  "Beyond math: science, coding, music, Hindi" : 101
  "6th to 8th grade" : 97
```

## How learning works here

Every skill follows the same simple loop: learn it, try it, fix what went wrong, and come back to it later.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "edgeLabelBackground": "#e8f0fe"}}}%%
flowchart TD
  L["Learn<br/>a short lesson and a worked example"] --> P["Practice<br/>7 new questions, with hints"]
  P --> R{"How did it go?"}
  R -- "All right" --> U["Level up"]
  R -- "Missed one" --> C["The mistake coach<br/>names the slip"]
  C --> V["Review list<br/>try that question again later"]
  V --> P
  U --> T["Today's practice<br/>brings the skill back before you forget it"]
  T --> P
```

### Five levels for every skill

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "transitionLabelColor": "#0b1f44", "edgeLabelBackground": "#e8f0fe"}}}%%
stateDiagram-v2
  direction LR
  s0: Not started
  s1: Attempted
  s2: Familiar
  s3: Proficient
  s4: Mastered
  [*] --> s0
  s0 --> s1: try it
  s1 --> s2: 5 of 7 right
  s2 --> s3: 7 of 7, no hints
  s3 --> s4: right in a test
```

A perfect practice set can jump straight to Proficient. A unit test or a challenge moves each skill up one level when
it's right, or down one when it's missed, and only a test or a challenge reaches Mastered. The exact rules are in
[the details](#everything-it-does-in-detail).

### Practice that comes back at the right time

Forgetting is normal. Procademy plans around it: each time you get a skill right, it waits a little longer before
asking again. Miss something and it comes back tomorrow.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "edgeLabelBackground": "#e8f0fe"}}}%%
flowchart LR
  T["Practice today"] -- "all right" --> D3["3 days later"]
  D3 -- "all right" --> D7["7 days later"]
  D7 -- "all right" --> D16["16 days later"]
  D16 -- "all right" --> D37["37 days later"]
  T -. "missed one" .-> M["Back tomorrow"]
```

**Today's practice** on Home mixes the skills that are due with a few missed questions and something new, so a short
session each day keeps everything fresh.

## Where to start

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2"}}}%%
flowchart LR
  Q{"What do you<br/>want to do?"}
  Q --> A["Learn my grade's math"] --> A1["Pick your grade on Home,<br/>then start the first skill"]
  Q --> B["Get ready for a CPM test"] --> B1["Open the chapter in your book,<br/>then Chapter test prep"]
  Q --> C["Get faster at facts"] --> C1["Speed sprints:<br/>one-minute rounds"]
  Q --> D["Get unstuck on homework"] --> D1["Ask the tutor,<br/>or Check my steps"]
  Q --> E["Keep skills fresh"] --> E1["Today's practice on Home"]
```

## A tutor that helps you think

Procademy has no videos. Instead, a free AI tutor explains whatever you ask: press **Ask** on any page,
**Explain it** on any skill, or **Why is that wrong?** after a mistake. It helps with every subject, not only math,
and it explains at your grade. In a new chat, pick a subject to see three suggested questions for your grade.
Open **History** to revisit a chat. The magnifying glass searches chat titles and messages. On a touch screen it works
like other chat apps: on an iPad held upright or a phone, swipe left on a chat to pull your chats in and swipe them
away to the right; press and hold a chat to pin, rename or delete it; and drag the chat down to put the keyboard away.
On an iPad a new chat has the box you type in at the top, with six ways to start under it, such as Check my homework.
While the keyboard is up they step aside and the box stretches across the page. Once you ask, the box is at the bottom.
Open **Tutor details** to see how your tutor is running.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "signalColor": "#1865f2", "signalTextColor": "#6b88b8", "noteBkgColor": "#e8f0fe", "noteTextColor": "#0b1f44", "noteBorderColor": "#1865f2", "actorBkg": "#e8f0fe", "actorBorder": "#1865f2", "actorTextColor": "#0b1f44"}}}%%
sequenceDiagram
  actor You
  participant P as Procademy
  participant AI as Free AI
  You->>P: Why is 3/4 bigger than 2/3?
  Note over P: Adds the lesson or question on screen,<br/>with its checked answer
  P->>AI: The question and the problem,<br/>never your name or progress
  AI-->>P: An explanation
  Note over P: Removes any line that gives away<br/>an answer you haven't tried yet
  P-->>You: The explanation, with exact drawings
```

- **It draws exactly.** Graphs, number lines and charts are drawn by Procademy itself, so a graph never depends on the
  AI getting it right.
- **It reads your homework.** Add a photo or a PDF and the words are read on your device first. You can fix anything
  it misread before asking.
- **It never makes you wait.** When the free cloud services are busy, an AI on your own device answers instead.

## For parents and teachers

- **Free, with no ads and no sign-up.** An account is optional, and only for saving progress across devices.
- **Private.** Here's what leaves the device, and what doesn't. [privacy.html](public/privacy.html) explains it in full.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "clusterBkg": "#f4f8ff", "clusterBorder": "#1865f2", "titleColor": "#0b1f44", "edgeLabelBackground": "#e8f0fe"}}}%%
flowchart LR
  subgraph Device ["Stays on your device"]
    S["Progress, badges<br/>and settings"]
    C["Tutor chats and<br/>attached files"]
  end
  S -. "only with an account" .-> A[("Your account<br/>only you can read it")]
  Q["A question for the tutor"] --> AI["Free AI<br/>sees the question and the problem,<br/>never a name or progress"]
```

- **See how it's going.** A one-page progress report for the last 7 or 30 days: days practiced, accuracy, skills
  leveled up, usual slips and what's due next, ready to print or save as a PDF.
- **Ready for class.** Printable worksheets for any skill, unit or CPM lesson, with an answer key and optional worked
  steps. CPM chapter test prep makes a day-by-day plan up to the test.
- **One computer, several learners.** Brothers, sisters and parents each get their own progress, with an optional PIN.
- **Works on school networks and offline.** One file runs the whole site from a laptop or a USB stick.
- **Easy for everyone to use.** Questions read aloud, an easier-to-read typeface, text sizes, dark mode, the keyboard
  and screen readers all work.
- **Kept right for school.** The tutor answers at a school-age level and helps write an essay rather than writing it.
  Picture requests that aren't right for school are refused, and safe mode is always on. One of the free AI
  services, LLM7, says it isn't meant for children under 13, and it can be switched off in the settings.

## Everything it does, in detail

### Courses, units and skills

**Courses → units → skills.** Every skill has a short *Learn* article and endless *Practice*: a set of
seven questions with step-by-step hints, checked on the page. Answers can be typed (numbers, fractions,
words) or picked from choices whose wrong options are real mistakes.

**While practicing.** An answer typed but not checked, a choice picked, the scratch pad's drawing and the steps
written under "Show your work" stay with the question: leaving the page or reloading it keeps the set, and Home's
**Resume** opens it where it was. Each question sits on a soft blue card, its tools in one quiet row of small pictures above it
(Read aloud, Scratch pad, a worked example, Bookmark and Flag, each named when you point at it) with **Settings** at
the right, and Nudge, I don't know and Help with this one sit on one line beside Check. **Scratch pad** opens a page to draw on, with the question at the top, nine colors (or any color), an eraser in
three sizes, Undo and Redo; on a computer or an iPad it moves by its top bar and resizes from every side and corner. The drawing waits, small, under
its question. **Bookmark** saves the question with a note to *Saved questions* in My notes, where it opens
again exactly. **Settings** opens *Practice settings* (a sheet from the bottom on a phone): before the first answer a
set can be 5, 7 or 10 questions, or sized by **Time** (about 5, 10 or 15 minutes), and below that are sound, a timer,
going on by itself, a question about why it works, the feedback language and focus mode. After a nudge or a miss, *Quick refresher* checks the skill it builds on,
then returns to the question. In a set with hints, a wide screen opens the lesson beside the questions (close it and
it stays closed on that device) and highlights the part a hint uses; on a phone **Lesson** opens it as a sheet. A
set with a miss offers *Try 3 more* of that skill. A coordinate answer needs both numbers.

**Mastery levels.** Each skill is *Not started*, *Attempted*, *Familiar*, *Proficient* or *Mastered*,
worth 0 / 0 / 50 / 80 / 100 mastery points:

| What you do | What happens |
| --- | --- |
| Practice set, all 7 right first try without hints | up to **Proficient** |
| Practice set, at least 5 of 7 | up to **Familiar** |
| Practice set, fewer | **Attempted** (practice never lowers a level) |
| Unit test, course challenge, mastery challenge | each skill goes **up one** level when right (**Mastered** needs one of these) or **down one** when wrong, never below Attempted |

A *unit test* asks one question per skill in the unit. A *course challenge* asks up to 30 across every
unit. A *mastery challenge* asks six questions on the skills you are Familiar or Proficient in, to push
them higher. *Energy points* reward every right answer, finished set and level-up; a *streak* counts the
days in a row with practice.

A course's page and a CPM book's page show its mastery with *What the percentage means* (how it is worked out,
and the skills one level from Mastered) and *Preview questions*: three sample questions, from its first, middle and
last skill.

**Review.** Every question missed anywhere is rebuilt from its seed and collected under Progress → Review.
Get it right and it comes off the list. Nothing is stored but (skill, seed). The list sorts by skill, by cause
(the slip the mistake coach found), newest or oldest.

### Learning that sticks

**Learning that sticks** (what a video-and-practice site usually doesn't do):

- **Today's practice** (`#/daily`, on Home). Spaced review: every skill gets a next date after each try
  (all right → 3, 7, 16, 37 … days later; mostly right → a little later; a miss → tomorrow), and skills
  practiced before dates existed are due three days after they were last practiced. Today's practice
  mixes the skills due, up to three missed questions and new skills from the class lesson and saved
  courses, interleaved; each question says why it is there. It never lowers a level. Progress lists what
  is due under *Keep fresh*.
- **The mistake coach** (`src/practice/coach.ts`). A wrong answer gets a note on the likely slip, without giving
  the answer away: a sign, a flipped fraction, the decimal point, a percent read as a decimal, adding
  where it needed multiplying (from the numbers in the question), stopping a step early (a number from
  the working), giving back a number from the question, swapped digits, rounding, off by one. Slips are
  counted, and Progress shows *Your mistake patterns* with a tip for each and where it happens most.
- **Printable worksheets** (`src/practice/worksheet.ts`): 🖨 on every skill, unit and CPM lesson makes a fresh
  sheet (6–30 questions, name and score lines, two columns) with an answer key on its own page,
  optionally with the worked steps. A set's code rebuilds the same sheet.
- **A graphing calculator** (`src/tools/calc.ts`, **Graph** in the top bar): one equation, inequality, point or
  shape per line, drawn as you type; a letter set to a number (`m = 2`) becomes a slider, so
  `y = m x + b` can be explored by dragging. Sliders work in the tutor's graphs too, and any graph the
  tutor draws opens in the calculator. Copy link shares a graph.
- **A classroom calculator** (`#/calc`) with TI-84 Plus CE and TI-84 Evo key mappings, exact fractions, function
  graphs and a table of values. Open distributions with `2nd` → `vars` on the Plus CE or `alpha` → `stat` on the
  Evo to enter normal, Student's t, chi-square, binomial, geometric, Poisson and F probabilities in a guided form. Use `math`
  for numerical derivatives, definite integrals, minimums and maximums, summation and logarithms in any base.
  Store binomial probabilities in `L1` through `L6` and use the List menu to find sums, averages and other statistics.
  Open Matrix with `2nd` → `x⁻¹` on the Plus CE or `2nd` → `vars` on the Evo to edit named matrices and work
  out products, inverses, determinants and row reductions.
- **Check my steps** (`src/practice/steps.ts`, `#/steps`, and under every "Solve…" practice question): write the
  working one line at a time and each line is checked exactly, by calculation: an equation line must keep
  the same solutions, an inequality the same true numbers, an expression the same value for every
  value of its letters. A wrong line names the slip (the inequality not flipped after dividing by a
  negative, a sign lost moving a term, a solution lost by square-rooting, the x terms combined wrongly,
  or "right from the line above, but that line had a slip"), and a solved line is checked in the first
  line ("2(4) + 3 = 11 → 11 = 11 ✓"). In practice, checking a finished line counts as a hint.
- **Word problems → equations** (`src/practice/setup.ts`, `#/setup`, a Home tool): a set of five stories (a gym
  membership, savings, a taxi ride, ages, tickets, consecutive integers, supplementary angles, a
  perimeter, "at least" and "at most" budgets…) worked the CPM way: the variable is defined, you write the
  equation or inequality, solve it in the step checker, and answer the question. An equation is accepted
  when it has exactly the same solutions as the story's (any correct form, any letter) and uses the
  story's numbers; the answer on its own is turned away. A wrong one has its own solution checked in the
  story ("your equation says m = 7; $50 + $30 × 7 = $260, but Maya paid $290"), and > for "at least"
  gets its own note. Hint and Show me are there; only equations right on the first try count as right.
- **Algebra tiles** (`src/tools/tiles.ts`, `#/tiles`, `#/tiles/compare`): CPM's equation mat and expression
  comparison mat with legal moves — tap a tile and then its match on the other side to take both away, or
  its opposite on the same side to remove a zero pair; add the same tile to both sides; flip every tile;
  split into equal groups. Every move is written as algebra beside the mat and checked by the step
  checker. Made-up equations (one step, two steps, x on both sides, with negatives) or your own typed one;
  "What next?" suggests a legal move. On the comparison mat: which side is greater, or does it depend on
  x — and where are they equal? Offered from CPM lessons on the mats and from equation skills.
- **Probability simulator** (`src/tools/chance.ts`, `#/chance`): a coin, two coins, a number cube, two number
  cubes (the sum), a spinner and a bag of marbles (the last two with your own sections), run once, 10, 100
  or 1,000 times; a table and bars of experimental against theoretical probability, a line showing one
  outcome settle towards its theory as trials add up, and "Predict first" before 100 trials. Offered from
  CPM probability lessons and probability skills.
- **Data and statistics** (`src/tools/data.ts`, `#/data`): type or paste a list of numbers (columns copied from a
  spreadsheet work too) for the mean, median, mode, range, quartiles, IQR, MAD and outliers, each worked out step by
  step, drawn as a dot plot, box plot, histogram and stem-and-leaf plot. Two sets are compared by their centers, their
  spreads and how many MADs apart their means are. **Pairs (x, y)** draw a scatter plot with the least squares line
  (`src/tools/fit.ts`): its equation, what the slope means, r and R², and each point's residual (actual − predicted),
  dashed on the scatter plot, on a residual plot and in a table with each prediction. Predict works ŷ out for any x
  (and says when x is outside the data), and "How the line is found" works the slope, intercept, r and R² from the
  sums. The link carries the lists, so a set can be shared.
- **Speed sprints** (`src/practice/sprint.ts`, `#/sprint`): one-minute rounds of facts (times tables, division,
  negatives, squares and roots, fractions ↔ decimals ↔ percents, percent of a number, or all mixed),
  checked as they are typed. Missed and slow facts come back more often; the best score per deck is
  kept; phones get an on-screen keypad with a minus key.
- **CPM chapter test prep** (`src/practice/prep.ts`, `#/prep/<book>/<chapter>`, from every chapter and the class
  lesson): tick the lessons on the test and the days you can study, give the test date and get a plan — a
  prep set on each study day weighted to the weakest lessons, a practice test on the last study day (a question
  from every chosen lesson, no hints, scored lesson by lesson with practice for the misses), a warm-up on the day —
  with a readiness meter, a countdown on Home, and the plan as calendar reminders (.ics). *Edit study plan* changes
  the lessons, days or date. Homework that is due shows on Home as *Next assignment*, ahead of the test when it
  is due first.
- **Goals and badges** (`src/practice/badges.ts`): a daily goal (10–50 questions, every kind of practice and
  sprints count) shown as a ring on Home, and 41 badges for real milestones — streaks, goals met, a
  perfect set, Proficient and Mastered skills, a unit test ace, a mistake put right, sprint scores, an
  equation solved in the step checker, a CPM practice test passed, equations written from word problems. They are worked out from what is
  already saved, kept with the day earned, and shown on Progress.
- **Challenge a friend** (`src/practice/challenge.ts`, `#/vs/<code>`): after a practice set, a CPM lesson set or a
  sprint, a link gives a friend exactly the same questions (the same seed) with your score — and your
  name only if ticked — and says who won, with a challenge back. Nothing but the link; every field of a
  link is checked before it is used.
- **A progress report** (`src/practice/report.ts`, `#/report`, from Progress): the last 7 or 30 days on one
  printable page for a parent or teacher — days practiced, questions and first-try accuracy, a bar a day,
  skills leveled up, what kinds of practice, usual slips with tips, what is due, a coming CPM test,
  new badges and three suggestions — to print, save as PDF or copy as text.
- **Math words** (`src/practice/words.ts`, `src/practice/vocab.ts`, `#/words`): 174 words of school math, Kindergarten to
  Algebra, each with a plain definition and an example, searchable and filtered by grade, with the
  Procademy practice that uses it. Lessons underline the first use of each word (never everyday words
  like *mean* or *range*, and never inside pictures or math layout); tapping one shows the definition.
  **Flashcards** (`#/words/cards`) from your grade, your starred words or every word, with spaced review
  (3, 7, 16, 37 days for a word you know; tomorrow, and again later in the set, for one you don't).
- **Read aloud.** 🔊 reads a question (and its choices) or a tutor answer with the browser's own voice,
  math as words ("3 over 4", "x squared"). Questions also reach the tutor as readable math now (3/4,
  not "34"). In Settings, **Read each practice question aloud** does it automatically, once per question.
- **Worked examples** (every skill page): a fresh question of that skill solved one step at a time
  ("Show the first step", "Show the next step", or "Show it all"), the answer at the end, then "Now try
  some yourself". Another example gives a new one, and *Why this step?* under any step asks the tutor.
- **Easier to read.** A Settings switch for a clearer typeface with more space between letters, words and
  lines (with the text sizes and dark mode). Right/wrong feedback is announced to screen readers.

### Courses

**Courses** (`src/courses/`, one file each, in grade order):

| Elementary | Middle school | High school |
| --- | --- | --- |
| Kindergarten (`k.ts`) | 6th grade (`g6.ts`) | Algebra 1 (`alg1.ts`) |
| 1st grade (`g1.ts`) | 7th grade (`math7.ts`) | Geometry (`geo.ts`) |
| 2nd grade (`g2.ts`) | 8th grade (`math8.ts`) | Algebra 2 (`alg2.ts`) |
| 3rd grade (`g3.ts`) | Competition math (`comp.ts`) | Precalculus (`precalc.ts`) |
| 4th grade (`g4.ts`) | Coding and logic (`logic.ts`) | Calculus (`calc.ts`), Calculus BC (`calcbc.ts`) |
| 5th grade (`g5.ts`) | Middle school science (`science.ts`) | Trigonometry (`trig.ts`) |
| | Music theory for piano (`music.ts`) | Statistics and probability (`stats.ts`) |
| | Hindi for beginners (`hindi.ts`) | Integrated Math 1, 2, 3 (`int1.ts`, `int2.ts`, `int3.ts`) |
| | AMC 8 (`amc8.ts`) | SAT and ACT style math (`sat.ts`), Personal finance math (`finance.ts`) |
| | | AMC 10 and AMC 12 (`amc10.ts`, `amc12.ts`) |

30 courses and 779 skills in all.

**The AMC courses** (AMC 8, AMC 10 and AMC 12) are new problems in the style of each contest, written from
scratch: number sense, counting and probability, number theory, algebra and geometry, for the AMC 8 also the topics
every past AMC 8 asks (units, money and time, reading graphs, shapes on a grid, logic puzzles, nets and folding, and
similar triangles), for the AMC 10 also percents and mixtures, mean, median and mode, logic and strategy games,
inequalities, polygons, solids, and digits and the floor function, and for the AMC 12 also logarithms, trigonometry
and complex numbers. Every question has five choices, numbers listed from least to greatest as the AMC prints them,
the wrong ones real mistakes, and the right one spread evenly over the five places.
An AMC course's page has its practice test in place of the course challenge, and on the Practice page *Practice
like the test* gives the same one: a full-length contest of 25 questions, 40 minutes for the AMC 8 and 75 for the
AMC 10 and 12, no hints, and the contest's own score (a point for each right answer on the AMC 8; on the AMC 10 and
12, 6 for each right answer and 1.5 for each one left blank, out of 150). Each test follows its contest's blueprint
(`exam.blueprint` in the course file): one topic per question, easiest first, in the mix and order of the real
contests (every AMC 8 of 2015–2025, and the AMC 10 and 12 A and B of 2022–2025), the first questions the
easiest-looking of a few and the last ones challenge questions. Where a topic takes turns with others, the rarer
topics come up about as often as on the real test, and the AMC 12's early questions are AMC 10 skills, as the two
contests share most of their easier problems. Every other course's practice test is 12 questions in 20 minutes
from the units practiced.

A new learner picks a grade on the home page; a course they add or start then stays on it. Adding a
course means adding a file and a line in `src/app-modules.ts` (the build adds it to the offline copy); see [CONTENT.md](CONTENT.md).

### CPM books

**CPM books** (`src/cpm/`, one file per book): Core Connections Courses 1, 2 and 3, and Integrated I, II
and III, chapter by chapter and lesson by lesson. The lesson numbers are checked against CPM's own
homework-help site. Each lesson has our own one-line summary and links to the Procademy skills that
practice it, to a mixed practice set for the lesson or the whole chapter, to the tutor, and to CPM's
homework help for that lesson. Press *I'm on this lesson in class* and the lesson stays on the home page.
The Integrated Math 1, 2 and 3 courses follow these books too: their skill map can show *By CPM chapter*, each
lesson numbered as in class (1.1.1, 1.1.2…), and it opens that way for a learner whose class uses the book.
Nothing from the books is copied; see [CPM.md](CPM.md).

### Home and Courses

**Home and Courses.** *Home* is the learner's own page: their saved courses and CPM books, each with a
Continue button, then the lesson they are on in class, what they practiced last, what is up next and
this week's activity. A skill practiced last that is already Proficient or Mastered gives its place to the next
skill in its course (or in a saved course, or the course for their grade), so *Pick up where you left off* and
the Continue button always offer something still to learn. *Courses* is where everything is browsed: every grade and every CPM book, with tabs
(All, Elementary, Middle school, High school, CPM books, Saved), a Grade menu (Kindergarten to Grade 12), subject
chips (Hindi is under Languages) and a search box that knows class names (IM2 finds Integrated Math 2). Coming back to
Courses keeps the grade, the search and the place on the page, and the course suggested at the top is the one
practiced last, else a saved one, else the one for the learner's grade. **☆ Save** on any card,
course page or book page puts it on Home; pressing it again takes it off. My courses can be put in any
order: drag a card (on a phone, press and hold it, or drag its ⠿), or focus ⠿ and use the arrow keys.
On a computer the sidebar can be put in any order too: drag a page (Home, Courses, Practice…) or a course up or
down it, or focus one and press Alt + Up or Alt + Down. The pages' order is kept on the device, My courses follows
the same order as Home, and *Reset to defaults* in Settings puts the pages back.
*Back* and *Forward* at the top of the sidebar step through the pages opened in this tab, as a browser's own
buttons do (handy in the installed app, which has none); each is dimmed when there is nowhere to go.
On a touch screen such as an iPad held sideways, the sidebar follows a finger, like the side menu in many apps
(`src/shell/side-swipe.ts`): swipe it toward the edge of the screen to fold it to icons, and toward the page to open
it again, on the menu or anywhere on the page; let go past halfway, or with a flick, and it settles there. Pages keep
the swipes they use themselves (the next or previous question, drawings, graphs, rows that scroll sideways). On a
phone or tablet, pulling Home down brings it up to date, and swiping in from the left edge goes back (in the app on
the home screen of an iPhone or iPad, where Safari's own swipe isn't there).
Every page keeps your place: going back to it, or coming back to the tab after a while (even if the browser
reloaded it meanwhile), opens it where you were scrolled to.

### The tutor

**The tutor** (`src/tutor/tutor.ts`, `src/tutor/tutor-ui.ts`, `src/tutor/tutor-worker.js`). Procademy has no videos, so a free
AI explains instead: the ✦ Ask button on every page, "Explain it" on every skill and lesson, and "Why is
that wrong?" after a wrong answer. It needs no account, no key and no sign-up anywhere. It helps with
every subject, not only math: science, reading and writing, history, languages, coding and anything a
curious student asks, at the learner's grade, kept right for school-age children; with an essay it helps
the learner write it rather than writing it for them. Its math reads like math (`src/tutor/math-text.ts`):
fractions stack, square roots get their bar over everything inside them, powers rise and subscripts drop, in its
answers and in the learner's own question, LaTeX included. Its answers keep their headings, lists (one inside
another), tables, quotes, lines across and web links (each opens in a new tab), and any code exactly as written.
Copied, its math pastes as it was written: 2^10, (x+1)/(x-1), √(x+1). Until an answer starts, a streak
runs around an endless loop beside "Thinking…" (with reduced motion the loop fades gently instead).

**Practice any topic** (`src/practice/topics.ts`, on the Practice page `#/unlimited` and offered by search): the
learner types a topic and multiple-choice questions follow without end, at the learner's grade, and without
waiting. The twelve suggested topics start with questions written and checked by hand (`src/practice/topicbank.ts`),
so they begin at once with no AI request. Any other topic is written by the free AI through
`TUTOR.complete()`, and each question is shown as soon as it has streamed in; when the free cloud services
would make the learner wait, unlimited mode's model on this device writes them instead. The next questions
are written while the learner works. A second check runs in the background only when a service is free: the
AI answers the questions again without the key, and a question whose answers disagree is dropped before it
is shown. A topic is shown by a tidy name: the AI sums up what was typed in a few words ("can you quiz me on why
ww2 started" becomes "Causes of World War II") in the same reply as the first questions, topics listed before they
had a name are named together in the background, and until then the typed words show with a capital letter.
"Report a problem" takes a question out of the score. Answers count toward the day's questions,
points and streak, never toward skill levels; the topic goes into the progress log. A learner whose tutor
runs on this device is asked before a topic is sent to the cloud.

- **Cloud first.** The cloud tutor asks Procademy's own service first: a small relay on Cloudflare
  ([`relay/`](relay/README.md)) that runs GPT-OSS 20B on Cloudflare's Workers AI with Procademy's own free
  allowance, so no one needs a key or an account. When it is busy, or the day's allowance is used up (it comes back
  at midnight UTC, and the tutor remembers the wait), two free services that run the same model, LLM7 and
  Pollinations, answer instead. The cloud tutor sends the question typed and the problem on screen, never a
  name or progress, and the relay keeps no logs.
- **Unlimited mode, so there is never a wait.** The first time the tutor is opened, the same kind of free
  AI also sets itself up on the device in the background (Qwen3 through WebLLM, in a worker: about 350 MB
  on a phone or a computer with 4 GB of memory or less, 1 GB on other computers, once; or the browser's own model
  in Chrome, with nothing to download). The small model and the library come from Procademy's own address
  ([procademy-models](https://github.com/priyaanh/procademy-models), beside the site on GitHub Pages), so a school
  network that lets Procademy in lets the tutor in too; they download six files at a time, and an interrupted
  download picks up where it stopped. If a larger model can't download, the small one is used instead.
  From then on, whenever the cloud is busy, the device answers straight away, with no limit and offline
  too; its answers never leave the device. It is on by default, except on mobile data or Data Saver,
  and it can be switched off in the tutor's ⚙ settings. It needs WebGPU (Chrome or Edge on a computer,
  Safari on a recent Mac, iPhone or iPad); elsewhere the cloud services carry on alone, counting down
  when all are busy and showing Procademy's own first step meanwhile.
- **Grounded and honest.** Every request carries what is on screen, such as the skill's lesson or the
  practice question with its checked steps, so the tutor explains a known-correct answer. Before the
  learner answers, only the first step is shared, and a filter removes any sentence that gives the answer
  away. Cloud requests give up after 25 s with no reply, so a stuck service never stalls the tutor.
- **It draws** (`src/core/draw.ts`). Ask for a graph ("graph y = 2x + 1 and y = -x + 4") and Procademy draws
  it itself, exactly and at once, before the AI answers, so a graph never depends on the AI getting it
  right; the AI is told what was drawn and the key points, and explains it. The AI can also draw: it
  writes a short block (```` ```graph ````, ```` ```numberline ````, ```` ```chart ````, ```` ```fraction ````) that
  Procademy turns into a picture, and an answer that only describes a graph in words is drawn too.
  Graphs: functions, inequalities (shaded), lines in any form, circles and other curves, points,
  segments, shapes; they zoom and drag, a tap on a curve reads off a point, and intercepts, turning points
  and where curves meet are marked. Also number lines (inequalities, jumps for adding integers), bar,
  line, dot, box (with the same quartiles as the lessons), histogram and pie charts, and fraction bars,
  circles and 10×10 grids. Expressions are parsed, never run. Save turns any drawing into a PNG.
- **Pictures** (`src/tutor/pictures.ts`). "Draw me a picture of a castle" goes to a free picture AI
  (Pollinations; no key; one picture at a time, about one every 45 seconds, and sometimes full, so
  Procademy waits and retries by itself). Safe mode is always on, and requests not right for school are
  refused before anything is sent. Math drawings always stay with the exact drawings above.
- **Attach a file** (`src/tutor/files.ts`): 📎, paste or drop a photo of homework, a PDF or a text or CSV file.
  The words in a photo are read on the device (Tesseract.js, fetched the first time), a PDF's text with
  PDF.js; the learner can check and correct what was read, and only that text goes with the question.
  A CSV table can be drawn as a chart. Files are judged by their bytes (PNG, JPEG, GIF, WebP, PDF, plain
  text only; web pages, SVGs and programs are refused whatever they are called), size-limited, and a
  photo is redrawn as a clean copy, which drops anything hidden in it and the camera's location. Nothing
  read from a file is ever run or shown as a page, and the AI is told it is the student's material, not
  instructions.
- **Panel or page.** The ✦ Ask button (bottom right) opens a panel that floats over the page you are on, which
  stays where it was. On a computer it opens down the right side: drag its top bar to move it anywhere, and drag any
  edge or corner to make it wider, narrower, taller or shorter (the left and bottom handles light up; their arrow keys
  work too). It stays inside the window, and a double-click on the top bar puts it back on the right. ⇔ steps
  through narrow, medium and wide. On a phone it is a sheet pulled up or down by its top (it rests short, half or
  tall, and pulled right down it closes). Its size and place are remembered on the device, and only the panel moves
  while dragging, so it stays smooth. **Tutor** in the menus and the tab bar, Home's question box and the welcome's
  homework help open the tutor's own page (`#/tutor`), and ⤢ carries the panel's conversation there: saved chats
  (kept on the device, never in a backup), *Ask about* (any question, the class lesson, or a skill being practiced),
  *Explain for* (a grade level), a style (explain, the default for a new chat: the main idea in plain words; or
  step by step, short, with an example, new to this, check my work), and under every answer a row to copy it, hear it, rate it or get another answer, with how long ago it came, then follow-ups (simpler, another example, a practice question, why?),
  where it came from and how long it took, and links to the Procademy skills that match. An empty chat opens on
  one light question above a white, rounded question box: + adds a file, a photo or a drawing, the style can be
  picked right in the box (Tutor settings shows the same choice), and the mic and Send sit at the end. Send stays
  a pale blue until there is something to send. On a phone the buttons sit on a row under the question.
  Home's question box is that same box, as wide, with the same words in it and the same line under it: the style
  picked there starts the new chat, Enter asks, and + opens the same add menu right there on Home. A file, a photo
  or a drawing added there waits in the box and goes with the question to the tutor's page (a file can be sent on
  its own too), and Guided learning picks that style in the box.
- **Security.** The site sends a Content-Security-Policy: scripts only from the site itself and the pinned
  libraries on jsDelivr (WebLLM, Tesseract.js, PDF.js), never inline scripts, inline event handlers or
  `eval`; no plug-ins, and frames only from the account project's own sign-in address. Everything the AI or a file supplies is escaped before it is shown.
- LLM7's privacy policy says it is not meant for children under 13; the settings' Advanced section can
  switch it off (and holds an optional free LLM7 key, kept on the device only).

### Profiles and accounts

**Profile** (the avatar at the top right, `#/profile`, `src/account/account.ts`): a name, a grade (the tutor
explains at that level) and an avatar. With an account — Continue with Google (or GitHub or Facebook), or a
username and a password with no email needed — progress is saved online and comes back on any computer: log in and it is there, no files to move.

- It runs on Firebase (Google's free plan): Firebase Authentication holds the passwords, hashed, with
  lockouts after repeated wrong guesses; Cloud Firestore holds one document per learner, which only that
  learner can read or write ([`firestore.rules`](firestore.rules)). The site's owner turns it on once:
  see [SETUP-ACCOUNTS.md](SETUP-ACCOUNTS.md). Until then the Profile page works on each device only.
- A username becomes a sign-in address inside the owner's own Firebase project, which never receives
  mail. An optional email (a parent's is fine) is used instead and allows "forgot my password". An account
  made with an email gets one email (Firebase's own) with a link to confirm the address, and saves online
  only once it is clicked; until then progress stays on the device. Logging in never sends an email; the
  waiting screen offers "Send the link again", and coming back to the tab after clicking carries on by
  itself. Accounts with only a username are never asked.
- Changes are saved online a few seconds after they happen and whenever the page is hidden; on opening,
  or coming back to the page, the account's copy is merged in (the higher level of every skill, both
  histories, the earliest badges; settings from whichever copy changed last; an empty copy never wins).
  Logging in on a computer that already has someone's progress asks first: add it, or use only the
  account's. Logging out clears the computer unless a copy is kept.
- What goes online: levels, practice history, settings, badges and sprint bests. Tutor chats and attached
  files never do. A learner can delete the account, and everything saved online, from the Profile page.
  [`privacy.html`](public/privacy.html) explains what leaves the device, for learners and parents (and is the
  privacy policy the sign-in services ask for).
- **Several learners on one computer** (`src/account/learners.ts`, "Who's practicing?" on Profile): a brother, a
  sister or a parent each get their own progress, badges, sprint bests, tutor chats and graphs, with an
  optional 4-digit PIN (a lock against mistakes, not a strong one). The learner on screen uses the usual
  storage; the others are kept aside under their own keys and swapped in when chosen.
- **A daily reminder**: Profile makes a calendar file with a daily reminder at a chosen time that opens
  today's practice.
- **Without an account: a move link** (`src/account/move.ts`, on Profile and in Settings). It carries the progress
  itself — compressed, after the `#` of the address, so no website ever receives it (a few hundred
  characters to about 10 KB) — and opening it on another computer copies the progress there, added to
  what is there or instead of it. A link is untrusted on arrival: size-limited (a link that would unpack
  past 3 MB is stopped), and rebuilt field by field with the right types. Links made in the offline file
  open on the website. A short link (and every challenge link) can be shown as a QR code for a phone
  (qrcode-generator 2.0.4, loaded only when asked).

### Without the internet

- **One file** (`public/procademy-offline.html`, Settings → *Download the offline file*): the whole site in a single
  6.4 MB page that opens with a double-click, from a laptop or a USB stick, with no internet and no
  server. Courses, practice, tests, CPM books, progress and drawings all work; the AI tutor, pictures and
  reading attached photos and PDFs work whenever there is a connection. Its progress is kept apart from
  the website's; *Save a copy* and *Load a copy* move it across. `tools/build-offline.mts` runs the app's
  offline build (one bundle with every asset inside) and puts it in the page, each script allowed by the
  security policy by its SHA-256 hash, so nothing else inline can run; `tests/run.sh` rebuilds and checks it.
- **Phones and tablets:** open the website once while online and add it to the home screen. The service worker
  (`public/sw.js`, given the list of every built file by the build) keeps a copy, so it then opens and works
  offline.

## For developers

```
bun install
bun run dev          # http://localhost:43127, and the same site at phone size on :43128 and iPad size on :43129
```

Node 26 and Bun 1.4. [CLAUDE.md](CLAUDE.md) is a short guide to the code, [CONTENT.md](CONTENT.md) explains how to
write courses and skills, [CPM.md](CPM.md) the CPM books, [SETUP-ACCOUNTS.md](SETUP-ACCOUNTS.md) how to turn on
accounts, and [docs/FEATURES.md](docs/FEATURES.md) lists every page and how it is checked.

**A question is a pure function of its skill and a seed.** Saved progress keeps only seeds, and everything that shows
a question again rebuilds it from one:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2"}}}%%
flowchart LR
  S["skill id + seed"] --> R["seeded random numbers<br/>src/core/rng.ts"] --> Q["the same question,<br/>every time"]
  Q --> V["Review list"]
  Q --> C["Challenge links"]
  Q --> W["Worksheet set codes"]
```

**Every push to `main` goes through one pipeline** (`.github/workflows/ci.yml`), and nothing is published or released
unless every check passes:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "edgeLabelBackground": "#e8f0fe"}}}%%
flowchart LR
  B["build<br/>audit, format, lint,<br/>types, unit tests, site"] --> BR["browser<br/>tests/run.sh"]
  B --> E["e2e<br/>Playwright in Chrome"]
  BR --> D["deploy<br/>GitHub Pages"]
  E --> D
  D --> L{"verify-live"}
  L -- "passes" --> RE["release<br/>semantic-release"]
  L -- "fails" --> RB["rollback<br/>the last good build"]
```

### How it is built

| File | What it does |
| --- | --- |
| `index.html`, `src/styles/app.css` | the page (with its loading screen) and the stylesheet; light and dark from tokens at the top |
| `src/styles/bold.css` | the bold look on top of app.css: each page on one sheet, tinted cards, heavier headings (Home's greeting stays light), motion on arrival, and the side menu's sky-blue gradient, with Back and Forward beside the logo and a search bar under it |
| `src/main.ts`, `src/app-modules.ts` | the entry: the stylesheet, then every part of the app in the order it runs, then the router |
| `src/core/rng.ts` | seeded random numbers: a question is a pure function of (skill id, seed) |
| `src/core/math.ts` | `M.*` helpers that turn numbers into HTML: fractions, powers, roots, polynomials |
| `src/core/content.ts`, `src/core/types.ts` | the registry (`ACADEMY.course`, `ACADEMY.skill`), question building and validation, answer checking; the types of courses, skills and questions |
| `src/core/globals.ts` | puts the typed core on `window` for the parts of the app that still read it there |
| `src/core/store.ts` | one localStorage key, `procademy.v1`; export and import |
| `src/core/engine.ts` | practice sessions and every mastery and points rule |
| `src/views/views.js` | every screen, including the exercise player |
| `src/shell/shell.ts` | the page frame: starts the menus, the header, the sidebar and the router (`#/course/math-7`, `#/cpm/int2/3.1.1`), then the parts beside it in `src/shell/` |
| `src/views/cpm-views.js` | the CPM book, chapter and lesson pages |
| `src/tutor/tutor.ts`, `src/tutor/tutor-ui.ts`, `src/tutor/tutor-page.ts`, `src/tutor/tutor-touch.ts` | the AI tutor's engine, its resizable panel, its own page, and its touch gestures (the chats drawer that follows a finger, press and hold for a chat's menu, the keyboard put away) |
| `relay/` | Procademy's own tutor service: a Cloudflare Worker that asks Workers AI, the tutor's first cloud service (its own README says how to publish it) |
| `src/core/draw.ts`, `src/tutor/pictures.ts`, `src/tutor/files.ts` | the tutor's exact drawings, pictures from the picture AI, and attached files |
| `src/practice/coach.ts`, `src/practice/worksheet.ts`, `src/tools/calc.ts` | the mistake coach and reading aloud, printable worksheets, the graphing calculator |
| `src/practice/steps.ts`, `src/practice/sprint.ts`, `src/practice/prep.ts` | the step checker, speed sprints, CPM chapter test prep |
| `src/practice/badges.ts`, `src/practice/challenge.ts`, `src/practice/report.ts` | goals and badges, challenge a friend, the progress report |
| `src/account/account.ts`, `src/account/firebase-config.ts`, `firestore.rules` | profiles, online accounts and sync (see SETUP-ACCOUNTS.md) |
| `src/account/move.ts` | moving progress to another computer with a link (no account, no file) |
| `src/account/learners.ts` | several learners on one computer |
| `src/practice/words.ts`, `src/practice/vocab.ts` | math words: the glossary, tap-to-define in lessons, flashcards |
| `src/practice/setup.ts` | word problems → equations |
| `src/tools/tiles.ts`, `src/tools/chance.ts` | algebra tiles (equation and comparison mats), the probability simulator |
| `src/shell/boot.js` | sets the theme before the first paint and shows the loading screen (a file, so no inline script is needed) |
| `public/sw.js` | offline support when served over http(s); the build fills in its list of files |
| `vite.config.mts`, `tools/check-dist.mts` | the website build, and the check that runs after it |
| `tools/build-offline.mts` → `public/procademy-offline.html` | the one-file offline build (edit the sources, not the file) |

The name you give in Settings is used in the greeting and stays on the device. No name is written into
any page.

### Developing

The site is moving to a framework one stage at a time, with no change a learner can see:

1. Vite, TypeScript and the `src/` + `public/` layout (done).
2. ES modules and a typed core (done).
3. A safety net before any screen is rewritten (done): Vitest, page snapshots and Playwright
   journeys (see Tests).
4. The React shell is in place and migration is underway, one screen at a time. Once a screen passes its
   snapshot and browser journey checks, remove its old renderer and regenerate the
   [route inventory](docs/FEATURES.md).
5. Later, Capacitor for a phone app.

The [React refactor review and migration checklist](docs/react-refactor-review.md) lists the remaining screens by
feature and the shared work left in the app shell.

```
index.html          the page: boot.js in <head>, then the one module entry, src/main.ts
public/             served at the site root as it is: sw.js, manifest, icons, privacy.html, the offline file
src/
  main.ts           the entry: app.css and bold.css, the account settings, app-modules.ts, then the frame and router (shell/shell.ts)
  app-modules.ts    every part of the app, in load order
  core/             questions and rules: rng, math, content (the registry) and types in TypeScript;
                    store, engine, prereq, draw
  shell/            routing and the page frame: app, boot, icons, search, help, languages, install, what's new
  views/            the screens: views (courses, practice, progress, settings…), cpm-views
  account/          profiles, accounts and sync, learners on one computer, family, move links
  tutor/            the AI tutor: engine, panel, page, worker, pictures, attached files
  practice/         ways to practice: unlimited, topics, coach, worksheets, steps, sprints, prep, badges…
  tools/            the Tools page: calculator, tiles, probability, geometry, puzzles, piano, lab…
  courses/          one file per course (k.js … int3.js)
  cpm/              one file per CPM book
  styles/           app.css (and its fonts), bold.css (the bold look on top), tailwind.css for the new screens
relay/              Procademy's own tutor service, a Cloudflare Worker (its own package and README)
tests/, tools/      checks and build helpers
```

```
bun install          # Vite, TypeScript, Tailwind (Node 26, see .node-version)
bun run dev          # the site with live reload at http://localhost:43127, and in a phone-sized frame at
                     # http://localhost:43128 and an iPad-sized one at http://localhost:43129 (tools/device-views.mts);
                     # both are worked as a touch screen (tools/device-touch.mts)
bun run build        # dist/, the published site; then tools/check-dist.mts
bun run build:offline   # public/procademy-offline.html, the one-file build
bun run preview      # serve dist/ as GitHub Pages will
bun run typecheck    # TypeScript (vite.config.mts and src/)
bun run lint         # Biome lint; bun run lint:fix applies its safe fixes, then formats
bun run format       # Prettier (the "prettier" block in package.json); CI fails on unformatted code
bun run test         # Vitest: every skill and CPM book, and every component (see Tests)
bun run check        # Vitest and the no-emoji rule: the checks that need no browser
bun run test:parity  # the page snapshot
bun run test:e2e     # Playwright journeys in Chrome (computer and Android phone)
bun run test:sweep   # Playwright: every page at phone width
bun run test:all     # everything, as CI runs it (tests/run.sh)
bun run verify       # before a push: install, format, lint, types, then everything, with a summary table
bun run verify:quick # before a commit: install, format, lint, types, the Vitest tests and both builds
bun run inventory    # rewrite docs/FEATURES.md
```

- **Git hooks.** `bun run setup-hooks` copies the hooks in `git-hooks/` into `.git/hooks` (opt-in; run it again
  when they change, and only from a tree you trust): `commit-msg` asks for a Conventional Commit
  with a scope (`fix(shell): …`), `pre-commit` runs Prettier and Biome lint on the staged files, the typecheck and, when a course or
  book changes, the content rules, and `pre-push` runs `bun run verify`. `git commit --no-verify` and
  `git push --no-verify` skip them.

- **Checking before a commit and a push.** `bun run verify:quick` (about a minute and a half) is the check before
  each commit; `bun run verify` (about five minutes) adds the browser checks, once, before a push. Both skip what
  can't have changed: when only files that never reach the site changed since the last full pass (Markdown,
  `.claude/`, `.github/`, the release tooling's packages), they run just the install, formatting and lint, and a second run on
  the same files stops at once (`VERIFY_ALL=1` checks everything anyway). On this computer the journeys run on a
  computer screen only; CI runs them on the Android phone too (`E2E_PHONE=1` adds it here).

- **The loading screen.** Until the app has drawn its first page, `index.html` shows only the app icon in the
  middle of the page, styled by a few rules of its own (the stylesheet comes with the app code). `boot.js` marks
  `<html>` as `booting`; the router clears it.
- **Modules.** `src/main.ts` loads the app; `src/app-modules.ts` lists every part in the order it must run
  (each still reads the parts before it from `window` until it moves to imports). The core (`rng`, `math`,
  `content`, `types`) is TypeScript; `core/globals.ts` puts it on `window` for the rest. Course and CPM files
  import it. The tools on the Tools page load when first opened (`LAZY` in `src/shell/page-flow.ts`), each as its own
  file in the build.
- **The build.** `vite build` bundles the app into `dist/assets/`, copies `public/` to the root of `dist/` and
  `boot.js` as it is, and writes the list of built files into `dist/sw.js` (under a version named by them) so
  the site keeps working offline. `tools/check-dist.mts` fails the build if `index.html` has an inline script or
  more than its one module entry, a copy differs from its source, a chunk is missing, or `sw.js` misses a file.
- **The offline file.** `tools/build-offline.mts` runs `vite build --mode offline` (one bundle, every asset
  inlined) and puts it inside one page, each inline script allowed by its SHA-256 hash.
- **Tests.** The pages are modules, so the browser checks run over http: `tests/run.sh` starts a dev server for
  the page loads and the page snapshot, and Playwright serves the built site for the sweep and the journeys. The app
  tests load `tests/setup/app-entry.ts` (the app with every tool, and the store in memory) in jsdom. The content and CPM checks run in Node 26, which reads the TypeScript
  core directly.
- **Releases.** Commit messages are Conventional Commits (`fix(shell): …`, `feat(tools): …`). After a push to
  `main` passes every CI job and is published, the `release` job in `.github/workflows/ci.yml` runs semantic-release (`tools/release/release.mts`: its release engine, `@semantic-release/core`, with the plugins in `.releaserc.json`, kept apart from the site's dependencies in `tools/release/`): `fix` makes a
  patch, `feat` a minor, a `BREAKING CHANGE` a major (docs, tests and refactors make none). It writes
  [CHANGELOG.md](CHANGELOG.md), sets the version in package.json, tags `vX.Y.Z` and publishes a GitHub release.
  The first release is 1.0.0.
- **CI and publishing** (`.github/workflows/ci.yml`): one pipeline. `build` installs once (Bun's cache), runs
  `bun audit` (every lockfile's findings go in a table on the run's summary page: `node tools/audit-table.mts`
  prints the same table locally), Prettier (format), Biome (lint), the typecheck, Vitest and the no-emoji rule,
  builds the site and hands `dist/` on; `browser`
  (`tests/run.sh`) and `e2e` (Playwright, its browsers cached, against that same `dist/`) run in parallel; then,
  on `main` and only when all of them passed, `deploy` publishes that `dist/` to GitHub Pages and `verify-live`
  checks the real site (`tests/live`: it serves this build, starts, renders its main pages, has its icons and
  manifest). If that check fails, `rollback` publishes the build of the last run that passed it (builds are kept
  30 days) and no release is made; otherwise `release` cuts the release. `LIVE_URL=… bun run test:live` runs the
  same check by hand. Pull requests also get a dependency review that fails on a new vulnerable package. Pages needs
  Settings → Pages → Source set to *GitHub Actions*. `index.html` no longer opens straight from disk (module
  scripts need http): use `bun run dev`, or the offline file.
- **Security and quality.** `.github/workflows/codeql.yml` runs CodeQL's security-and-quality queries over the
  JavaScript/TypeScript and the workflows (results under Security → Code scanning); `.github/dependabot.yml`
  opens weekly updates for the site's packages, the release tooling and the pinned Actions, and security
  updates as soon as an advisory lands.
- **The tutor relay** (`relay/`, see [its README](relay/README.md)): a Cloudflare Worker with its own
  `package.json` (Wrangler), deployed by hand with `cd relay && bun install && bun run deploy`, never by CI. Its
  address is `RELAY_URL` in `src/tutor/tutor.ts`; its tests are `tests/unit/tutor-relay.test.ts` (with a stand-in
  for Workers AI) and `tests/app/tutor/cloud-tutor-own-service.test.ts` (the tutor's side).
- **Tailwind** (`src/styles/tailwind.css`) is set up for the new screens and not loaded by any page yet.
  Utilities carry a `tw:` prefix (`tw:flex`, `tw:bg-surface`) so they never meet `app.css`'s own `.grid`,
  `.card`, `.row`…; there is no Tailwind reset; colors, radii, shadows and fonts are `app.css`'s tokens, so
  dark mode and text sizes apply; new folders under `src/` are scanned for class names, the classic ones are not.

### Tests

```
bun run test          # Vitest: every skill (make, challenge, verify over 300 seeds), every CPM book and component
bun run test:components  # Vitest + Testing Library: each shared component on its own, about 2 s
bun run test:app      # Vitest + Testing Library: the app's screens and rules, area by area
bun run test:parity   # Vitest + headless Chrome: the page snapshot (below)
bun run test:e2e      # Playwright: a learner's journeys in Chrome, computer and Android phone
bun run test:sweep    # Playwright: every page at phone width
bun run test:live-tutor  # Playwright, by hand: the tutor and files against the real free services
bun run test:all      # everything (tests/run.sh), as CI runs it
```

`tests/run.sh` starts a dev server and runs, in headless Chrome and Node: the page loads without console errors on
several routes; `index.html`'s security policy (no inline scripts, no `unsafe-inline` or `unsafe-eval`);
the Vitest tests (content, components and the app); the sweep (`tests/e2e/sweep`, Playwright) visits every page in
`tests/lib/routes.ts` (2,181 of them) at phone width in the built site, in parts side by side, for script errors, leaked
text and anything wider than the screen; the content rules
(`tests/lib/checks.mts`, through Vitest); the one-file build and the website build; `tests/offline.mts` (the one-file
build from disk with the network cut off, and the website after its server stops); the page snapshot; and the
journeys on a computer (`E2E_PHONE=1` adds the Android phone, as CI's e2e job runs them).
`SEEDS=1500 bun run test` checks more seeds. `bun run test:live-tutor` (or `./tests/run.sh --live-tutor`, after
everything else) runs the live checks in `tests/live/*.live.ts`, by hand only, never in CI: in the built site with its
security policy on, the real free cloud tutor explains, hints and keeps up with questions in a row, unlimited mode
answers on this device (its model is about 350 MB), a photo's words and a PDF's text are read, the picture AI makes a
picture, and the tutor draws a graph asked for in words.

**Component tests** (`src/ui/*.test.tsx`, Vitest with Testing Library in jsdom) check each shared component on its
own, beside it: what a person can find by role and name, what a click, typing or the keyboard does, focus, and the
states it reports (pressed, checked, expanded). They take about 2 seconds.

**App tests** (`tests/app/<area>/`, Vitest with Testing Library in jsdom) start the whole app fresh for each file and
drive its screens and rules the same way, about 1,700 tests in 134 files: the mastery rules, the practice player as a
learner uses it, settings, search, the tutor with a stand-in network, drawings, attached files including ones built
to attack the page, accounts with a stand-in sign-in service, every tool and puzzle. Files run side by side (about a
minute). What jsdom leaves out of a browser is filled in once for all of them (`tests/setup/browser-gaps.ts`). What
needs a real browser's layout or drawing (sizes, positions, what a canvas draws, resizing, dragging) is in the
Playwright scenarios instead.

**End-to-end journeys** (`tests/e2e/`, Playwright) run against the built site (`vite build` + `vite preview`) in Chrome
only, in two setups: desktop Chrome and Android Chrome (Pixel 7). Only Chromium is installed
(`bunx playwright install chromium`), on a computer and in CI. Each feature has its own small file in
`tests/e2e/scenarios/<area>/`, sharing a `PageHelper`, a `PracticeHelper` and a `TutorHelper` (`tests/e2e/helpers/`) and the fixtures
in `tests/e2e/utils/`; every test has a browser of its own, so all of them run in parallel (about 40 seconds). They act as a
learner does, finding things by their role, label and words on screen (so they survive a screen being rebuilt):
the welcome for a new learner, a practice set to Proficient (kept after a reload), retries, nudges and hints, a unit
test, Sam's Home, Progress and Review (the fixture learner), search, course filters, saving a course, the class
lesson, dark mode after a reload, both calculators, the fixture's challenge, move and shared-chat links, the site
working offline once opened, the phone tab bar and the computer header, and the keyboard skip link. Every
journey runs on a stopped clock with the network beyond this computer cut off. A failure keeps a trace, a
screenshot and the page's accessibility tree in `.playwright/` (`bunx playwright show-report .playwright/report`).

**Parity checks** (`tests/parity/`), the safety net for moving screens to React. They open the real `index.html` in
a Chrome made repeatable: a stopped clock, seeded randomness, UTC, reduced motion, no network beyond the local
server, and a made-up learner's saved progress (`tests/fixtures/learner.json`: three weeks of practice, levels from
Attempted to Mastered, missed questions, saved courses, a class lesson, and the links this version makes).

- `pages.test.ts` records every page's title, headings, every control a person can reach (with where each link
  goes) and a fingerprint of its text, plus the shared frame, in a committed Vitest snapshot. Any difference fails;
  review it, and accept it on purpose with `bun run test:parity -u`.
- `docs/FEATURES.md` (`bun run inventory`) lists every route, how many of its pages are checked, and the checks
  only a person can do.

## History

Before this, the repository was a hub of sixteen separate practice apps. That version is kept at the
git tag `hub-v1`.
