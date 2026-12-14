/* The content rules, in one place: Vitest runs them (tests/unit/*.test.ts) and so do the command-line checks
   authors use while writing a file (node tests/content.mts src/courses/<file>.ts, node tests/cpm.mts src/cpm/<book>.ts).
   Each returns the problems it found as sentences; an empty list means it passes. */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { ACADEMY } from '../../src/core/content.ts';
import type { CpmBook, Params, Question } from '../../src/core/types.ts';

type Academy = typeof ACADEMY;
type Verifiable = Question & { params: Params };
type Official = Record<string, { homework: string; chapters: Record<string, string[]> }>;

// course and book files register themselves as they load, so they are loaded synchronously, in order
const require = createRequire(import.meta.url);

const ROOT = path.join(import.meta.dirname, '..', '..');

/** the files the app loads from one folder (courses or cpm), in order, from src/app-modules.ts */
function listed(dir: string): string[] {
  const mods = fs.readFileSync(path.join(ROOT, 'src', 'app-modules.ts'), 'utf8');
  return [...mods.matchAll(new RegExp(`'\\./(${dir}/[\\w-]+\\.[jt]s)'`, 'g'))].map((m) => 'src/' + m[1]);
}

/** the registry with the typed core on the global object, as the course files expect */
function core(): Academy {
  Object.assign(globalThis, { window: globalThis });
  require(path.join(ROOT, 'src', 'core', 'globals.ts'));
  return globalThis.ACADEMY;
}

/** load course or book files; returns [file, error] for each one that threw */
function load(files: string[]): [string, Error][] {
  const broken: [string, Error][] = [];
  for (const f of files) {
    try {
      require(path.resolve(ROOT, f));
    } catch (e) {
      broken.push([f, e as Error]);
    }
  }
  return broken;
}

function registryProblems(A: Academy): string[] {
  const out: string[] = [];
  const { unplaced, missing } = A.orphans();
  unplaced.forEach((id) => out.push(`skill ${id} is registered but not in any unit`));
  missing.forEach((id) => out.push(`a unit lists ${id} but no such skill is registered`));
  for (const c of A.courses) {
    if (!c.blurb) out.push(`course ${c.id} has no blurb`);
    if (!c.icon) out.push(`course ${c.id} has no icon`);
    if (c.hue == null) out.push(`course ${c.id} has no hue`);
    c.units.forEach((u) => {
      if (u.skills.length < 2) out.push(`unit ${c.id}/${u.id} has fewer than two skills`);
    });
  }
  return out;
}

// an HTML tag such as <i> or <b> inside <svg> ends the drawing early in a browser ("foreign content breakout")
const BREAKS_SVG =
  /<(b|big|blockquote|body|br|center|code|dd|div|dl|dt|em|embed|h[1-6]|head|hr|i|img|li|listing|menu|meta|nobr|ol|p|pre|ruby|s|small|span|strong|strike|sub|sup|table|tt|u|ul|var)[\s>/]/i;

/** one skill's make() (or its challenge() when hard) over `seeds` seeds; returns { problems, checks } */
function skillProblems(A: Academy, id: string, hard: boolean, seeds: number) {
  const def = A.skills[id]!,
    out: string[] = [];
  const tag = hard ? `${id} (challenge)` : id;
  if (!hard && (!def.learn || A.stripTags(def.learn).replace(/\s+/g, ' ').trim().length < 120))
    out.push(`${id}: learn article missing or too short`);
  const prompts = new Set<string>(),
    answers = new Set<string>();
  let longest = 0,
    choiceQs = 0,
    checks = 0;
  for (let k = 0; k < seeds; k++) {
    const seed = hard ? A.challengeSeed('s' + k) : 's' + k;
    let q: Question;
    try {
      q = A.question(id, seed);
    } catch (e) {
      out.push(`${tag} seed ${seed}: ${(e as Error).message}`);
      break;
    }
    let q2: Question | null;
    try {
      q2 = A.question(id, seed);
    } catch {
      q2 = null;
    }
    if (!q2 || JSON.stringify(q) !== JSON.stringify(q2)) {
      out.push(`${tag} seed ${seed}: not deterministic`);
      break;
    }
    prompts.add(
      A.normText(A.stripTags(q.prompt)) + '|' + (q.type === 'choice' ? q.choices!.slice().sort().join('|') : ''),
    );
    answers.add(String(q.answer));
    if (q.type === 'number') {
      const answer = q.answer as number;
      if (!A.check(q, String(answer)).correct)
        out.push(`${tag} seed ${seed}: the numeric answer ${answer} does not check as correct`);
      if (q.answerText != null && !A.check(q, String(q.answerText)).correct)
        out.push(`${tag} seed ${seed}: answerText "${q.answerText}" does not check as the answer ${answer}`);
      if (q.tolerance != null && q.tolerance > Math.max(0.051, Math.abs(answer) * 0.011))
        out.push(`${tag} seed ${seed}: tolerance ${q.tolerance} is too loose for ${answer}`);
      if (Math.abs(answer) > 1e9) out.push(`${tag} seed ${seed}: answer ${answer} is absurdly large`);
    } else if (!A.check(q, q.answer).correct) out.push(`${tag} seed ${seed}: the answer does not check as correct`);
    if (q.type === 'choice') {
      const choices = q.choices!,
        at = q.answerIndex!;
      choiceQs++;
      if (choices[at] !== q.answer) out.push(`${tag} seed ${seed}: answerIndex points at the wrong choice`);
      const lens = choices.map((c) => A.stripTags(c).replace(/\s+/g, ' ').trim().length);
      const mine = lens[at]!,
        others = lens.filter((_, i) => i !== at);
      if (others.every((l) => mine >= l * 1.5 + 4)) longest++;
      if (choices.length > 6) out.push(`${tag} seed ${seed}: ${choices.length} choices is too many`);
    }
    if (q.type === 'text' && A.normText(q.answer).length > 60)
      out.push(`${tag} seed ${seed}: text answer is too long to type (${q.answer})`);
    if (q.hints.length > 8) out.push(`${tag} seed ${seed}: ${q.hints.length} hints is too many`);
    if (/undefined|NaN|\[object/.test(q.prompt + q.hints.join('') + (q.choices || []).join('')))
      out.push(`${tag} seed ${seed}: "undefined"/"NaN" leaked into the text`);
    for (const html of [q.prompt].concat(q.hints, q.choices || [])) {
      for (const svg of String(html).match(/<svg[\s\S]*?<\/svg>/g) || []) {
        const bad = svg.match(BREAKS_SVG);
        if (bad)
          out.push(
            `${tag} seed ${seed}: <${bad[1]}> inside an <svg> breaks the drawing; use SVG attributes (font-style="italic", font-weight="700") instead`,
          );
      }
    }
    if (def.verify) {
      let v: boolean | string;
      try {
        v = def.verify(q as Verifiable);
      } catch (e) {
        v = 'threw: ' + (e as Error).message;
      }
      if (v !== true)
        out.push(
          `${tag} seed ${seed}: verify() says ${JSON.stringify(v)} for answer ${JSON.stringify(q.answer)} — ${A.stripTags(q.prompt).replace(/\s+/g, ' ').trim().slice(0, 120)}`,
        );
    }
    checks++;
  }
  if (checks === seeds) {
    if (prompts.size < Math.min(8, Math.floor(seeds / 4)))
      out.push(`${tag}: only ${prompts.size} distinct questions in ${seeds} seeds`);
    if (answers.size < 2) out.push(`${tag}: every question has the same answer (${[...answers][0]})`);
    if (choiceQs && longest / choiceQs > 0.5)
      out.push(`${tag}: the right choice is the longest by far in ${longest} of ${choiceQs} questions — a giveaway`);
  }
  return { problems: out, checks };
}

/** a skill's verify() handed wrong answers: every wrong choice, or for a number the answer ±1 beyond its tolerance
    and +7.5, or for text 'zzz'. A verify() that says true to any of them can't catch a mistake in make(), however
    often the skill check above passes. Returns { problems, tried } (no verify(): nothing to try). */
function verifyStrength(A: Academy, id: string, hard: boolean, seeds: number) {
  const def = A.skills[id],
    out: string[] = [],
    tag = id + (hard ? ' (challenge)' : '');
  let tried = 0;
  if (!def || !def.verify) return { problems: out, tried };
  for (let i = 0; i < seeds; i++) {
    const seed = hard ? A.challengeSeed('wrong-' + i) : 'wrong-' + i,
      q = A.question(id, seed),
      tol = q.tolerance != null ? q.tolerance : 1e-9;
    const answer = q.answer as number;
    const wrongs =
      q.type === 'choice'
        ? q.choices!.filter((c) => c !== q.answer)
        : q.type === 'number'
          ? [answer + 1 + 10 * tol, answer - 1 - 10 * tol, answer + 7.5]
          : ['zzz'];
    for (const w of wrongs) {
      const bad = Object.assign(
        {},
        q,
        { answer: w },
        q.type === 'choice' ? { answerIndex: q.choices!.indexOf(w as string) } : {},
      );
      let v: boolean | string;
      try {
        v = def.verify(bad as Verifiable);
      } catch {
        v = 'threw';
      }
      tried++;
      if (v === true && out.length < 3)
        out.push(
          `${tag} seed ${seed}: verify() accepts the wrong answer ${JSON.stringify(w)} (right: ${JSON.stringify(q.answer)})`,
        );
    }
  }
  return { problems: out, tried };
}

/** a CPM book against CPM's own lesson list (tests/fixtures/cpm-lessons.json); returns { problems, lessons, titled, linked } */
function bookProblems(A: Academy, book: CpmBook) {
  const official: Official = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'cpm-lessons.json'), 'utf8'),
  );
  const out: string[] = [];
  const want = official[book.id];
  if (!want)
    return {
      problems: [`${book.id}: not one of ${Object.keys(official).join(', ')}`],
      lessons: 0,
      titled: 0,
      linked: 0,
    };
  ['title', 'short', 'band', 'homework', 'icon'].forEach((k) => {
    if (!book[k]) out.push(`${book.id}: missing ${k}`);
  });
  if (book.hue == null) out.push(`${book.id}: missing hue`);
  if (book.homework !== want.homework) out.push(`${book.id}: homework should be ${want.homework}`);
  const gotChapters = book.chapters.map((c) => String(c.n));
  if (gotChapters.join() !== Object.keys(want.chapters).join())
    out.push(`${book.id}: chapters ${gotChapters.join(',')} should be ${Object.keys(want.chapters).join(',')}`);
  let lessons = 0,
    linked = 0,
    titled = 0;
  for (const ch of book.chapters) {
    if (!ch.title || typeof ch.title !== 'string') out.push(`${book.id} ch ${ch.n}: missing chapter title`);
    const ids = ch.lessons.map((l) => l.id),
      wantIds = want.chapters[String(ch.n)] || [];
    if (ids.join() !== wantIds.join())
      out.push(`${book.id} ch ${ch.n}: lessons [${ids.join(' ')}] should be [${wantIds.join(' ')}]`);
    for (const l of ch.lessons) {
      lessons++;
      if (l.title) titled++;
      if (l.title != null && (typeof l.title !== 'string' || !l.title.trim()))
        out.push(`${book.id} ${l.id}: title must be a string or null`);
      if (!l.topic || typeof l.topic !== 'string' || l.topic.length < 12)
        out.push(`${book.id} ${l.id}: topic missing or too short`);
      if (l.topic && l.topic.length > 160) out.push(`${book.id} ${l.id}: topic over 160 characters`);
      if (l.skills.length > 4) out.push(`${book.id} ${l.id}: more than 4 skills`);
      l.skills.forEach((id) => {
        if (!A.skills[id]) out.push(`${book.id} ${l.id}: no such skill ${id}`);
      });
      if (new Set(l.skills).size !== l.skills.length) out.push(`${book.id} ${l.id}: a skill is listed twice`);
      if (l.skills.length) linked++;
    }
  }
  return { problems: out, lessons, titled, linked };
}

export { bookProblems, core, listed, load, registryProblems, ROOT, skillProblems, verifyStrength };
export default { ROOT, listed, core, load, registryProblems, skillProblems, verifyStrength, bookProblems };
