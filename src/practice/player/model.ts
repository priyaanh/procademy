/*
 * The practice player's state and what it does (views.js exercise(), moved here as it was): a set's questions one at
 * a time, checking, hints, the worked example, the scratch pad, writing by hand, flags, the options, pausing, the
 * timers and the keys, then the summary. view.tsx draws it; mount.tsx puts it in the page.
 *
 * render() draws the whole player afresh, as the old innerHTML did (the language switch translates the words of new
 * nodes, and the step checker, the drag-in-order list and the grid are wired to the elements they get), and
 * afterRender() then does what the old render() did after its innerHTML. update() redraws in place for the small
 * changes the old page made to the elements themselves: a choice picked, typing, the Options panel.
 */
import type { EndlessSession, Finished, Hands, Item, PackedSession, Session } from '../../core/engine.ts';
import type { FlaggedQuestion } from '../../core/store.ts';
import type { Question } from '../../core/types.ts';
import type { LegacyExerciseOpts, LegacyInkPad, LegacyScratchPad } from '../../legacy-globals.d.ts';

export type Phase = 'fresh' | 'done';
/** what the player shows: Pick up where you left off?, a question, the summary, or nothing (the page drew its own
    result) */
export type Mode = 'resume' | 'question' | 'summary' | 'gone';
export type OrderSpec = Extract<Hands, { kind: 'order' }>;
export type GridSpec = Extract<Hands, { kind: 'grid' }>;
export type LineSpec = Extract<Hands, { kind: 'line' }>;
type Point = [number, number];
/** what puts the player in the page (mount.tsx) */
export interface PlayerHooks {
  /** draw the player: afresh (render), or in place (update) */
  paint(fresh: boolean): void;
  /** a frame is drawn (before the rest of afterRender) */
  drawn(): void;
  /** the player's element left the page: let it go */
  gone(): void;
}
/** the element a set is drawn in: the set on screen and its keys are kept on it, as the old player kept them */
export type PlayerRoot = HTMLElement & { __session?: Session; __onKey?: (ev: KeyboardEvent) => void };

const H = () => VIEWS._h;
const P = () => VIEWS._h.player;
const plain = (html: unknown) => VIEWS._h.plain(html);
const esc = (s: unknown) => M.esc(s);
const toast = (msg: string) => VIEWS.toast(msg);
const tutorCtx = (c: Record<string, unknown> | null) => {
  if (window.TUTORUI) TUTORUI.setContext(c);
};

export const LENS = [5, 7, 10];
export const FLAG_WHY: [string, string][] = [
  ['confusing', 'It’s confusing'],
  ['answer', 'The answer looks wrong'],
  ['broken', 'Something doesn’t show right'],
];
const PRAISE = ['Well done.', 'Nicely done.', 'Good work.', 'That’s it.'];
const KEY_WORDS =
  /\b(each|per|every|in all|altogether|total|left|remain(?:s|ing)?|more than|fewer than|less than|times as|twice|half|shared? equally|split|percent|average|difference|how many|how much)\b/gi;

/** "fraction", "decimal", "percent" or "whole": how a number was written */
const formOf = (t: string) =>
  /%/.test(t) ? 'percent' : /\//.test(t) ? 'fraction' : /\d\.\d|^\.\d/.test(t) ? 'decimal' : 'whole';
/** a word problem: enough words around at least two numbers */
const wordy = (q: Question) => {
  const t = plain(q.prompt);
  return (t.match(/[a-z]{2,}/gi) || []).length >= 12 && (t.match(/\d+(?:[.,/]\d+)?/g) || []).length >= 2;
};
/** a sign slip: the learner's answer with its sign marked */
const signShow = (t: string) => {
  const v = String(t || '').trim(),
    neg = /^[−-]/.test(v);
  return `<span class="sign-show" aria-hidden="true"><mark>${neg ? '−' : '+'}</mark>${esc(v.replace(/^[−+-]\s*/, ''))}</span>`;
};
const stepsHtml = (q: Question) => q.hints.map((hh) => `<div class="hint" style="margin-top:8px">${hh}</div>`).join('');

export class PlayerModel {
  readonly endless: boolean;
  readonly t0 = Date.now();
  /** a countdown: a timed quiz or a warm-up (longer, or none, as the learner chose in Settings) */
  readonly limitMs: number;
  /** relaxed review: no timer, the rule shown from the start, big hints */
  readonly relaxed: boolean;
  readonly fine = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
  readonly pauseKey = location.hash;
  readonly canPause: boolean;
  mode: Mode = 'question';
  /** a paused copy of this set, on Pick up where you left off? */
  held: PackedSession | null = null;

  hintsShown = 0;
  selected: number | null = null;
  phase: Phase = 'fresh';
  lastFeedback = '';
  nudged = false;
  /** the learner's own steps for this question (STEPS) */
  workLines: string[] | null = null;
  workOpen = false;
  /** read each question aloud once, when the learner asks for that */
  lastSpoken: Item | null = null;
  /** the scratch pad for this question, and whether it is shown */
  scratch: LegacyScratchPad | null = null;
  scratchOpen = false;
  /** "I don't know" waiting to be sure, before anything was tried */
  asking = false;
  flagOpen = false;
  optsOpen = false;
  /** an answer by hand (an order, a point, a place on a line), and which way was used last */
  handsVal: string[] | Point | number | null = null;
  handsTouched = false;
  lastPick: 'list' | 'hands' | null = null;
  /** a choice picked (from the list or by hand) since the question was last drawn */
  picked = false;
  /** the answer box as it was before each key, for Undo */
  undo: { v: string; a: number | null; e: number | null }[] = [];
  /** going on by itself after a right answer (an option) */
  autoNext: ReturnType<typeof setTimeout> | undefined;
  autoStop: (() => void) | null = null;
  /** the handwriting box (it stays open from question to question) */
  ink: LegacyInkPad | null = null;
  /** questions flagged during this set */
  readonly flaggedHere: Item[] = [];
  /** the hint steps that just appeared (each one animates in, in turn) */
  animFrom = -1;
  animNudge = false;
  /** hint steps shown in simpler words, and with their lesson paragraph */
  readonly plainer = new Set<number>();
  readonly fromLesson = new Set<number>();
  /** a picture in the hints; the kind of slip in the last wrong answer */
  picture: boolean;
  lastSlip: string | null = null;
  /** a worked example beside the question */
  sideOpen: boolean;
  sideN = 0;
  lastInput: string | null = null;
  /** what is in the answer box, as typed */
  draft: string | null = null;
  lastSaid = '';
  /** the question, drawn once for each render (its Spanish switch, ESQ, finds it by an id made as it is drawn) */
  questionHtml = '';
  /** the drag-in-order list or the grid, drawn once for each render (they redraw themselves as they are used) */
  handsHtml = '';
  /** the summary, as HTML */
  summaryHtml = '';
  /** each render (a new number draws the player afresh) and each update */
  renderN = 0;
  version = 0;
  private clockTimer: ReturnType<typeof setInterval> | undefined;
  private selfTick: ReturnType<typeof setInterval> | undefined;
  private summaryFinish: { f: Finished; perfect: boolean; mastered: boolean; missed: Item[] } | null = null;

  constructor(
    readonly root: PlayerRoot,
    readonly host: HTMLElement,
    readonly s: Session,
    readonly opts: LegacyExerciseOpts,
    private readonly hooks: PlayerHooks,
  ) {
    root.__session = s; // for the test suite
    this.endless = s.kind === 'endless';
    this.limitMs = STORE.timeLimit((opts.minutes || s.minutes || 0) * 60000);
    this.relaxed = !!opts.relaxed;
    if (this.relaxed) this.nudged = true;
    this.picture = P().playerPref().hintStyle === 'pictures';
    this.sideOpen = !!(s.hints && P().devicePref().side);
    this.canPause = !['endless', 'placement', 'testout', 'challenge'].includes(s.kind) && !opts.result;
    const held = this.canPause && !opts.resumed ? P().pausedAll()[this.pauseKey] : undefined;
    if (held && held.kind === s.kind && P().stillGood(held)) {
      this.mode = 'resume';
      this.held = held;
      return;
    }
    if (held && !P().stillGood(held)) P().setPaused(this.pauseKey, null);
  }

  /** start the set: its timers and keys, then the first question */
  start(): void {
    if (this.mode === 'resume') {
      this.hooks.paint(true);
      return;
    }
    const { s, root } = this;
    // the on-screen timer for a self-paced set (an option): it counts while the set is open
    this.selfTick = setInterval(() => {
      if (!this.alive() || ENGINE.isDone(s)) return clearInterval(this.selfTick);
      const el = this.$('#ex-timer');
      if (el) el.textContent = P().clockText(Date.now() - this.t0);
    }, 1000);
    if (this.limitMs || s.stopwatch) {
      this.clockTimer = setInterval(() => {
        const el = this.$('#ex-clock');
        if (!this.alive() || (this.endless ? s.stopped : s.finished)) return this.stopClock();
        if (el) {
          el.textContent = P().clockText(s.stopwatch ? Date.now() - this.t0 : this.limitMs - (Date.now() - this.t0));
          el.classList.toggle('low', !!this.limitMs && this.limitMs - (Date.now() - this.t0) < 30000);
        }
        if (this.timeUp()) {
          const r = s.results[s.i];
          if (!r?.tries || this.phase === 'done') {
            this.stopClock();
            this.summary();
          } // a question half answered gets finished first
          else if (el) el.textContent = 'Time’s up: finish this one';
        }
      }, 250);
    }
    if (this.endless) P().setEndless(s as EndlessSession);
    // the Options menu closes with a tap anywhere else (one listener for this set, gone when the set is)
    document.addEventListener('pointerdown', this.closeOpts, true);
    if (root.__onKey) root.removeEventListener('keydown', root.__onKey); // one player per element: drop the last session's keys
    root.__onKey = this.onKey;
    root.addEventListener('keydown', this.onKey);
    this.render();
  }

  /** stop everything this set runs (another set takes the element, or the page went) */
  dispose(): void {
    this.stopClock();
    clearInterval(this.selfTick);
    clearTimeout(this.autoNext);
    if (this.autoStop) this.autoStop();
    document.removeEventListener('pointerdown', this.closeOpts, true);
    if (this.root.__onKey === this.onKey) {
      this.root.removeEventListener('keydown', this.onKey);
      delete this.root.__onKey;
    }
  }

  /** this set is still the one on screen */
  alive(): boolean {
    if (!this.host.isConnected) {
      this.hooks.gone();
      return false;
    }
    return this.root.isConnected && this.root.__session === this.s;
  }

  $<T extends Element = HTMLElement>(sel: string): T | null {
    return this.host.querySelector<T>(sel);
  }

  /* ---------- what the view reads ---------- */

  get item(): Item {
    return ENGINE.current(this.s)!;
  }
  misses(): number {
    return this.s.results.filter((r) => r?.done && !ENGINE.counts(r)).length;
  }
  outOfLives(): boolean {
    return !!this.s.lives && this.misses() >= this.s.lives;
  }
  timeUp(): boolean {
    return !!this.limitMs && Date.now() - this.t0 >= this.limitMs;
  }
  selfTimer(): boolean {
    return !!P().playerPref().timer && !this.limitMs && !this.s.stopwatch && !this.relaxed;
  }
  /** the hands-on way to answer this question (put in order, click a point, a number line), if it has one */
  handsOf(q: Question): Hands | null {
    return ENGINE.hands(q);
  }
  handsOn(kind?: string): boolean {
    return kind === 'line' ? P().devicePref().line !== false : P().devicePref().hands !== false;
  }
  /** what the answer box holds (or held, before a redraw) */
  typed(): string {
    const fill = this.draft != null ? this.draft : this.lastInput;
    return typeof fill === 'string' ? fill : '';
  }
  /** a number line's marker: what the answer box says, when that is a place on the line; else where it was left */
  lineValue(sp: LineSpec): number {
    const v = ACADEMY.parseNumber(this.typed());
    if (
      Number.isFinite(v) &&
      v >= sp.min &&
      v <= sp.max &&
      Math.abs((v - sp.min) / sp.step - Math.round((v - sp.min) / sp.step)) < 1e-9
    )
      return v;
    return typeof this.handsVal === 'number' ? this.handsVal : sp.start;
  }
  /** the on-screen keypad: this device's choice, else open on touch screens */
  padOn(): boolean {
    const d = P().devicePref().pad;
    if (d != null) return !!d;
    const p = P().playerPref().pad;
    return p == null ? !this.fine : !!p;
  }
  /** the free first rung of the hint ladder: the skill's big idea, a reminder that gives nothing away */
  nudgeOf(it: Item): string {
    const b = P().bigIdea(it.skillId);
    return b ? `Remember: ${b}` : 'Read the question again and underline what it asks for. Which numbers do you need?';
  }
  flagged(it: Item) {
    return (STORE.get().profile.flagged || []).find((f) => f.skill === it.skillId && f.seed === it.seed);
  }
  /** the equation a "Solve…" question asks about, for the step checker (practice only, not tests) */
  workEq(it: Item): string | null {
    if (!this.s.hints || this.phase === 'done' || !window.STEPS) return null;
    const holder = it as Item & { eqn?: string | null };
    if (holder.eqn === undefined) holder.eqn = STEPS.fromQuestion(it.q);
    return holder.eqn;
  }
  /** Check is ready: something to check, and for a choice, picked since the question was last drawn (after a wrong
      choice, another pick first, so the same one isn't checked again) */
  canCheck(q: Question): boolean {
    return (q.type !== 'choice' || this.picked) && this.hasInput(q);
  }
  hasInput(q: Question): boolean {
    if (q.type === 'choice')
      return this.lastPick === 'hands' ? this.handsTouched && this.handsVal != null : this.selected != null;
    return this.typed().trim().length > 0;
  }
  private currentInput(q: Question): number | string | null {
    if (q.type === 'choice') {
      const sp = this.lastPick === 'hands' ? this.handsOf(q) : null;
      return sp && sp.kind !== 'line' && this.handsVal != null
        ? (sp.value as (v: unknown) => number | string)(this.handsVal)
        : this.selected;
    }
    const el = this.$<HTMLInputElement>('#ans');
    return el ? el.value : this.typed();
  }

  /* feedback in the learner's language (an option; it follows the menus' language unless chosen): fixed phrases come
     from src/shell/lang.ts (phrases with numbers in them through its patterns). A message translated here is marked
     data-raw, so the menus' own translation leaves it alone. */
  fbLang(): string {
    const p = P().playerPref().fbLang;
    return p && p !== 'auto' ? p : window.LANG ? LANG.get() : 'en';
  }
  T(t: string): string {
    const c = this.fbLang();
    return c !== 'en' && window.LANG ? LANG.tr(t, c) || t : t;
  }
  fbAttr(): string {
    return ` data-raw lang="${this.fbLang()}"`;
  }
  private note(html: string): string {
    return `<div class="feedback note"${this.fbAttr()}>${P().icon('info')}<span>${html}</span></div>`;
  }
  /** the right-or-wrong banner: a large icon, a word and a line (gentle: after a few tries, a calmer look) */
  private verdict(good: boolean, title: string, detail: string, gentle?: boolean): string {
    return `<div class="feedback ${good ? 'good' : 'bad'} verdict${gentle ? ' gentle' : ''}"${this.fbAttr()}><span class="vd-ic">${P().icon(good ? 'check' : gentle ? 'info' : 'cross', 30)}</span><span class="vd-text"><b class="vd-title">${title}</b><span class="vd-detail">${detail}</span></span></div>`;
  }
  /** partly right: which part, said kindly */
  private partText(p: { right: number; of: number; which?: boolean[] } | null | undefined): string {
    if (!p) return '';
    if (p.which)
      return p.right
        ? this.T(
            `Partly right: the ${p.which[0] ? 'x' : 'y'}-coordinate is right. Check the ${p.which[0] ? 'y' : 'x'}-coordinate.`,
          ) + ' '
        : '';
    return p.right
      ? this.T(`Partly right: ${p.right} of ${p.of} ${p.right === 1 ? 'is' : 'are'} in the right place.`) + ' '
      : '';
  }
  /** questions missed in a row just before this one (finished ones only) */
  private missRun(): number {
    let n = 0;
    for (let k = this.s.i - 1; k >= 0; k--) {
      const x = this.s.results[k];
      if (x?.done && !ENGINE.counts(x)) n += 1;
      else break;
    }
    return n;
  }
  /** kinder words after repeated mistakes: on this question, or several questions in a row */
  private notQuite(tries: number): { title: string; detail: string; gentle?: boolean } {
    if (tries >= 3)
      return {
        title: 'Let’s slow down',
        detail: 'This one’s tricky, and that’s okay. Show me how walks you through it, one step at a time.',
        gentle: true,
      };
    if (tries === 2)
      return {
        title: 'Not yet',
        detail: 'That’s okay: tricky ones often take a few tries. A hint shows just the next step.',
        gentle: true,
      };
    if (this.missRun() >= 2)
      return {
        title: 'Not quite',
        detail: 'A few in a row have been tricky, and that’s part of learning. Take a hint whenever you like.',
      };
    return { title: 'Not quite', detail: 'Fix your answer and try again, or see how it’s done.' };
  }
  /** after a right answer (an option): why does that work? Say it in your own words, then compare with the rule */
  private whyWorks(): string {
    if (!P().playerPref().why || this.relaxed || !this.s.hints) return '';
    const rule = ENGINE.ruleOf(this.item.skillId);
    if (!rule) return '';
    return `<details class="why-works" id="why-works"><summary>Why does that work?</summary><div class="ww-body"><p class="small">Say it in your own words first, then compare with the rule.</p>
        <textarea id="why-words" rows="2" maxlength="300" aria-label="Why it works, in your own words" placeholder="In my own words…"></textarea>
        <div class="btn-row"><button type="button" class="btn sm" id="why-compare">Compare with the rule</button><button type="button" class="btn sm ghost" id="why-save">Save to my notes</button></div>
        <div class="hint nudge rule-box" id="why-rule" hidden><div class="hn"><span>The rule</span></div><div class="rule-body">${rule}</div></div></div></details>`;
  }

  /* ---------- drawing ---------- */

  /** draw the question on screen afresh (or the summary, once the set is done) */
  render(): void {
    if (this.autoStop) this.autoStop();
    else clearTimeout(this.autoNext);
    if (ENGINE.isDone(this.s)) {
      this.summary();
      return;
    }
    if (this.phase === 'done' && !this.endless) ENGINE.followUps(this.s); // a unit test's second chances join at the end
    const q = this.item.q,
      sp = this.handsOf(q),
      done = this.phase === 'done';
    if (q.type === 'choice' && sp && sp.kind === 'order' && this.handsVal == null) this.handsVal = sp.items.slice();
    // writing by hand, as this device was left
    if (q.type === 'number' && !done && !this.ink && P().devicePref().ink === true)
      this.ink = P().inkPad((k) => this.typeKey(k));
    const def = ACADEMY.skills[this.item.skillId]!,
      { s } = this,
      lead =
        s.kind !== 'practice' &&
        s.kind !== 'testout' &&
        s.kind !== 'challenge' &&
        !(this.endless && (s.skills || []).length === 1);
    this.questionHtml = (lead ? `<div class="lead">${def.title}</div>` : '') + (window.ESQ ? ESQ.prompt(q) : q.prompt);
    this.handsHtml = '';
    if (
      q.type === 'choice' &&
      sp &&
      sp.kind !== 'line' &&
      this.handsOn(sp.kind) &&
      !(done && this.lastPick === 'list')
    ) {
      // shown without an answer by hand (given up, or the last hint): the right order, or the right point
      const answered = !done || this.lastPick === 'hands';
      this.handsHtml =
        sp.kind === 'order'
          ? P().orderHtml(sp, answered ? (this.handsVal as string[]) : sp.answer, done)
          : P().gridHtml(sp, answered ? (this.handsVal as Point | null) : null, done, done ? '' : this.switchHtml(sp));
    }
    this.mode = 'question';
    this.picked = false;
    this.hooks.paint(true);
  }
  /** redraw in place: a choice picked, typing, the Options panel */
  update(): void {
    this.hooks.paint(false);
  }
  /** the .ex element's classes */
  hostClass(): string {
    if (this.mode !== 'question') return 'ex';
    const side = this.sideOpen && !!this.s.hints;
    return `ex ex-playing${this.endless ? ' ex-endless' : ''}${side ? ' wide' : ''}${this.relaxed ? ' relaxed' : ''}`;
  }
  /** the answer-by-hand switch, as the grid draws it beside itself */
  switchHtml(sp: Hands): string {
    return `<button type="button" class="btn-link hands-switch" id="hands-switch">${this.handsOn(sp.kind) ? 'Choose from a list instead' : sp.kind === 'order' ? 'Drag them into order instead' : 'Click the point on a grid instead'}</button>`;
  }

  /** what the old render() did after its innerHTML, and what its bind() put on the elements themselves */
  afterRender(): void {
    this.hooks.drawn();
    if (this.mode === 'resume') {
      setTimeout(() => this.$('#resume')?.focus(), 0);
      return;
    }
    if (this.mode === 'summary') {
      this.afterSummary();
      return;
    }
    if (this.mode !== 'question') return;
    const { s } = this;
    const it = this.item,
      q = it.q,
      r = s.results[s.i],
      done = this.phase === 'done';
    const ans = this.$<HTMLInputElement>('#ans');
    if (ans) {
      // not while Settings is open: it keeps the focus
      if (!done && !this.asking && !this.flagOpen && !this.optsOpen && !this.$('#hands .grid-pick'))
        setTimeout(() => ans.focus({ preventScroll: true }), 0);
      ans.addEventListener('beforeinput', () => this.pushUndo());
      ans.addEventListener('input', () => this.onInput());
    }
    const next = this.$('#next');
    if (next) setTimeout(() => next.focus(), 0);
    this.markQuestion(q);
    this.animFrom = -1;
    this.animNudge = false;
    // the scratch pad belongs to this question: the same drawing comes back after each check
    if (this.scratchOpen) {
      const pad = (this.scratch = this.scratch || P().scratchPad());
      const slot = this.$('#scratch-slot');
      if (slot) {
        slot.replaceChildren(pad);
        requestAnimationFrame(() => pad.__size());
      }
    }
    // a question's pictures: larger on wide screens, and Zoom in opens them bigger still
    this.host.querySelectorAll<SVGSVGElement>('.question svg.figure').forEach((f) => {
      if (/inline/.test(f.getAttribute('style') || '')) return;
      const w = Number(f.getAttribute('width')) || 0;
      if (w) {
        f.style.width = `min(100%, ${Math.round(w * 1.4)}px)`;
        f.style.height = 'auto';
      }
      f.classList.add('zoomable');
      f.addEventListener('click', () => P().zoomFigure(f));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn sm ghost fig-zoom';
      b.textContent = 'Zoom in';
      b.addEventListener('click', () => P().zoomFigure(f));
      f.after(b);
    });
    if (STORE.get().profile.autoRead && window.COACH && this.phase === 'fresh' && this.lastSpoken !== it) {
      this.lastSpoken = it;
      const readQ = this.$('#read-q');
      if (COACH.readAlong && COACH.canSpeak()) {
        if (readQ) readQ.setAttribute('aria-pressed', 'true');
        COACH.readAlong(this.readItems(), () => readQ?.setAttribute('aria-pressed', 'false'));
      } else
        COACH.say(
          q.prompt +
            (q.type === 'choice' && this.$('#choices:not([hidden])')
              ? '<p>The choices are:</p>' + q.choices!.map((c, k) => `<p>${k + 1}: ${c}</p>`).join('')
              : ''),
        );
    }
    const wb = this.$('#work-box');
    if (wb)
      STEPS.box(wb, {
        first: this.workEq(it) || undefined,
        lines: this.workLines || undefined,
        onCheck: (res, lines) => {
          this.workLines = lines;
          const r0 = s.results[s.i];
          if (res.some((x) => x.status === 'solved') && !r0?.hinted) ENGINE.useHint(s);
        },
      });
    const def = ACADEMY.skills[it.skillId]!;
    tutorCtx({
      course: (ACADEMY.whereIs(it.skillId) || { course: { title: '' } }).course.title,
      skill: plain(def.title),
      question: plain(q.prompt),
      choices: q.type === 'choice' ? q.choices!.map(plain) : null,
      steps: (done ? q.hints : q.hints.slice(0, Math.min(1, q.hints.length - 1))).map(plain),
      answer: plain(ACADEMY.answerText(q)),
      answerShown: done,
      studentAnswer:
        this.lastInput && !r?.correct
          ? this.lastInput
          : q.type === 'choice' && this.lastSaid && !r?.correct && r?.tries
            ? this.lastSaid
            : '',
    });
    this.wireHands(q);
    if (this.ink) {
      const slot = this.$('#ink-slot');
      if (slot) slot.replaceChildren(this.ink);
    }
    this.setFocus(!!P().playerPref().focus);
    // going on by itself after a right answer (an option); a tap or a key first keeps the answer on screen
    if (done && r?.correct && P().playerPref().auto && !s.outOfLives && !this.relaxed) this.startAuto();
  }
  /** read aloud, a sentence at a time with each one highlighted (the question, then each choice) */
  readItems(): { el?: Element | null; before?: string }[] {
    return [{ el: this.$('.question') as Element | null }].concat(
      [...this.host.querySelectorAll('#choices:not([hidden]) button')].map((b, k) => ({
        el: b.querySelector('span:last-child'),
        before: 'Choice ' + (k + 1),
      })),
    );
  }
  readAloud(btn: HTMLElement): void {
    const on = COACH.readAlong(this.readItems(), () => btn.setAttribute('aria-pressed', 'false'));
    btn.setAttribute('aria-pressed', String(on));
  }

  /** marks on the question: the minus signs after a sign slip; the numbers and action words of a word problem once
      hints are out (and the same numbers in the hints) */
  private markQuestion(q: Question): void {
    const qel = this.$('.question');
    if (!qel) return;
    const wrap = (el: Element, re: RegExp, cls: string) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          n.parentElement?.closest('svg, mark, button, .say-btn, .frac, sup, sub, .lead')
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
      });
      const list: Text[] = [],
        hit = new RegExp(re.source, re.flags.replace('g', ''));
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (hit.test(n.nodeValue || '')) list.push(n as Text);
      list.forEach((n) => {
        const frag = document.createDocumentFragment(),
          t = n.nodeValue || '';
        let at = 0;
        t.replace(re, (m: string, ...rest: unknown[]) => {
          const i = rest[rest.length - 2] as number;
          if (i > at) frag.appendChild(document.createTextNode(t.slice(at, i)));
          const mk = document.createElement('mark');
          mk.className = cls;
          mk.textContent = m;
          frag.appendChild(mk);
          at = i + m.length;
          return m;
        });
        if (at < t.length) frag.appendChild(document.createTextNode(t.slice(at)));
        n.replaceWith(frag);
      });
    };
    if (this.lastSlip === 'sign' && this.phase !== 'done') wrap(qel, /[−-](?=\s*[\d(.])/g, 'sign-hl');
    if ((this.nudged || this.hintsShown > 0) && !q.spot && wordy(q)) {
      wrap(
        qel,
        /\$?\d[\d,]*(?:\.\d+)?%?|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|twice|double|triple)\b/gi,
        'num-hl',
      );
      wrap(qel, KEY_WORDS, 'key-hl');
      const nums = new Set(
        [...qel.querySelectorAll('mark.num-hl')].map((m) => (m.textContent || '').replace(/[$,%]/g, '')),
      );
      this.host
        .querySelectorAll('#hints .hint:not(.nudge) .hint-body')
        .forEach((h) => wrap(h, /\d[\d,]*(?:\.\d+)?/g, 'num-hl pending'));
      this.host.querySelectorAll('#hints mark.pending').forEach((m) => {
        if (nums.has((m.textContent || '').replace(/,/g, ''))) m.classList.remove('pending');
        else m.replaceWith(document.createTextNode(m.textContent || ''));
      });
    }
  }

  /** focus mode: the menus hide while a question is on screen (and come back on any other page) */
  setFocus(on: boolean): void {
    document.documentElement.classList.toggle(
      'pc-focus',
      !!on &&
        this.root.isConnected &&
        this.host.isConnected &&
        this.root.__session === this.s &&
        !ENGINE.isDone(this.s),
    );
  }
  startAuto(): void {
    if (this.autoStop) this.autoStop();
    const nx = this.$('#next');
    if (!nx) return;
    nx.classList.add('auto-go');
    const at = this.s.i,
      root = this.root;
    const onAny = (ev: Event) => {
      if (!(ev.target instanceof Element && ev.target.closest('#next'))) stop();
    };
    const stop = () => {
      clearTimeout(this.autoNext);
      nx.classList.remove('auto-go');
      root.removeEventListener('pointerdown', onAny, true);
      root.removeEventListener('keydown', onAny, true);
      this.autoStop = null;
    };
    root.addEventListener('pointerdown', onAny, true);
    root.addEventListener('keydown', onAny, true);
    this.autoStop = stop;
    this.autoNext = setTimeout(() => {
      stop();
      if (this.alive() && this.s.i === at && this.phase === 'done' && !document.hidden) this.doNext();
    }, 1800);
  }

  /* ---------- answering by hand ---------- */
  private wireHands(q: Question): void {
    const box = this.$('#hands'),
      sp = this.handsOf(q);
    if (!box || !sp || this.phase === 'done' || sp.kind === 'line') return; // the number line is the kit's NumberLine
    const changed = () => {
      this.handsTouched = true;
      this.lastPick = 'hands';
      this.picked = true;
      this.update();
    };
    if (sp.kind === 'order') this.wireOrder(box, sp, changed);
    else {
      this.wireGrid(box, sp, changed);
      box.querySelector('#hands-switch')?.addEventListener('click', () => this.switchHands());
    }
  }
  private wireOrder(box: HTMLElement, sp: OrderSpec, changed: () => void): void {
    const list = box.querySelector('.order-list')!;
    const redraw = (focusAt: number | null) => {
      box.innerHTML = P().orderHtml(sp, this.handsVal as string[], false);
      this.wireOrder(box, sp, changed);
      changed();
      if (focusAt != null) box.querySelectorAll<HTMLElement>('.order-item')[focusAt]?.focus({ preventScroll: true });
    };
    const move = (from: number, to: number) => {
      const val = this.handsVal as string[];
      if (to < 0 || to >= val.length || to === from) return false;
      const v = val.slice(),
        x = v.splice(from, 1)[0]!;
      v.splice(to, 0, x);
      this.handsVal = v;
      return true;
    };
    list.querySelectorAll<HTMLElement>('.order-item').forEach((li) => {
      li.addEventListener('keydown', (ev) => {
        const i = Number(li.dataset.i),
          d = /^Arrow(Up|Left)$/.test(ev.key) ? -1 : /^Arrow(Down|Right)$/.test(ev.key) ? 1 : 0;
        if (!d) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (move(i, i + d)) {
          redraw(i + d);
          const val = this.handsVal as string[];
          this.live(`${plain(val[i + d])}, place ${i + d + 1} of ${val.length}`);
        }
      });
      li.addEventListener('pointerdown', (ev) => {
        if (ev.button > 0) return;
        const items = [...list.children] as HTMLElement[],
          from = items.indexOf(li),
          rects = items.map((x) => x.getBoundingClientRect()),
          y0 = ev.clientY;
        const gap = rects.length > 1 ? Math.max(0, rects[1]!.top - rects[0]!.bottom) : 8,
          h = rects[from]!.height + gap;
        let to = from,
          moved = false;
        try {
          li.setPointerCapture(ev.pointerId);
        } catch {
          /* fine */
        }
        li.classList.add('dragging');
        const onMove = (e: PointerEvent) => {
          const dy = e.clientY - y0;
          if (Math.abs(dy) > 4) moved = true;
          li.style.transform = `translateY(${dy}px)`;
          const mid = rects[from]!.top + rects[from]!.height / 2 + dy;
          to = rects.filter((r, j) => j !== from && mid > r.top + r.height / 2).length;
          items.forEach((x, j) => {
            if (j === from) return;
            const sh = from < j && j <= to ? -h : to <= j && j < from ? h : 0;
            x.style.transform = sh ? `translateY(${sh}px)` : '';
          });
        };
        const onUp = () => {
          li.removeEventListener('pointermove', onMove);
          li.removeEventListener('pointerup', onUp);
          li.removeEventListener('pointercancel', onUp);
          items.forEach((x) => {
            x.style.transform = '';
          });
          li.classList.remove('dragging');
          if (moved && move(from, to)) {
            redraw(to);
            const val = this.handsVal as string[];
            this.live(`${plain(val[to])}, place ${to + 1} of ${val.length}`);
          } else li.focus({ preventScroll: true });
        };
        li.addEventListener('pointermove', onMove);
        li.addEventListener('pointerup', onUp);
        li.addEventListener('pointercancel', onUp);
      });
    });
  }
  private wireGrid(box: HTMLElement, sp: GridSpec, changed: () => void): void {
    const svg = box.querySelector<SVGSVGElement>('.grid-pick');
    if (!svg) return;
    const u = Number(svg.dataset.u),
      pad = Number(svg.dataset.pad),
      W = 320,
      lo = sp.min,
      hi = sp.max;
    const clamp = (v: number) => Math.max(lo, Math.min(hi, v));
    const toPt = (ev: MouseEvent): Point => {
      const r = svg.getBoundingClientRect(),
        k = W / r.width;
      return [
        clamp(Math.round(((ev.clientX - r.left) * k - pad) / u) + lo),
        clamp(Math.round((W - pad - (ev.clientY - r.top) * k) / u) + lo),
      ];
    };
    const set = (p: Point, keys?: boolean) => {
      const sw = box.querySelector('#hands-switch'),
        swHtml = sw ? sw.outerHTML : '';
      this.handsVal = p;
      box.innerHTML = P().gridHtml(sp, p, false, swHtml);
      this.wireGrid(box, sp, changed);
      changed();
      box.querySelector('#hands-switch')?.addEventListener('click', () => this.switchHands());
      if (keys) box.querySelector<SVGSVGElement>('.grid-pick')!.focus({ preventScroll: true });
    };
    const hover = svg.querySelector('.gr-hover')!;
    svg.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const p = toPt(ev);
      hover.setAttribute('cx', String(pad + (p[0] - lo) * u));
      hover.setAttribute('cy', String(W - pad - (p[1] - lo) * u));
    });
    svg.addEventListener('pointerleave', () => {
      hover.setAttribute('cx', '-50');
    });
    svg.addEventListener('click', (ev) => set(toPt(ev)));
    svg.addEventListener('keydown', (ev) => {
      const d = (
        { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, Point>
      )[ev.key];
      if (!d) return;
      ev.preventDefault();
      ev.stopPropagation();
      const cur = this.handsVal as Point | null;
      const p: Point = cur ? cur : [clamp(0), clamp(0)];
      set(cur ? [clamp(p[0] + d[0]), clamp(p[1] + d[1])] : p, true);
    });
  }
  /** the number line moved: its place goes in the answer box */
  lineSet(v: number): void {
    this.handsVal = v;
    const a = this.$<HTMLInputElement>('#ans');
    if (a && ACADEMY.parseNumber(a.value) !== v) {
      this.pushUndo();
      a.value = String(v);
      a.dispatchEvent(new Event('input', { bubbles: true }));
    } else this.update();
  }
  private live(msg: string): void {
    const l = this.$('#hands-live');
    if (l) {
      l.textContent = '';
      setTimeout(() => {
        l.textContent = msg;
      }, 30);
    }
  }

  /* ---------- the answer box and the keypad ---------- */
  onInput(): void {
    const ans = this.$<HTMLInputElement>('#ans');
    if (!ans) return;
    this.draft = ans.value;
    this.update();
  }
  /** the answer box as it was, kept before each key so Undo can put it back */
  pushUndo(): void {
    const a = this.$<HTMLInputElement>('#ans');
    if (!a) return;
    this.undo.push({ v: a.value, a: a.selectionStart, e: a.selectionEnd });
    if (this.undo.length > 80) this.undo.shift();
  }
  /** a key of the keypad (or a written character): typed at the cursor, with Undo, Clear and the fraction template */
  typeKey(key: string): void {
    const ans = this.$<HTMLInputElement>('#ans');
    if (!ans || ans.disabled) return;
    const k = key === '−' ? '-' : key;
    const v = ans.value,
      a = ans.selectionStart == null ? v.length : ans.selectionStart,
      e = ans.selectionEnd == null ? v.length : ans.selectionEnd;
    const at = (val: string, c: number) => {
      ans.value = val;
      ans.setSelectionRange(c, c);
    };
    if (k === 'undo') {
      const st = this.undo.pop();
      if (!st) return;
      ans.value = st.v;
      try {
        ans.setSelectionRange(st.a, st.e);
      } catch {
        /* fine */
      }
    } else {
      this.pushUndo();
      if (k === 'del') {
        const from = a === e ? Math.max(0, a - 1) : a;
        at(v.slice(0, from) + v.slice(e), from);
      } else if (k === 'clear') at('', 0);
      else if (k === 'frac') {
        // a fraction template: after a number it starts the bottom; on its own it makes an empty fraction and
        // fills the top first; pressed again it moves to the bottom
        const before = v.slice(0, a),
          after = v.slice(e),
          inFrac = /\/[\d.]*$/.test(before);
        if (after.startsWith('/')) {
          this.undo.pop();
          ans.setSelectionRange(a + 1, a + 1);
        } else if (/\d$/.test(before) && !inFrac) at(before + '/' + after, a + 1);
        else if (!inFrac) at(before + '/' + after, a);
        else this.undo.pop();
      } else at(v.slice(0, a) + k + v.slice(e), a + k.length);
    }
    ans.dispatchEvent(new Event('input', { bubbles: true }));
    if (!this.ink) ans.focus({ preventScroll: true });
  }
  showOpts(on: boolean): void {
    this.optsOpen = on;
    this.update();
  }
  /** answer by hand, or from a list (kept on this device) */
  switchHands(): void {
    const sp = this.handsOf(this.item.q),
      line = sp && sp.kind === 'line';
    P().setDevicePref(line ? { line: !this.handsOn('line') } : { hands: !this.handsOn() });
    this.render();
    this.$('#hands-switch')?.focus();
  }
  /** a choice picked from the list */
  pick(k: number): void {
    this.selected = k;
    this.lastPick = 'list';
    this.picked = true;
    this.update();
  }

  /* ---------- the buttons ---------- */
  /** focus a button once the page has settled (focus stays on the button pressed) */
  refocus(sel: string): void {
    setTimeout(() => this.$(sel)?.focus({ preventScroll: true }), 5);
  }
  togglePad(): void {
    P().setDevicePref({ pad: !this.padOn() });
    this.render();
  }
  toggleInk(): void {
    const want = !this.ink;
    P().setDevicePref({ ink: want });
    this.ink = want ? P().inkPad((k) => this.typeKey(k)) : null;
    this.render();
  }
  togglePlain(k: number): void {
    if (this.plainer.has(k)) this.plainer.delete(k);
    else this.plainer.add(k);
    this.render();
    this.refocus(`[data-plain="${k}"]`);
  }
  toggleLesson(k: number): void {
    if (this.fromLesson.has(k)) this.fromLesson.delete(k);
    else this.fromLesson.add(k);
    this.render();
    this.refocus(`[data-lesson="${k}"]`);
  }
  togglePicture(): void {
    this.picture = !this.picture;
    this.render();
    this.refocus('#hint-pic');
  }
  /** a worked example beside the question, kept open or closed on this device */
  toggleSide(from: 'top' | 'link'): void {
    this.sideOpen = !this.sideOpen;
    P().setDevicePref({ side: this.sideOpen });
    this.render();
    this.refocus(from === 'link' ? '#side-btn2' : this.sideOpen ? '#side-new' : '#side-btn');
  }
  anotherSide(): void {
    this.sideN += 1;
    this.render();
    this.refocus('#side-new');
  }
  closeSide(): void {
    this.sideOpen = false;
    P().setDevicePref({ side: false });
    this.render();
    this.refocus(this.$('#side-btn')?.offsetParent ? '#side-btn' : '#side-btn2');
  }
  toggleScratch(): void {
    this.scratchOpen = !this.scratchOpen;
    this.render();
  }
  similarOne(): void {
    if (ENGINE.similar(this.s)) this.doNext();
  }
  giveUpAsk(): void {
    const r0 = this.s.results[this.s.i];
    if (this.s.kind === 'placement' || r0?.tries) {
      this.doGiveUp();
      return;
    }
    this.asking = true;
    this.render();
    this.$('#giveup-no')?.focus();
  }
  giveUpYes(): void {
    this.asking = false;
    this.doGiveUp();
  }
  giveUpNo(): void {
    this.asking = false;
    this.render();
    this.$('#ans, #hands .order-item, #hands .grid-pick, #choices:not([hidden]) button')?.focus();
  }
  /** the set's length, in Settings before the first answer: 5, 7 or 10 (Settings stays open) */
  pickLength(n: number): void {
    P().setPlayerPref({ len: n });
    if (n !== this.s.items.length)
      H().exercise(this.root, ENGINE.start('practice', { skillId: this.s.skillId, n }), {
        ...this.opts,
        resumed: true,
        settingsOpen: true,
      });
    this.root.querySelector<HTMLElement>(`[data-len="${n}"]`)?.focus();
  }
  /** Settings' close button: shut, and back to the button that opened it */
  hideOpts(): void {
    this.showOpts(false);
    this.$('#opts-btn')?.focus();
  }
  toggleOpts(): void {
    this.showOpts(!this.optsOpen);
    if (this.optsOpen) this.$('#opts-panel .seg [aria-checked="true"], #opts-panel input')?.focus();
  }
  setSound(v: boolean): void {
    P().setPlayerPref({ sound: v });
    P().chime(true);
  }
  setTimer(v: boolean): void {
    P().setPlayerPref({ timer: v });
    this.render();
  }
  setAuto(v: boolean): void {
    P().setPlayerPref({ auto: v });
    if (v && this.phase === 'done' && this.s.results[this.s.i]?.correct) this.startAuto();
  }
  setFocusMode(v: boolean): void {
    P().setPlayerPref({ focus: v });
    this.setFocus(v);
  }
  setWhy(v: boolean): void {
    P().setPlayerPref({ why: v });
  }
  setFeedbackLang(v: string): void {
    P().setPlayerPref({ fbLang: v });
    toast(
      v === 'en'
        ? 'Feedback in English'
        : `Feedback in ${(LANG.NAMES as Record<string, string>)[v]} from the next answer`,
    );
  }
  setSpanish(v: boolean): void {
    P().setPlayerPref({ es: v });
    this.render();
    this.$('#opt-es')?.focus();
  }
  /** flag a confusing question: kept with the learner's progress (profile.flagged) for a grown-up to check */
  toggleFlag(): void {
    this.flagOpen = !this.flagOpen;
    this.render();
    if (this.flagOpen) this.$('#flag-why [aria-checked="true"]')?.focus();
    else this.$('#flag-btn')?.focus();
  }
  flagCancel(): void {
    this.flagOpen = false;
    this.render();
    this.$('#flag-btn')?.focus();
  }
  private flagList() {
    return (STORE.get().profile.flagged || []).filter((f) => f?.skill);
  }
  flagSave(why: string, note: string): void {
    const it = this.item;
    const entry: FlaggedQuestion = {
      skill: it.skillId,
      seed: it.seed,
      why: why || 'confusing',
      note: note.trim().slice(0, 300),
      t: Date.now(),
    };
    STORE.setProfile({
      flagged: [entry]
        .concat(this.flagList().filter((f) => !(f.skill === it.skillId && f.seed === it.seed)))
        .slice(0, 40),
    });
    if (!this.flaggedHere.includes(it)) this.flaggedHere.push(it);
    this.flagOpen = false;
    this.render();
    toast('Flagged. Thanks for telling us.');
    this.$('#flag-btn')?.focus();
  }
  flagRemove(): void {
    const it = this.item;
    STORE.setProfile({ flagged: this.flagList().filter((f) => !(f.skill === it.skillId && f.seed === it.seed)) });
    const at = this.flaggedHere.indexOf(it);
    if (at >= 0) this.flaggedHere.splice(at, 1);
    this.flagOpen = false;
    this.render();
    toast('The flag is off.');
  }
  /** a button in the feedback (its HTML is the old page's): Show me how, Show step n, Why does that work?, the tutor */
  feedbackClick(target: EventTarget | null): void {
    const b = target instanceof Element ? target.closest('button') : null;
    if (!b) return;
    if (b.id === 'show-how') this.doShowHow();
    else if (b.id === 'show-step') this.showStep(Number(b.dataset.step));
    else if (b.id === 'why-compare') {
      const w = this.$('#why-rule');
      if (w) w.hidden = false;
      const ww = this.$<HTMLTextAreaElement>('#why-words');
      if (ww && !ww.value.trim()) ww.placeholder = 'You can still write it in your own words…';
    } else if (b.id === 'why-save') {
      const ww = this.$<HTMLTextAreaElement>('#why-words'),
        t = ww ? ww.value.trim() : '';
      if (!t) {
        toast('Write a few words first.');
        ww?.focus();
        return;
      }
      const sid = this.item.skillId,
        before = STORE.note(sid);
      STORE.setNote(sid, (before ? before.replace(/\s+$/, '') + '\n\n' : '') + 'Why it works: ' + t);
      const w = this.$('#why-rule');
      if (w) w.hidden = false;
      toast('Saved to your notes on this skill.');
    } else if (b.classList.contains('tutor-ask')) {
      if (window.TUTORUI) TUTORUI.open({ ask: b.dataset.ask });
    }
  }
  askTutor(): void {
    if (window.TUTORUI)
      TUTORUI.open({
        ask:
          this.phase === 'done'
            ? 'Explain how to get this answer, step by step.'
            : 'Give me a hint for this question, without telling me the answer.',
      });
  }
  /** straight to the step after the one the answer stopped at (it counts as a hint) */
  private showStep(step: number): void {
    const q0 = this.item.q,
      upto = Math.min(q0.hints.length, step);
    ENGINE.useHint(this.s);
    this.animFrom = this.hintsShown;
    this.hintsShown = Math.max(this.hintsShown, upto);
    if (this.hintsShown >= q0.hints.length) {
      ENGINE.reveal(this.s);
      this.phase = 'done';
    }
    this.lastFeedback = this.note(
      this.T(
        this.phase === 'done'
          ? this.s.kind === 'spot'
            ? 'Here is how it’s done.'
            : 'Here is how it’s done. This question comes back in Review.'
          : `Here is step ${upto}. Carry on from there, then check.`,
      ),
    );
    this.render();
  }

  /* ---------- checking ---------- */
  doCheck(): void {
    const { s } = this;
    const q = this.item.q;
    if (!this.hasInput(q)) return;
    let input = this.currentInput(q),
      mathValue: number | null = null,
      unitOff = false,
      cleaned = String(input);
    if (q.type === 'number') {
      // read the answer as typed: "x = 5", a unit after the number, ½; a wrong unit or a decimal comma is said first
      const rd = ENGINE.readAnswer(q, input);
      if (rd.stop) {
        this.lastFeedback = this.note(this.T(rd.stop));
        this.render();
        return;
      }
      input = rd.input ?? '';
      unitOff = !!rd.unit;
      cleaned = String(rd.input).trim();
      const raw = String(input).trim();
      // a percent where a number is asked for: 50% is checked as 0.5
      if (q.unit !== '%' && /%\s*$/.test(raw)) {
        const v = ACADEMY.parseNumber(raw.replace(/%\s*$/, ''));
        if (Number.isFinite(v)) input = String(+(v / 100).toPrecision(12));
      } else if (Number.isNaN(ACADEMY.parseNumber(raw)) && /[\^√()²³]|sqrt/i.test(raw)) {
        // a power or a root: worked out where the answer is rounded anyway; elsewhere the number itself is wanted
        if (!ENGINE.mathKeys(q)) {
          this.lastFeedback = this.note(
            this.T('Work it out to one number first, like <b>12</b>. The box takes a single number.'),
          );
          this.render();
          return;
        }
        const v = ENGINE.typedValue(raw);
        if (Number.isFinite(v)) {
          mathValue = v;
          input = String(v);
        }
      }
    }
    const sp = this.handsOf(q);
    const viaHands = q.type === 'choice' && this.lastPick === 'hands' && this.handsVal != null;
    if (viaHands && typeof input === 'number') this.selected = input;
    const res = ENGINE.answer(s, input);
    this.lastInput = q.type === 'choice' ? null : String(this.currentInput(q));
    const said =
      q.type === 'choice'
        ? viaHands && sp && sp.kind !== 'line'
          ? (sp.said as (v: unknown) => string)(this.handsVal)
          : plain(q.choices![this.selected!])
        : this.lastInput!;
    this.lastSaid = said;
    const r = s.results[s.i]!;
    if (!res.correct && !res.unreadable && r) r.said = said; // kept with the question for Review
    if (!res.unreadable) P().chime(!!res.correct);
    // the coach: what this wrong answer probably means (never the answer itself)
    const slip =
      !res.correct && !res.unreadable && window.COACH
        ? COACH.diagnose(
            q,
            q.type === 'choice'
              ? typeof input === 'number'
                ? input
                : (null as unknown as number)
              : mathValue != null
                ? String(mathValue)
                : String(input),
          )
        : null;
    if (slip) {
      STORE.noteMistake(slip.kind, this.item.skillId);
      if (s.results[s.i]) s.results[s.i]!.slip = slip.kind;
    } // kept with the question for Review
    this.lastSlip = slip ? slip.kind : null;
    // a wrong choice the coach can't name: why that choice isn't it, where the device can tell without giving the answer away
    const whyNot =
      !slip && !res.correct && q.type === 'choice' && !viaHands && typeof input === 'number' && window.COACH
        ? COACH.whyChoice(q, input, s.hints)
        : null;
    const stepBtn =
      slip && slip.kind === 'early' && slip.step != null && s.hints && this.hintsShown < q.hints.length
        ? `<button class="btn sm" type="button" id="show-step" data-step="${slip.step + 2}">Show step ${Math.min(slip.step + 2, q.hints.length)}</button>`
        : '';
    const coachNote =
      slip || whyNot
        ? `<div class="coach-note"${this.fbAttr()}>${slip && slip.kind === 'sign' ? signShow(said) : ''}<span>${esc(this.T(slip ? slip.msg : whyNot!))}</span></div>${stepBtn ? `<div class="btn-row" style="margin-top:8px">${stepBtn}</div>` : ''}`
        : '';
    if (!res.correct && !res.unreadable && this.workEq(this.item)) this.workOpen = true; // a solving question: show your work, step by step
    const noticed = slip ? ' Procademy noticed: ' + slip.msg : '';
    if (res.unreadable) {
      this.lastFeedback = this.note(this.T(ENGINE.formatTip(q, String(input))));
      this.render();
      return;
    }
    if (res.correct) {
      this.phase = 'done';
      r.done = true;
      // the same number in another form is right too, and says so: 1/2 is the same as 0.5; √85 is about 9.2
      const shown = q.type === 'number' ? plain(ACADEMY.answerText(q)).replace(/\s+\S*[a-z]\S*$/i, '') : '',
        typedNow = (this.lastInput || '').trim();
      const same =
        mathValue != null
          ? ` ${esc(typedNow)} is ${Math.abs(mathValue - Number(q.answer)) < 1e-9 ? '' : 'about '}${esc(shown)}.`
          : q.type === 'number' && cleaned && formOf(cleaned) !== formOf(shown)
            ? ` ${esc(cleaned)} is the same as ${esc(shown)}.`
            : '';
      // a fraction that isn't in simplest form is right, with a nudge to simplify; a unit typed after it is fine too
      const simp = q.type === 'number' ? ENGINE.simplifyNote(q, cleaned) : '';
      this.lastFeedback =
        this.verdict(
          true,
          this.T('Correct'),
          `${this.T(r.hinted ? 'You got there with a hint.' : r.tries > 1 ? 'Right on your second try.' : PRAISE[s.i % PRAISE.length]!)}${same}`,
        ) +
        (simp ? `<p class="fb-extra">${P().icon('info', 16)}<span>${simp}</span></p>` : '') +
        (unitOff
          ? `<p class="fb-extra"${this.fbAttr()}>${P().icon('info', 16)}<span>${this.T('The unit is already beside the box, so the number on its own is fine.')}</span></p>`
          : '') +
        this.whyWorks();
      if (this.hintsShown < q.hints.length)
        this.lastFeedback += `<details style="margin-top:10px"><summary class="muted small">View the steps</summary>${stepsHtml(q)}</details>`;
    } else if (s.hints) {
      const nq = this.notQuite(r.tries);
      this.lastFeedback =
        this.verdict(false, this.T(nq.title), `${this.partText(res.part)}${this.T(nq.detail)}`, nq.gentle) +
        coachNote +
        `<div class="btn-row" style="margin-top:8px">${this.hintsShown < q.hints.length ? '<button class="btn sm" type="button" id="show-how">Show me how</button>' : ''}${H().explainBtn('Why is that wrong?', 'I answered ' + said + '. Why is that wrong? Help me find my mistake, but don’t tell me the answer yet.' + noticed)}</div>`;
    } else {
      this.phase = 'done';
      ENGINE.reveal(s);
      r.revealed = true;
      if (this.outOfLives()) s.outOfLives = true;
      const left = (s.lives || 0) - this.misses();
      const lives = s.outOfLives
        ? ' ' + this.T('That was your last life.')
        : s.lives
          ? ' ' + this.T(`${left} ${left === 1 ? 'life' : 'lives'} left.`)
          : '';
      this.lastFeedback =
        this.verdict(
          false,
          this.T('Not quite'),
          `${this.partText(res.part)}${this.T(`The answer is <b>${ACADEMY.answerText(q)}</b>.`)}${lives}${this.missRun() >= 2 && !s.lives ? ' ' + this.T('Each question is a fresh start.') : ''}`,
        ) +
        coachNote +
        `<div class="btn-row" style="margin-top:8px">${H().explainBtn('Explain my mistake', 'I answered ' + said + ', but the answer is ' + plain(ACADEMY.answerText(q)) + '. What did I do wrong?' + noticed)}</div>
          <details style="margin-top:10px" open><summary class="muted small">How to get it</summary>${stepsHtml(q)}</details>`;
    }
    this.render();
  }
  doHint(): void {
    const q = this.item.q;
    if (this.hintsShown >= q.hints.length) return;
    if (!this.nudged) {
      this.nudged = true;
      this.animNudge = true;
      this.render();
      return;
    } // the first rung is free: the rule this skill uses
    ENGINE.useHint(this.s);
    this.animFrom = this.hintsShown;
    this.hintsShown += 1;
    if (this.hintsShown === q.hints.length) {
      ENGINE.reveal(this.s);
      this.phase = 'done';
      this.lastFeedback = this.note(
        this.T(
          this.s.kind === 'spot'
            ? 'That’s the last step. Read it through, then move on.'
            : 'That’s the last step. Read it through, then move on; this question will come back in Review.',
        ),
      );
    }
    this.render();
    this.sayHints(q.hints.slice(this.hintsShown - 1, this.hintsShown));
  }
  /** with "Read questions aloud" on, a new hint is read aloud too */
  private sayHints(list: string[]): void {
    if (list.length && STORE.get().profile.autoRead && window.COACH && COACH.canSpeak())
      COACH.say(list.join('<p></p>'));
  }
  /** after a wrong answer: every step but the last, so the learner finishes it (it counts as a hint) */
  doShowHow(): void {
    const q = this.item.q;
    if (this.hintsShown >= q.hints.length) return;
    const before = this.hintsShown;
    ENGINE.useHint(this.s);
    this.animFrom = this.hintsShown;
    this.hintsShown = Math.max(this.hintsShown + 1, q.hints.length - 1);
    if (this.hintsShown >= q.hints.length) {
      ENGINE.reveal(this.s);
      this.phase = 'done';
    }
    this.lastFeedback = this.note(
      this.T(
        this.phase === 'done'
          ? this.s.kind === 'spot'
            ? 'Here is how it’s done. Read it through, then move on.'
            : 'Here is how it’s done. Read it through, then move on; this question comes back in Review.'
          : 'Here are the steps up to the last one. Finish it yourself, then check.',
      ),
    );
    this.render();
    this.sayHints(q.hints.slice(before, this.hintsShown));
  }
  /** a new question: everything about the last one is put away */
  private fresh(): void {
    this.hintsShown = 0;
    this.selected = null;
    this.phase = 'fresh';
    this.lastFeedback = '';
    this.lastInput = null;
    this.draft = null;
    this.workLines = null;
    this.workOpen = false;
    this.scratch = null;
    this.nudged = this.relaxed;
    this.asking = false;
    this.flagOpen = false;
    this.optsOpen = false;
    this.handsVal = null;
    this.handsTouched = false;
    this.lastPick = null;
    this.undo = [];
    this.lastSaid = '';
    this.animFrom = -1;
    this.animNudge = false;
    this.plainer.clear();
    this.fromLesson.clear();
    this.picture = P().playerPref().hintStyle === 'pictures';
    this.lastSlip = null;
    this.sideN = 0;
    if (this.ink && this.ink.__clear) this.ink.__clear();
  }
  doSkip(): void {
    if (!ENGINE.skip(this.s)) return;
    this.fresh();
    toast('Skipped for now. It comes back at the end.');
    this.render();
  }
  doPause(): void {
    P().setPaused(this.pauseKey, ENGINE.pack(this.s));
    tutorCtx(null);
    toast('Paused. Open this set again to pick up where you left off.');
    location.hash = this.opts.back || '#/';
  }
  doGiveUp(): void {
    const { s } = this;
    const q = this.item.q;
    ENGINE.reveal(s);
    this.phase = 'done';
    this.hintsShown = s.hints ? q.hints.length : 0;
    this.lastFeedback =
      this.note(
        this.T(`Here’s the answer: <b>${ACADEMY.answerText(q)}</b>${s.hints ? '. The steps are below' : ''}.`) +
          (s.kind === 'spot' ? '' : ' ' + this.T('This question will come back in Review.')),
      ) +
      (s.hints
        ? ''
        : `<details style="margin-top:10px" open><summary class="muted small">How to get it</summary>${stepsHtml(q)}</details>`);
    this.render();
  }
  doNext(): void {
    const { s } = this;
    if (this.endless) {
      const es = s as EndlessSession;
      // every PRACTICE_N answers are saved as a set; a level gained shows at once
      if (s.i + 1 - es.saved >= ENGINE.PRACTICE_N) {
        const f = ENGINE.saveEndless(es);
        const up = f?.changes.find((c) => c.to > c.from);
        if (up) toast(`Level raised: ${plain(ACADEMY.skills[up.skillId]!.title)} is now ${ACADEMY.LEVELS[up.to]}`);
        if (window.APP) APP.refreshStats();
      }
      if (s.i + 1 >= s.items.length) ENGINE.more(es);
    }
    if (s.outOfLives || this.timeUp()) {
      this.summary();
      return;
    }
    ENGINE.next(s);
    this.fresh();
    this.render();
    window.scrollTo(0, 0);
  }
  private stopClock(): void {
    clearInterval(this.clockTimer);
    this.clockTimer = undefined;
  }

  /* ---------- the summary ---------- */
  summary(): void {
    const { s, opts } = this;
    this.stopClock();
    clearTimeout(this.autoNext);
    if (this.autoStop) this.autoStop();
    document.documentElement.classList.remove('pc-focus');
    if (s.stopwatch && !s.ms) s.ms = Date.now() - this.t0;
    if (this.limitMs && this.timeUp()) s.timedOut = true;
    const f = (this.endless ? ENGINE.stopEndless(s as EndlessSession) : ENGINE.finish(s)) as Finished & {
      best?: number;
    };
    if (this.canPause && P().pausedAll()[this.pauseKey]) P().setPaused(this.pauseKey, null); // a paused copy of this set is done with
    if (opts.onFinish) {
      try {
        opts.onFinish(s, f);
      } catch (e) {
        console.error(e);
      }
    }
    tutorCtx(null);
    if (window.APP) APP.refreshStats();
    if (opts.result) {
      // a page with its own result screen (the placement check)
      this.mode = 'gone';
      this.dispose();
      opts.result(s, f);
      if (!this.host.isConnected) this.hooks.gone();
      return;
    }
    const ratio = f.total ? f.right / f.total : 0;
    // the same questions for a friend: practice sets and CPM lesson sets have a seed that rebuilds them
    const cpm = s.cpm as { book: string; lesson?: string } | null | undefined;
    const vsInfo =
      s.kind === 'practice'
        ? { k: 'p', id: s.skillId, seed: s.seed, score: f.right, total: f.total }
        : s.kind === 'mix' && cpm && cpm.lesson
          ? { k: 'l', book: cpm.book, lesson: cpm.lesson, seed: s.seed, score: f.right, total: f.total }
          : null;
    const testout = s.kind === 'testout';
    const head = this.endless
      ? 'Session complete'
      : testout
        ? ratio === 1
          ? 'You tested out'
          : 'Not quite yet'
        : s.kind === 'boss'
          ? f.beaten
            ? 'Boss beaten'
            : 'The boss won this time'
          : s.kind === 'weekly'
            ? f.solved
              ? 'Challenge solved'
              : 'Not this time'
            : s.kind === 'speed' && f.newBest
              ? 'A new best'
              : s.timedOut && ratio < 1
                ? 'Time’s up'
                : ratio === 1
                  ? 'Excellent work'
                  : ratio >= 0.7
                    ? 'Nice work'
                    : 'Keep practicing';
    const { clockText, icon } = P(),
      { plural, fmt, skillHref } = H();
    const best = s.kind === 'speed' ? (STORE.get().profile.best || {})[s.skillId!] : null;
    const lifeLeft = (s.lives || 0) - this.misses();
    const extraLine =
      s.kind === 'speed'
        ? `<p class="sum-extra">Your time: <b>${clockText(s.ms)}</b>, ${f.right} of ${f.total} right.${best && !f.newBest ? ` Your best is ${clockText(best.ms)} with ${best.right} right.` : f.newBest ? ' That’s your best yet.' : ''} More right answers beat a faster time.</p>`
        : s.kind === 'boss'
          ? `<p class="sum-extra">${f.beaten ? `You beat the boss of this unit with ${lifeLeft} ${lifeLeft === 1 ? 'life' : 'lives'} to spare.` : s.outOfLives ? `Three misses ended it at question ${s.i + 1} of ${f.total}. Practice the unit’s skills, then try again.` : 'Three or more misses this time. Practice the unit’s skills, then try again.'}</p>`
          : s.kind === 'weekly'
            ? `<p class="sum-extra">${f.solved ? 'Nicely done. A new challenge comes every Monday.' : 'Read the steps below, then try again next week; a new challenge comes every Monday.'}</p>`
            : s.timedOut
              ? `<p class="sum-extra">Time’s up: ${plural(s.items.filter((_it, k) => s.results[k]?.done).length, 'question')} answered in ${clockText(this.limitMs)}.${s.kind === 'quiz' ? ' Questions you didn’t reach don’t count as mistakes.' : ''}</p>`
              : '';
    // a practice test for a chapter: the lessons to look at again before the real one
    const lessonsToReview =
      s.kind === 'chapter-test' && cpm
        ? [
            ...new Set(
              s.items.filter((it, k) => it.lesson && !ENGINE.counts(s.results[k])).map((it) => it.lesson as string),
            ),
          ]
        : [];
    const mastered = f.changes.filter((ch) => ch.to === 4 && ch.from < 4);
    // the questions to look at again: each with what was answered and the right answer
    const missedHere = s.items
      .map((it, k) => ({ it, r: s.results[k] }))
      .filter((x) => (this.endless ? x.r?.done : true) && !ENGINE.counts(x.r));
    const answerOf = (q: Question) => (q.type === 'choice' ? q.choices![q.answerIndex!] : ACADEMY.answerText(q));
    const clipQ = (t: string) => (t.length > 120 ? t.slice(0, 117).replace(/\s+\S*$/, '') + '…' : t);
    const prev = s.kind === 'practice' && ratio < 0.5 ? P().prevSkill(s.skillId!) : null,
      savedMisses = STORE.get().missed.length;
    const changes = f.changes
      .map(
        (ch) =>
          `<span class="chip ${ch.to > ch.from ? 'up' : 'down'}">${ACADEMY.skills[ch.skillId]!.title}: ${ACADEMY.LEVELS[ch.from]} → <b>${ACADEMY.LEVELS[ch.to]}</b></span>`,
      )
      .join('');
    // a perfect set is celebrated; the longest run of first-try answers is said; the time, when the timer was on
    const perfect =
      !this.endless && f.total >= 3 && f.right === f.total && !['placement', 'weekly', 'review'].includes(s.kind);
    const run = this.endless ? 0 : ENGINE.tally(s).best;
    const timed = this.selfTimer() ? clockText(Date.now() - this.t0) : '';
    // the next skill: after a practice set, a test out, beat your best, or unlimited practice of one skill;
    // it leads when the set went well
    let nextBtn = '';
    const goOn = ratio >= 0.7;
    if (
      s.skillId &&
      (s.kind === 'practice' ||
        s.kind === 'speed' ||
        (this.endless && (s.skills || []).length === 1 && f.total) ||
        (testout && ratio === 1))
    ) {
      const nx = P().nextSkill(s.skillId);
      if (nx && nx !== s.skillId)
        nextBtn = `<a class="btn${goOn ? ' primary' : ''}" href="${skillHref(nx)}">Next skill: ${ACADEMY.skills[nx]!.title} →</a>`;
    }
    if (opts.next)
      nextBtn = `<a class="btn${goOn ? ' primary' : ''}" href="${opts.next.href}">${esc(opts.next.label)} →</a>`;
    const againBtn = opts.again
      ? `<button class="btn${nextBtn && goOn ? '' : ' primary'}" id="again">${opts.againLabel || 'Practice again'}</button>`
      : '';
    const what = testout
      ? ratio === 1
        ? `Every question right with no hints, so ${ACADEMY.skills[s.skillId!]!.title} is Proficient now.`
        : `${f.right} of ${f.total} right. Practice the skill a little more, then try again.`
      : this.endless
        ? f.total
          ? `${plural(f.total, 'question')} answered, ${f.right} correct on the first try without a hint. Longest streak: ${f.best}.`
          : 'No questions were answered in this session.'
        : f.right === f.total
          ? perfect
            ? ''
            : 'Every question right on the first try, with no hints.'
          : `${f.right} of ${f.total} correct on the first try without a hint.${s.kind === 'practice' && ratio < 1 ? ' Answer all ' + f.total + ' correctly to reach Proficient.' : ''}`;
    this.summaryHtml = `
        <div class="muted small" style="text-transform:uppercase;letter-spacing:.05em;font-weight:700">${esc(s.title)}</div>
        <h1 style="margin-top:6px">${head}</h1>
        <div class="score">${f.right} / ${f.total}</div>
        ${perfect ? `<div class="perfect-banner"><span class="pb-ic" aria-hidden="true">${icon('star', 26)}</span><span><b>A perfect set</b><span class="small">Every question right on the first try, with no hints</span></span></div>` : ''}
        ${mastered.length ? `<div class="mastered-banner"><span class="mb-medal" aria-hidden="true">${icon('medal', 28)}</span><span><b>Mastered</b><span class="small">${mastered.map((ch) => ACADEMY.skills[ch.skillId]!.title).join(', ')}</span></span></div>` : ''}
        <div class="what">${what}${!this.endless && !perfect && run >= 2 ? ` Longest streak: ${run} in a row.` : ''}${f.extras ? ` Plus ${plural(f.extras, 'similar question')}, ${f.extraRight} right on the first try.` : ''}${timed ? ` Time: ${timed}.` : ''}</div>
        ${extraLine}
        ${changes ? `<div class="changes">${changes}</div>` : s.kind !== 'review' && s.kind !== 'weekly' ? `<p class="muted" style="margin-top:14px">No skill levels changed.</p>` : ''}
        ${
          lessonsToReview.length && cpm
            ? `<div class="sum-lessons"><h2>Lessons to look at before the test</h2><div class="btn-row" style="margin-top:6px">${lessonsToReview
                .map((l) => {
                  const f2 = ACADEMY.cpmLesson(cpm.book, l);
                  return f2
                    ? `<a class="chip-btn" href="#/cpm-practice/${cpm.book}/${encodeURIComponent(l)}">${esc(window.CPMVIEWS ? CPMVIEWS.lessonName(f2.lesson) : l)}</a>`
                    : '';
                })
                .join('')}</div></div>`
            : ''
        }
        <div class="chip" style="font-size:1rem">+${fmt(f.pts)} points</div>
        <div class="btn-row">
          ${nextBtn && goOn ? nextBtn + againBtn : againBtn + nextBtn}
          <a class="btn" href="${opts.back || '#/'}">${esc(opts.backLabel || 'Back')}</a>
          ${window.WORKSHEET && f.total ? '<button class="btn ghost" type="button" id="print-set">Print this set</button>' : ''}
        </div>
        ${prev ? `<p class="small sum-note">Too hard? <a href="${skillHref(prev)}">Go back to ${ACADEMY.skills[prev]!.title}</a> first.</p>` : ''}
        ${
          missedHere.length && s.kind !== 'placement'
            ? `<div class="sum-missed"><h2>To look at again</h2><ol>${missedHere
                .slice(0, 8)
                .map(
                  ({ it, r }) =>
                    `<li><span class="sum-q">${esc(clipQ(plain(it.q.prompt)))}</span><span class="small muted">${r?.said ? `You answered ${esc(r.said)}${r.part?.right && !r.correct ? `, partly right (${r.part.right} of ${r.part.of})` : ''}. ` : ''}The answer is <b>${answerOf(it.q)}</b>.</span></li>`,
                )
                .join(
                  '',
                )}</ol>${missedHere.length > 8 ? `<p class="small muted" style="margin:0">And ${missedHere.length - 8} more.</p>` : ''}
          <div class="btn-row" style="margin-top:10px"><button class="btn" type="button" id="redo-missed">Practice these again</button></div></div>`
            : ''
        }
        ${
          this.flaggedHere.length
            ? `<div class="sum-flags"><h2>${icon('flag', 18)} Flagged in this set</h2><ul>${this.flaggedHere
                .map((it) => {
                  const fl = this.flagged(it);
                  return `<li><span class="sum-q">${esc(clipQ(plain(it.q.prompt)))}</span>${fl ? `<span class="small muted">${esc((FLAG_WHY.find((w) => w[0] === fl.why) || ['', ''])[1])}${fl.note ? `: ${esc(fl.note)}` : ''}</span>` : ''}</li>`;
                })
                .join(
                  '',
                )}</ul><p class="small muted">Thanks for telling us. Flagged questions are kept with your progress so a grown-up can look at them.</p></div>`
            : ''
        }
        ${savedMisses >= 10 && s.kind !== 'review' ? `<p class="small sum-note">You have ${savedMisses} mistakes saved. A review day this week would clear them. <a href="#/review">Go to Review</a></p>` : ''}${opts.summaryExtra ? opts.summaryExtra(s, f) : ''}${vsInfo && window.CHALLENGE ? CHALLENGE.button(vsInfo as Parameters<typeof CHALLENGE.button>[0], opts.challengeLabel) : ''}`;
    this.summaryFinish = { f, perfect, mastered: mastered.length > 0, missed: missedHere.map((x) => x.it) };
    if (f.beaten && window.BADGES) BADGES.flag('boss');
    if (f.solved && window.BADGES) BADGES.flag('weekly');
    if (f.newBest && f.right === f.total && window.BADGES) BADGES.flag('best');
    this.mode = 'summary';
    this.dispose();
    this.hooks.paint(true);
  }
  private afterSummary(): void {
    const done = this.summaryFinish;
    if (!done) return;
    const { f, perfect, mastered, missed } = done;
    const { s, opts, root } = this;
    if (window.CHALLENGE) CHALLENGE.wire(this.host);
    if (perfect || mastered || f.changes.some((ch) => ch.to === 3 && ch.from < 3) || f.beaten || f.newBest || f.solved)
      P().celebrate(this.$('.summary'), perfect || mastered || f.beaten ? 'big' : 'small');
    this.$('#again')?.addEventListener('click', () => opts.again!());
    this.$('#redo-missed')?.addEventListener('click', () =>
      H().exercise(
        root,
        ENGINE.start('review', {
          items: missed.map((it) => ({ skill: it.skillId, seed: it.seed })),
          n: missed.length,
        }),
        { back: opts.back, backLabel: opts.backLabel, resumed: true },
      ),
    );
    this.$('#print-set')?.addEventListener('click', () =>
      WORKSHEET.sheet(root, {
        title: plain(s.title),
        sub: `${H().plural(f.total, 'question')} from your practice`,
        items: (this.endless ? s.items.filter((_it, k) => s.results[k]?.done) : s.items).map((it) => ({ q: it.q })),
        back: opts.back || '#/',
        backLabel: opts.backLabel || 'Back',
      }),
    );
  }

  /* ---------- Pick up where you left off? ---------- */
  resume(): void {
    P().setPaused(this.pauseKey, null);
    H().exercise(this.root, ENGINE.unpack(this.held!), { ...this.opts, resumed: true });
  }
  restart(): void {
    P().setPaused(this.pauseKey, null);
    H().exercise(this.root, this.s, { ...this.opts, resumed: true });
  }

  /* ---------- the keys and taps around the player ---------- */
  /** the Options menu closes with a tap anywhere else */
  readonly closeOpts = (ev: Event): void => {
    if (!this.alive()) {
      document.removeEventListener('pointerdown', this.closeOpts, true);
      return;
    }
    if (!this.optsOpen || (ev.target instanceof Element && ev.target.closest('.ex-opts'))) return;
    this.showOpts(false);
  };
  readonly onKey = (ev: KeyboardEvent): void => {
    const { root } = this;
    if (!root.isConnected) {
      root.removeEventListener('keydown', this.onKey);
      return;
    }
    const ae = document.activeElement as HTMLElement | null;
    if (ev.key === 'Escape' && (this.optsOpen || this.flagOpen || this.asking)) {
      ev.preventDefault();
      if (this.optsOpen) {
        this.showOpts(false);
        this.$('#opts-btn')?.focus();
      } else if (this.flagOpen) {
        this.flagOpen = false;
        this.render();
        this.$('#flag-btn')?.focus();
      } else this.$('#giveup-no')?.click();
      return;
    }
    if (ev.key === 'Enter' && !ev.shiftKey) {
      const next = this.$('#next'),
        check = this.$<HTMLButtonElement>('#check');
      if (ae && ae.id === 'stop') return; // Enter on ■ Stop stops
      if (ae?.closest?.('.giveup-ask, .flag-box, .opts-panel, .q-tools, .len-pick, .hands-switch, .ans-pad')) return; // their own buttons
      if (next) {
        ev.preventDefault();
        next.click();
      } else if (check && !check.disabled && ae && ae.id !== 'giveup' && ae.id !== 'hint' && ae.id !== 'stop') {
        ev.preventDefault();
        check.click();
      }
    } else if (/^[1-9]$/.test(ev.key) && this.phase !== 'done' && !(ae && ae.tagName === 'INPUT')) {
      this.$(`#choices:not([hidden]) button[data-k="${Number(ev.key) - 1}"]`)?.click();
    } else if (
      /^Arrow(Up|Down|Left|Right)$/.test(ev.key) &&
      this.phase !== 'done' &&
      !ev.altKey &&
      !ev.ctrlKey &&
      !ev.metaKey
    ) {
      // the arrow keys move through the choices (and choose), from the list or from nowhere in particular
      const list = this.$('#choices:not([hidden])');
      if (!list || (ae && ae !== document.body && ae !== root && !list.contains(ae) && !ae.classList?.contains('card')))
        return;
      const btns = [...list.querySelectorAll<HTMLButtonElement>('button')],
        at = ae ? btns.indexOf(ae as HTMLButtonElement) : -1,
        cur = at >= 0 ? at : this.selected != null ? this.selected : -1;
      const back = /Up|Left/.test(ev.key),
        k = cur < 0 ? (back ? btns.length - 1 : 0) : (cur + (back ? -1 : 1) + btns.length) % btns.length;
      ev.preventDefault();
      btns[k]!.focus();
      btns[k]!.click();
    } else if (
      /^[hs]$/i.test(ev.key) &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey &&
      !(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))
    ) {
      const b = this.$<HTMLButtonElement>(ev.key.toLowerCase() === 'h' ? '#hint' : '#skip'); // H: a hint; S: skip for now
      if (b && !b.disabled) {
        ev.preventDefault();
        b.click();
      }
    }
  };
}
