/* The tutor's panel: a floating "Ask" button on every page, the chat, and a small settings view.
   Views tell it what the learner is looking at with TUTORUI.setContext({...}); buttons such as
   "Explain this" call TUTORUI.open({ ask: 'question text' }).
   The free cloud tutor is the default, so the panel is ready the moment it opens; the on-device tutor
   is a choice in the settings view, for anyone who wants it private and offline. */

import type { TutorPref } from '../core/store.ts';
import { plainLatex } from './math-text.ts';
import { bindKeyboardAway } from './tutor-touch.ts';

/** a file sent with a question, as a message keeps it */
type ChatFile = ReturnType<NonNullable<typeof window.FILES>['keep']>;
/** a picture to make instead of an AI reply */
type Pic = ReturnType<typeof window.PICTURES.make>;
interface CalcCheck {
  text: string;
  ok: boolean;
  right: string;
}
/** one message in a chat (the panel's, or a saved one on the tutor's page) */
export interface TutorMsg {
  role: string;
  content: string;
  viz?: string | null;
  pic?: Pic | null;
  files?: ChatFile[];
  failed?: { offline: boolean; wait: number; q: string; retry: string | null };
  helpCtx?: TutorCtx | null;
  t0?: number;
  via?: string | null;
  rating?: string | null;
  why?: string;
  rated?: boolean;
  checks?: { lines: CalcCheck[]; grounded: string | null };
  pending?: boolean;
  /** when the answer was finished, for "2 minutes ago" under it */
  at?: number;
  paceStep?: number;
  paceAll?: boolean;
}
/** what the learner is looking at (TUTORUI.setContext), plus what a question carries from their choices */
export interface TutorCtx {
  question?: string;
  steps?: string[];
  answerShown?: boolean;
  studentAnswer?: string;
  lesson?: string;
  skill?: string;
  langCode?: string | null;
  notes?: string;
  lang?: string;
  memory?: string;
  level?: string;
  length?: string;
  tuning?: string;
  classLesson?: string;
  drawn?: string;
  files?: string;
  [extra: string]: unknown;
}
interface Tool {
  label: string;
  href: string;
  icon: keyof typeof ICON_TOOL;
  title: string;
}
interface FollowUp {
  label: string;
  ask: string;
}
interface MemoryItem {
  kind: string;
  id?: string;
  text: string;
}
interface Plan {
  viz?: string | null;
  pic?: Pic | null;
  ctx?: TutorCtx | null;
  refuse?: string;
}
type Tray = ReturnType<NonNullable<typeof FILES>['tray']>;
type GlossWord = NonNullable<typeof WORDS>['LIST'][number];
/** an answer's bubble, keeping the message its Next step and Show more act on */
type PacedEl = HTMLElement & { __pace?: TutorMsg };
/** the browser's speech service (SpeechRecognition, webkit-prefixed in Chrome and Safari): only what is used */
interface Listener {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: { results: Iterable<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type ListenerClass = new () => Listener;
/** what T.ask throws when the tutor can't answer */
interface TutorError extends Error {
  offline?: boolean;
  wait?: number;
  retry?: string;
}
/** a part of a page's answer while it is drawn as a picture */
interface Run {
  t: string;
  b: boolean;
}
interface Word extends Run {
  x: number;
}
interface PaintItem {
  kind: string;
  svg?: SVGSVGElement;
  img?: HTMLImageElement;
  w?: number;
  h?: number;
  dw?: number;
  dh?: number;
  runs?: Run[];
  size?: number;
  indent?: number;
  prefix?: string;
  bg?: string | null;
  gapAbove?: number;
  lines?: Word[][];
  lh?: number;
}

const T = window.TUTOR,
  S = window.STORE,
  M = window.M,
  FILES = window.FILES;
const esc = M.esc;
let context: TutorCtx | null = null,
  history: TutorMsg[] = [],
  pending: string | null = null,
  panel: HTMLElement | null = null,
  builtin = false,
  view = 'chat',
  waiting: { seconds: number } | null = null,
  openAdvanced = false;
let handoff: { history: TutorMsg[]; context: TutorCtx | null } | null = null; // a conversation carried from the panel to the full page
let tray: Tray | null = null; // files waiting to go with the next question

const PAGE_Q = 'Explain this page';
const QUICK: Record<string, string[]> = {
  question: ['Give me a hint', 'Explain the idea behind this', 'Show me a similar example'],
  wrong: ['Why was my answer wrong?', 'Give me a hint', 'Explain it differently'],
  done: ['Explain how to get this answer', 'Why does this work?', 'Show me a similar example'],
  skill: ['Explain this like I am new to it', 'Show me another example', 'Give me a question to try', PAGE_Q],
  lesson: ['Explain this lesson simply', 'Show me an example', 'What should I remember from it?', PAGE_Q],
};
/** One topic per grade, starting with kindergarten. The selected grade leads each subject's suggestions. */
const SUBJECTS: [id: string, name: string, topics: [string, string][]][] = [
  [
    'math',
    'Math',
    [
      ['Counting objects', 'How can I count a group of toys without missing one?'],
      ['Making ten', 'How can I use ten to add 8 and 5?'],
      ['Equal groups', 'What does multiplication mean? Show me with pairs of socks.'],
      ['Fractions on a line', 'How do I show three quarters on a number line?'],
      ['Equivalent fractions', 'Why do two thirds and four sixths land in the same place?'],
      ['Adding fractions', 'How do I add fractions with different denominators?'],
      ['Unit rates', 'How do I compare prices when two boxes hold different amounts?'],
      ['Proportions', 'How can I tell whether a table shows a proportional relationship?'],
      ['Slope', 'What is slope, and how do I find it?'],
      ['Linear equations', 'Where do two lines meet, and how can I find that point without graphing?'],
      ['Similar triangles', 'How can I use similar triangles to estimate the height of a tree?'],
      ['Exponential growth', 'How can I tell whether a pattern grows by a fixed amount or a fixed percent?'],
      ['Rates of change', 'How can a graph show how fast something is changing at one instant?'],
    ],
  ],
  [
    'science',
    'Science',
    [
      ['Shadows', 'How can I make my shadow longer or shorter?'],
      ['Light and sound', 'How can I see that sound makes things vibrate?'],
      ['Seedlings', 'What do seedlings need to keep growing?'],
      ['Forces', 'Why does a toy car roll farther on some surfaces?'],
      ['Erosion', 'How can a stream change the shape of a hill?'],
      ['Food webs', 'Where does the energy in a food web start?'],
      ['The water cycle', 'How can water from a puddle become rain?'],
      ['Photosynthesis', 'How does a plant use sunlight to make sugar during photosynthesis?'],
      ['Motion graphs', 'How can I read a graph to tell when a bike speeds up?'],
      ['Ecosystems', 'How could a change in one population affect an entire food web?'],
      ['Chemical equations', 'Why must the atoms balance on both sides of a chemical equation?'],
      ['Momentum', 'How can two carts trade momentum in a collision?'],
      ['Climate evidence', 'How can I compare two climate models against observed temperatures?'],
    ],
  ],
  [
    'reading',
    'Reading and writing',
    [
      ['Rhyming words', 'Can we make a silly rhyme with the word cat?'],
      ['Retelling a story', 'How do I retell the beginning, middle, and end of a story?'],
      ['Character choices', 'Which clues show how a character feels?'],
      ['Main idea', 'How do I find the main idea of a paragraph?'],
      ['Story clues', 'How do I use details to explain something a story only hints at?'],
      ['Comparing narrators', 'How might two characters tell the same story differently?'],
      ['Paragraph evidence', 'How can I use a quotation to support the point of my paragraph?'],
      ['Theme', 'How do I trace a theme through a story?'],
      ['Persuasive writing', 'How do I respond fairly to an argument I disagree with?'],
      ['Thesis statements', 'How can I turn an observation about a novel into a thesis?'],
      ['Poetic imagery', 'How do a poet’s images change the mood of a poem?'],
      ['Rhetorical choices', 'How does a speech change when its audience changes?'],
      ['Comparing texts', 'How can I bring two authors into one argument without just summarizing them?'],
    ],
  ],
  [
    'history',
    'History and geography',
    [
      ['My neighborhood', 'How can I draw a map from my home to a nearby park?'],
      ['Past and present', 'What could an old photograph tell me about my neighborhood?'],
      ['Map keys', 'How do symbols on a map show roads, rivers, and buildings?'],
      ['Local history', 'What questions could I ask to learn how my town has changed?'],
      ['Land and settlement', 'Why do so many towns grow near rivers?'],
      ['Primary sources', 'What can a diary tell us that a map cannot?'],
      ['Ancient cities', 'How did early cities get enough food for everyone?'],
      ['Trade routes', 'How did ideas travel along trade routes with goods?'],
      ['Government powers', 'Why did the US Constitution divide power among branches?'],
      ['Historical perspectives', 'How might two witnesses describe the same event differently?'],
      ['Industrialization', 'How did factories change where people lived and worked?'],
      ['Social movements', 'How can I compare the strategies of two civil rights campaigns?'],
      ['Historical arguments', 'How can I weigh conflicting sources when explaining why an event happened?'],
    ],
  ],
  [
    'languages',
    'Languages',
    [
      ['Saying hello', 'How do I say hello and goodbye in Spanish?'],
      ['Counting in Hindi', 'How do I count five toys in Hindi?'],
      ['Colors in Spanish', 'How do I describe the colors of my favorite animal in Spanish?'],
      ['Introducing myself', 'How do I introduce myself to a new friend in Hindi?'],
      ['Describing family', 'How can I describe my family in Spanish?'],
      ['Asking directions', 'How can I ask for directions and understand a simple answer in Spanish?'],
      ['Daily routines', 'How do I describe a school day in Spanish?'],
      ['Asking questions', 'Can we practice a short conversation about hobbies in Hindi?'],
      ['Past events', 'How can I tell a friend in Spanish what I did yesterday?'],
      ['Making comparisons', 'How can I compare two places in Spanish?'],
      ['Telling a story', 'How do Spanish speakers distinguish a past event from its background?'],
      ['Tone and politeness', 'How would I word the same request to a friend and a teacher in Hindi?'],
      ['Translation choices', 'How can I translate a Spanish idiom while keeping its tone?'],
    ],
  ],
  [
    'coding',
    'Coding',
    [
      ['Giving directions', 'Can we guide a pretend robot to a toy, one step at a time?'],
      ['Putting steps in order', 'What happens if I swap two steps in a set of instructions?'],
      ['Repeating a pattern', 'How could a robot use a loop to clap a pattern?'],
      ['Block sequences', 'How can I make a character walk a square using blocks?'],
      ['If and then', 'How can my game decide what happens when a character touches a star?'],
      ['Finding bugs', 'How can I find the first step where my program goes wrong?'],
      ['Variables', 'How can a variable keep score in a game?'],
      ['Loops', 'How can I use a loop to count the vowels in a word?'],
      ['Functions', 'How can I turn repeated instructions into a reusable function?'],
      ['Lists', 'How can I find the largest number in a list?'],
      ['Test cases', 'Which test cases could reveal a mistake in my sorting function?'],
      ['Search strategies', 'Why can binary search skip half of a sorted list each time?'],
      ['Comparing algorithms', 'How can I predict how much more work an algorithm does as its input grows?'],
    ],
  ],
];
function starters(id: string): [string, string][] {
  const [, , topics] = SUBJECTS.find(([key]) => key === id) || SUBJECTS[0]!;
  if (S.get().profile.adult) return [topics[7]!, topics[9]!, topics[11]!];
  const grade = learnerGrade();
  const focus = Number.isInteger(grade) && grade >= 0 && grade < topics.length ? grade : 7;
  // Offer a nearby review and a look ahead, including at the two ends of the grade range.
  const first = Math.max(0, Math.min(focus - 1, topics.length - 3));
  return [topics[focus]!, ...topics.slice(first, first + 3).filter((topic) => topic !== topics[focus])];
}
/** the panel with nothing on screen to help with: Explain this page, then a math question and one from another
    subject (a different pair each day) */
function quickNone() {
  const day = Math.floor(Date.now() / 864e5),
    other = SUBJECTS[1 + (day % (SUBJECTS.length - 1))]!;
  const short = (list: [string, string][]) =>
    (list.find((x, k) => k >= day % list.length && x[1].length <= 48) ||
      list.find((x) => x[1].length <= 48) ||
      list[0]!)[1];
  return [PAGE_Q, short(starters('math')), short(starters(other[0]))];
}
/** what is on the page, for "Explain this page": its title, sections, buttons and words, without the learner's name */
function pageText(): string {
  const main = document.getElementById('main');
  if (!main) return '';
  const name = (S.get().profile.name || '').trim();
  const clean = (t: string | null) => {
    t = String(t || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (name.length > 1) t = t.split(name).join('the student');
    return t.replace(/@[\w.-]+/g, '@user');
  };
  const h = main.querySelector('h1'),
    title = clean(h ? h.textContent : document.title);
  const heads = [
    ...new Set([...main.querySelectorAll('h2, h3')].map((x) => clean(x.textContent)).filter((t) => t && t.length < 80)),
  ].slice(0, 10);
  const btns = [
    ...new Set(
      [...main.querySelectorAll<HTMLElement>('button, a.btn, a.chip-btn, [role="tab"]')]
        .map((b) => clean(b.getAttribute('aria-label') || b.textContent))
        .filter((t) => t && t.length < 40),
    ),
  ].slice(0, 14);
  // biome-ignore lint/performance/useDomNodeTextContent: only the words shown on the page, as a learner reads them
  const words = clean(main.innerText).slice(0, 1000);
  return (
    `On Procademy, the student is looking at the page "${title}".` +
    (heads.length ? ` Its sections: ${heads.join('; ')}.` : '') +
    (btns.length ? ` Its buttons and links: ${btns.join('; ')}.` : '') +
    ` What it shows: ${words}`
  );
}
const PAGE_ASK =
  'The student wants to know what this page is for and how to use it. Explain it in a few short steps: what the page is for, what its main parts and buttons do, and a good first thing to try.';
/* ---------- answers a little at a time ----------
   A long answer arrives in steps: numbered steps (or "Step 1", "Step 2" paragraphs) show one at a time with
   Next step, and any other long answer shows its first part with Show more. The state is kept on the message,
   so a redraw keeps what was opened. */
/** a step: a list item, or a paragraph that starts "Step 2" or "2." (with a space after it, so 1.5 is a number) */
const isStep = (el: Element) => el.tagName === 'LI' || /^\s*(step\s*\d+|\d+[.)](\s|$))/i.test(el.textContent || '');
function pace(el: PacedEl | null, m: TutorMsg | null | undefined): void {
  if (!el || !m || m.pending || !m.content || m.pic) return;
  el.querySelectorAll(':scope > .pace').forEach((x) => x.remove());
  const units: HTMLElement[] = [];
  [...(el.children as HTMLCollectionOf<HTMLElement>)].forEach((c) => {
    if (c.tagName === 'OL') [...(c.children as HTMLCollectionOf<HTMLElement>)].forEach((li) => units.push(li));
    else if (!c.matches('.ai-actions, .tmsg-via, .ai-verify, .ai-row, .ai-foot, .ai-why, .ai-thanks, .pace'))
      units.push(c);
  });
  units.forEach((u) => {
    u.hidden = false;
  });
  const steps = units.filter(
    (u) => (u.tagName === 'LI' && u.parentElement!.tagName === 'OL') || (u.tagName === 'P' && isStep(u)),
  );
  let cut = -1,
    label = '';
  if (steps.length >= 3 && !m.paceAll) {
    const shown = Math.max(1, Math.min(m.paceStep || 1, steps.length));
    if (shown < steps.length) {
      cut = units.indexOf(steps[shown - 1]!);
      label = `<button type="button" class="chip-btn" data-pace="next">Next step (${shown + 1} of ${steps.length})</button><button type="button" class="chip-btn" data-pace="all">Show all steps</button>`;
    }
  } else if (!m.paceAll && units.length > 3 && (m.content || '').length > 900) {
    let len = 0;
    for (let k = 0; k < units.length; k++) {
      len += (units[k]!.textContent || '').length;
      if (k >= 1 && len > 420) {
        cut = k;
        break;
      }
    }
    if (cut >= 0 && cut < units.length - 1)
      label = '<button type="button" class="chip-btn" data-pace="all">Show more</button>';
    else cut = -1;
  }
  if (cut < 0) return;
  units.forEach((u, k) => {
    if (k > cut) u.hidden = true;
  });
  el.__pace = m;
  const before = el.querySelector(':scope > .ai-verify, :scope > .ai-row, :scope > .ai-actions, :scope > .ai-foot'); // Next step sits right under the steps
  if (before) before.insertAdjacentHTML('beforebegin', `<div class="pace">${label}</div>`);
  else el.insertAdjacentHTML('beforeend', `<div class="pace">${label}</div>`);
}
document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-pace]');
  if (!b) return;
  const el = b.closest('.pace') && (b.closest('.pace')!.parentElement as PacedEl | null),
    m = el && el.__pace;
  if (!m) return;
  if (b.dataset.pace === 'next') m.paceStep = (m.paceStep || 1) + 1;
  else m.paceAll = true;
  pace(el, m);
});
/** follow-ups under an answer: more detail, a picture, a question to try */
const MORE: [string, string | null][] = [
  ['Explain more', 'Explain that in more detail, step by step.'],
  ['Show me a picture', null],
  ['A practice question', 'Give me one practice question like this. Please don’t tell me the answer until I reply.'],
];
/** "Show me a picture" asks for one of what the conversation is about: a drawing for math, a picture otherwise */
function pictureAsk(msgs: TutorMsg[] | null | undefined): string {
  const u = [...(msgs || [])]
    .reverse()
    .find(
      (x) =>
        x.role === 'user' && x.content && !/^(explain that|show me a picture|give me one practice)/i.test(x.content),
    );
  const about = u
    ? u.content
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/[?.!]+$/, '')
        .replace(/^(what|who|how|why|when|where)\s+(is|are|was|were|do|does|did|can)\s+(i\s+|we\s+|you\s+)?/i, '')
        .replace(/^(please\s+)?(explain|tell me about|describe|show me)\s+/i, '') || 'this'
    : 'this';
  return `Show me a picture of ${about.length > 90 ? about.slice(0, 87) + '…' : about}`;
}
/* ---------- under each answer: follow-ups that fit it, tools set up for it, what Procademy checked ----------
   Shared by the panel and the tutor's own page. */
const tsvg = (d: string, size?: number) =>
  `<svg viewBox="0 0 24 24" width="${size || 16}" height="${size || 16}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON_UP = tsvg(
  '<path d="M7 11v9H4.5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM7 11l4-7.5a2 2 0 0 1 2.6 1.7L13 10h5.6a2 2 0 0 1 2 2.3l-1.2 6.4a2 2 0 0 1-2 1.3H7"/>',
);
const ICON_DOWN = tsvg(
  '<path d="M17 13V4h2.5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1zM17 13l-4 7.5a2 2 0 0 1-2.6-1.7L11 14H5.4a2 2 0 0 1-2-2.3l1.2-6.4a2 2 0 0 1 2-1.3H17"/>',
);
const ICON_COPY = tsvg(
  '<path d="M9 9V5.5A1.5 1.5 0 0 1 10.5 4h8A1.5 1.5 0 0 1 20 5.5v8a1.5 1.5 0 0 1-1.5 1.5H15"/><rect x="4" y="9" width="11" height="11" rx="1.5"/>',
);
const ICON_SAY = tsvg(
  '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.5a7.8 7.8 0 0 1 0 11"/>',
);
const ICON_AGAIN = tsvg(
  '<path d="M19.5 10.5A7.8 7.8 0 0 0 5.6 7.6L4 9.5M4 5v4.5h4.5M4.5 13.5a7.8 7.8 0 0 0 13.9 2.9l1.6-1.9M20 19v-4.5h-4.5"/>',
);
const ICON_CHECK = tsvg('<path d="m5 12.5 4.2 4.2L19 7"/>', 15),
  ICON_CROSS = tsvg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 15);
const ICON_TOOL = {
  graph: tsvg('<path d="M4 4v16h16"/><path d="M7 16c2.5-.5 3.5-8 6.5-8S16 13 20 12"/>', 15),
  steps: tsvg('<path d="M5 6h14M5 12h10M5 18h6"/>', 15),
  calc: tsvg(
    '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
    15,
  ),
  fraction: tsvg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6.4 5.6"/>', 15),
};

/** glossary words (src/practice/words.ts) in a text: the longest names first; harder words first when asked */
let gloss: { re: RegExp; by: Map<string, GlossWord> } | null = null;
function glossaryIn(text: unknown, max?: number, hardFirst?: boolean): GlossWord[] {
  const W = window.WORDS;
  if (!W || !text) return [];
  if (!gloss) {
    const names: [string, GlossWord][] = [];
    W.LIST.filter((w) => w.link).forEach((w) => [w.term].concat(w.also).forEach((n) => names.push([n, w])));
    names.sort((a, b) => b[0].length - a[0].length);
    gloss = {
      re: new RegExp(
        `(^|[^A-Za-z0-9-])(${names.map(([n]) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9-])`,
        'gi',
      ),
      by: new Map(names.map(([n, w]) => [n.toLowerCase(), w])),
    };
  }
  const found: GlossWord[] = [],
    seen = new Set<string>();
  String(text)
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(gloss.re, (m: string, _pre: string, name: string) => {
      const w = gloss!.by.get(name.toLowerCase());
      if (w && !seen.has(w.id)) {
        seen.add(w.id);
        found.push(w);
      }
      return m;
    });
  const g = learnerGrade();
  if (hardFirst)
    found.sort(
      (a, b) =>
        ((b.grade >= g - 2) as unknown as number) - ((a.grade >= g - 2) as unknown as number) || b.grade - a.grade,
    );
  return found.slice(0, max || 3);
}
/** underline a few glossary words in an answer (tap one for its meaning): the ones near the learner's grade first */
function glossaryLinks(el: HTMLElement | null, max?: number): void {
  if (!el || !window.VOCAB || !VOCAB.linkify) return;
  try {
    VOCAB.linkify(el);
  } catch {
    return;
  }
  const terms = [...el.querySelectorAll<HTMLElement>('.term[data-word]')];
  if (!terms.length) return;
  const g = learnerGrade(),
    W = window.WORDS;
  const rank = (b: HTMLElement) => {
    const w = W && W.byId[b.dataset.word!];
    return w ? (w.grade >= g - 2 ? 100 : 0) + w.grade : 0;
  };
  const keep = new Set(
    terms
      .slice()
      .sort((a, b) => rank(b) - rank(a))
      .slice(0, max || 4),
  );
  terms.forEach((b) => {
    if (!keep.has(b)) b.replaceWith(document.createTextNode(b.textContent!));
    else b.title = 'What this word means';
  });
}
/** the learner's grade, for pitching words and examples (null when it isn't known) */
function learnerGrade(): number {
  const p = S.get().profile,
    A = window.ACADEMY;
  if (p.grade != null) return Number(p.grade);
  const c = p.cpm,
    book = c && A && A.cpmById && A.cpmById(c.book);
  if (book && book.grade != null) return book.grade as number;
  const co = A && (p.enrolled || []).map((id) => A.courseById(id)).filter(Boolean)[0];
  return co && co.grade != null ? co.grade : 7;
}

/** follow-ups that fit this answer: a hint for its "Try this", why its hardest step works, a word it used,
    the same idea with new numbers (or, away from math, an example and a quick quiz) */
function followUps(m: TutorMsg | null | undefined, question: unknown): FollowUp[] {
  const c = String((m && m.content) || ''),
    q = String(question || ''),
    out: FollowUp[] = [];
  const add = (label: string, ask: string) => {
    if (out.length < 3 && !out.some((x) => x.ask === ask)) out.push({ label, ask });
  };
  if (/^\s*(\*\*)?try this/im.test(c))
    add('Hint for “Try this”', 'Give me a hint for the question you asked me to try, without telling me the answer.');
  const steps = c
    .split('\n')
    .map((l) => /^\s*(\d+)[.)]\s+(.*)$/.exec(l))
    .filter(Boolean) as RegExpExecArray[];
  if (steps.length >= 3) {
    const hard = steps.slice(1).sort((a, b) => b[2]!.length - a[2]!.length)[0]!;
    add(`Why step ${hard[1]}?`, `Why does step ${hard[1]} work? Explain just that step.`);
  }
  const w = glossaryIn(c + '\n' + q, 1, true)[0];
  if (w) add(`What does “${w.term}” mean?`, `What does “${w.term}” mean? Explain it simply, with an example.`);
  const mathy =
    /\d\s*[-+×x*÷/^=]\s*\d|\b[a-z]\s*=\s*-?\d|\b(solve|equation|graph|fraction|percent|slope|area|angle)\b/i.test(
      q + '\n' + c,
    );
  if (mathy)
    add('Same idea, new numbers', 'Show me the same kind of problem with different numbers, worked out step by step.');
  else {
    add('A real-life example', 'Give me a real-life example of this.');
    add('Quiz me on this', 'Ask me three quick questions about this, one at a time, and wait for my answer each time.');
  }
  return out;
}

/** a tool set up for the question: the graphing calculator, the step checker, the fraction lab or the calculator */
function toolsFor(question: unknown, m: TutorMsg | null | undefined): Tool[] {
  const D = window.DRAW,
    out: Tool[] = [],
    q = plainLatex(String(question || '')).replace(/[−–]/g, '-'); // a question in LaTeX ($2x + 3 = 11$) gets its tools too
  const body = String((m && m.content) || '').replace(/```[\s\S]*?(```|$)/g, ' ');
  if (D && D.relationsIn && D.encode && !(m && m.viz && /^```graph/.test(m.viz))) {
    let rels: string[] = [];
    try {
      rels = D.relationsIn((q + '\n' + body).replace(/\|/g, ' ')).filter(
        (r) => /\by\b|[a-z]\(x\)/.test(r) && !/^\s*-?\d+(\.\d+)?\s*=/.test(r),
      );
    } catch {
      rels = [];
    }
    rels = rels.filter((r, i) => rels.indexOf(r) === i).slice(0, 3);
    if (rels.length)
      out.push({
        label: 'Graph this',
        href: '#/graph/' + D.encode(rels.join('\n')),
        icon: 'graph',
        title: 'Open the graphing calculator with this already in it',
      });
  }
  const eq =
    window.STEPS &&
    STEPS.fromQuestion &&
    (() => {
      try {
        return STEPS.fromQuestion({
          prompt:
            'Solve: ' +
            esc(q).replace(
              /^\s*(please\s+)?((how do i|can you|help me)\s+)?(solve|find)(\s+for\s+[a-z])?\s*:?\s*/i,
              '',
            ),
        });
      } catch {
        return null;
      }
    })();
  if (eq && D && D.encode && /[a-z]/i.test(eq) && !/\by\b/.test(eq))
    out.push({
      label: 'Check my steps',
      href: '#/steps/' + D.encode(eq),
      icon: 'steps',
      title: 'Solve it in the step checker, which checks every line',
    });
  const fr = /(\d+(?:\s+\d+)?\s*\/\s*\d+)\s*([-+×x*÷:])\s*(\d+(?:\s+\d+)?\s*\/\s*\d+)/.exec(q);
  if (fr) {
    const op = (
      { '+': 'add', '-': 'sub', '×': 'mul', x: 'mul', '*': 'mul', '÷': 'div', ':': 'div' } as Record<string, string>
    )[fr[2]!];
    const code = (f: string) =>
      f
        .replace(/\s*\/\s*/, '/')
        .trim()
        .replace(/\s+/g, '-')
        .replace('/', '-');
    out.push({
      label: 'Fraction lab',
      href: `#/fractions/${op}/${code(fr[1]!)}_${code(fr[3]!)}`,
      icon: 'fraction',
      title: 'See it drawn, step by step, in the fraction lab',
    });
  } else {
    const ar = /(?:^|[^\w.])((?:\d|\()[\d.\s()]*(?:[-+×*÷^][\d.()\s]+)+)(?![\w])/.exec(
      q.replace(/(\d)\s*[xX]\s*(\d)/g, '$1×$2'),
    );
    if (ar && /\d\s*[-+×*÷^]\s*[\d(]/.test(ar[1]!) && !/=/.test(q.slice(ar.index, ar.index + ar[0].length + 2)))
      out.push({
        label: 'Calculator',
        href: '#/calc/' + encodeURIComponent(ar[1]!.trim()),
        icon: 'calc',
        title: 'Work it out on the calculator, which shows the order of operations',
      });
  }
  return out.slice(0, 2);
}
const toolsHtml = (question: unknown, m: TutorMsg | null | undefined): string =>
  toolsFor(question, m)
    .map(
      (t) =>
        `<a class="chip-btn ai-tool" href="${M.esc(t.href)}" title="${esc(t.title)}">${ICON_TOOL[t.icon] || ''}${esc(t.label)}</a>`,
    )
    .join('');

/* ---------- what Procademy checked in an answer ----------
   Every "this = that" with numbers only (3/4 + 1/6 = 11/12, 2(3) + 1 = 7) is worked out again with Procademy's
   own calculator (DRAW.compile, which never evals). An answer built on a practice question's checked steps
   says so too. A slip is flagged, with Procademy's result. The scan reads only digits and math signs, so a piece
   it can't see whole (2x + 5 - 5 = 13 - 5, f(2) = 7, 3 × 4 = 2n) is left alone rather than flagged. */
function numValue(expr: unknown): number | null {
  const D = window.DRAW;
  if (!D || !D.compile) return null;
  const e = String(expr)
    .replace(/[−–]/g, '-')
    .replace(/×/g, '*')
    .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, '($1+$2/$3)')
    // 3/4 ÷ 1/2 divides by the whole fraction 1/2, as in school, not by 1 and then by 2
    .replace(/÷\s*(\(?\d+(?:\.\d+)?\)?\s*\/\s*\(?\d+(?:\.\d+)?\)?)(?!\s*[\^(\d])/g, '÷($1)')
    .replace(/÷/g, '/')
    .replace(/([√∛])\s*(\d+(?:\.\d+)?)/g, '$1($2)')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/∛\s*\(/g, 'cbrt(');
  // numbers side by side ("1 000", "4. 4") are no product anyone wrote
  if (!/\d/.test(e) || /[\d.]\s+[\d.]/.test(e) || /[a-z]/i.test(e.replace(/sqrt|cbrt/g, ''))) return null;
  try {
    const v = (D.compile(e) as unknown as (x: number) => number)(0);
    return typeof v === 'number' && isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
const OPS_RE = /[-+*/×÷^√∛π!]|\d\s*\(|\)\s*\d|\)\s*\(/;
const CALC_SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const CALC_FRACS: Record<string, string> = {
  '½': '1/2',
  '⅓': '1/3',
  '⅔': '2/3',
  '¼': '1/4',
  '¾': '3/4',
  '⅕': '1/5',
  '⅛': '1/8',
  '⅜': '3/8',
  '⅝': '5/8',
  '⅞': '7/8',
};
/** how many decimal places a plain decimal has (0 for anything else) */
function places(x: string): number {
  const m = /^-?\d*\.(\d+)$/.exec(x);
  return m ? m[1]!.length : 0;
}
/** whether x, worked out exactly, matches y as written: whole numbers exactly; y written to `dec` decimal places as
    the correctly rounded value (a half rounds away from zero), or as the first digits of a repeating decimal
    (trunc: 0.666...); anything else to within a billionth of its size */
function agrees(x: number, y: number, dec: number | null, trunc = false): boolean {
  if (Number.isInteger(x) && Number.isInteger(y) && Math.abs(x) < 2 ** 53) return x === y;
  if (dec == null) return Math.abs(x - y) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y));
  const unit = Math.pow(10, -dec),
    d = Math.abs(x - y),
    eps = 1e-9 * Math.max(1, Math.abs(x));
  if (trunc) return d < unit + eps;
  return d < unit / 2 - eps || (Math.abs(d - unit / 2) <= eps && Math.abs(y) > Math.abs(x));
}
/** an exact side written again with rounded decimals (√2 × 3 = 1.41 × 3, 1/3 + 1/2 = 0.33 + 0.5): equal to within
    half a unit in the last place of each rounded number, scaled by the size of the result */
function roundedAgain(a: string, b: string, va: number, vb: number): boolean {
  const lits = (t: string) => t.match(/\d*\.\d+/g) || [];
  const la = lits(a),
    lb = lits(b);
  const [rounded, exact, v]: [string[], string, number] =
    lb.length && !la.length ? [lb, a, va] : la.length && !lb.length ? [la, b, vb] : [[], '', 0];
  if (!rounded.length || !/[√∛π/÷]/.test(exact)) return false;
  const p = Math.max(...rounded.map((t) => t.split('.')[1]!.length));
  return Math.abs(va - vb) <= rounded.length * 0.5 * Math.pow(10, -p) * Math.max(1, Math.abs(v));
}
/** the numeric equalities in an answer: [{ text, ok, right }] (right: Procademy's result for the side with the work) */
function checkCalcs(content: unknown): CalcCheck[] {
  const s = String(content || '')
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/~~[\s\S]*?~~/g, ' ') // struck through: a mistake shown on purpose
    .replace(/\*\*|__|`/g, ' ')
    .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, '') // list markers ("- ", "2. ", "1) "), not a minus or a number
    .replace(/(^|[\s(])\*(?=[^\s*])|([^\s*])\*(?=[\s).,;:!?]|$)/g, '$1$2 ') // *italic*
    .replace(/−/g, '-')
    .replace(/(?<!\d)–|–(?!\d)/g, '-') // an en dash between two numbers is a range (1990–2000), not a minus
    .replace(/\\times|[·⋅∙]/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/⁄/g, '/')
    .replace(/\[/g, '(')
    .replace(/]/g, ')')
    .replace(/[\u00a0\u2009\u202f]/g, ' ')
    .replace(/\bsqrt\s*(?=[\d(])/gi, '√') // a root written as a word keeps its root (the runs below have no letters)
    .replace(/\bcbrt\s*(?=[\d(])/gi, '∛')
    .replace(/³√/g, '∛')
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => {
      const p = [...m].map((c) => (c === '⁻' ? '-' : CALC_SUPS.indexOf(c))).join('');
      return /^\d+$/.test(p) ? '^' + p : '^(' + p + ')';
    })
    // a repeating decimal with a bar (0.6̅, 0.16̅): its first digits, then "..."
    .replace(/(\d+\.\d*?)((?:\d\u0305)+)/g, (_m, pre: string, bar: string) => {
      const r = bar.replace(/\u0305/g, '');
      return pre + r.repeat(Math.ceil(6 / r.length)) + '...';
    })
    .replace(/(\d)\s*([½⅓⅔¼¾⅕⅛⅜⅝⅞])/g, (_m, n: string, f: string) => `${n} ${CALC_FRACS[f]}`)
    .replace(/[½⅓⅔¼¾⅕⅛⅜⅝⅞]/g, (f) => CALC_FRACS[f]!)
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\b/gi, '$1/100 ×') // 15% of 200
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1') // 1,000,000
    .replace(/([\d)])\s*[xX]\s*(?=[\d(])/g, '$1×')
    // "Great job!" and "= 4!" end a sentence; 5! = 120 is a factorial
    .replace(/(?<![\d)])!|([\d)])!(?![ \t]*[=×*÷/+\-^)(!])/g, '$1;')
    .replace(/(?<!\.)\.(?=\s|$)/g, ';') // a full stop ends the sentence ("0.333..." keeps its dots)
    .replace(/\^\{([^}]*)\}/g, '^($1)');
  const all: CalcCheck[] = [];
  for (const m of s.matchAll(/[\d.()+\-×*÷/^√∛π!= ]+/g)) {
    const run = m[0],
      at = m.index ?? 0;
    if (all.length >= 100 || !run.includes('=')) continue;
    const before = s.slice(0, at),
      after = s.slice(at + run.length),
      segs = run.split('=').map((x) => x.trim()),
      n = segs.length - 1,
      prev = before.slice(-1),
      next = after.slice(0, 1);
    // the first piece goes on from something the scan can't see: 2x + 5 - 5, f(2), 6:4, the sum of 3 and 4
    const head =
      /^(?:[+×*÷/^!]|-\s)/.test(segs[0]!) ||
      (!run.startsWith(' ') && !!prev && !/[\s(,;:"'“‘*]/.test(prev)) ||
      (!run.startsWith(' ') && /[\d)]:$/.test(before)) ||
      /\b(?:of|times|plus|minus|over|by)\s*$/i.test(before) ||
      (/^-?\d+(?:\.\d+)?$/.test(segs[0]!) && /[a-z]\s*$/i.test(before));
    // the last piece goes on into something it can't see: 3 × 4 = 2n, = 10 - x, = 3:2
    const tail =
      /[-+*/×÷^]$/.test(segs[n]!.replace(/[.\s]+$/, '')) ||
      (!/[\s(]$/.test(run) && !!next && !/[\s),;:!?'"”’*%…⋯°|]/.test(next)) ||
      /^:\d/.test(after);
    const pct = after.startsWith('%'),
      rem = /^\s*(?:R|r|rem\.?|remainder)\s*(\d+)\b/.exec(after),
      rounded = /^\s*\(?(?:rounded|to the nearest)\b/i.test(after);
    for (let k = 0; k < n; k++) {
      const end = k + 1 === n;
      if ((k === 0 && head) || (end && tail)) continue;
      const A = trimBal(
          segs[k]!.replace(/^[-+*/×÷^ ]+(?=[\d(√∛π])/, (x) => (x.trim().startsWith('-') ? '-' : '')).replace(
            /[.\s]+$/,
            '',
          ),
        ),
        B = trimBal(segs[k + 1]!.replace(/[.\s]+$/, '').replace(/[-+*/×÷^]+$/, '')),
        a = A.x,
        b = B.x;
      // a ")" cut off the left piece closes a bracket opened before it (x1), (3 + 5)/2)); a "(" cut off the right
      // piece opens one that goes on after it (= (3, 4))
      if (A.endClose || B.startOpen || !a || !b || !/\d/.test(a) || !/\d/.test(b)) continue;
      const opsA = OPS_RE.test(a.replace(/^-/, '')),
        opsB = OPS_RE.test(b.replace(/^-/, ''));
      if (!opsA && !opsB) continue;
      const va = numValue(a),
        vb = numValue(b);
      if (va == null || vb == null) continue;
      if (end && rem) {
        // 17 ÷ 5 = 3 R 2: the whole-number quotient and what is left over
        const q = /^(\d+)\s*[÷/]\s*(\d+)$/.exec(a),
          N = q ? Number(q[1]) : 0,
          D = q ? Number(q[2]) : 0;
        if (!D || !Number.isInteger(vb)) continue;
        const whole = Math.floor(N / D);
        all.push({
          text: `${a} = ${b} R ${rem[1]}`,
          ok: vb === whole && Number(rem[1]) === N % D,
          right: `${whole} R ${N % D}`,
        });
        continue;
      }
      const trunc = /\.{3}$/.test(segs[k + 1]!) || (end && /^[…⋯]/.test(after));
      const pa = places(a),
        pb = places(b);
      // the exact side against the written one (0.33 = 1/3 writes its decimal on the left)
      const [x, y] = pa && !pb ? [vb, va] : [va, vb];
      let ok = agrees(x, y, pa || pb ? Math.max(pa, pb) : end && rounded ? 0 : null, trunc);
      if (!ok && !pa && !pb) ok = roundedAgain(a, b, va, vb);
      if (!ok && end && pct) ok = agrees(va, vb / 100, pb + 2); // 3/4 = 75% (and … × 100 = 20% above)
      all.push({
        text: `${a} = ${b}${trunc ? '...' : ''}${end && pct ? '%' : ''}`,
        ok,
        right:
          end && pct
            ? niceNum(/[×*]\s*100$/.test(a) ? va : va * 100, false, pb) + '%'
            : niceNum(!opsA && opsB ? vb : va, /\//.test(a + b) && !pa && !pb, Math.max(pa, pb)),
      });
    }
  }
  if (all.length <= 12) return all;
  // at most 12 lines under an answer: every one that doesn't match first, then the earliest that do
  const keep = new Set([...all.filter((x) => !x.ok), ...all.filter((x) => x.ok)].slice(0, 12));
  return all.filter((x) => keep.has(x));
}
/** drop unbalanced brackets at either end of a piece of a line, and a label or remark beside it ("(Step 1) 3 + 4",
    "13 (four groups"). endClose: a ")" was cut off its end; startOpen: a "(" was cut off its start */
function trimBal(x: string): { x: string; endClose: boolean; startOpen: boolean } {
  x = x.trim();
  const bal = (t: string) => (t.match(/\(/g) || []).length - (t.match(/\)/g) || []).length;
  let endClose = false,
    startOpen = false;
  while (x && bal(x) > 0 && x[0] === '(') {
    x = x.slice(1).trim();
    startOpen = true;
  }
  while (x && bal(x) < 0 && x[x.length - 1] === ')') {
    x = x.slice(0, -1).trim();
    endClose = true;
  }
  while (x && bal(x) < 0 && /^[^()]*\)/.test(x)) x = x.replace(/^[^()]*\)\s*/, '');
  while (x && bal(x) > 0 && /\([^()]*$/.test(x)) x = x.replace(/\s*\([^()]*$/, '');
  return { x: bal(x) === 0 ? x : '', endClose, startOpen };
}
/** a number as a fraction when it is a simple one and fractions were in play, else a tidy decimal (to six places,
    or two more than the answer wrote), and a very large or small one as 6.02 × 10^23 */
function niceNum(v: number, asFrac: boolean, shown = 0) {
  if (v !== 0 && (Math.abs(v) >= 1e15 || Math.abs(v) < 1e-4)) {
    const [m, e] = v.toExponential(6).split('e');
    return `${Number(m)} × 10^${Number(e)}`;
  }
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  if (asFrac)
    for (let d = 2; d <= 1000; d++) {
      const n = Math.round(v * d);
      if (Math.abs(n / d - v) < 1e-9) return `${n}/${d}`;
    }
  return String(Number(v.toFixed(Math.max(6, shown + 2))));
}
/** after an answer: what Procademy checked (kept on the message, so a saved chat shows it again) */
function verify(m: TutorMsg, ctx: TutorCtx | null | undefined): TutorMsg {
  if (!m || !m.content || m.failed) return m;
  const lines = checkCalcs(m.content),
    grounded = ctx && ctx.question && ctx.steps && ctx.steps.length ? (ctx.answerShown ? 'answer' : 'step') : null;
  if (lines.length || grounded) m.checks = { lines, grounded };
  else delete m.checks;
  return m;
}
/** a calculation in the answer that doesn't match, pointed out under it; when all are right it says nothing */
function checksHtml(m: TutorMsg | null | undefined): string {
  const k = m && m.checks;
  if (!k) return '';
  const bad = k.lines.filter((x) => !x.ok).length,
    n = k.lines.length;
  if (!bad) return '';
  const say = `Procademy checked ${n === 1 ? 'the calculation' : `${n} calculations`} in this answer: ${bad === 1 ? (n === 1 ? 'it doesn’t match' : 'one doesn’t match') : `${bad} don’t match`}`;
  const ground =
    k.grounded === 'answer'
      ? 'Built on Procademy’s checked answer and steps'
      : k.grounded === 'step'
        ? 'Built on Procademy’s checked first step'
        : '';
  const mh = T.mathHtml || esc;
  return `<details class="ai-verify bad" open><summary>${ICON_CROSS}<span>${esc([say, ground].filter(Boolean).join('. '))}</span></summary>
      <ul>${k.lines.map((x) => `<li class="${x.ok ? 'ok' : 'no'}">${x.ok ? ICON_CHECK : ICON_CROSS}<span>${mh(x.text)}${x.ok ? '' : ` <span class="muted">(Procademy gets ${mh(x.right)})</span>`}</span></li>`).join('')}</ul>
      <p class="tiny muted">Procademy redoes each calculation with its own calculator. It doesn’t check words or ideas, so think those through too.</p></details>`;
}

/* ---------- rating an answer: tunes how the tutor explains, on this device ---------- */
const WHY: Record<string, [string, string]> = {
  long: ['Too long', 'keep answers short, under about 100 words, with only the key steps'],
  hard: ['Too hard', 'use simpler words and smaller steps'],
  easy: ['Too easy', 'go a little deeper, with a harder example'],
  off: ['Not what I asked', 'answer exactly what was asked first'],
  wrong: ['Something’s wrong', 'check every calculation carefully before answering'],
};
function rate(m: TutorMsg | null | undefined, v: string, why?: string): void {
  if (!m) return;
  const list = (pref().ratings || []).slice();
  if (why && m.rating === 'down' && list.length && list[list.length - 1]!.v === 'down' && !list[list.length - 1]!.why)
    list[list.length - 1] = Object.assign({}, list[list.length - 1], { why });
  else if (m.rating !== v || why) list.push({ t: Date.now(), v, why: why || '' });
  m.rating = v;
  if (why) m.why = why;
  else delete m.why;
  setPref({ ratings: list.slice(-12) });
}
/** what the last few ratings ask for (the newer of "too hard" and "too easy" wins; a chosen length beats "too long") */
function tuningKeys(): string[] {
  const p = pref();
  if (p.memory === false) return [];
  const r = (p.ratings || []).filter((x) => (x.t || 0) > (p.memoryFrom || 0)).slice(-6),
    keys: string[] = [];
  r.forEach((x) => {
    if (WHY[x.why]) {
      if (x.why === 'hard' || x.why === 'easy') {
        const o = keys.indexOf(x.why === 'hard' ? 'easy' : 'hard');
        if (o >= 0) keys.splice(o, 1);
      }
      if (!keys.includes(x.why)) keys.push(x.why);
    }
  });
  return keys.filter((k) => !(k === 'long' && p.length && p.length !== 'medium'));
}
const tuningText = (): string => {
  const k = tuningKeys();
  return k.length ? k.map((x) => WHY[x]![1]).join('; ') + '.' : '';
};
function rateHtml(m: TutorMsg, i: number): string {
  const up = m.rating === 'up',
    down = m.rating === 'down';
  return `<span class="ai-rate" role="group" aria-label="Was this answer helpful?"><button type="button" class="iconbtn sm rate-btn${up ? ' on' : ''}" data-rate="up" data-i="${i}" aria-pressed="${up}" aria-label="Helpful" title="Helpful">${ICON_UP}</button><button type="button" class="iconbtn sm rate-btn${down ? ' on' : ''}" data-rate="down" data-i="${i}" aria-pressed="${down}" aria-label="Not helpful" title="Not helpful">${ICON_DOWN}</button></span>`;
}
const whyHtml = (m: TutorMsg, i: number): string =>
  m.rating === 'down' && !m.why
    ? `<div class="ai-why" role="group" aria-label="What wasn’t helpful?"><span class="tiny muted">What wasn’t helpful?</span>${Object.keys(
        WHY,
      )
        .map((k) => `<button type="button" class="chip-btn" data-why="${k}" data-i="${i}">${WHY[k]![0]}</button>`)
        .join('')}</div>`
    : m.rating && m.rated
      ? `<p class="tiny muted ai-thanks" role="status">${m.rating === 'up' ? 'Thanks. The tutor will keep explaining this way.' : 'Thanks. The tutor will adjust how it explains.'}</p>`
      : '';
/* ---------- the row that ends every answer: copy, read aloud, rate, another answer, and how long ago it came ---------- */
/** how long ago, in words: "just now", "2 minutes ago", "yesterday" */
function agoWords(t: number, now = Date.now()): string {
  const some = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
  const min = Math.floor((now - t) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return some(min, 'minute');
  const h = Math.floor(min / 60);
  if (h < 24) return some(h, 'hour');
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : some(d, 'day');
}
let agoTimer: ReturnType<typeof setInterval> | 0 = 0;
/** keeps the times on screen right while the chat stays open */
function keepTime(): void {
  agoTimer ||= setInterval(() => {
    document.querySelectorAll<HTMLElement>('.ai-ago').forEach((el) => {
      const words = agoWords(Number(el.dataset.at));
      if (el.textContent !== words) el.textContent = words;
    });
  }, 15000);
}
function rowHtml(m: TutorMsg, i: number): string {
  const btn = (attrs: string, label: string, icon: string, cls = '') =>
    `<button type="button" class="iconbtn sm row-btn${cls}" ${attrs} aria-label="${label}" title="${label}">${icon}</button>`;
  const say =
    m.content && window.COACH && COACH.canSpeak()
      ? btn(`data-say="${esc(T.render(m.content))}"`, 'Read this answer aloud', ICON_SAY, ' say-btn')
      : '';
  if (m.at) keepTime();
  const time = m.at
    ? `<time class="ai-ago" data-live data-at="${m.at}" datetime="${new Date(m.at).toISOString()}" title="${esc(new Date(m.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}">${agoWords(m.at)}</time>`
    : '';
  return `<div class="ai-row">${btn(`data-copy="${i}"`, 'Copy', ICON_COPY)}${say}${rateHtml(m, i)}${btn(`data-redo="${i}"`, 'Get another answer', ICON_AGAIN)}${time}</div>`;
}
/** wire the row's Copy and Get another answer inside el; redo(i) asks answer i's question again */
function wireRow(el: ParentNode, msgs: TutorMsg[], redo: (i: number) => void): void {
  el.querySelectorAll<HTMLElement>('.ai-row [data-copy]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = msgs[Number(b.dataset.copy)];
      if (!m) return;
      void copyText(m).then((ok) => {
        if (!ok) return toast('Couldn’t copy');
        b.innerHTML = ICON_CHECK;
        b.classList.add('on');
        b.setAttribute('aria-label', 'Copied');
        setTimeout(() => {
          b.innerHTML = ICON_COPY;
          b.classList.remove('on');
          b.setAttribute('aria-label', 'Copy');
        }, 1500);
      });
    }),
  );
  el.querySelectorAll<HTMLElement>('[data-redo]').forEach((b) =>
    b.addEventListener('click', () => redo(Number(b.dataset.redo))),
  );
}
/** how to ask answer i's question again. The newest answer is replaced (from: its question's place); an older one
    is asked again at the end, so nothing said since is lost */
function redoPlan(msgs: TutorMsg[], i: number): { q: string; opts: AgainOpts } | null {
  const u = msgs[i - 1];
  const m = msgs[i];
  const last = i === msgs.length - 1 && u?.role === 'user';
  const asked = last
    ? u
    : msgs
        .slice(0, i)
        .reverse()
        .find((x) => x.role === 'user');
  if (!m || !asked) return null;
  return {
    q: asked.content,
    opts: {
      prefer: T.PROVIDERS.map((p) => p.id).filter((id) => id !== (m.via || T.lastProvider)),
      files: asked.files || [],
      from: last ? i - 1 : undefined,
    },
  };
}
export interface AgainOpts {
  prefer?: string[];
  /** the files the question came with, in place of the ones waiting by the box */
  files?: ChatFile[];
  /** the place of the question this one replaces, with its answer */
  from?: number;
}
const KEPT = 'No new answer this time. Your last one is still here.';
/** wire rating buttons inside el; msgs is the list the index refers to; after() saves and redraws */
function wireRating(el: ParentNode, msgs: TutorMsg[], after: (m: TutorMsg) => void): void {
  el.querySelectorAll<HTMLElement>('[data-rate]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = msgs[Number(b.dataset.i)];
      if (!m) return;
      const v = b.dataset.rate!;
      if (m.rating === v && !(v === 'down' && !m.why)) {
        m.rating = null;
        delete m.why;
        delete m.rated;
        after(m);
        return;
      }
      rate(m, v);
      m.rated = v === 'up';
      after(m);
    }),
  );
  el.querySelectorAll<HTMLElement>('[data-why]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = msgs[Number(b.dataset.i)];
      if (!m) return;
      rate(m, 'down', b.dataset.why);
      m.rated = true;
      after(m);
    }),
  );
}

/* ---------- copying an answer: as text, or as a picture to paste anywhere ---------- */
/** an answer as plain text: no markdown marks, and each drawing named in words */
function plainAnswer(m: TutorMsg): string {
  const P = window.PICTURES,
    D = window.DRAW;
  const draw = (b: string) => {
    const d = (P && P.describe && P.describe(b)) || (D && D.describe ? D.describe(b) : '');
    return d ? `[A drawing: ${d.split('. ')[0]}]` : '[A drawing]';
  };
  let s = (m.viz ? draw(m.viz) + '\n\n' : '') + String(m.content || '');
  s = s.replace(/```[\w-]*\n[\s\S]*?(```|$)/g, (b) => draw(b.replace(/```$/, '') + (/```$/.test(b) ? '```' : '\n```')));
  return s
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
function copyText(m: TutorMsg): Promise<boolean> {
  const t = plainAnswer(m);
  try {
    return navigator.clipboard.writeText(t).then(
      () => true,
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}
/** a picture of an answer (PNG), drawn on a canvas: the question, the answer with its drawings, in light colors */
const LIGHT =
  '--surface:#ffffff;--surface-2:#f1f3f6;--ink:#21242c;--muted:#5f6672;--line:#dfe3e8;--line-strong:#c7cdd5;--primary:#1865f2;--primary-ink:#1458d6;--primary-soft:#e8f0fe;--tint:#e8f0fe;--tint-2:#d6e4fd;--vz1:#2d6fe0;--vz2:#d2403a;--vz3:#23894a;--vz4:#7448d0;--vz5:#dd7410;--vz6:#2a2e38;--ok-ink:#0b7a43;--bad:#d93025;--on-primary:#ffffff';
async function answerPicture(m: TutorMsg, question: unknown): Promise<Blob> {
  const box = document.createElement('div');
  box.className = 'tmsg assistant tutor-shot';
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText =
    LIGHT + ';position:fixed;left:-12000px;top:0;width:640px;max-width:none;background:#fff;color:#21242c;';
  box.innerHTML = T.render(m.content, Object.assign({}, m, { pic: null }));
  document.body.appendChild(box);
  try {
    return await paintAnswer(box, question);
  } finally {
    box.remove();
  }
}
function svgToImage(svg: SVGSVGElement): Promise<{ img: HTMLImageElement; w: number; h: number } | null> {
  return new Promise((res) => {
    try {
      const clone = svg.cloneNode(true) as SVGSVGElement,
        src = [svg as Element].concat([...svg.querySelectorAll('*')]),
        dst = [clone as Element].concat([...clone.querySelectorAll('*')]) as SVGElement[];
      src.forEach((el, k) => {
        const cs = getComputedStyle(el),
          d = dst[k]!;
        if (cs.display === 'none') {
          d.remove();
          return;
        }
        [
          'fill',
          'stroke',
          'stroke-width',
          'stroke-dasharray',
          'stroke-linecap',
          'stroke-linejoin',
          'opacity',
          'fill-opacity',
          'stroke-opacity',
          'font-size',
          'font-weight',
          'paint-order',
        ].forEach((p) => d.style.setProperty(p, cs.getPropertyValue(p)));
        d.style.setProperty('font-family', 'Arial, Helvetica, sans-serif');
      });
      const vb = (svg.getAttribute('viewBox') || '0 0 400 300').split(/\s+/).map(Number);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', vb[2] as unknown as string);
      clone.setAttribute('height', vb[3] as unknown as string);
      const img = new Image();
      img.onload = () => res({ img, w: vb[2]!, h: vb[3]! });
      img.onerror = () => res(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    } catch {
      res(null);
    }
  });
}
/** the text of an element as runs of plain and bold text, with math written out (3/4, x², √2) */
const SUPD: Record<string, string> = {
  0: '⁰',
  1: '¹',
  2: '²',
  3: '³',
  4: '⁴',
  5: '⁵',
  6: '⁶',
  7: '⁷',
  8: '⁸',
  9: '⁹',
  '-': '⁻',
};
/** a part of a fraction or a root as it must be written on one line: in brackets unless it is one number or one
    letter (perhaps with a power), so 2a, -6 and x + 1 keep their brackets */
const grouped = (t: string) => (/^(\d+(\.\d+)?|[a-zA-Zπθ])[²³⁰¹⁴-⁹⁻]*$/.test(t.trim()) ? t.trim() : `(${t.trim()})`);
const supText = (t: string) => (/^-?\d+$/.test(t) ? [...t].map((c) => SUPD[c]).join('') : `^(${t})`);
/** laid-out math written back on one line, keeping what it means: (2 + √7)/3, not 2 + √7/3; √(4² − 4ac), not √42 − 4ac */
function mathPlain(node: Node): string {
  if (node.nodeType === 3) return node.nodeValue || '';
  if (!(node instanceof Element) || node.matches('.visually-hidden')) return '';
  const part = (sel: string) => {
    const p = node.querySelector(`:scope > ${sel}`);
    return p ? grouped(mathPlain(p)) : '';
  };
  if (node.matches('.frac')) return `${part('.num')}/${part('.den')}`;
  if (node.matches('.sqrt')) return `√${part('.rad')}`;
  const inner = [...node.childNodes].map(mathPlain).join('');
  return node.tagName === 'SUP' ? supText(inner) : inner;
}
function runsOf(el: Element, bold: boolean, out?: Run[]): Run[] {
  out = out || [];
  (el.childNodes as NodeListOf<Element>).forEach((n) => {
    if (n.nodeType === 3) {
      if (n.nodeValue) out!.push({ t: n.nodeValue, b: bold });
      return;
    }
    if (n.nodeType !== 1 || n.matches('button:not(.term), .visually-hidden, .pace, .ai-actions')) return;
    if (n.matches('.frac, .sqrt, sup')) {
      out!.push({ t: mathPlain(n), b: bold });
      return;
    }
    if (n.tagName === 'BR') {
      out!.push({ t: '\n', b: bold });
      return;
    }
    runsOf(n, bold || n.tagName === 'B' || n.tagName === 'STRONG', out);
  });
  return out;
}
async function paintAnswer(box: HTMLElement, question: unknown): Promise<Blob> {
  const PAD = 36,
    WID = 720,
    TW = WID - PAD * 2,
    K = 2;
  const C = { ink: '#21242c', muted: '#5f6672', primary: '#1458d6', tint: '#e8f0fe', line: '#dfe3e8' };
  const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
  const items: PaintItem[] = []; // { kind: 'text', runs, size, indent, prefix, bg } | { kind: 'img', img, w, h } | { kind: 'gap', h }
  const walk = (parent: Element): void =>
    [...parent.children].forEach((el) => {
      if (el.matches('.pace, .ai-actions, .tmsg-via, .ai-verify, button')) return;
      const svg = el.matches('figure, .viz') ? el.querySelector('svg') : null;
      if (el.matches('figure, .viz')) {
        if (svg) items.push({ kind: 'svg', svg });
        else if (el.querySelector('img'))
          items.push({
            kind: 'text',
            runs: [{ t: '[A picture: ' + (el.querySelector('img')!.alt || '') + ']', b: false }],
            size: 15,
          });
        return;
      }
      if (el.tagName === 'H4') items.push({ kind: 'text', runs: runsOf(el, true), size: 18, gapAbove: 8 });
      else if (el.tagName === 'P')
        items.push({
          kind: 'text',
          runs: runsOf(el, false),
          size: 16,
          bg: el.classList.contains('md-try') ? C.tint : null,
        });
      else if (el.tagName === 'OL' || el.tagName === 'UL')
        [...el.children].forEach((li, k) =>
          items.push({
            kind: 'text',
            runs: runsOf(li, false),
            size: 16,
            indent: 26,
            prefix: el.tagName === 'OL' ? `${(Number(el.getAttribute('start')) || 1) + k}.` : '•',
          }),
        );
      else if (el.matches('.md-table'))
        el.querySelectorAll('tr').forEach((tr) =>
          items.push({
            kind: 'text',
            runs: [
              {
                t: [...tr.children].map((td) => td.textContent!.trim()).join('   |   '),
                b: tr.parentElement!.tagName === 'THEAD',
              },
            ],
            size: 15,
          }),
        );
      else if (el.tagName === 'PRE') items.push({ kind: 'text', runs: [{ t: el.textContent!, b: false }], size: 14 });
      else if (el.children.length) walk(el);
      else if (el.textContent!.trim()) items.push({ kind: 'text', runs: runsOf(el, false), size: 16 });
    });
  walk(box);
  for (const it of items)
    if (it.kind === 'svg') {
      const r = await svgToImage(it.svg!);
      if (r) Object.assign(it, { kind: 'img' }, r);
      else Object.assign(it, { kind: 'text', runs: [{ t: '[A drawing]', b: false }], size: 15 });
    }
  const meas = document.createElement('canvas').getContext('2d')!;
  const font = (size: number, b: boolean) => `${b ? 700 : 400} ${size}px ${FONT}`;
  /** wrap runs into lines of words: [{ words: [{ t, b, x }] }] */
  const layout = (runs: Run[], size: number, width: number) => {
    const lines: Word[][] = [[]];
    let x = 0;
    runs.forEach((r) =>
      String(r.t)
        .split(/(\s+)/)
        .forEach((tok) => {
          if (!tok) return;
          if (/\n/.test(tok)) {
            lines.push([]);
            x = 0;
            return;
          }
          if (/^\s+$/.test(tok)) {
            if (x > 0) {
              meas.font = font(size, r.b);
              x += meas.measureText(' ').width;
            }
            return;
          }
          meas.font = font(size, r.b);
          const w = meas.measureText(tok).width;
          if (x > 0 && x + w > width) {
            lines.push([]);
            x = 0;
          }
          lines[lines.length - 1]!.push({ t: tok, b: r.b, x });
          x += w;
        }),
    );
    return lines.filter((l, k) => l.length || k === 0);
  };
  const q = String(question || '')
    .replace(/\s+/g, ' ')
    .trim();
  const qLines = q ? layout([{ t: q.length > 240 ? q.slice(0, 237) + '…' : q, b: true }], 17, TW) : [];
  let H = PAD + 22 + (qLines.length ? qLines.length * 24 + 14 : 0) + 16;
  items.forEach((it) => {
    if (it.kind === 'img') {
      it.dw = Math.min(TW, it.w!);
      it.dh = (it.h! * it.dw) / it.w!;
      if (it.dh > 460) {
        it.dw *= 460 / it.dh;
        it.dh = 460;
      }
      H += it.dh + 14;
      return;
    }
    it.lines = layout(it.runs!, it.size!, TW - (it.indent || 0) - (it.bg ? 24 : 0));
    it.lh = Math.round(it.size! * 1.5);
    H += (it.gapAbove || 0) + it.lines.length * it.lh + (it.bg ? 16 : 0) + 10;
  });
  H += 34 + PAD;
  const cv = document.createElement('canvas');
  cv.width = WID * K;
  cv.height = Math.round(H * K);
  const g = cv.getContext('2d')!;
  g.scale(K, K);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, WID, H);
  g.textBaseline = 'alphabetic';
  let y = PAD;
  g.fillStyle = C.primary;
  g.font = font(13, true);
  g.fillText('PROCADEMY TUTOR', PAD, y + 12);
  y += 22;
  if (qLines.length) {
    g.fillStyle = C.ink;
    qLines.forEach((l) => {
      y += 24;
      l.forEach((wd) => {
        g.font = font(17, true);
        g.fillText(wd.t, PAD + wd.x, y - 6);
      });
    });
    y += 14;
  }
  g.fillStyle = C.line;
  g.fillRect(PAD, y, TW, 1.5);
  y += 16;
  items.forEach((it) => {
    if (it.kind === 'img') {
      g.drawImage(it.img!, PAD + (TW - it.dw!) / 2, y, it.dw!, it.dh!);
      y += it.dh! + 14;
      return;
    }
    y += it.gapAbove || 0;
    const h = it.lines!.length * it.lh! + (it.bg ? 16 : 0);
    if (it.bg) {
      g.fillStyle = it.bg;
      g.beginPath();
      if (g.roundRect) g.roundRect(PAD, y, TW, h, 10);
      else g.rect(PAD, y, TW, h);
      g.fill();
    }
    const x0 = PAD + (it.indent || 0) + (it.bg ? 12 : 0);
    let ly = y + (it.bg ? 8 : 0);
    it.lines!.forEach((l, k) => {
      ly += it.lh!;
      if (k === 0 && it.prefix) {
        g.fillStyle = C.primary;
        g.font = font(it.size!, true);
        g.fillText(it.prefix, PAD + 2, ly - it.lh! * 0.28);
      }
      g.fillStyle = C.ink;
      l.forEach((wd) => {
        g.font = font(it.size!, wd.b);
        g.fillText(wd.t, x0 + wd.x, ly - it.lh! * 0.28);
      });
    });
    y += h + 10;
  });
  g.fillStyle = C.line;
  g.fillRect(PAD, y + 4, TW, 1);
  g.fillStyle = C.muted;
  g.font = font(12, false);
  g.fillText(
    'From the Procademy tutor · ' +
      new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }),
    PAD,
    y + 24,
  );
  return new Promise<Blob>((res, rej) => {
    try {
      cv.toBlob((b) => (b ? res(b) : rej(new Error('no picture'))), 'image/png');
    } catch (e) {
      rej(e);
    }
  });
}
function download(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}
/** copy an answer as a picture (or, where the browser can't, save it as one) */
async function copyPicture(m: TutorMsg, question: unknown): Promise<'copied' | 'saved' | 'failed'> {
  const made = answerPicture(m, question);
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard || !navigator.clipboard.write)
      throw new Error('no clipboard');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': made })]);
    toast('Copied as a picture. Paste it anywhere.');
    return 'copied';
  } catch {
    try {
      download(await made, 'procademy-answer.png');
      toast('Saved as a picture');
      return 'saved';
    } catch {
      toast('The picture couldn’t be made');
      return 'failed';
    }
  }
}
const toast = (t: string) => {
  if (window.VIEWS) VIEWS.toast(t);
};

/* ---------- when the tutor can't answer: offline, or a service failed. Help at once, never a wait ---------- */
function skillIdOf(title: string | undefined) {
  const A = window.ACADEMY;
  if (!A || !title) return null;
  return (
    Object.keys(A.skills).find(
      (id) => A.whereIs(id) && A.stripTags(A.skills[id]!.title).replace(/\s+/g, ' ').trim() === title,
    ) || null
  );
}
function offlineHelp(ctx: TutorCtx | null | undefined, question: string | undefined, offline?: boolean): string {
  const parts: string[] = [];
  if (ctx && ctx.question && ctx.steps && ctx.steps.length)
    parts.push(
      `<div class="tutor-wait-step"><div class="tiny muted">${ctx.answerShown ? 'Procademy’s checked steps' : 'Procademy’s checked first step'}</div>${ctx.steps.length > 1 ? `<ol>${ctx.steps.map((s) => `<li>${T.mathHtml ? T.mathHtml(s) : esc(s)}</li>`).join('')}</ol>` : T.mathHtml ? T.mathHtml(ctx.steps[0]) : esc(ctx.steps[0])}</div>`,
    );
  const words = glossaryIn([question, ctx && ctx.question, ctx && ctx.skill].filter(Boolean).join('\n'), 3, true);
  if (words.length)
    parts.push(
      `<dl class="help-words">${words.map((w) => `<div><dt><a href="#/words/${w.id}">${esc(w.term)}</a></dt><dd>${esc(w.def)}</dd></div>`).join('')}</dl>`,
    );
  const sid = ctx && skillIdOf(ctx.skill);
  const links = [
    sid && `<a class="chip-btn" href="#/skill/${encodeURIComponent(sid)}">Read the lesson again</a>`,
    '<a class="chip-btn" href="#/words">Math words and formulas</a>',
    sid
      ? `<a class="chip-btn" href="#/practice/${encodeURIComponent(sid)}">Practice it</a>`
      : '<a class="chip-btn" href="#/review">Review</a>',
  ].filter(Boolean);
  return `<div class="tutor-help"><p class="tiny muted">${offline ? 'Practice, lessons and math words all work offline.' : 'Meanwhile, Procademy can help:'}</p>${parts.join('')}<div class="tutor-help-links">${links.join('')}</div></div>`;
}
/** a reply that couldn't be given: what happened, Procademy's own help, and Try again */
function failedHtml(m: TutorMsg, ctx: TutorCtx | null | undefined, i: number): string {
  const f: Partial<NonNullable<TutorMsg['failed']>> = m.failed || {};
  const msg = f.offline
    ? 'You’re offline. The free tutor needs the internet' +
      (T.local && T.local.state !== 'unsupported'
        ? ', unless Unlimited mode is ready on this device (tutor settings).'
        : '.')
    : m.content || 'The tutor couldn’t answer just now.';
  return `<div class="tutor-failed"><p><b>${f.offline ? 'The tutor needs the internet' : 'The tutor couldn’t answer this time'}</b></p><p class="small">${esc(msg)}${!f.offline && f.wait ? ` Another free service is ready in about ${f.wait} seconds.` : ''}</p>
      ${offlineHelp(ctx, f.q, f.offline)}<div class="btn-row" style="margin:8px 0 0"><button type="button" class="btn sm primary" data-retry="${i}">Try again</button>${f.offline ? '' : '<a class="btn sm" href="#/tutor/check">Check what works here</a>'}</div></div>`;
}

/* ---------- Undo: a short note with an Undo button (Ctrl+Z or ⌘Z works too, while it shows) ---------- */
function undoToast(msg: string, onUndo: () => void): HTMLElement {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast undo-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="btn sm primary undo-btn">Undo</button>`;
  document.body.appendChild(el);
  let done = false;
  const end = () => {
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    el.remove();
  };
  const undo = () => {
    if (done) return;
    done = true;
    end();
    onUndo();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (
      (ev.ctrlKey || ev.metaKey) &&
      !ev.shiftKey &&
      (ev.key === 'z' || ev.key === 'Z') &&
      !(ev.target && (ev.target as HTMLElement).closest && (ev.target as HTMLElement).closest('input, textarea'))
    ) {
      ev.preventDefault();
      undo();
    }
  };
  const timer = setTimeout(end, 8000);
  document.addEventListener('keydown', onKey, true);
  el.querySelector('.undo-btn')!.addEventListener('click', undo);
  return el;
}

/* ---------- the thinking line and the writing caret ----------
   A streak runs around an endless loop beside "Thinking…", and the words change only when an answer takes longer than usual;
   once words arrive a soft caret shows the answer is still being written. Redraws carry on where they were. */
let thinkTimer: ReturnType<typeof setInterval> | 0 = 0;
function thinkTick() {
  const els = document.querySelectorAll<HTMLElement>('.thinking[data-t0]');
  if (!els.length) {
    clearInterval(thinkTimer);
    thinkTimer = 0;
    return;
  }
  els.forEach((el) => {
    const e = (Date.now() - Number(el.dataset.t0)) / 1000,
      typ = Number(el.dataset.typ) || 0,
      lab = el.querySelector('.thinking-label');
    const t =
      e < Math.max(9, typ + 2)
        ? 'Thinking…'
        : e < 25
          ? 'Almost there…'
          : 'Still writing. A long answer takes a little longer.';
    if (lab && lab.textContent !== t) lab.textContent = t;
  });
}
const writingReplies = new WeakMap<TutorMsg, HTMLElement>();
const writingPreview = (reply: TutorMsg) => writingReplies.get(reply);
const words = new Intl.Segmenter(undefined, { granularity: 'word' });
const reducedMotion = () =>
  document.documentElement.dataset.motion === 'reduce' ||
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Format once, so opening Markdown and unfinished equations never flash on screen. */
function writeReply(reply: TutorMsg, beforePaint: () => (preview: HTMLElement) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined,
    complete: (() => void) | undefined,
    skipped = false;

  const stop = () => {
    clearTimeout(timer);
    writingReplies.delete(reply);
    complete?.();
    complete = undefined;
  };

  return {
    finish(text: string) {
      if (!text || skipped || reducedMotion()) return Promise.resolve();

      const preview = document.createElement('div');
      preview.className = 'ai-writing';
      preview.setAttribute('aria-hidden', 'true');
      preview.inert = true;
      const dot = document.createElement('span');
      dot.className = 'ai-caret';
      const frame = document.createElement('div');
      frame.innerHTML = T.render(text, reply);
      pace(frame, { ...reply, content: text, pending: false });
      frame.querySelectorAll('[hidden], .pace').forEach((el) => el.remove());

      const beats: (() => ChildNode)[] = [];
      const prepare = (node: ChildNode, parent: Node, mount: () => void) => {
        if (node instanceof Text) {
          const visible = document.createTextNode('');
          for (const { segment } of words.segment(node.data)) {
            beats.push(() => {
              mount();
              if (!visible.parentNode) parent.appendChild(visible);
              visible.appendData(segment);
              return visible;
            });
          }
        } else if (node instanceof Element) {
          const whole = !node.hasChildNodes() || node.matches('svg, figure, .viz, table, .frac, .sqrt, sup, sub');
          const visible = node.cloneNode(whole) as ChildNode;
          const mountNode = () => {
            if (visible.parentNode) return;
            mount();
            parent.appendChild(visible);
          };
          if (whole)
            beats.push(() => {
              mountNode();
              return visible;
            });
          else node.childNodes.forEach((child) => prepare(child, visible, mountNode));
        }
      };
      frame.childNodes.forEach((node) => prepare(node, preview, () => {}));
      if (!beats.length) return Promise.resolve();

      writingReplies.set(reply, preview);
      const perBeat = Math.max(2, Math.ceil(beats.length / 44));
      let shown = 0;
      const paint = () => {
        if (reducedMotion()) {
          stop();
          return;
        }
        const show = beforePaint();
        dot.remove();
        const end = Math.min(shown + perBeat, beats.length);
        let tail: ChildNode | undefined;
        while (shown < end) tail = beats[shown++]!();
        tail?.after(dot);
        show(preview);
        timer = setTimeout(shown < beats.length ? paint : stop, 32);
      };

      return new Promise<void>((resolve) => {
        complete = resolve;
        paint();
      });
    },
    stop() {
      skipped = true;
      stop();
    },
  };
}

/* ---------- how long answers take, for the thinking line; reading answers aloud ---------- */
const MS_KEY = 'procademy.tutor.ms';
function typical() {
  try {
    const v = Number(localStorage.getItem(MS_KEY));
    // biome-ignore lint/complexity/useMathMinMax: a value that is not a number (nothing saved yet) counts as 0
    return v > 0 ? v : 0;
  } catch {
    return 0;
  }
}
function noteTime(ms: number): void {
  if (!(ms > 0)) return;
  try {
    const v = typical();
    localStorage.setItem(MS_KEY, String(Math.round(v ? v * 0.7 + ms * 0.3 : ms)));
  } catch {
    /* fine */
  }
}
/** the tutor's own thinking sign: a streak that runs around an infinity sign and never stops (app.css) */
const LOOP_PATH =
  'M0 0C3-5 5.5-6.5 8-6.5A6.5 6.5 0 0 1 8 6.5C5.5 6.5 3 5 0 0S-5.5-6.5-8-6.5A6.5 6.5 0 0 0-8 6.5C-5.5 6.5-3 5 0 0z';
const LOOP = `<svg class="thinking-loop" viewBox="-16 -8 32 16" aria-hidden="true" focusable="false"><path class="thinking-loop-track" d="${LOOP_PATH}"/><path class="thinking-loop-run" pathLength="100" d="${LOOP_PATH}"/></svg>`;
/** the thinking line; t0 is when the question was sent, so a redraw carries on where it was */
function thinkingHtml(t0?: number): string {
  const s = Math.round(typical() / 1000),
    start = t0 || Date.now();
  if (!thinkTimer) thinkTimer = setInterval(thinkTick, 1000);
  return `<span class="thinking" role="status" data-t0="${start}" data-typ="${s}"><span class="thinking-row">${LOOP}<span class="thinking-label">Thinking…</span></span></span>`;
}
const voiceOn = (): boolean => !!pref().voice && !!(window.COACH && COACH.canSpeak());
function speak(reply: TutorMsg | null | undefined): void {
  if (voiceOn() && reply && reply.content) COACH.say(T.render(reply.content));
}

/* ---------- asking by voice: the browser's own speech recognition, where it has one ---------- */
const SR =
  (window as unknown as { SpeechRecognition?: ListenerClass }).SpeechRecognition ||
  (window as unknown as { webkitSpeechRecognition?: ListenerClass }).webkitSpeechRecognition;
const MIC =
  '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
const SPEECH: Record<string, string> = { en: 'en-US', es: 'es-US', hi: 'hi-IN' };
/** a microphone button for a box to type in (empty where the browser can't listen) */
function micHtml(id: string, cls?: string): string {
  return SR
    ? `<button type="button" class="iconbtn ${cls || ''} mic-btn" id="${id}" aria-pressed="false" aria-label="Speak your question" title="Speak your question. Your browser may send the recording to its maker to turn it into text.">${MIC}</button>`
    : '';
}
/** listen once and type what was said into box; a second press stops. lang: en, es or hi */
function wireMic(
  btn: HTMLElement | null,
  box: HTMLInputElement | HTMLTextAreaElement | null,
  lang: string | (() => string),
): void {
  if (!btn || !SR || !box) return;
  let rec: Listener | null = null;
  btn.addEventListener('click', () => {
    if (rec) {
      rec.stop();
      return;
    }
    const before = box.value.replace(/\s+$/, '');
    try {
      rec = new SR();
    } catch {
      rec = null;
      return;
    }
    rec!.lang = SPEECH[typeof lang === 'function' ? lang() : lang] || 'en-US';
    rec!.interimResults = true;
    rec!.continuous = false;
    rec!.maxAlternatives = 1;
    rec!.onresult = (ev) => {
      const said = [...ev.results]
        .map((r) => r[0]!.transcript)
        .join(' ')
        .trim();
      box.value = (before ? before + ' ' : '') + said;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const stop = () => {
      rec = null;
      btn.classList.remove('on');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Speak your question');
    };
    rec!.onend = stop;
    rec!.onerror = (ev) => {
      stop();
      if (ev && /not-allowed|service-not-allowed/.test(ev.error || '') && window.VIEWS)
        VIEWS.toast('Speaking needs the microphone. Allow it in the browser, or type instead.');
    };
    btn.classList.add('on');
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', 'Stop listening');
    try {
      rec!.start();
    } catch {
      stop();
    }
  });
}

/* ---------- warming up: so the first answer comes sooner ----------
   Opening a connection to the free services ahead of time (a preconnect sends no question, so it uses none of
   their limits), starting the tutor, and starting unlimited mode's helper in the background. */
let warmedAt = 0;
function warm(force?: boolean): void {
  if ((!force && Date.now() - warmedAt < 50000) || navigator.onLine === false) return;
  warmedAt = Date.now();
  if (chosenEngine() === 'cloud') {
    T.PROVIDERS.forEach((p) => {
      const origin = new URL(p.url).origin;
      let l = document.querySelector<HTMLLinkElement>(`link[rel="preconnect"][href="${origin}"]`);
      if (l) l.remove(); // a fresh link opens a fresh connection (an idle one closes)
      l = document.createElement('link');
      l.rel = 'preconnect';
      l.href = origin;
      l.crossOrigin = 'anonymous';
      document.head.appendChild(l);
    });
  }
  ensureStarted();
  maybePrepare();
}

/* ---------- what the tutor remembers: worked out on this device, per learner ----------
   Nothing new is stored: the skills with the most questions missed lately and the tutor chats of the last two
   weeks (both kept on this device, per learner) are summed up and sent with a question, so explanations can
   build on them. "Forget" means only what comes after it counts. */
function memoryItems(): MemoryItem[] {
  const p = pref();
  if (p.memory === false) return [];
  const A = window.ACADEMY,
    from = p.memoryFrom || 0,
    st = S.get(),
    by: Record<string, number> = {};
  if (!A) return [];
  (st.missed || [])
    .filter((m) => (m.t || 0) > from && A.skills[m.skill])
    .forEach((m) => {
      by[m.skill] = (by[m.skill] || 0) + 1;
    });
  const plainT = (id: string) => A.stripTags(A.skills[id]!.title).replace(/\s+/g, ' ').trim();
  const hard = Object.keys(by)
    .sort((a, b) => by[b]! - by[a]!)
    .slice(0, 3)
    .map((id) => ({ kind: 'skill', id, text: `${plainT(id)} (${by[id]} missed question${by[id]! > 1 ? 's' : ''})` }));
  let chats: { title?: string; updated?: number }[] = [];
  try {
    chats = (JSON.parse(localStorage.getItem('procademy.chats.v1') || 'null') || {}).chats || [];
  } catch {
    chats = [];
  }
  const topics = chats
    .filter(
      (c) =>
        c && c.title && c.title !== 'New chat' && (c.updated || 0) > from && Date.now() - (c.updated || 0) < 14 * 864e5,
    )
    .slice(0, 3)
    .map((c) => ({ kind: 'chat', text: c.title! }));
  return (hard as MemoryItem[]).concat(topics);
}
function memoryText(): string {
  const items = memoryItems();
  if (!items.length) return '';
  const hard = items.filter((x) => x.kind === 'skill').map((x) => x.text),
    asked = items.filter((x) => x.kind === 'chat').map((x) => x.text);
  return [
    hard.length && 'missed in practice: ' + hard.join('; '),
    asked.length && 'asked the tutor about: ' + asked.join('; '),
  ]
    .filter(Boolean)
    .join('. ')
    .slice(0, 480);
}
/** the learner's class lesson (the CPM lesson saved on the CPM page), as words for the tutor; '' when there is none */
function classLesson(): string {
  const A = window.ACADEMY,
    c = S.get().profile.cpm,
    f = c && A && A.cpmLesson && A.cpmLesson(c.book, c.lesson);
  if (!f) return '';
  const name = window.CPMVIEWS && CPMVIEWS.lessonName ? CPMVIEWS.lessonName(f.lesson) : 'lesson ' + f.lesson.id;
  return `${f.book.title}, ${name}${f.lesson.topic ? ': ' + String(f.lesson.topic).replace(/\s+/g, ' ').slice(0, 160) : ''}`;
}
function classLessonShort() {
  const A = window.ACADEMY,
    c = S.get().profile.cpm,
    f = c && A && A.cpmLesson && A.cpmLesson(c.book, c.lesson);
  return f
    ? `${f.book.short} ${window.CPMVIEWS && CPMVIEWS.lessonName ? CPMVIEWS.lessonName(f.lesson) : f.lesson.id}`
    : '';
}
/** the card that says, plainly, what the tutor knows and where it comes from, with a switch and Forget
    (the page's details and the panel's settings) */
function memoryCard(): string {
  const items = memoryItems(),
    on = pref().memory !== false,
    lesson = classLessonShort(),
    tune = tuningKeys();
  const hard = items.filter((x) => x.kind === 'skill'),
    asked = items.filter((x) => x.kind === 'chat');
  const row = (k: string, v: string) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  const rows = [
    lesson && row('Your class lesson', esc(lesson)),
    hard.length && row('Missed lately in practice', hard.map((x) => esc(x.text)).join('<br>')),
    asked.length && row('Asked about lately', asked.map((x) => esc(x.text)).join('<br>')),
    tune.length && row('From your ratings', esc(tune.map((k) => WHY[k]![0]).join(', '))),
  ].filter(Boolean);
  return `<div class="tutor-card tutor-memory"><p style="margin:0 0 4px"><b>What the tutor knows about you</b></p>
      <p class="tiny muted" style="margin:0 0 6px">Worked out on this device each time you ask, from your practice, chats and ratings here. A short summary goes with your question. Your name never does.</p>
      <label class="tutor-check"><input type="checkbox" class="mem-on" ${on ? 'checked' : ''}><span>Use this to explain things in a way that suits you</span></label>
      ${
        on
          ? rows.length
            ? `<dl class="mem-dl small">${rows.join('')}</dl>${items.length || tune.length ? '<button type="button" class="btn sm ghost mem-forget">Forget all of this</button><p class="tiny muted" style="margin:6px 0 0">Forgetting starts fresh: only what you do from now on counts. Your progress isn’t changed.</p>' : ''}`
            : '<p class="tiny muted" style="margin:6px 0 0">Nothing yet. Your class lesson, missed practice questions, recent chats and your ratings of answers show up here.</p>'
          : '<p class="tiny muted" style="margin:6px 0 0">Off: the tutor explains the same way for everyone.</p>'
      }</div>`;
}
function wireMemory(root: ParentNode, redraw: () => void): void {
  const on = root.querySelector<HTMLInputElement>('.mem-on'),
    forget = root.querySelector('.mem-forget');
  if (on)
    on.addEventListener('change', () => {
      setPref({ memory: on.checked });
      redraw();
    });
  if (forget)
    forget.addEventListener('click', () => {
      setPref({ memoryFrom: Date.now() });
      redraw();
      if (window.VIEWS) VIEWS.toast('Forgotten. Only what comes next counts.');
    });
}

/* ---------- the learner's level, in words a learner that age reads easily ---------- */
const ORD = (g: number) => (g === 1 ? '1st' : g === 2 ? '2nd' : g === 3 ? '3rd' : g + 'th');
/** a level from what the learner is doing: their grade, else their class book, else their first saved course */
function myLevel(): string {
  const p = S.get().profile;
  if (p.adult) return 'An adult learner';
  if (p.grade != null) {
    const g = Number(p.grade);
    return g <= 0 ? 'Kindergarten' : g >= 9 ? 'High school' : `${ORD(g)} grade`;
  }
  const A = window.ACADEMY,
    c = p.cpm,
    book = c && A && A.cpmById(c.book);
  const g: number | null | undefined = book
    ? (book.grade as number | null | undefined)
    : ((p.enrolled || []).map((id) => A && A.courseById(id)).filter(Boolean)[0] || {}).grade;
  if (g == null) return '';
  return g <= 0 ? 'Kindergarten' : g >= 9 ? 'High school' : `${ORD(g)} grade`;
}
/** how to word things for a level: very short and concrete for the youngest, plain for middle school */
function wordsFor(level: unknown): string {
  const l = String(level || '');
  if (/adult/i.test(l)) return 'Use plain, respectful language with everyday adult examples.';
  if (/kindergarten|\b(1st|2nd) grade|K–2/i.test(l))
    return 'Use very short sentences and everyday words a young child knows, one idea at a time, with things to count or picture. Keep it under about 80 words.';
  if (/\b(3rd|4th|5th) grade|3–5|elementary/i.test(l))
    return 'Use short sentences and simple, everyday words. Explain any math word the first time you use it.';
  if (/\b(6th|7th|8th) grade/i.test(l))
    return 'Use clear, plain words, and say what each math word means when you use it.';
  return '';
}
/** "7th grade. Use clear, plain words…": the level line the tutor gets */
const levelLine = (level: string): string => (level ? level + (wordsFor(level) ? '. ' + wordsFor(level) : '') : '');

/* ---------- how long answers are, and how big their text is ---------- */
const LENGTHS: [string, string][] = [
  ['short', 'Short'],
  ['medium', 'Medium'],
  ['detailed', 'Detailed'],
];
const LENGTH_LINE: Record<string, string> = {
  short: 'short: about 60 to 100 words, with only the key steps.',
  detailed: 'detailed: up to about 350 words, with every step and a worked example.',
};
const SIZES: [number, string][] = [
  [0, 'Normal'],
  [1, 'Large'],
  [2, 'Larger'],
];
const textSize = () => Math.max(0, Math.min(2, Number(pref().textSize) || 0));
/** the answer length and text size controls (the panel's settings and the page's details) */
function answerCard(): string {
  const len = pref().length || 'medium',
    fs = textSize();
  const seg = (name: string, list: [string | number, string][], cur: unknown, attr: string) =>
    window.VIEWS._h.choice({ label: name, opts: list.map(([v, l]) => [v, esc(l)]), cur, attr });
  return `<div class="tutor-card tutor-answers"><p style="margin:0 0 8px"><b>Answers</b></p>
      <div class="seg-row"><span class="small">Length</span>${seg('Answer length', LENGTHS, len, 'data-len')}</div>
      <div class="seg-row"><span class="small">Text size</span>${seg('Text size in the tutor', SIZES, fs, 'data-fs')}</div></div>`;
}
function wireAnswerCard(root: ParentNode, redraw: () => void): void {
  root.querySelectorAll<HTMLElement>('[data-len]').forEach((b) =>
    b.addEventListener('click', () => {
      setPref({ length: b.dataset.len === 'medium' ? null : b.dataset.len });
      redraw();
    }),
  );
  root.querySelectorAll<HTMLElement>('[data-fs]').forEach((b) =>
    b.addEventListener('click', () => {
      setPref({ textSize: Number(b.dataset.fs) || 0 });
      applyTextSize();
      redraw();
    }),
  );
}
/** bigger text in the panel and on the tutor's page */
function applyTextSize(): void {
  const k = textSize();
  document.querySelectorAll('.tutor, .ai-page').forEach((el) => {
    el.classList.toggle('tutor-fs-1', k === 1);
    el.classList.toggle('tutor-fs-2', k === 2);
  });
}

/* ---------- the language of explanations ---------- */
const LANGS: [string, string][] = [
  ['en', 'In English'],
  ['es', 'En español'],
  ['hi', 'हिंदी में'],
];
const LANG_LINE: Record<string, string> = {
  es: 'Reply in Spanish, in simple, clear sentences for a student. Keep numbers, math symbols and Procademy’s skill names as written.',
  hi: 'Reply in Hindi (Devanagari script), in simple, clear sentences for a student. Keep numbers, math symbols and Procademy’s skill names as written.',
};
/** what every question carries from the learner's choices: the language, the level and its words, the answer
    length, what is remembered, the class lesson and what ratings asked for */
function withPrefs(ctx: TutorCtx | null | undefined, lang?: string | null): TutorCtx | null | undefined {
  const out = Object.assign({}, ctx || {}),
    l = lang || pref().lang || 'en',
    mem = memoryText(),
    on = pref().memory !== false;
  if (LANG_LINE[l] && !out.lang) out.lang = LANG_LINE[l];
  if (mem && !out.memory) out.memory = mem;
  if (!out.level) {
    const lv = levelLine(myLevel());
    if (lv) out.level = lv;
  }
  if (!out.length && LENGTH_LINE[pref().length!]) out.length = LENGTH_LINE[pref().length!];
  const tune = tuningText();
  if (tune && !out.tuning) out.tuning = tune;
  if (on && !out.lesson && !out.classLesson) {
    const cl = classLesson();
    if (cl) out.classLesson = cl;
  }
  return Object.keys(out).length ? out : ctx;
}

/* ---------- the whiteboard: worked steps written out one at a time ---------- */
const reduceMotion = () =>
  document.documentElement.getAttribute('data-motion') === 'reduce' ||
  ((window as Partial<Window>).matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/** steps (HTML already made safe: Procademy's own steps, or a rendered answer) on a whiteboard, one at a time */
function whiteboard(steps: string[] | null | undefined, title?: string): HTMLElement | null {
  steps = (steps || []).filter((x) => M.untag(x).trim());
  if (!steps.length) return null;
  const back = document.activeElement,
    wrap = document.createElement('div');
  wrap.className = 'wb-wrap' + (reduceMotion() ? ' still' : '');
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-labelledby', 'wb-h');
  wrap.innerHTML = `<div class="wb-board"><div class="wb-top"><h2 id="wb-h">${esc(title || 'Step by step')}</h2><button type="button" class="iconbtn sm" data-wb="close" aria-label="Close the whiteboard">${ICONS.svg('close', 18)}</button></div>
      <ol class="wb-steps" aria-live="polite">${steps.map((h) => `<li hidden>${h}</li>`).join('')}</ol>
      <div class="wb-foot"><span class="small wb-count" id="wb-count"></span><span class="spacer"></span>
        ${window.COACH && COACH.canSpeak() ? '<button type="button" class="btn sm ghost" data-wb="say">Read it</button>' : ''}
        <button type="button" class="btn sm" data-wb="back">Back</button><button type="button" class="btn sm primary" data-wb="next">Next step</button><button type="button" class="btn sm ghost" data-wb="all">Show all</button></div></div>`;
  document.body.appendChild(wrap);
  const lis = [...wrap.querySelectorAll<HTMLElement>('.wb-steps > li')];
  let shown = 0;
  const draw = () => {
    lis.forEach((li, k) => {
      const was = !li.hidden;
      li.hidden = k >= shown;
      if (!was && !li.hidden) {
        li.classList.remove('write');
        void li.offsetWidth;
        li.classList.add('write');
      }
    });
    wrap.querySelector('#wb-count')!.textContent = `Step ${shown} of ${lis.length}`;
    wrap.querySelector<HTMLButtonElement>('[data-wb="next"]')!.disabled = shown >= lis.length;
    wrap.querySelector<HTMLElement>('[data-wb="all"]')!.hidden = shown >= lis.length;
    wrap.querySelector<HTMLButtonElement>('[data-wb="back"]')!.disabled = shown <= 1;
    if (lis[shown - 1]) lis[shown - 1]!.scrollIntoView({ block: 'nearest' });
  };
  const close = () => {
    wrap.remove();
    document.removeEventListener('keydown', onKey, true);
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (back && (back as HTMLElement).focus) (back as HTMLElement).focus();
  };
  const act = (a: string | undefined) => {
    if (a === 'close') return close();
    if (a === 'next' && shown < lis.length) shown++;
    if (a === 'back' && shown > 1) shown--;
    if (a === 'all') shown = lis.length;
    if (a === 'say' && lis[shown - 1] && window.COACH) COACH.say(lis[shown - 1]!.innerHTML);
    draw();
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      close();
    } else if ((ev.key === 'ArrowRight' || ev.key === ' ') && !(ev.target as HTMLElement).closest('button')) {
      ev.preventDefault();
      act('next');
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      act('back');
    }
  };
  document.addEventListener('keydown', onKey, true);
  wrap.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-wb]');
    if (b) act(b.dataset.wb);
    else if (ev.target === wrap) close();
  });
  shown = 1;
  draw();
  wrap.querySelector<HTMLElement>('[data-wb="next"]')!.focus();
  return wrap;
}
/** the steps of an answer the tutor wrote: its numbered steps, else its paragraphs (as rendered, so safe) */
function stepsOf(bubble: Element | null | undefined): string[] {
  if (!bubble) return [];
  const ol = bubble.querySelector(':scope > ol');
  const units =
    ol && ol.children.length >= 2
      ? [...ol.children]
      : [...bubble.querySelectorAll(':scope > p, :scope > ol > li, :scope > ul > li')];
  // glossary words go back to plain words on the whiteboard
  return units
    .filter((u) => !u.closest('.pace, .ai-actions, .ai-verify'))
    .map((u) => {
      const c = u.cloneNode(true) as Element;
      c.querySelectorAll('.term').forEach((b) => b.replaceWith(document.createTextNode(b.textContent!)));
      return c.innerHTML;
    });
}

function pref(): TutorPref {
  return S.get().profile.tutor || {};
}
function setPref(p: TutorPref): void {
  S.setProfile({ tutor: Object.assign({}, pref(), p) });
  applyCloud();
}
/** keys live in their own storage entry, so they never enter a backup file. A key is kept for this tab only
    (sessionStorage) unless the learner ticks Remember, which keeps it on the device (localStorage) */
const SECRET_KEY = 'procademy.secret.v1';
function secretsIn(store: Storage): Record<string, string> {
  try {
    return JSON.parse(store.getItem(SECRET_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
const secrets = (): Record<string, string> => Object.assign({}, secretsIn(localStorage), secretsIn(sessionStorage));
const remembered = (k: string) => Object.hasOwn(secretsIn(localStorage), k);
function setSecret(k: string, v: string, remember?: boolean | null): void {
  for (const store of [localStorage, sessionStorage]) {
    try {
      const o = secretsIn(store);
      delete o[k];
      if (v && store === (remember ? localStorage : sessionStorage)) o[k] = v;
      if (Object.keys(o).length) store.setItem(SECRET_KEY, JSON.stringify(o));
      else store.removeItem(SECRET_KEY);
    } catch {
      /* storage blocked */
    }
  }
  if (T.clearWait) T.clearWait(k);
  applyCloud();
} // a new key: the old wait no longer applies
/** tell the engine which free services to use, and any key */
function applyCloud() {
  const off = pref().cloudOff || [];
  T.cloud = {
    use: T.PROVIDERS.map((p) => p.id).filter((id) => !off.includes(id)),
    tokens: { llm7: secrets().llm7 || '' },
  };
}
/** which engine to use: the saved choice, or the free cloud tutor */
function chosenEngine(): string {
  return pref().engine || 'cloud';
}
/** unlimited mode is on unless switched off; on a metered connection it waits to be switched on */
function unlimitedOn(): boolean {
  const u = pref().unlimited;
  return u === undefined ? !T.meteredConnection() : !!u;
}
/** start unlimited mode's on-device helper in the background (never blocks the chat) */
function maybePrepare(): void {
  if (chosenEngine() !== 'cloud' || !unlimitedOn()) return;
  if (T.local.state === 'off') T.prepareLocal().then(() => render());
}

function build(): HTMLElement {
  if (panel) return panel;
  const btn = document.createElement('button');
  btn.className = 'tutor-fab';
  btn.id = 'tutor-fab';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Ask the Procademy tutor');
  btn.innerHTML = (window.ICONS ? ICONS.svg('sparkle', 18) : '') + '<span>Ask the tutor</span>';
  btn.setAttribute('aria-keyshortcuts', 't');
  btn.title = 'Ask the tutor (press T)';
  btn.addEventListener('click', () => (panel!.hidden ? UI.open() : UI.close()));
  ['pointerenter', 'focus', 'touchstart'].forEach((e) => btn.addEventListener(e, () => warm(), { passive: true }));
  document.body.appendChild(btn);
  keepClear(btn);
  panel = document.createElement('aside');
  panel.className = 'tutor';
  panel.id = 'tutor';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Procademy tutor');
  panel.innerHTML = `<div class="tutor-resize" id="tutor-resize" role="separator" aria-orientation="vertical" aria-label="Resize the tutor (arrow keys; double-click to reset)" tabindex="0"></div>
      <div class="tutor-grip" id="tutor-grip" role="separator" aria-orientation="horizontal" aria-label="Resize the tutor" tabindex="0"></div>
      <div class="tutor-edge" id="tutor-height" data-dir="s" role="separator" aria-orientation="horizontal" aria-label="Make the tutor taller or shorter (arrow keys; double-click for full height)" tabindex="0"></div>
      ${['n', 'e', 'nw', 'ne', 'sw', 'se'].map((d) => `<div class="tutor-edge" data-dir="${d}" aria-hidden="true"></div>`).join('')}
      <div class="tutor-head"><div title="Drag to move the tutor. Double-click to put it back."><b>Procademy tutor</b><div class="tutor-status small muted" id="tutor-status"></div></div>
        <div class="row" style="gap:2px"><button class="iconbtn" id="tutor-clear" type="button" aria-label="Clear this chat" title="Clear this chat (you can undo it)" hidden>${tsvg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7"/>', 18)}</button><button class="iconbtn" id="tutor-size" aria-label="Change the tutor’s size" title="Size: narrow, medium or wide (or drag an edge)">⇔</button><button class="iconbtn" id="tutor-expand" aria-label="Open the tutor as a full page" title="Open as a full page">⤢</button>
        <button class="iconbtn" id="tutor-settings" aria-label="Tutor settings" title="Tutor settings"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg></button>
        <button class="iconbtn sm" id="tutor-close" aria-label="Close the tutor">${ICONS.svg('close', 18)}</button></div></div>
      <div class="tutor-about" id="tutor-about"></div>
      <div class="tutor-body" id="tutor-body" aria-live="polite"></div>
      <div class="tutor-quick" id="tutor-quick"></div>
      <div class="file-tray" id="tutor-tray" hidden></div>
      <form class="tutor-input" id="tutor-form"><button class="iconbtn attach-btn" id="tutor-attach" type="button" aria-label="Attach a photo, PDF or text file" title="Attach a photo, PDF or text file"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M16.5 6.5 8.8 14.2a2 2 0 0 0 2.8 2.8l7.8-7.8a4 4 0 0 0-5.7-5.7L5.9 11.3a6 6 0 0 0 8.5 8.5l6.4-6.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <input type="file" id="tutor-file" accept="${FILES ? FILES.ACCEPT : ''}" multiple hidden>
        ${micHtml('tutor-mic', 'tutor-mic')}<textarea id="tutor-text" rows="2" placeholder="Ask, or ask for a graph…" aria-label="Your question"></textarea>
        <button class="btn primary" id="tutor-send" type="submit">Send</button></form>
      <div class="tutor-note tiny muted" id="tutor-note"></div>`;
  document.body.appendChild(panel);
  panel.querySelector('#tutor-close')!.addEventListener('click', () => UI.close());
  // dragging the answers down while typing puts the on-screen keyboard away, as chat apps do (tutor-touch.ts)
  bindKeyboardAway(panel.querySelector<HTMLElement>('#tutor-body')!, () => panel!.querySelector('#tutor-text'));
  panel.querySelector('#tutor-clear')!.addEventListener('click', () => UI.clear());
  applyTextSize();
  wireMic(
    panel.querySelector<HTMLElement>('#tutor-mic'),
    panel.querySelector<HTMLTextAreaElement>('#tutor-text'),
    () => pref().lang || 'en',
  );
  panel.querySelector('#tutor-expand')!.addEventListener('click', () => {
    handoff = { history: history.slice(), context };
    UI.close();
    location.hash = '#/tutor/new';
  });
  wireResize();
  panel.querySelector('#tutor-settings')!.addEventListener('click', () => {
    view = view === 'settings' ? 'chat' : 'settings';
    render();
  });
  panel.querySelector('#tutor-form')!.addEventListener('submit', (ev) => {
    ev.preventDefault();
    send(panel!.querySelector<HTMLTextAreaElement>('#tutor-text')!.value);
  });
  // files: the attach button, pasting a picture, or dropping a file on the panel
  if (FILES) {
    tray = FILES.tray(panel.querySelector<HTMLElement>('#tutor-tray')!, () => render());
    const input = panel.querySelector<HTMLInputElement>('#tutor-file')!;
    panel.querySelector('#tutor-attach')!.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      tray!.add(input.files!);
      input.value = '';
    });
    panel.querySelector<HTMLTextAreaElement>('#tutor-text')!.addEventListener('paste', (ev) => {
      const f = ev.clipboardData && [...ev.clipboardData.files];
      if (f && f.length) {
        ev.preventDefault();
        tray!.add(f);
      }
    });
    panel.addEventListener('dragover', (ev) => {
      if (ev.dataTransfer && [...ev.dataTransfer.types].includes('Files')) {
        ev.preventDefault();
        panel!.classList.add('dropping');
      }
    });
    panel.addEventListener('dragleave', (ev) => {
      if (!panel!.contains(ev.relatedTarget as Node | null)) panel!.classList.remove('dropping');
    });
    panel.addEventListener('drop', (ev) => {
      panel!.classList.remove('dropping');
      if (ev.dataTransfer && ev.dataTransfer.files.length) {
        ev.preventDefault();
        tray!.add(ev.dataTransfer.files);
      }
    });
  } else panel.querySelector<HTMLElement>('#tutor-attach')!.hidden = true;
  // buttons inside answers that ask a follow-up (a picture's "Another version")
  panel.querySelector('#tutor-body')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-ask]');
    if (b) {
      ev.preventDefault();
      send(b.dataset.ask);
    }
  });
  panel.querySelector<HTMLTextAreaElement>('#tutor-text')!.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      send((ev.target as HTMLTextAreaElement).value);
    }
  });
  panel.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') UI.close();
  });
  T.on(() => render());
  T.builtinAvailable().then((b) => {
    builtin = b;
    if (!panel!.hidden) render();
  });
  // going offline or back online changes what the tutor can do
  window.addEventListener('online', () => render());
  window.addEventListener('offline', () => render());
  return panel;
}

/* ---------- the keyboard: T opens or closes the tutor from anywhere (not while typing) ----------
   The list of shortcuts (the ? key, src/shell/keys.tsx) has a line for it. */
const typingIn = (el: HTMLElement | null) =>
  !!(
    el &&
    (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
      el.isContentEditable ||
      (el.closest && el.closest('[contenteditable], .cx-calc, [role="application"]')))
  );
document.addEventListener('keydown', (ev) => {
  if ((ev.key !== 't' && ev.key !== 'T') || ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented || ev.repeat)
    return;
  if (
    typingIn(ev.target as HTMLElement | null) ||
    typingIn(document.activeElement as HTMLElement | null) ||
    document.querySelector('dialog[open], .wb-wrap, .crop-wrap')
  )
    return;
  ev.preventDefault();
  if (document.body.classList.contains('on-ai-page')) {
    const t = document.getElementById('ai-text');
    if (t) t.focus();
    return;
  }
  if (panel && !panel.hidden) UI.close();
  else UI.open();
});
/* ---------- the floating button keeps out of the way ----------
   Once the page has scrolled (and on a phone) it is just its icon; it slides away while the page scrolls down,
   and stays away while it would cover a button, a link or a box to type in. */
function keepClear(btn: HTMLElement): void {
  let lastY = window.scrollY,
    settle: ReturnType<typeof setTimeout> | number = 0;
  const covers = () => {
    const r = btn.getBoundingClientRect();
    if (!r.width || getComputedStyle(btn).display === 'none') return false;
    btn.style.visibility = 'hidden';
    const pts: [number, number][] = [
      [r.left + 6, r.top + 6],
      [r.right - 6, r.top + 6],
      [r.left + 6, r.bottom - 6],
      [r.right - 6, r.bottom - 6],
      [r.left + r.width / 2, r.top + r.height / 2],
    ];
    const hit = pts.some(([x, y]) => {
      const el = document.elementFromPoint(x, y);
      return (
        el &&
        // tabindex -1 only lets a script move focus there (the page itself, <main>, has it): not something to tap
        el.closest('button, a, input, select, textarea, label, [role="button"], [tabindex]:not([tabindex="-1"])') &&
        !el.closest('.tutor, .tabbar, .top')
      );
    });
    btn.style.visibility = '';
    return hit;
  };
  /** measure where the button rests (with its slide paused, so a half-finished slide isn't measured), then
      let it slide in or out */
  const place = () => {
    const was = btn.classList.contains('away');
    btn.style.transition = 'none';
    btn.classList.remove('away');
    btn.classList.toggle('compact', window.scrollY > 60 || phone());
    const hit = covers();
    btn.classList.toggle('away', was);
    void btn.offsetWidth;
    btn.style.transition = '';
    btn.classList.toggle('away', hit);
  };
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (y > lastY + 4) btn.classList.add('away');
      lastY = y;
      clearTimeout(settle);
      settle = setTimeout(place, 240);
    },
    { passive: true },
  );
  const later = () => {
    clearTimeout(settle);
    settle = setTimeout(place, 320);
  };
  window.addEventListener('hashchange', later);
  window.addEventListener('resize', later);
  const main = document.getElementById('main');
  if (main && window.MutationObserver) new MutationObserver(later).observe(main, { childList: true, subtree: true });
  later();
  (UI as typeof UI & { placeFab?: () => void }).placeFab = place; // for the test suite
}

/* ---------- size and place, remembered on this device ----------
   On a computer the panel opens down the right side. Dragging its left edge (or pressing ⇔) makes it wider or
   narrower and keeps it there. Dragging its header moves it, and dragging any other edge or a corner resizes it;
   from then on it floats where it was put, until a double-click on the header puts it back. On a phone it is a
   sheet, pulled taller or shorter by its top. */
const SIZE_KEY = 'procademy.ui.v1';
const W_MIN = 320,
  W_DEFAULT = 420,
  H_MIN = 320,
  GAP = 8; // a floating panel stays this far inside the window
const PRESETS: [number, string][] = [
  [360, 'narrow'],
  [460, 'medium'],
  [640, 'wide'],
];
/** where a floating panel sits (its left and top) and how tall it is; its width is --tutor-w, docked or not */
type Place = { x: number; y: number; h: number };
type Sizes = { w?: number; top?: number; place?: Place | null };
function sizes(): Sizes {
  try {
    return JSON.parse(localStorage.getItem(SIZE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function saveSizes(o: Sizes): void {
  try {
    localStorage.setItem(SIZE_KEY, JSON.stringify(Object.assign(sizes(), o)));
  } catch {
    /* fine */
  }
}
/** a computer's sidebar menu (app.css): how wide it is, and whether it's on the right, where the panel sits beside it */
const sideBar = () => {
  const t = document.querySelector('header.top');
  if (!t || getComputedStyle(t).position !== 'fixed') return { w: 0, right: false };
  const r = t.getBoundingClientRect();
  return { w: r.width, right: r.left > 0 };
};
const roomW = () => window.innerWidth - sideBar().w; // the width the page and the panel share
const edgeX = () => {
  const b = sideBar();
  return window.innerWidth - (b.right ? b.w : 0);
}; // the panel's right side lines up with this
const wMax = () => Math.max(W_MIN, Math.min(960, roomW() - 120));
const rootPx = (name: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
const curW = () => rootPx('--tutor-w') || W_DEFAULT;
const phone = () => window.innerWidth <= 700;
const viewW = () => document.documentElement.clientWidth || window.innerWidth;
const viewH = () => document.documentElement.clientHeight || window.innerHeight;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const px = (n: number) => Math.round(n) + 'px';
let place: Place | null = null; // null: docked down the right side
const floating = () => !!place && !phone();
/** the widest the panel may be: floating, nearly the whole window; docked, leaving room for the page */
const widest = () => (floating() ? Math.max(W_MIN, viewW() - 2 * GAP) : wMax());
/** Lay a floating panel out where it was put, whole inside the window; a docked one is left to app.css. */
function applyPlace(): void {
  if (!panel) return;
  const on = floating(),
    s = panel.style;
  panel.classList.toggle('tutor-free', on);
  if (!on) {
    for (const k of ['left', 'top', 'right', 'bottom', 'width', 'height']) s.removeProperty(k);
    return;
  }
  const w = clamp(curW(), W_MIN, viewW() - 2 * GAP),
    h = clamp(place!.h, H_MIN, viewH() - 2 * GAP);
  s.left = px(clamp(place!.x, GAP, viewW() - GAP - w));
  s.top = px(clamp(place!.y, GAP, viewH() - GAP - h));
  s.width = px(w);
  s.height = px(h);
  s.right = s.bottom = 'auto';
}
/** where the panel would sit docked (measured with its floating place set aside for a moment, before any paint) */
function dockedRect(): DOMRect {
  const kept = place;
  place = null;
  applyPlace();
  const r = panel!.getBoundingClientRect();
  place = kept;
  applyPlace();
  return r;
}
/** Apply a width (computer) or the sheet's top (phone). While dragging (live) the controls' hints wait. */
function applySize(w: number | null, top?: number | null, live?: boolean): void {
  const root = document.documentElement;
  if (w != null) root.style.setProperty('--tutor-w', px(clamp(w, W_MIN, widest())));
  if (top != null) root.style.setProperty('--tutor-top', px(clamp(top, 56, window.innerHeight - 200)));
  applyPlace();
  if (live) return;
  const b = panel && panel.querySelector<HTMLElement>('#tutor-size');
  if (b) {
    const k = nearestPreset(curW());
    b.title = `Size: ${PRESETS[k]![1]}. Press for ${PRESETS[(k + 1) % PRESETS.length]![1]}, or drag an edge`;
  }
}
/** a new width; a floating panel keeps its right side where it is, as a docked one does */
function setWidth(w: number, live?: boolean): void {
  if (floating() && panel) place = { ...place!, x: panel.getBoundingClientRect().right - clamp(w, W_MIN, widest()) };
  applySize(w, null, live);
}
const nearestPreset = (w: number) =>
  PRESETS.reduce((best, p, k) => (Math.abs(p[0] - w) < Math.abs(PRESETS[best]![0] - w) ? k : best), 0);
/** a phone's panel rests at one of three heights; pulled low enough, it closes */
function snapTop(top: number): number | null {
  const h = window.innerHeight,
    stops = [56, Math.round(h * 0.38), Math.round(h * 0.6)];
  if (top > h * 0.8) return null;
  return stops.reduce((a, b) => (Math.abs(b - top) < Math.abs(a - top) ? b : a));
}
type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const CURSORS: Record<Edge | 'move', string> = {
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  nw: 'nwse-resize',
  se: 'nwse-resize',
  move: 'move',
};
function wireResize() {
  const s0 = sizes();
  place = s0.place || null;
  applySize(s0.w || W_DEFAULT, s0.top);
  const edge = panel!.querySelector<HTMLElement>('#tutor-resize')!,
    grip = panel!.querySelector<HTMLElement>('#tutor-grip')!,
    bottom = panel!.querySelector<HTMLElement>('#tutor-height')!,
    head = panel!.querySelector<HTMLElement>('.tutor-head')!;
  const snap = (fn: () => void) => {
    panel!.classList.add('tutor-snapping');
    fn();
    setTimeout(() => panel!.classList.remove('tutor-snapping'), 220);
  };
  /** follow one press on el until it is let go: step runs once a frame while it moves, done when it ends */
  const follow = (
    el: HTMLElement,
    ev: PointerEvent,
    cursor: string,
    step: (e: PointerEvent) => void,
    done: (e: PointerEvent, moved: boolean) => void,
  ) => {
    ev.preventDefault();
    try {
      el.setPointerCapture(ev.pointerId);
    } catch {
      /* not a live pointer */
    }
    let frame = 0,
      last = ev,
      moved = false;
    const move = (e: PointerEvent) => {
      last = e;
      if (!moved && Math.abs(e.clientX - ev.clientX) + Math.abs(e.clientY - ev.clientY) > 2) {
        moved = true;
        el.classList.add('dragging');
        document.body.classList.add('tutor-resizing');
        document.body.style.setProperty('--tutor-cursor', cursor);
      }
      if (!moved || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        step(last);
      });
    };
    const up = () => {
      if (frame) step(last); // let go before the frame came: the panel still ends up under the pointer
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.classList.remove('dragging');
      document.body.classList.remove('tutor-resizing');
      document.body.style.removeProperty('--tutor-cursor');
      done(last, moved);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const press = (el: HTMLElement, when: (ev: PointerEvent) => boolean, go: (ev: PointerEvent) => void) =>
    el.addEventListener('pointerdown', (ev) => {
      if (ev.button <= 0 && when(ev)) go(ev);
    });
  const onControl = (ev: Event) => !!(ev.target as HTMLElement).closest('button, a, input, select, textarea');
  /** a phone's sheet: pulled by its grip or its header, it settles at the nearest height, or closes */
  const pullSheet = (el: HTMLElement, ev: PointerEvent) =>
    follow(
      el,
      ev,
      'ns-resize',
      (e) => applySize(null, e.clientY - 8, true),
      (e, moved) => {
        const t = snapTop(moved ? e.clientY - 8 : rootPx('--tutor-top'));
        if (t === null) {
          UI.close();
          return;
        }
        snap(() => applySize(null, t));
        saveSizes({ top: t });
      },
    );
  /** the left edge of a docked panel: wider or narrower, still down the right side */
  const dockedEdge = (ev: PointerEvent) =>
    follow(
      edge,
      ev,
      'ew-resize',
      (e) => applySize(edgeX() - e.clientX - 18, null, true),
      (e, moved) => {
        if (moved) applySize(edgeX() - e.clientX - 18, null);
        else applySize(null, null);
        saveSizes({ w: curW() });
      },
    );
  /** move the panel by its header, or resize it from an edge or a corner; a docked panel starts floating where it is */
  const reshape = (el: HTMLElement, ev: PointerEvent, dir: Edge | 'move') => {
    const r0 = panel!.getBoundingClientRect();
    follow(
      el,
      ev,
      CURSORS[dir],
      (e) => {
        const dx = e.clientX - ev.clientX,
          dy = e.clientY - ev.clientY,
          vw = viewW(),
          vh = viewH();
        let { left, top, right, bottom } = r0;
        if (dir === 'move') {
          left = clamp(r0.left + dx, GAP, vw - GAP - r0.width);
          top = clamp(r0.top + dy, GAP, vh - GAP - r0.height);
          right = left + r0.width;
          bottom = top + r0.height;
        } else {
          if (dir.includes('w')) left = clamp(r0.left + dx, GAP, r0.right - W_MIN);
          if (dir.includes('e')) right = clamp(r0.right + dx, r0.left + W_MIN, vw - GAP);
          if (dir.includes('n')) top = clamp(r0.top + dy, GAP, r0.bottom - H_MIN);
          if (dir.includes('s')) bottom = clamp(r0.bottom + dy, r0.top + H_MIN, vh - GAP);
        }
        place = { x: left, y: top, h: bottom - top };
        applySize(right - left, null, true);
      },
      (_e, moved) => {
        if (!moved) return;
        applySize(null, null);
        saveSizes({ w: curW(), place });
      },
    );
  };
  press(
    edge,
    () => !phone(),
    (ev) => (floating() ? reshape(edge, ev, 'w') : dockedEdge(ev)),
  );
  press(
    grip,
    () => phone(),
    (ev) => pullSheet(grip, ev),
  );
  press(
    head,
    (ev) => !onControl(ev),
    (ev) => (phone() ? pullSheet(head, ev) : reshape(head, ev, 'move')),
  );
  panel!.querySelectorAll<HTMLElement>('.tutor-edge').forEach((el) =>
    press(
      el,
      () => !phone(),
      (ev) => reshape(el, ev, el.dataset.dir as Edge),
    ),
  );
  // a double-click on the header puts a floating panel back down the right side
  head.addEventListener('dblclick', (ev) => {
    if (!floating() || onControl(ev)) return;
    place = null;
    applySize(curW(), null);
    saveSizes({ w: curW(), place: null });
  });
  edge.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 80 : 24,
      by = ev.key === 'ArrowLeft' ? step : ev.key === 'ArrowRight' ? -step : 0;
    if (!by) return;
    ev.preventDefault();
    setWidth(curW() + by);
    saveSizes({ w: curW(), place });
  });
  edge.addEventListener('dblclick', () => {
    setWidth(W_DEFAULT);
    saveSizes({ w: curW(), place });
  });
  // the bottom edge from the keyboard: taller or shorter (a docked panel starts floating where it is)
  bottom.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 120 : 40,
      by = ev.key === 'ArrowDown' ? step : ev.key === 'ArrowUp' ? -step : 0;
    if (!by || phone()) return;
    ev.preventDefault();
    const r = panel!.getBoundingClientRect();
    place = { x: r.left, y: r.top, h: clamp(r.height + by, H_MIN, viewH() - GAP - r.top) };
    applySize(r.width, null);
    saveSizes({ w: curW(), place });
  });
  // and a double-click makes it as tall as it is docked
  bottom.addEventListener('dblclick', () => {
    if (!floating()) return;
    const d = dockedRect();
    place = { ...place!, y: d.top, h: d.height };
    applyPlace();
    saveSizes({ place });
  });
  // ⇔ steps through narrow, medium and wide (on a phone: short, half and tall)
  panel!.querySelector('#tutor-size')!.addEventListener('click', () => {
    if (phone()) {
      const h = window.innerHeight,
        stops = [Math.round(h * 0.6), Math.round(h * 0.38), 56];
      const t = rootPx('--tutor-top') || stops[1]!;
      const k = stops.reduce((best, v, i) => (Math.abs(v - t) < Math.abs(stops[best]! - t) ? i : best), 0);
      const next = stops[(k + 1) % stops.length]!;
      snap(() => applySize(null, next));
      saveSizes({ top: next });
    } else {
      const fits = PRESETS.filter((p) => p[0] <= widest());
      const k = nearestPreset(curW()),
        next = (fits[(fits.indexOf(PRESETS[k]!) + 1) % fits.length] || PRESETS[0]!)[0];
      snap(() => setWidth(next));
      saveSizes({ w: curW(), place });
    }
  });
  window.addEventListener('resize', () => applySize(null, null));
}

function aboutText() {
  if (!context) return '';
  const what = context.question
    ? 'this question'
    : context.lesson
      ? 'lesson ' + context.lesson
      : context.skill
        ? context.skill
        : '';
  return what ? `<span class="chip">About: ${esc(what.length > 60 ? what.slice(0, 57) + '…' : what)}</span>` : '';
}

/** the settings view: cloud (default) or a model on this device */
function unlimitedCard() {
  const L = T.local,
    on = unlimitedOn(),
    model = L.modelId ? T.model(L.modelId) : null;
  let state = '';
  if (L.state === 'ready') state = `<span class="chip up">On · no waiting</span>`;
  else if (L.state === 'loading')
    state = `<span class="chip" data-live>Getting ready · ${Math.round((L.progress.fraction || 0) * 100)}%</span>`;
  else if (L.state === 'unsupported') state = `<span class="chip">Not available on this device</span>`;
  else if (L.state === 'error') state = `<span class="chip down">Couldn’t start</span>`;
  return `<div class="tutor-card"><p style="margin-bottom:6px"><b>Unlimited mode</b> ${state}</p>
      <label class="tutor-check"><input type="checkbox" id="tutor-unlimited" ${on ? 'checked' : ''} ${L.state === 'unsupported' ? 'disabled' : ''}>
        <span>Also run the free AI on this device, so there is never a wait. It sets itself up in the background the first time${model ? ` (${esc(model.id === 'builtin' ? 'uses the browser’s own AI, nothing to download' : model.size + ', once')})` : ' (about 350 MB on a phone, 1 GB on a computer, once)'}.</span></label>
      <p class="tiny muted" style="margin:6px 0 0">The cloud AI answers while the cloud is free; this device answers whenever it is busy, offline too. Answers from this device never leave it.${L.state === 'error' ? ' ' + esc(L.error) : ''}${L.state === 'unsupported' ? ' This browser can’t run it (it needs WebGPU: Chrome or Edge on a computer, or Safari on a recent Mac, iPhone or iPad).' : ''}</p></div>`;
}
function settingsCard() {
  const current = chosenEngine(),
    device = T.supported();
  const options = [T.CLOUD].concat(builtin ? [T.BUILTIN] : [], T.MODELS);
  return (
    unlimitedCard() +
    `<details class="tutor-card tutor-advanced"><summary><b>Advanced</b></summary>
      <p style="margin:10px 0 8px"><b>How the tutor runs</b></p>
      <fieldset class="tutor-models"><legend class="visually-hidden">Choose how the tutor runs</legend>
        ${options
          .map((m) => {
            const isDevice = m.id !== 'cloud' && m.id !== 'builtin',
              off = isDevice && !device;
            return `<label class="tutor-model${off ? ' off' : ''}"><input type="radio" name="tutor-engine" value="${m.id}" ${m.id === current ? 'checked' : ''} ${off ? 'disabled' : ''}>
            <span><b>${esc(isDevice ? 'On this device: ' + m.name : m.name)}</b> · ${esc(m.size)}${m.id === 'cloud' ? ' <span class="chip up">Recommended</span>' : ''}<br>
            <span class="small muted">${esc(m.note)}${isDevice ? ' Private, and works offline after a one-time download.' : ''}${off ? ' This browser can’t run it (it needs WebGPU).' : ''}</span></span></label>`;
          })
          .join('')}
      </fieldset>
      <button class="btn primary block" id="tutor-use">Use this</button>
      <p style="margin:14px 0 6px"><b>Free cloud services</b></p>
      <p class="small muted" style="margin-bottom:8px">The cloud tutor uses these in turn, so one is usually free to answer at once.</p>
      ${T.PROVIDERS.map(
        (
          p,
        ) => `<label class="tutor-check"><input type="checkbox" class="tutor-provider" value="${p.id}" ${(pref().cloudOff || []).includes(p.id) ? '' : 'checked'}>
        <span><b>${esc(p.name)}</b> · ${esc(p.pace)} · <a href="${p.privacy}" target="_blank" rel="noopener">privacy</a></span></label>`,
      ).join('')}
      <p class="tiny muted" style="margin:4px 0 10px">LLM7’s privacy policy says it isn’t meant for children under 13. Uncheck it to use only ${esc(T.serviceNames(T.PROVIDERS.filter((p) => p.id !== 'llm7')))}.</p>
      <label class="small" for="tutor-llm7-key"><b>Free LLM7 key</b> (optional)</label>
      <div class="row" style="gap:6px;margin-top:4px"><input id="tutor-llm7-key" type="password" autocomplete="off" placeholder="${secrets().llm7 ? (remembered('llm7') ? 'Saved on this device' : 'Saved for this tab') : 'Paste a free key from dash.llm7.io'}" style="flex:1;min-width:0;padding:.45rem .6rem;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--ink)">
        <button class="btn sm" id="tutor-key-save">${secrets().llm7 ? 'Replace' : 'Save'}</button>${secrets().llm7 ? '<button class="btn sm ghost" id="tutor-key-clear">Remove</button>' : ''}</div>
      <label class="tutor-check small" style="margin-top:6px"><input type="checkbox" id="tutor-key-remember" ${remembered('llm7') ? 'checked' : ''}><span>Remember this key on this device</span></label>
      <p class="tiny muted" style="margin:6px 0 0">Without a key it works too. A free key secures LLM7’s published free limits (1 a second, 60 a minute, 250 an hour). Unless you tick Remember, it’s forgotten when you close this tab. It’s never put in a backup.</p>
      <p class="tiny muted" style="margin:10px 0 0">The cloud tutor sends your question and the problem on screen to these services. It never sends your name or your progress. Don’t type personal details. The on-device models send nothing anywhere.</p>
      <p class="tiny muted" style="margin:10px 0 0">Slow, or not answering on a school or office network? <a href="#/tutor/check">Check what works here</a>.</p></details>`
  );
}

/** while the free AI is busy, say so honestly, and give Procademy's own checked first step if there is one */
function waitingText(m: TutorMsg): string {
  if (!waiting) return thinkingHtml(m && m.t0);
  const step = context && context.question && context.steps && context.steps[0];
  return (
    `<span class="muted">The free AI services are busy for a moment. Your reply is coming in ${waiting.seconds} s…</span>` +
    (step
      ? `<div class="tutor-wait-step"><div class="tiny muted">While you wait, Procademy’s first step:</div>${esc(step)}</div>`
      : '')
  );
}

const SHORTER = 'That was too long. Give me a shorter answer: just the key idea and the main steps.';
/** the learner's question an answer replies to */
const questionBefore = (msgs: TutorMsg[] | null | undefined, i: number): string =>
  (
    (msgs || [])
      .slice(0, i)
      .reverse()
      .find((x) => x.role === 'user') || ({} as Partial<TutorMsg>)
  ).content || '';
/** one message in the panel; the newest answer gets follow-ups that fit it, tools, ratings and copying */
function panelMsg(m: TutorMsg, i: number, lastBot: number, cloud: boolean): string {
  if (m.role === 'user')
    return `<div class="tmsg user" data-i="${i}">${T.userHtml ? T.userHtml(m.content) : esc(m.content).replace(/\n/g, '<br>')}${filesOf(m)}</div>`;
  if (m.failed)
    return `<div class="tmsg assistant failed" data-i="${i}">${failedHtml(m, m.helpCtx || context, i)}</div>`;
  if (m.pending)
    return `<div class="tmsg assistant" data-i="${i}">${writingReplies.has(m) ? '' : (m.viz ? T.render('', m) : '') + waitingText(m)}</div>`;
  const done = !!m.content && !m.pic;
  const body =
    m.content || m.viz || m.pic
      ? T.render(m.content, m) +
        (m.via === 'device' && cloud ? '<div class="tmsg-via">answered on this device</div>' : '')
      : '';
  let foot = body ? rowHtml(m, i) + whyHtml(m, i) : '';
  if (done && i === lastBot) {
    const q = questionBefore(history, i),
      fu = followUps(m, q).slice(0, 2),
      long = String(m.content).length > 650;
    const tools = toolsHtml(q, m);
    foot += `<div class="ai-actions tutor-more">${fu.map((f) => `<button type="button" class="chip-btn" data-ask="${esc(f.ask)}">${esc(f.label)}</button>`).join('')}${long ? `<button type="button" class="chip-btn" data-short="${i}" title="Ask for a shorter answer">Too long</button>` : ''}<button type="button" class="chip-btn tutor-more-btn" aria-expanded="false">More</button>
        <span class="tutor-more-chips" hidden>${MORE.map(([l], k) => `<button type="button" class="chip-btn" data-more="${k}">${l}</button>`).join('')}<button type="button" class="chip-btn" data-copypic="${i}" title="Copy the answer as a picture, to paste into a message or a document">Copy as a picture</button></span></div>${tools.trim() ? `<div class="ai-foot">${tools}</div>` : ''}`;
  }
  return `<div class="tmsg assistant" data-i="${i}">${body}${done ? checksHtml(m) : ''}${foot}</div>`;
}

/** the panel as last drawn, its live parts (data-live) left out: render() redraws only when this changes */
let drawnFrame = '';
let activeWriter: ReturnType<typeof writeReply> | null = null;
const panelBusy = () => !!activeWriter || T.busy();
function render(revealLatest = false): void {
  if (!panel || panel.hidden) return;
  const body = panel.querySelector<HTMLElement>('#tutor-body')!,
    status = panel.querySelector('#tutor-status')!,
    note = panel.querySelector('#tutor-note')!;
  const previousTop = body.scrollTop;
  const follow = revealLatest || body.scrollHeight - previousTop - body.clientHeight < 64;
  panel.querySelector('#tutor-about')!.innerHTML = view === 'chat' ? aboutText() : '';
  const ready = T.state === 'ready',
    cloud = ready && T.isCloud();
  const L = T.local;
  status.textContent = waiting
    ? `Free tutor · next reply in ${waiting.seconds} s`
    : ready
      ? cloud
        ? L.state === 'ready'
          ? 'Unlimited · never a wait'
          : L.state === 'loading'
            ? `Free tutor · unlimited mode ${Math.round((L.progress.fraction || 0) * 100)}%`
            : 'Free cloud tutor · no download'
        : `${T.model(T.modelId).name} · on this device`
      : T.state === 'loading'
        ? 'Starting…'
        : 'Off';
  if (ready && cloud && !T.online() && L.state !== 'ready') status.textContent = 'Offline · practice still works';
  note.textContent =
    view !== 'chat'
      ? ''
      : cloud
        ? L.state === 'ready'
          ? 'Free AI: from the cloud when it is free, from this device when it is busy. It can make mistakes; Procademy checks every practice answer itself.'
          : `Free AI (GPT-OSS through ${T.serviceNames()}). It can make mistakes; Procademy checks every practice answer itself.`
        : ready
          ? 'Runs on this device. It can make mistakes; Procademy checks every practice answer itself.'
          : '';
  let html = '';
  if (view === 'settings')
    html =
      (window.COACH && COACH.canSpeak()
        ? `<div class="tutor-card"><label class="tutor-check"><input type="checkbox" id="tutor-voice" ${pref().voice ? 'checked' : ''}><span><b>Read answers aloud</b><br><span class="small muted">Each answer is read in this device’s voice as soon as it’s ready.</span></span></label></div>`
        : '') +
      `<div class="tutor-card"><label class="small" for="tutor-lang"><b>Explanations</b></label><select id="tutor-lang" class="tutor-lang">${LANGS.map(([v, l]) => `<option value="${v}" lang="${v}" ${(pref().lang || 'en') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><p class="tiny muted" style="margin:6px 0 0">Practice questions and lessons stay in English.</p></div>` +
      answerCard() +
      memoryCard() +
      settingsCard();
  else {
    if (T.state === 'loading') {
      const pct = Math.round((T.progress.fraction || 0) * 100);
      html = `<div class="tutor-card"><p><b data-live>${T.progress.fraction > 0 && T.progress.fraction < 1 ? 'Downloading the on-device tutor…' : 'Starting the tutor…'}</b></p>
          <div class="pbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" data-live><span style="width:${pct}%"></span></div>
          <p class="tiny muted" style="margin-top:6px" data-live>${esc(T.progress.text || '')}</p>
          <p class="small muted">The first time takes a few minutes; after that it starts in seconds, even offline. <a href="#" class="tutor-use-cloud">Use the free cloud tutor instead</a>.</p></div>`;
    } else if (T.state === 'error') {
      html = `<div class="feedback bad"><span>${esc(T.error)}</span></div><div class="btn-row"><button class="btn sm tutor-use-cloud">Use the free cloud tutor</button></div>`;
    } else if (ready && !history.length && !T.online() && !(T.isCloud() ? T.localReady() : true)) {
      html = `<div class="tutor-card tutor-offline"><p style="margin:0 0 4px"><b>You’re offline</b></p><p class="small" style="margin:0">The free tutor needs the internet${T.local.state !== 'unsupported' ? ', unless Unlimited mode is ready on this device (see the tutor’s settings)' : ''}. It will answer again once you’re back online.</p>${offlineHelp(context, '', true)}</div>`;
    } else if (ready && !history.length && context && context.question) {
      const q = context.question.length > 240 ? context.question.slice(0, 237) + '…' : context.question;
      html = `<div class="tutor-card tutor-q"><div class="tiny muted">Help with this question</div><div class="tutor-q-text">${esc(q)}</div></div>
          <div class="tmsg assistant"><p>Ask anything about it, or pick a button below. The tutor won’t give the answer before you’ve tried it.</p></div>`;
    } else if (ready && !history.length) {
      html = `<div class="tmsg assistant"><p>This is the Procademy tutor. Ask for an explanation, another example or a hint, in any subject. The tutor doesn’t reveal the answer to a practice question before you have tried it.</p></div>`;
    }
    const lastBot = history.length && history[history.length - 1]!.role === 'assistant' ? history.length - 1 : -1;
    html += history.map((m, i) => panelMsg(m, i, lastBot, cloud)).join('');
  }
  panel.querySelector<HTMLElement>('#tutor-clear')!.hidden = !history.length || view !== 'chat' || panelBusy();
  /* a step of a download changes only the parts marked data-live: they are brought up to date and the rest is left as
     it is (the chat, an open More, a selection, the control under the pointer or the keyboard), as is everything when
     nothing changed */
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const live = [...tpl.content.querySelectorAll('[data-live]')];
  live.forEach((el) => el.replaceWith(document.createElement('i')));
  const frame = view + '\n' + tpl.innerHTML;
  if (frame === drawnFrame) {
    const old = body.querySelectorAll('[data-live]');
    if (old.length === live.length) {
      live.forEach((el, k) => old[k]!.replaceWith(el));
      return;
    }
  }
  drawnFrame = frame;
  body.innerHTML = html;
  if (view === 'chat') {
    body.querySelectorAll<HTMLElement>('.tmsg.assistant[data-i]').forEach((el) => {
      const k = Number(el.dataset.i),
        m = history[k];
      if (!m || m.failed) return;
      if (m.pending) {
        const preview = writingPreview(m);
        if (preview) el.replaceChildren(preview);
        return;
      }
      glossaryLinks(el, 4);
      pace(el, m);
    });
  }
  body.querySelectorAll<HTMLElement>('[data-more]').forEach((b) =>
    b.addEventListener('click', () => {
      const k = Number(b.dataset.more);
      send(MORE[k]![1] || pictureAsk(history));
    }),
  );
  body.querySelectorAll('.tutor-more-btn').forEach((b) =>
    b.addEventListener('click', () => {
      const g = b.nextElementSibling as HTMLElement,
        on = g.hidden;
      g.hidden = !on;
      b.setAttribute('aria-expanded', String(on));
      b.textContent = on ? 'Less' : 'More';
    }),
  );
  body.querySelectorAll<HTMLElement>('[data-short]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = history[Number(b.dataset.short)];
      rate(m, 'down', 'long');
      send(SHORTER);
    }),
  );
  wireRow(body, history, (i) => {
    const again = redoPlan(history, i);
    if (again && !panelBusy()) void send(again.q, again.opts);
  });
  body.querySelectorAll<HTMLElement>('[data-copypic]').forEach((b) =>
    b.addEventListener('click', () => {
      const k = Number(b.dataset.copypic);
      copyPicture(history[k]!, questionBefore(history, k));
    }),
  );
  body
    .querySelectorAll<HTMLElement>('[data-retry]')
    .forEach((b) => b.addEventListener('click', () => UI.retry(Number(b.dataset.retry))));
  wireRating(body, history, () => render());
  const lSel = body.querySelector<HTMLSelectElement>('#tutor-lang');
  if (lSel) lSel.addEventListener('change', () => setPref({ lang: lSel.value }));
  if (view === 'settings') {
    wireMemory(body, render);
    wireAnswerCard(body, render);
  }
  const vBox = body.querySelector<HTMLInputElement>('#tutor-voice');
  if (vBox)
    vBox.addEventListener('change', () => {
      setPref({ voice: vBox.checked });
      if (!vBox.checked && window.speechSynthesis) speechSynthesis.cancel();
    });
  const uBox = body.querySelector<HTMLInputElement>('#tutor-unlimited');
  if (uBox)
    uBox.addEventListener('change', () => {
      setPref({ unlimited: uBox.checked });
      if (uBox.checked) {
        if (T.local.state === 'error') T.local.state = 'off';
        maybePrepare();
      }
      render();
    });
  const adv = body.querySelector<HTMLDetailsElement>('.tutor-advanced');
  if (adv) {
    adv.open = !!openAdvanced;
    adv.addEventListener('toggle', () => {
      openAdvanced = adv.open;
    });
  }
  body.querySelectorAll('.tutor-provider').forEach((cb) =>
    cb.addEventListener('change', () => {
      const off = [...body.querySelectorAll<HTMLInputElement>('.tutor-provider')]
        .filter((x) => !x.checked)
        .map((x) => x.value);
      setPref({ cloudOff: off });
    }),
  );
  const keySave = body.querySelector('#tutor-key-save'),
    keyClear = body.querySelector('#tutor-key-clear'),
    keyRemember = body.querySelector<HTMLInputElement>('#tutor-key-remember');
  if (keySave)
    keySave.addEventListener('click', () => {
      const v = body.querySelector<HTMLInputElement>('#tutor-llm7-key')!.value.trim();
      if (v) {
        setSecret('llm7', v, keyRemember && keyRemember.checked);
        render();
      }
    });
  if (keyRemember)
    keyRemember.addEventListener('change', () => {
      const v = secrets().llm7; // a key already saved moves to match the box
      if (v) setSecret('llm7', v, keyRemember!.checked);
    });
  if (keyClear)
    keyClear.addEventListener('click', () => {
      setSecret('llm7', '');
      render();
    });
  const use = body.querySelector('#tutor-use');
  if (use)
    use.addEventListener('click', () => {
      const id =
        (body.querySelector<HTMLInputElement>('input[name="tutor-engine"]:checked') || ({} as { value?: string }))
          .value || 'cloud';
      setPref({ engine: id, enabled: true });
      view = 'chat';
      T.start(id)
        .then(() => {
          if (pending) {
            const q = pending;
            pending = null;
            send(q);
          }
        })
        .catch(() => {});
      render();
    });
  body.querySelectorAll('.tutor-use-cloud').forEach((a) =>
    a.addEventListener('click', (ev) => {
      ev.preventDefault();
      setPref({ engine: 'cloud', enabled: true });
      T.start('cloud').then(() => {
        if (pending) {
          const q = pending;
          pending = null;
          send(q);
        }
      });
    }),
  );
  const quick = panel.querySelector('#tutor-quick')!;
  let kind = 'none';
  if (context)
    kind = context.question
      ? context.answerShown
        ? 'done'
        : context.studentAnswer
          ? 'wrong'
          : 'question'
      : context.lesson
        ? 'lesson'
        : context.skill
          ? 'skill'
          : 'none';
  // starting points while the chat is empty; after that, the follow-ups under each answer take over
  // (help with a practice question stays at hand throughout)
  quick.innerHTML =
    view === 'chat' && ready && !panelBusy() && (!history.length || /question|wrong|done/.test(kind))
      ? (kind === 'none' ? quickNone() : QUICK[kind]!)
          .map((q) => `<button type="button" class="btn sm">${esc(q)}</button>`)
          .join('')
      : '';
  quick
    .querySelectorAll('button')
    .forEach((b) => b.addEventListener('click', () => send(b.textContent, { page: b.textContent === PAGE_Q })));
  panel.querySelector<HTMLTextAreaElement>('#tutor-text')!.placeholder =
    context && context.question ? 'Ask about this question…' : 'Ask, or ask for a graph…';
  const sendBtn = panel.querySelector<HTMLButtonElement>('#tutor-send')!;
  sendBtn.textContent = panelBusy() ? 'Stop' : 'Send';
  sendBtn.type = panelBusy() ? 'button' : 'submit';
  sendBtn.onclick = panelBusy()
    ? (ev: MouseEvent) => {
        ev.preventDefault();
        T.stop();
        activeWriter?.stop();
      }
    : null;
  panel.querySelector<HTMLElement>('#tutor-form')!.hidden = view !== 'chat';
  panel.querySelector<HTMLTextAreaElement>('#tutor-text')!.disabled = !ready;
  const att = panel.querySelector<HTMLButtonElement>('#tutor-attach');
  if (att) att.disabled = !ready || view !== 'chat';
  body.scrollTop = history.length && view === 'chat' ? (follow ? body.scrollHeight : previousTop) : 0;
}

async function send(text: string | null | undefined, opts?: AgainOpts & { page?: boolean }): Promise<void> {
  text = String(text || '').trim();
  if (panelBusy() || (tray && tray.busy())) {
    if (tray && tray.busy()) note('Still reading your file…');
    return;
  }
  if (!text && !(tray && tray.count())) return;
  if (!text) text = 'Help me with this.';
  const files = opts?.files || (tray ? tray.peek() : []);
  const from = opts?.from ?? history.length;
  const replaced = history.slice(from);
  const plan = UI.plan(text, history.slice(0, from), context, files);
  /** clears the box for a question typed there (one asked again leaves what is being typed), and what it replaces */
  const begin = () => {
    history.splice(from);
    if (opts?.files) return;
    panel!.querySelector<HTMLTextAreaElement>('#tutor-text')!.value = '';
  };
  if (opts && opts.page)
    plan.ctx = Object.assign({}, plan.ctx || {}, {
      notes: [plan.ctx && plan.ctx.notes, pageText(), PAGE_ASK].filter(Boolean).join(' '),
    });
  if (plan.pic || plan.refuse) {
    // a picture needs no AI reply, and works before the tutor starts
    begin();
    history.push({ role: 'user', content: text });
    history.push(
      plan.refuse
        ? { role: 'assistant', content: plan.refuse, at: Date.now() }
        : { role: 'assistant', content: `Here is a picture of ${plan.pic!.prompt}.`, pic: plan.pic, at: Date.now() },
    );
    view = 'chat';
    render(true);
    return;
  }
  if (T.state !== 'ready') {
    pending = text;
    ensureStarted();
    render();
    return;
  }
  maybePrepare();
  view = 'chat';
  begin();
  if (tray && !opts?.files) tray.take();
  history.push({ role: 'user', content: text, files: files.length ? files.map(FILES.keep) : undefined });
  const reply: TutorMsg = { role: 'assistant', content: '', pending: true, viz: plan.viz || undefined, t0: Date.now() };
  history.push(reply);
  const writer = writeReply(reply, () => {
    const body = panel?.hidden || view !== 'chat' ? null : panel?.querySelector<HTMLElement>('#tutor-body');
    const message = body?.querySelector(`.tmsg.assistant[data-i="${history.indexOf(reply)}"]`);
    const follow = body && body.scrollHeight - body.scrollTop - body.clientHeight < 64;
    return (preview) => {
      if (message && preview.parentNode !== message) message.replaceChildren(preview);
      if (follow) body.scrollTop = body.scrollHeight;
    };
  });
  activeWriter = writer;
  render(true);
  const t0 = performance.now();
  try {
    const full = await T.ask(
      UI.forModel(history.slice(0, -1)),
      plan.ctx,
      (partial: string) => {
        reply.content = partial;
      },
      (w: { seconds: number } | null) => {
        waiting = w;
        render();
      },
      {
        prefer: opts?.prefer,
        onComplete: (answer) => {
          noteTime(performance.now() - t0);
          return writer.finish(answer);
        },
      },
    );
    reply.content =
      full || reply.content || (reply.viz ? '' : 'Sorry, I couldn’t think of an answer. Try asking another way.');
    reply.via = T.lastProvider;
    writer.stop();
    UI.finish(text, reply);
    verify(reply, plan.ctx);
    speak(reply);
    if (window.BADGES) BADGES.flag('tutor');
  } catch (e) {
    writer.stop();
    reply.content = e && (e as TutorError).message ? (e as TutorError).message : 'Sorry, something went wrong.';
    // the tutor couldn't answer: say so at once, with Procademy's own help and Try again (never a wait)
    reply.failed = {
      offline: !!(e && (e as TutorError).offline),
      wait: ((e as TutorError) && (e as TutorError).wait) || 0,
      q: text,
      retry: ((e as TutorError) && (e as TutorError).retry) || null,
    };
    reply.helpCtx = plan.ctx || null;
    // asked again, with no new answer: the one it had comes back
    if (replaced[1] && !replaced[1].failed && history.includes(reply)) {
      history.splice(from, 2, ...replaced);
      toast(KEPT);
    }
  }
  delete reply.t0;
  delete reply.pending;
  activeWriter = null;
  waiting = null;
  render();
}
function note(t: string) {
  const n = panel!.querySelector('#tutor-note');
  if (n) n.textContent = t;
}
function filesOf(m: TutorMsg) {
  return m.files && m.files.length && FILES ? `<div class="file-chips">${m.files.map(FILES.chip).join('')}</div>` : '';
}

function ensureStarted(): void {
  if (T.state === 'ready' || T.state === 'loading') return;
  let id = chosenEngine();
  if (id !== 'cloud' && id !== 'builtin' && !T.supported()) {
    id = 'cloud';
    setPref({ engine: 'cloud' });
  }
  // send the waiting question only if the tutor really started (never loop back into ensureStarted)
  T.start(id)
    .then(() => {
      if (T.state === 'ready' && pending) {
        const q = pending;
        pending = null;
        send(q);
      }
    })
    .catch(() => {});
}

const UI = {
  /** what the learner is looking at; views call this on every render */
  setContext(c: TutorCtx | null | undefined): void {
    const changed = JSON.stringify(c || null) !== JSON.stringify(context);
    if (changed && context && c && (context.question || '') !== (c.question || '') && history.length) history = []; // a new question starts a new chat
    context = c || null;
    if (panel && !panel.hidden && changed) render();
    if (changed && c && c.question) setTimeout(() => warm(), 1500); // a question on screen: the tutor may be asked soon
  },
  getContext(): TutorCtx | null {
    return context;
  },
  /** open the panel; { ask } sends that question as soon as the tutor is ready */
  open(opts?: { ask?: string } | null): void {
    opts = opts || {};
    build();
    panel!.hidden = false;
    view = 'chat';
    document.body.classList.add('tutor-open');
    if (opts.ask) pending = opts.ask;
    if (T.state === 'ready' && pending) {
      const q = pending;
      pending = null;
      send(q);
    } else ensureStarted();
    maybePrepare();
    render();
    setTimeout(() => {
      const t = panel!.querySelector<HTMLTextAreaElement>('#tutor-text');
      if (t && !t.disabled) t.focus();
    }, 0);
  },
  close(): void {
    if (!panel) return;
    const wasOpen = !panel.hidden;
    panel.hidden = true;
    document.body.classList.remove('tutor-open');
    const f =
      wasOpen && document.body.classList.contains('on-ai-page')
        ? document.getElementById('ai-details')
        : document.getElementById('tutor-fab');
    if (f) f.focus();
  },
  reset(): void {
    history = [];
    pending = null;
    render();
  },
  /** clear the panel's chat, with Undo */
  clear(): void {
    if (!history.length || panelBusy()) return;
    const kept = history;
    history = [];
    pending = null;
    render();
    undoToast('Chat cleared', () => {
      if (!history.length) {
        history = kept;
        render();
      }
    });
    const t = panel && panel.querySelector<HTMLTextAreaElement>('#tutor-text');
    if (t && !t.disabled) t.focus();
  },
  /** ask a failed question again, the other free service first */
  retry(i: number): void {
    const m = history[i],
      u = history[i - 1];
    if (!m || !m.failed || !u || u.role !== 'user' || panelBusy()) return;
    const q = u.content,
      prefer = m.failed.retry ? [m.failed.retry] : T.PROVIDERS.map((p) => p.id).filter((id) => id !== T.lastProvider);
    send(q, { prefer, files: u.files || [], from: i - 1 });
  },
  history(): TutorMsg[] {
    return history;
  },
  showSettings(): void {
    build();
    panel!.hidden = false;
    document.body.classList.add('tutor-open');
    view = 'settings';
    render();
    panel!.querySelector<HTMLElement>('#tutor-close')?.focus();
  },
  /** for the full page: start the tutor and unlimited mode as the panel would */
  ensureReady(): Promise<typeof T> {
    ensureStarted();
    maybePrepare();
    return T.state === 'ready'
      ? Promise.resolve(T)
      : new Promise<typeof T>((res) => {
          const off = T.on(() => {
            if (T.state === 'ready' || T.state === 'error') {
              off();
              res(T);
            }
          });
        });
  },
  unlimitedOn,
  setPref,
  pref,
  /** start unlimited mode's on-device helper in the background, as opening the tutor does (practice on any topic) */
  prepareBackup: maybePrepare,
  /** the conversation the ⤢ button carried over, once */
  takeHandoff(): { history: TutorMsg[]; context: TutorCtx | null } | null {
    const h = handoff;
    handoff = null;
    return h;
  },
  applySize,
  /** Refresh size controls when the sidebar moves. */
  fit(): void {
    applySize(null, null);
  },
  pace,
  pictureAsk,
  pageText,
  thinkingHtml,
  noteTime,
  speak,
  voiceOn,
  MORE,
  PAGE_Q,
  PAGE_ASK,
  SHORTER,
  SUBJECTS,
  starters,
  followUps,
  toolsFor,
  toolsHtml,
  checkCalcs,
  verify,
  checksHtml,
  rate,
  rateHtml,
  rowHtml,
  wireRow,
  redoPlan,
  agoWords,
  KEPT,
  whyHtml,
  wireRating,
  tuningKeys,
  tuningText,
  WHY,
  plainAnswer,
  copyText,
  copyPicture,
  answerPicture,
  mathPlain,
  offlineHelp,
  failedHtml,
  undoToast,
  writeReply,
  writingPreview,
  glossaryLinks,
  glossaryIn,
  learnerGrade,
  myLevel,
  levelLine,
  wordsFor,
  classLesson,
  answerCard,
  wireAnswerCard,
  applyTextSize,
  LENGTH_LINE,
  questionBefore,
  download,
  micHtml,
  wireMic,
  /** whether this browser can listen (the mic button is left out where it can't), and the mic's picture */
  canListen: !!SR,
  micIcon: MIC,
  warm,
  memoryItems,
  memoryText,
  memoryCard,
  wireMemory,
  withPrefs,
  LANGS,
  LANG_LINE,
  whiteboard,
  stepsOf,
  /** what a question needs before it is sent: a drawing Procademy makes itself (viz), a picture to make
      instead of an AI reply (pic), and the context with any drawing and attached files described */
  plan(text: string, msgs: TutorMsg[] | null | undefined, ctx: TutorCtx | null | undefined, files?: ChatFile[]): Plan {
    const D = window.DRAW,
      Pi = window.PICTURES;
    files = files || [];
    const prev = [...(msgs || [])].reverse().find((m) => m.viz);
    // a bar model or a labeled shape is drawn by Procademy (PICTURES); graphs, number lines and charts by DRAW
    let viz =
      (Pi && Pi.diagramFromRequest && Pi.diagramFromRequest(text)) ||
      (D ? D.fromRequest(text, prev && prev.viz) : null);
    const csv = files.find((f) => f.kind === 'csv');
    if (!viz && csv && FILES && (!D || D.wants(text) || /^help me with this/i.test(text))) viz = FILES.drawingOf(csv);
    const want = !viz && !files.length && Pi ? Pi.wants(text) : null;
    if (want && Pi!.blocked(want.prompt))
      return {
        refuse:
          'Procademy can’t create that picture. Request something suitable for school, such as a diagram for a word problem.',
      };
    // files stay part of the conversation for a few questions, so "now do number 3" still works
    const recent = files.length
      ? files
      : (
          (msgs || [])
            .slice(-6)
            .reverse()
            .find((m) => m.role === 'user' && m.files && m.files.length) || ({} as Partial<TutorMsg>)
        ).files || [];
    const out: TutorCtx = Object.assign({}, ctx || {});
    if (viz) out.drawn = (Pi && Pi.describe && Pi.describe(viz)) || (D ? D.describe(viz) : '');
    if (recent.length && FILES) out.files = FILES.contextText(recent);
    return {
      viz,
      pic: want ? Pi!.make(want.prompt) : null,
      ctx: withPrefs(viz || recent.length ? out : ctx, (ctx && ctx.langCode) || null),
    };
  },
  /** after the answer: fold the tutor's own graph into Procademy's, or draw what it described in words */
  finish(text: string, reply: TutorMsg): void {
    reply.at = Date.now();
    const D = window.DRAW;
    if (!D) return;
    if (reply.viz) {
      const r = D.absorb(reply.viz, reply.content);
      reply.viz = r.viz;
      reply.content = r.content;
    } else if (D.wants(text) && !/```/.test(reply.content || '')) {
      const v = D.fromReply(reply.content);
      if (v) reply.viz = v;
    }
    if (!reply.content && reply.viz) reply.content = 'Here it is. Point at a curve (or tap it) to read off a point.';
  },
  /** the conversation as the model sees it: drawings as their blocks, files by name */
  forModel(msgs: TutorMsg[]): { role: string; content: string }[] {
    return msgs
      .filter((m) => !m.failed)
      .map((m) => ({
        role: m.role,
        content:
          (m.viz ? m.viz + '\n' : '') +
          (m.files && m.files.length ? `[attached: ${m.files.map((f) => f.name).join(', ')}] ` : '') +
          (m.content || ''),
      }));
  },
  init(): void {
    applyCloud();
    build();
  },
};
export const TUTORUI = UI;
window.TUTORUI = TUTORUI;
