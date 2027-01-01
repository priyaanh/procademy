/* The tutor's own page (#/tutor): saved chats, what to ask about, how to explain, and answers with
   follow-ups and links to the Procademy practice that matches. It uses the same engine as the panel
   (TUTOR), so the free cloud services and unlimited mode work here too. Chats are kept on this device
   only (localStorage, never in a backup file). */

import type { Course, Question } from '../core/types.ts';
import { sideDown } from '../shell/side-swipe.ts';
import type { CalcResult } from '../tools/calculator.ts';
import { plainLatex } from './math-text.ts';
import { bindDrawerSwipe, bindHoldMenus, bindKeyboardAway, bindStayAtEnd, touchScreen } from './tutor-touch.ts';
import type { AgainOpts, TutorCtx, TutorMsg } from './tutor-ui.ts';

export interface PlanItem {
  n: number;
  text: string;
  done: boolean;
}
export interface ChatQuiz {
  skill: string;
  seed: string;
  ok: boolean | null;
  said?: number | string | null;
  buddy?: number;
}
export interface CheckedLine {
  line: string;
  ok: boolean;
  right: string;
}
/** a type, not an interface, so it also fits the panel's message files (which take any extra fields) */
export type ChatFile = {
  name: string;
  kind?: string;
  text?: string;
  thumb?: string;
  note?: string;
};
/** a message on the tutor's page: the panel's, plus practice questions, homework plans and Procademy's own lines */
export interface ChatMsg extends TutorMsg {
  files?: ChatFile[];
  quiz?: ChatQuiz;
  hwplan?: { items: PlanItem[] };
  local?: boolean;
  summary?: boolean;
  ms?: number;
  checked?: CheckedLine[];
}
export interface Chat {
  id: string;
  title: string;
  created: number;
  updated: number;
  about: string;
  level: string;
  style: string;
  lang: string;
  messages: ChatMsg[];
  carried?: TutorCtx;
  pinned?: boolean;
  unread?: boolean;
  autoTitlePending?: boolean;
  /** named from the learner's own words ("asdf", "hi"): the first question with a topic names it again */
  provisionalTitle?: boolean;
  buddyRun?: { skills: string[]; title: string; right: number };
}
type FileTray = ReturnType<typeof FILES.tray>;
interface Saved {
  chats: Chat[];
}

const A = window.ACADEMY,
  S = window.STORE,
  T = window.TUTOR,
  UI = window.TUTORUI,
  V = window.VIEWS,
  M = window.M,
  FILES = window.FILES;
const H = V._h,
  esc = M.esc;
const KEY = 'procademy.chats.v1',
  MAX_CHATS = 30,
  MAX_MESSAGES = 60;

/* ---------- saved chats ---------- */
function load(): Saved {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    return o && Array.isArray(o.chats) ? o : { chats: [] };
  } catch {
    return { chats: [] };
  }
}
function save(o: Saved) {
  try {
    o.chats = o.chats.slice(0, MAX_CHATS);
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    /* storage full or blocked: the chat still works */
  }
}
/** where an answer came from, as the page labels it: "This device" or "Cloud · LLM7" */
const whereFrom = (via: string | null) =>
  via === 'device'
    ? 'This device'
    : 'Cloud' + ((n) => (n ? ' · ' + n : ''))(T.PROVIDERS.find((p) => p.id === via)?.name);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function getChat(id: string) {
  if (activeChat?.id === id) return activeChat;
  return load().chats.find((c) => c.id === id) || null;
}
function putChat(chat: Chat) {
  const o = load();
  const saved = o.chats.find((c) => c.id === chat.id);
  if (chat.autoTitlePending && saved && !saved.autoTitlePending) {
    chat.title = saved.title;
    delete chat.autoTitlePending;
  }
  chat.updated = Date.now();
  chat.messages = chat.messages.slice(-MAX_MESSAGES);
  o.chats = [{ ...chat, messages: chat.messages.filter((m) => !m.pending) }].concat(
    o.chats.filter((c) => c.id !== chat.id),
  );
  save(o);
}
function deleteChat(id: string) {
  const o = load();
  o.chats = o.chats.filter((c) => c.id !== id);
  save(o);
}
/** change a saved chat without moving it to the top (rename, pin) */
function editChat(id: string, patch: Partial<Chat>) {
  const o = load(),
    c = o.chats.find((x) => x.id === id);
  if (!c) return;
  Object.assign(c, patch);
  save(o);
}
let chatFilter: 'all' | 'pinned' | 'needs-attention' | 'in-progress' = 'all';
/** The history panel shows pinned chats first, followed by the newest. */
function listed(chats: Chat[]) {
  return chats
    .filter((c) => {
      if (chatFilter === 'pinned') return !!c.pinned;
      if (chatFilter === 'needs-attention') return c.messages.some((m) => !!m.failed);
      if (chatFilter === 'in-progress') return c.id === activeChat?.id;
      return true;
    })
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
}
/** which heading a chat sits under in the list: Pinned, Today, Yesterday, Previous 7 days, Previous 30 days, Older */
const DAY = 864e5;
function groupOf(c: Chat) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = c.updated || c.created || 0,
    start = today.getTime();
  return t >= start
    ? 'Today'
    : t >= start - DAY
      ? 'Yesterday'
      : t >= start - 6 * DAY
        ? 'Previous 7 days'
        : t >= start - 29 * DAY
          ? 'Previous 30 days'
          : 'Older';
}
/** when, for a row: minutes or hours today, the time yesterday, else the date */
function whenLabel(t: number, group: string) {
  const d = new Date(t || 0);
  if (group === 'Today' || (group === 'Pinned' && Date.now() - t < 12 * 3600e3)) return ago(t);
  if (group === 'Yesterday') return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString(
    'en-US',
    Date.now() - t > 300 * DAY
      ? { month: 'short', day: 'numeric', year: 'numeric' }
      : { month: 'short', day: 'numeric' },
  );
}
const chatRow = (c: Chat, on: boolean, group: string) => {
  const n = c.messages.filter((m) => m.role === 'user').length;
  return `<div class="ai-chat${on ? ' on' : ''}${c.pinned ? ' pinned' : ''}${c.unread ? ' unread' : ''}" data-chat="${c.id}"><a href="#/tutor/${c.id}" title="${esc(c.title)}"${on ? ' aria-current="page"' : ''}><span class="t">${c.unread ? '<span class="ai-unread-mark" aria-label="Unread"></span>' : ''}${esc(c.title)}</span><span class="w">${c.pinned ? `<span class="ai-pin-mark" aria-label="Pinned">${ICON('star', 12)}</span>` : ''}${whenLabel(c.updated, group)} · ${n} ${n === 1 ? 'question' : 'questions'}</span></a>
    <button type="button" class="iconbtn sm ai-chat-menu-trigger" popovertarget="ai-chat-menu-${c.id}" aria-label="More options for ${esc(c.title)}" title="More options">${ICON('moreVertical', 18)}</button><div class="ai-chat-menu" id="ai-chat-menu-${c.id}" popover role="menu" aria-label="Options for ${esc(c.title)}"><button type="button" role="menuitem" class="ai-chat-menu-item" data-unread="${c.id}">${ICON('bookmark', 18)}<span>${c.unread ? 'Mark as read' : 'Mark as unread'}</span></button>${window.MOVE && c.messages.length ? `<button type="button" role="menuitem" class="ai-chat-menu-item" data-share="${c.id}">${ICON('globe', 18)}<span>Share public link</span></button>` : ''}<button type="button" role="menuitem" class="ai-chat-menu-item" data-pin="${c.id}">${ICON('bookmark', 18)}<span>${c.pinned ? 'Unpin' : 'Pin'}</span></button><button type="button" role="menuitem" class="ai-chat-menu-item" data-ren="${c.id}">${ICON('pencil', 18)}<span>Rename</span></button><button type="button" role="menuitem" class="ai-chat-menu-item danger" data-del="${c.id}">${ICON('cross', 18)}<span>Delete</span></button></div></div>`;
};
const blankChat = (): Chat => ({
  id: newId(),
  title: 'New chat',
  created: Date.now(),
  updated: Date.now(),
  about: 'general',
  level: 'auto',
  style: 'explain',
  lang: UI.pref().lang || 'en',
  messages: [],
});

/* ---------- what to ask about, and how ---------- */
const LEVELS: [string, string][] = [
  ['auto', 'My level'],
  ['Grades K–2', 'Grades K–2'],
  ['Grades 3–5', 'Grades 3–5'],
  ['6th grade', '6th grade'],
  ['7th grade', '7th grade'],
  ['8th grade', '8th grade'],
  ['High school', 'High school'],
  ['An adult learner', 'Adult'],
];
const STYLES = [
  // a new chat starts here: a plain explanation, with steps or an example only where they help
  [
    'explain',
    'Explain',
    'Explain it clearly in plain words: the main idea first, then steps or an example only where they help.',
  ],
  ['steps', 'Step by step', 'Step by step, saying why each step works.'],
  ['short', 'Short', 'Short and simple: the key idea in a few sentences.'],
  ['example', 'With an example', 'Start from a fully worked example, then explain the idea.'],
  ['new', 'I am new to this', 'As if the student has never seen it: start from what they already know, avoid jargon.'],
  [
    'check',
    'Check my work',
    'The student will share their working: check each step, say which are right, and explain any mistake kindly.',
  ],
  [
    'homework',
    'Homework help: hints only',
    'Homework mode: the student is doing homework. Never give the final answer or work the whole problem; give one hint at a time, ask what they tried, and check their steps.',
  ],
  [
    'socratic',
    'Ask me questions',
    'Socratic: don’t explain or give the answer. Guide with one short question at a time that leads the student to the next step, wait for their reply and build on it. If they are stuck twice in a row, give one small hint, then ask again.',
  ],
  [
    'teach',
    'Teach it back',
    'Teach it back: the student explains the idea in their own words, as if teaching it. Reply as a friendly listener: say what they got right, gently correct anything wrong or missing, and end with one question about the trickiest part.',
  ],
];
/** a level from what the learner is doing (their grade, class book or first saved course): see TUTORUI.myLevel */
const myLevel = () => UI.myLevel();
/** the choices for "Ask about": anything, the class lesson, and skills the learner is working on */
function aboutOptions(): { id: string; label: string }[] {
  const out = [{ id: 'general', label: 'Any question, any subject' }];
  const c = S.get().profile.cpm,
    found = c && A.cpmLesson(c.book, c.lesson);
  if (found) out.push({ id: 'lesson', label: `My class lesson: ${CPMVIEWS.lessonName(found.lesson)}` });
  const seen = new Set();
  (S.get().recent as (string | undefined)[])
    .concat(
      (
        S.get()
          .profile.enrolled.map((id) => A.courseById(id))
          .filter(Boolean) as Course[]
      ).map((co) => A.courseSkills(co).find((id) => S.skill(id).level < 3)),
    )
    .filter((id) => id && A.skills[id] && !seen.has(id) && seen.add(id))
    .slice(0, 8)
    .forEach((id) => out.push({ id: 'skill:' + id, label: 'Skill: ' + H.plain(A.skills[id!]!.title) }));
  return out;
}
/** the context object the engine sends with each question */
function contextFor(chat: Chat): TutorCtx {
  const st = STYLES.find((x) => x[0] === chat.style);
  const level = chat.level === 'auto' ? myLevel() : chat.level;
  let ctx: TutorCtx = {};
  if (chat.about === 'lesson') {
    const c = S.get().profile.cpm,
      f = c && A.cpmLesson(c.book, c.lesson);
    if (f)
      ctx = {
        course: f.book.title,
        lesson: CPMVIEWS.lessonName(f.lesson),
        notes:
          f.lesson.topic +
          ' Skills practiced: ' +
          f.lesson.skills
            .filter((id) => A.skills[id])
            .map((id) => H.plain(A.skills[id]!.title))
            .join(', ') +
          '.',
      };
  } else if (String(chat.about).startsWith('skill:')) {
    const id = chat.about.slice(6),
      def = A.skills[id],
      w = A.whereIs(id);
    if (def) ctx = { course: w ? w.course.title : '', skill: H.plain(def.title), notes: H.plain(def.learn) };
  } else if (chat.about === 'carried' && chat.carried) ctx = Object.assign({}, chat.carried);
  if (level) ctx.level = UI.levelLine(level); // with words that suit the age: very short and concrete for the youngest
  if (st) ctx.style = st[2];
  ctx.langCode = chat.lang || 'en';
  if (UI.LANG_LINE && UI.LANG_LINE[ctx.langCode as keyof typeof UI.LANG_LINE])
    ctx.lang = UI.LANG_LINE[ctx.langCode as keyof typeof UI.LANG_LINE];
  return ctx;
}

/* ---------- related practice: the skills whose titles share the words of the question ---------- */
const STOP = new Set(
  'what when where which while with without would could should about above after again also because been before being between both does doing down during each from further have having here into just more most other over same some such than that their them then there these they this those through under until very want your yours explain please help show tell give make know mean means need does work works solve find another example question questions answer step steps like math number numbers problem problems homework worksheet page graph draw'.split(
    ' ',
  ),
);
/** a light stemmer, so "inequalities", "inequality" and "dividing", "divide" meet */
function stem(w: string) {
  if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && /(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3).replace(/(.)\1$/, '$1');
  if (w.length > 5 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 5 && w.endsWith('e')) return w.slice(0, -1);
  return w;
}
const words = (t: string) =>
  A.normText(t)
    .split(' ')
    .filter((w) => w.length >= 4 && !STOP.has(w))
    .map(stem);
interface SkillDoc {
  id: string;
  title: Set<string>;
  unit: Set<string>;
  learn: Set<string>;
  grade: number | undefined;
}
let index: { docs: SkillDoc[]; idf: (x: string) => number } | null = null;
/** for every skill: the words of its title, its unit and its lesson, and how rare each title word is */
function buildIndex() {
  const docs: SkillDoc[] = [],
    df: Record<string, number> = {};
  Object.keys(A.skills).forEach((id) => {
    const w = A.whereIs(id);
    if (!w) return;
    const title = new Set(words(H.plain(A.skills[id]!.title)));
    const unit = new Set(words(w.unit.title));
    const learn = new Set(words(H.plain(A.skills[id]!.learn || '')));
    title.forEach((x) => {
      df[x] = (df[x] || 0) + 1;
    });
    docs.push({ id, title, unit, learn, grade: w.course.grade });
  });
  const n = docs.length;
  const idf = (x: string) => Math.log(1 + n / (1 + (df[x] || 0)));
  return { docs, idf };
}
/** the Procademy skills that best match a question: title words count most, then the unit, then the lesson
    text; rare words count more than common ones, and skills near the learner's grade get a lift */
function related(text: string, grade?: number | null): string[] {
  const q = [...new Set(words(text))];
  if (!q.length) return [];
  index = index || buildIndex();
  const scored = index.docs
    .map((d) => {
      let sc = 0,
        titleHits = 0;
      q.forEach((x) => {
        const w = index!.idf(x);
        if (d.title.has(x)) {
          sc += 3 * w;
          titleHits++;
        }
        if (d.unit.has(x)) sc += 1 * w;
        if (d.learn.has(x)) sc += 0.8 * w;
      });
      if (grade != null && d.grade != null)
        sc *= Math.abs(d.grade - grade) <= 1 ? 1.5 : Math.abs(d.grade - grade) <= 3 ? 1 : 0.6;
      return { id: d.id, sc, titleHits };
    })
    .filter((x) => x.titleHits > 0 || x.sc > 6);
  return scored
    .sort((a, b) => b.sc - a.sc)
    .slice(0, 3)
    .map((x) => x.id);
}
/** the learner's grade as a number, for ranking related practice */
function gradeNumber(chat: Chat) {
  const lv = chat.level === 'auto' ? myLevel() : chat.level;
  const m = /(\d+)(?:st|nd|rd|th) grade/.exec(lv || '');
  return m
    ? Number(m[1])
    : /High school|adult/i.test(lv || '')
      ? 10
      : /K–2|Kindergarten/.test(lv || '')
        ? 1
        : /3–5|Elementary/.test(lv || '')
          ? 4
          : null;
}

/* ---------- the page ---------- */
const ICON = (name: string, size?: number) => (window.ICONS ? ICONS.svg(name, size) : '');
const SVG = (d: string) =>
  `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SPEAKER = SVG(
  '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
);
const LINK = SVG(
  '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4L11.6 6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
);
const PRINTER = SVG('<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>');
const SIZE_NAMES = ['Normal', 'Large', 'Larger'];
const narrow = () => window.innerWidth < 520;
const placeholder = (style: string) =>
  style === 'check'
    ? narrow()
      ? 'Paste your working'
      : 'Paste your working, one step per line, or attach a photo of it'
    : style === 'teach'
      ? 'Explain it in your own words'
      : narrow()
        ? 'Ask anything'
        : 'Ask anything, or attach a photo';
let syncingStyle = false;
/** how the tutor explains, for this chat: chosen in the composer's picker or in Tutor settings, which both show it */
function setStyle(v: string) {
  if (syncingStyle) return;
  current.style = v;
  if (current.messages.length) putChat(current);
  const t = root.querySelector<HTMLTextAreaElement>('#ai-text');
  if (t) t.placeholder = placeholder(v);
  syncingStyle = true;
  for (const id of ['#ai-style', '#ai-mode']) {
    const select = root.querySelector<HTMLSelectElement>(id);
    if (!select) continue;
    select.value = v;
    // its picker redraws its label on change (bindPickMenus)
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  syncingStyle = false;
}
let current: Chat = null!,
  root: HTMLElement = null!,
  activeChat: Chat | null = null,
  historyOpen = false,
  sessionTimes: number[] = [],
  statusWired = false,
  tray: FileTray | null = null,
  pasteWired = false;

let questionForNewChat: string | null = null;
/** how a chat opened from elsewhere (Home's question box) starts: its explain style */
export interface NewChatStart {
  style?: string;
}
let startForNewChat: NewChatStart = {};
let animateComposerOnDraw: 'down' | 'up' | false = false;
/** the empty chat's question box slides down to its place as the first question draws, as on the Tutor's own Send
    (Home's question box asks for this when the Tutor was too slow to draw the question during its glide over) */
function settleDown() {
  if (current && !current.messages.length) animateComposerOnDraw = 'down';
}
let historyResize: ResizeObserver | undefined;
let pendingDelete: { id: string; at: number; chat: Chat; wasOpen: boolean } | null = null;

/** Open a blank chat and send the question submitted on Home, with any files added there (its tray is this page's). */
function openNew(question: string, start: NewChatStart = {}) {
  questionForNewChat = question.trim();
  startForNewChat = start;
  location.hash = '#/tutor/new';
}

function tutorPage(el: HTMLElement, id: string | null): void {
  const question = id === 'new' ? questionForNewChat : null;
  const start = id === 'new' ? startForNewChat : {};
  questionForNewChat = null;
  startForNewChat = {};
  if (!id || id === 'new' || !el.querySelector('.ai-page')) historyOpen = false;
  root = el;
  document.body.classList.add('on-ai-page');
  UI.close();
  let chat: Chat | null = null;
  if (id === 'new') {
    chat = blankChat();
    if (start.style && STYLES.some(([v]) => v === start.style)) chat.style = start.style;
    const handoff = UI.takeHandoff();
    const h = question === null ? handoff : null;
    if (h && h.history && h.history.length) {
      chat.messages = h.history
        .filter((m: ChatMsg) => !m.failed && (m.content || m.viz || m.pic))
        .map((m: ChatMsg) => ({
          role: m.role,
          content: m.content,
          via: m.via,
          viz: m.viz,
          pic: m.pic,
          files: m.files,
          checks: m.checks,
          rating: m.rating,
          why: m.why,
        }));
      if (h.context) {
        chat.about = 'carried';
        chat.carried = h.context;
      }
      const first = chat.messages.find((m) => m.role === 'user');
      const source = first ? nameSource(first.content, first.files) : '';
      if (first) {
        chat.title = topicTitle(first.content, chat, first.files);
        if (namable(source, chat)) chat.autoTitlePending = true;
        else chat.provisionalTitle = true;
      }
      putChat(chat);
      if (chat.autoTitlePending) void nameChat(chat, source, !T.isCloud());
    }
  } else if (id) chat = getChat(id);
  if (!chat) chat = blankChat();
  if (chat.unread) {
    chat.unread = false;
    editChat(chat.id, { unread: false });
  }
  current = chat;
  if (id !== chat.id && chat.messages.length) history.replaceState(null, '', '#/tutor/' + chat.id);
  draw();
  const input = root.querySelector<HTMLTextAreaElement>('#ai-text');
  if (input && question !== null && (question || waitingFiles().ready)) {
    input.value = question;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    void send(question);
  }
  UI.warm();
  UI.ensureReady().then(() => drawStatus());
  if (!statusWired) {
    statusWired = true;
    const again = () => {
      if (root && root.isConnected && document.body.classList.contains('on-ai-page')) drawStatus();
    };
    T.on(again);
    window.addEventListener('online', again);
    window.addEventListener('offline', again);
  }
}
/** a chat's name: its first question, its LaTeX as plain math (not \[-3x^2+4x+1=0\]), cut to fit the list */
const titleFrom = (msgs: ChatMsg[]) => {
  const u = msgs.find((m) => m.role === 'user');
  const t = u ? plainLatex(u.content).replace(/\s+/g, ' ').trim() : 'New chat';
  return t.length > 52 ? t.slice(0, 49) + '…' : t;
};

/* ---------- chat names ---------- */
/** words that name no topic: greetings, thanks, yes and no, tests, and the little words around them */
const FILLER = new Set(
  'hi hii hiii hello hey heya hiya yo sup howdy greetings good morning afternoon evening night thanks thank thx ty you ok okay kk yes yeah yep yup no nope nah test testing tested lol lmao haha hmm hm um uh huh idk bye cool nice wow oh ah please pls help me im am is it its the an this that what so just again there how are doing with'.split(
    ' ',
  ),
);
const GREETING = new Set('hi hii hiii hello hey heya hiya yo sup howdy greetings morning afternoon evening'.split(' '));
const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].flatMap((r) => [r, [...r].reverse().join('')]);
/** keys pressed along a row ("asdf", "jkl", "qwerty") or letters with no vowel ("sdfg") */
const mashed = (w: string) => w.length >= 3 && (KEY_ROWS.some((r) => r.includes(w)) || /^[b-df-hj-np-tv-xz]+$/.test(w));
/** what a question says when only files were sent */
const FILES_ONLY = 'Help me with this.';
const MATHY = /\d\s*[-+*/=×÷^<>%]|[-+*/=×÷^<>]\s*\d|[=√π∫]|\\[a-z]+/i;
/** what a chat is named from: its first question and any text read from its files */
const nameSource = (text: string, files?: ChatFile[]) =>
  [text]
    .concat((files || []).map((f) => f.text || ''))
    .join('\n')
    .trim();
/** does a message say enough to name its chat by topic? Math does, and so do two real words, or one that is a
    Procademy topic; "asdf", "hi" and "test" don't, so the tutor is never asked to guess a topic for them */
function namable(source: string, chat: Chat) {
  if (MATHY.test(source)) return true;
  const said = (source.toLowerCase().match(/\p{L}{2,}/gu) || []).filter((w) => !FILLER.has(w) && !mashed(w));
  return said.length >= 2 || (said.length === 1 && related(source, gradeNumber(chat)).length > 0);
}
/** the name of a chat whose first message has no topic: the file it brought, a hello, or the learner's own words */
function plainName(text: string, files?: ChatFile[]) {
  const said = text.toLowerCase().match(/\p{L}{2,}/gu) || [];
  if (files?.length && (!text || text === FILES_ONLY))
    return files.some((f) => f.kind === 'image') ? 'Question from a photo' : 'Question from ' + files[0]!.name;
  if (said.some((w) => GREETING.has(w)) && said.every((w) => FILLER.has(w))) return 'Saying hello';
  return titleFrom([{ role: 'user', content: text }]) || 'New question';
}
/** a chat's name, made on this device as soon as it is asked: the skill it matches, else "Math problem" or
    "Tutor discussion" until the tutor names it, and the learner's own words when the message has no topic */
function topicTitle(question: string, chat: Chat, files?: ChatFile[]) {
  const source = nameSource(question, files);
  if (!namable(source, chat)) return plainName(question, files);
  const skill = related(source, gradeNumber(chat))[0];
  if (skill) return H.plain(A.skills[skill]!.title);
  return /[=+÷×^√]|\\(?:frac|sqrt)/.test(source) ? 'Math problem' : 'Tutor discussion';
}

/** Name an answered chat without delaying its first reply or disturbing a manual rename. */
async function nameChat(chat: Chat, firstMessage: string, deviceOnly: boolean) {
  let title = chat.title;
  try {
    const instructions =
      'Write a specific 2–6 word history title in the language of the message. Omit personal details. Return only JSON {"title":"..."}. Name the underlying topic or method in your own words. Do not copy the question, equation, or numbers. Use only what the message says: never guess a topic it does not name. If it has no clear topic (a greeting, a test, random letters), return {"title":""}.';
    const result = await T.complete(
      [
        { role: 'system', content: instructions },
        { role: 'user', content: (deviceOnly ? instructions + '\n\nMessage: ' : '') + firstMessage.slice(0, 1600) },
      ],
      { noWait: true, deviceOnly, background: true },
    );
    const raw = result.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '');
    const parsed = JSON.parse(raw);
    if (typeof parsed?.title === 'string') {
      const short = parsed.title.replace(/\s+/g, ' ').trim();
      if (
        short &&
        short.length <= 56 &&
        !/[{}\n]/.test(parsed.title) &&
        !firstMessage.toLowerCase().includes(short.toLowerCase())
      )
        title = short;
    }
  } catch {
    // Keep the local topic title when the provider is unavailable.
  }
  const saved = load().chats.find((c) => c.id === chat.id);
  if (!saved?.autoTitlePending) return;
  editChat(chat.id, { title, autoTitlePending: false });
  for (const copy of [chat, current, activeChat]) {
    if (copy?.id === chat.id) {
      copy.title = title;
      delete copy.autoTitlePending;
    }
  }
  const link = root?.querySelector<HTMLAnchorElement>(`#ai-chats [data-chat="${CSS.escape(chat.id)}"] a`);
  const label = link?.querySelector('.t');
  if (link && label) {
    link.title = title;
    label.textContent = title;
  }
  refreshChatSearch();
}

function draw() {
  historyResize?.disconnect();
  const chat = current;
  const chats = load().chats;
  const abouts = aboutOptions();
  if (chat.about === 'carried') abouts.unshift({ id: 'carried', label: 'The question I was working on' });
  root.innerHTML = `
      <div class="ai-page${historyOpen ? ' show-chats' : ''}${touchScreen() ? ' composer-low' : ''}${animateComposerOnDraw ? ` composer-${animateComposerOnDraw}` : ''}">
        <dialog class="ai-side" id="ai-side" aria-labelledby="ai-hist-h">
          <section class="ai-hist" aria-labelledby="ai-hist-h">
            <div class="ai-hist-head"><h2 id="ai-hist-h">Your chats</h2>${chats.length ? `<span class="ai-count" aria-label="${chats.length} ${chats.length === 1 ? 'chat' : 'chats'}">${chats.length}</span>` : ''}<div class="ai-hist-actions"><button type="button" class="iconbtn sm ai-history-filter${chatFilter !== 'all' ? ' active' : ''}" id="ai-history-filter" popovertarget="ai-history-filter-menu" aria-label="Filter chats" title="Filter chats">${ICON('filter', 18)}</button><button type="button" class="iconbtn sm ai-history-search" id="ai-search-trigger" aria-label="Search chats" title="Search chats" aria-haspopup="dialog" aria-controls="ai-search-dialog">${ICON('search', 18)}</button><button type="button" class="iconbtn sm ai-history-close" aria-label="Close history" title="Close history" autofocus>${ICON('close', 18)}</button></div></div>
            <div class="ai-history-filter-menu" id="ai-history-filter-menu" popover role="menu" aria-label="Filter chats">
              ${(
                [
                  ['all', 'All chats'],
                  ['pinned', 'Pinned'],
                  ['needs-attention', 'Needs attention'],
                  ['in-progress', 'In progress'],
                ] as const
              )
                .map(
                  ([value, label]) =>
                    `<button type="button" class="ai-history-filter-option" role="menuitemradio" aria-checked="${chatFilter === value}" data-chat-filter="${value}"><span>${label}</span>${chatFilter === value ? ICON('check', 18) : ''}</button>`,
                )
                .join('')}
            </div>
            <nav class="ai-chats" aria-labelledby="ai-hist-h" id="ai-chats">${chatsHtml(chats, chat)}</nav>
          </section>
        </dialog>
        <dialog class="ai-search-dialog" id="ai-search-dialog" aria-label="Search chats">
          <div class="ai-search-head">
            ${H.searchBox({ id: 'ai-find', label: 'Search your chats', placeholder: 'Search chats', cls: 'ai-find' })}
            <button type="button" class="iconbtn" id="ai-search-close" aria-label="Close chat search" title="Close chat search">${ICON('close', 20)}</button>
          </div>
          <section class="ai-search-body" aria-labelledby="ai-search-heading">
            <h2 id="ai-search-heading">Recent chats</h2>
            <p class="visually-hidden" id="ai-search-status" role="status"></p>
            <div id="ai-search-results"></div>
          </section>
        </dialog>
        <dialog class="ai-delete-dialog" id="ai-delete-dialog" aria-labelledby="ai-delete-title" aria-describedby="ai-delete-copy">
          <div class="ai-delete-icon" aria-hidden="true">${ICON('cross', 24)}</div>
          <h2 id="ai-delete-title">Delete this chat?</h2>
          <p id="ai-delete-copy">“<span id="ai-delete-name"></span>” and all its messages will be permanently deleted from this device.</p>
          <div class="ai-delete-actions"><button type="button" class="btn ghost" id="ai-delete-cancel">Cancel</button><button type="button" class="btn ai-delete-confirm" id="ai-delete-confirm">Delete chat</button></div>
        </dialog>
        <section class="ai-main card">
          <div class="ai-bar">
            <h1>Tutor</h1>
            <div class="ai-toolbar" role="group" aria-label="Tutor controls">
              <div class="ai-chat-controls">
                <button type="button" class="chip-btn" id="ai-new" aria-label="New chat" title="New chat">${ICON('plus', 16)} <span>New chat</span></button>
                <button type="button" class="chip-btn" id="ai-chats-btn" aria-expanded="${historyOpen}" aria-controls="ai-side" aria-label="History" title="History">${ICON('chat', 16)} <span>History</span></button>
                <button type="button" class="iconbtn ai-round ai-settings-btn" id="ai-details" popovertarget="ai-status" aria-haspopup="dialog" aria-label="Tutor settings" title="Tutor settings">${ICON('settings', 18)} <span>Settings</span></button>
              </div>
            </div>
            <section class="ai-status" id="ai-status" popover role="dialog" aria-labelledby="ai-status-title">
              <div class="ai-status-head">
                <span class="ai-status-emblem" aria-hidden="true">${ICON('settings', 22)}</span>
                <div class="ai-status-heading"><h2 id="ai-status-title">Tutor settings</h2><p>Make every explanation work for you.</p></div>
                <button type="button" class="iconbtn" popovertarget="ai-status" popovertargetaction="hide" aria-label="Close tutor settings" autofocus>${ICON('close', 18)}</button>
              </div>
              <div class="ai-settings-body">
                <div class="ai-settings-choices">
                  <div class="ai-settings-section-heading"><h3>Learning preferences</h3><p>Choose what the tutor focuses on and how it explains.</p></div>
                  <div class="ai-settings-row"><span>Ask about</span><div class="ai-pick"><span class="ai-pick-icon">${ICON('book', 18)}</span><span class="ai-pick-current"></span><select id="ai-about" aria-label="Ask about">${abouts.map((o) => `<option value="${esc(o.id)}" ${o.id === chat.about ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></div></div>
                  <div class="ai-settings-row"><span>Explain for</span><div class="ai-pick"><span class="ai-pick-icon">${ICON('school', 18)}</span><span class="ai-pick-current"></span><select id="ai-level" aria-label="Explain for">${(LEVELS.some((x) => x[0] === chat.level) ? LEVELS : LEVELS.concat([[chat.level, chat.level]])).map(([v, l]) => `<option value="${esc(v)}" ${v === chat.level ? 'selected' : ''}>${esc(v === 'auto' && myLevel() ? `My level (${myLevel()})` : l)}</option>`).join('')}</select></div></div>
                  <div class="ai-settings-row"><span>How to explain</span><div class="ai-pick"><span class="ai-pick-icon">${ICON('steps', 18)}</span><span class="ai-pick-current"></span><select id="ai-style" aria-label="How to explain">${STYLES.map(([v, l]) => `<option value="${v}" ${v === chat.style ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>
                  <div class="ai-settings-row"><span>Language</span><div class="ai-pick"><span class="ai-pick-icon">${ICON('globe', 18)}</span><span class="ai-pick-current"></span><select id="ai-lang" aria-label="Language of explanations">${UI.LANGS.map(([v, l]) => `<option value="${v}" lang="${v}" ${v === (chat.lang || 'en') ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
                </div>
                <div class="ai-settings-quick">
                  <div class="ai-settings-section-heading"><h3>Quick controls</h3></div>
                  ${window.COACH && COACH.canSpeak() ? `<div class="ai-settings-row"><span>Read answers aloud</span><button type="button" class="iconbtn ai-round ai-voice${UI.voiceOn() ? ' on' : ''}" id="ai-voice" aria-pressed="${UI.voiceOn()}" aria-label="Read answers aloud" title="Read each answer aloud">${SPEAKER}</button></div>` : ''}
                  <div class="ai-settings-row"><span>Text size</span><button type="button" class="iconbtn ai-round ai-size-btn" id="ai-size" aria-label="Text size: ${SIZE_NAMES[UI.pref().textSize || 0]}. Press to change it" title="Text size">Aa</button></div>
                  ${chat.messages.length ? `<div class="ai-settings-row"><span>Share, print or save</span><button type="button" class="iconbtn ai-round ai-share-btn" id="ai-share-btn" aria-label="Share, print or save this chat" title="Share this chat by link, print it, or save it as a PDF or a text file">${window.MOVE ? LINK : PRINTER}</button></div>` : ''}
                </div>
                <div class="ai-settings-performance"><div class="ai-settings-section-heading"><h3>How it runs</h3><p>See where answers come from and how fast they arrive.</p></div><div class="ai-status-live"></div></div>
                <div class="ai-status-tools"></div>
              </div>
            </section>
          </div>
          <div id="ai-share" hidden></div>
          <div class="ai-thread" id="ai-thread" aria-live="polite">${thread()}</div>
          <form class="ai-compose" id="ai-form">
            <div class="ai-box">${FILES ? addButtonHtml('ai') + addMenuHtml('ai') : ''}
              <div class="file-tray" id="ai-tray" hidden></div>
              <textarea id="ai-text" rows="1" placeholder="${placeholder(chat.style)}" aria-label="Your question"></textarea>
              <div class="ai-mode"><div class="ai-pick ai-mode-pick"><span class="ai-pick-current"></span><select id="ai-mode" aria-label="How the tutor explains">${STYLES.map(([v, l]) => `<option value="${v}" ${v === chat.style ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>${UI.micHtml('ai-mic', 'ai-mic')}
              <button class="ai-send${activeChat ? ' stop' : ''}" id="ai-send" type="submit" aria-label="${activeChat ? 'Stop' : 'Send'}">${activeChat ? ICON('stop', 18) : ICON('send', 20)}</button></div>
            <p class="tiny muted ai-hint" id="ai-hint"></p>
          </form>
          ${startersHtml()}
          ${FILES ? canvasHtml('ai') : ''}
        </section>
      </div>`;
  animateComposerOnDraw = false;
  bind();
  drawStatus();
  scrollDown();
}

function chatsHtml(chats: Chat[], chat: Chat) {
  if (!chats.length)
    return `<div class="ai-none"><span class="ai-none-ic">${ICON('chat', 20)}</span><p class="small muted">Your chats show up here, so you can come back to them. They stay on this device.</p></div>`;
  const shown = listed(chats);
  if (!shown.length) return `<div class="ai-none"><p class="small muted">No chats match this filter.</p></div>`;
  const groups: { name: string; list: Chat[] }[] = [];
  shown.forEach((c) => {
    const g = c.pinned ? 'Pinned' : groupOf(c),
      last = groups[groups.length - 1];
    if (last && last.name === g) last.list.push(c);
    else groups.push({ name: g, list: [c] });
  });
  return groups
    .map(
      (g) =>
        `<div class="ai-group"><h3 class="ai-group-h">${g.name}</h3><div class="ai-group-list">${g.list.map((c) => chatRow(c, c.id === chat.id, g.name)).join('')}</div></div>`,
    )
    .join('');
}
function refreshChatSearch() {
  const dialog = root?.querySelector<HTMLDialogElement>('#ai-search-dialog[open]');
  if (!dialog) return;
  const find = dialog.querySelector<HTMLInputElement>('#ai-find')!;
  const query = find.value.trim().toLowerCase();
  const chats = load().chats;
  const matches = query
    ? chats.filter(
        (chat) =>
          chat.title.toLowerCase().includes(query) ||
          chat.messages.some((message) =>
            String(message.content || '')
              .toLowerCase()
              .includes(query),
          ),
      )
    : chats;

  dialog.querySelector('#ai-search-heading')!.textContent = query ? 'Search results' : 'Recent chats';
  dialog.querySelector('#ai-search-status')!.textContent = query ? H.plural(matches.length, 'matching chat') : '';
  const results = dialog.querySelector<HTMLElement>('#ai-search-results')!;
  const focused = results.contains(document.activeElement) ? document.activeElement?.getAttribute('href') : null;
  results.innerHTML = matches.length
    ? `<ul>${matches
        .map((chat) => {
          const group = groupOf(chat);
          const date =
            group === 'Today' || group === 'Yesterday' ? group : whenLabel(chat.updated || chat.created || 0, group);
          return `<li><a href="#/tutor/${esc(chat.id)}"${chat.id === current.id ? ' aria-current="page"' : ''}>${ICON('chat', 20)}<span class="ai-search-title">${esc(chat.title)}</span><span class="ai-search-date">${date}</span></a></li>`;
        })
        .join('')}</ul>`
    : `<p class="ai-search-empty">${query ? 'No matching chats.' : 'No saved chats yet.'}</p>`;
  if (focused) (results.querySelector<HTMLElement>(`[href="${CSS.escape(focused)}"]`) ?? find).focus();
}

function thread() {
  const chat = current;
  if (!chat.messages.length) return starters();
  return chat.messages.map((m, i) => msgHtml(m, i, false)).join('');
}
/** one message: the learner's, a practice question, one of Procademy's own lines, or the tutor's answer */
function msgHtml(m: ChatMsg, i: number, readOnly: boolean): string {
  if (m.role === 'user')
    return `<div class="ai-msg user"><div class="bubble">${T.userHtml(m.content)}${m.files && m.files.length && FILES ? `<div class="file-chips">${m.files.map(FILES.chip).join('')}</div>` : ''}</div></div>`;
  if (m.quiz) return quizHtml(m, i, readOnly);
  if (m.hwplan) return planHtml(m, i, readOnly);
  if (m.failed && !readOnly)
    return `<div class="ai-msg bot ai-failed" data-i="${i}"><div class="bubble">${UI.failedHtml(m, m.helpCtx || null, i)}</div></div>`;
  const checked =
    m.checked && m.checked.length
      ? `<div class="ai-checked"><div class="tiny muted">Procademy checked ${m.checked.length === 1 ? 'this line' : `these ${m.checked.length} lines`} with its own calculator</div><ul>${m.checked.map((x) => `<li class="${x.ok ? 'ok' : 'no'}">${ICON(x.ok ? 'check' : 'cross', 16)}<span>${esc(x.line)}${x.ok ? '' : ` <span class="muted">(it’s ${esc(x.right)})</span>`}</span></li>`).join('')}</ul></div>`
      : '';
  const foot =
    readOnly || m.pending
      ? ''
      : m.local
        ? m.summary
          ? summaryActions(m, i)
          : ''
        : UI.rowHtml(m, i) + UI.whyHtml(m, i) + (m.content && !m.pic ? actions(m, i) : '');
  const bubble = m.pending
    ? m.content
      ? T.render(m.content, m)
      : (m.viz ? T.render('', m) : '') + UI.thinkingHtml(m.t0)
    : (m.content || m.viz || m.pic ? T.render(m.content, m) : '') + UI.checksHtml(m);
  return `<div class="ai-msg bot${m.local ? ' ai-local' : ''}" data-i="${i}">${checked}<div class="bubble">${bubble}</div>${foot}</div>`;
}
function actions(m: ChatMsg, i: number) {
  const um: Partial<ChatMsg> =
    current.messages
      .slice(0, i)
      .reverse()
      .find((x) => x.role === 'user') || {};
  const q =
    (um.content || '') +
    ' ' +
    (um.files || [])
      .map((f) => f.text || '')
      .join(' ')
      .slice(0, 600);
  const seenTitle = new Set();
  const rel = related(
    q +
      ' ' +
      (current.about.startsWith('skill:')
        ? H.plain(A.skills[current.about.slice(6)] ? A.skills[current.about.slice(6)]!.title : '')
        : ''),
    gradeNumber(current),
  ).filter((id) => {
    const t = H.plain(A.skills[id]!.title).toLowerCase();
    return !seenTitle.has(t) && seenTitle.add(t);
  }); // one link per skill name
  const via = m.via ? whereFrom(m.via) : '';
  const fu = UI.followUps(m, um.content || ''),
    long = String(m.content || '').length > 650;
  return `<div class="ai-actions">
      ${fu.map((f) => `<button type="button" class="chip-btn" data-follow="${esc(f.ask)}">${esc(f.label)}</button>`).join('')}
      ${long ? `<button type="button" class="chip-btn" data-short="${i}" title="Ask for a shorter answer">Too long</button>` : ''}
      <button type="button" class="chip-btn" data-practice="${i}" title="A question to try, made and checked by Procademy">Practice question</button>
      <button type="button" class="chip-btn" data-board="${i}" title="See the steps written out, one at a time">Whiteboard</button>
      <button type="button" class="chip-btn ai-more-btn" aria-expanded="false">More</button>
      <span class="ai-more-chips" hidden>
        <button type="button" class="chip-btn" data-follow="Explain that in more detail, step by step.">Explain more</button>
        <button type="button" class="chip-btn" data-picture="${i}">Show me a picture</button>
        <button type="button" class="chip-btn" data-follow="Show me another worked example, with different numbers.">Another example</button>
        <button type="button" class="chip-btn" data-follow="Explain that more simply.">Simpler</button>
        <button type="button" class="chip-btn" data-follow="Why does that work? Explain the idea behind it.">Why?</button>
        <button type="button" class="chip-btn" data-act="copy-pic" data-i="${i}" title="Copy the answer as a picture, to paste into a message or a document">Copy as a picture</button>
      </span>
      ${UI.toolsHtml(um.content || '', m)}
      ${via ? `<span class="tiny muted ai-meta">${esc(via)}${m.ms ? ' · ' + (m.ms / 1000).toFixed(1) + ' s' : ''}</span>` : ''}
    </div>
    ${rel.length && current.messages.findIndex((item) => item.role === 'assistant' && !item.failed) === i ? `<div class="ai-related"><span class="tiny muted">Practice on Procademy:</span>${rel.map((id) => `<a class="chip-btn" href="#/practice/${encodeURIComponent(id)}">${H.lvl(S.skill(id).level)} ${A.skills[id]!.title}</a>`).join('')}</div>` : ''}`;
}
let subject = 'math';
/** the empty chat: starter cards (the class lesson, Quiz me, homework help, Teach it back…), then questions to
    try in each subject, simpler for younger learners */
interface Starter {
  about?: string;
  q?: string;
  label: string;
  sub: string;
  icon: string;
  buddy?: boolean;
  style?: string;
  homework?: boolean;
  fill?: string;
  link?: string;
}
function startItems(): Starter[] {
  const items: Starter[] = [];
  const c = S.get().profile.cpm,
    f = c && A.cpmLesson(c.book, c.lesson);
  if (f)
    items.push({
      about: 'lesson',
      q: `Explain my class lesson, ${CPMVIEWS.lessonName(f.lesson)}, step by step.`,
      label: `Explain my class lesson`,
      sub: `${f.book.short} · ${CPMVIEWS.lessonName(f.lesson)}`,
      icon: 'school',
    });
  const quiz = buddyPlan();
  if (quiz) items.push({ buddy: true, label: 'Quiz me', sub: `5 questions on ${quiz.title}`, icon: 'target' });
  items.push({
    style: 'check',
    homework: true,
    fill: 'Check my homework, one problem at a time. Tell me which answers are right, and give me a hint for any that aren’t.',
    label: 'Check my homework',
    sub: 'Attach a photo or a PDF of your work',
    icon: 'check',
  });
  items.push({
    style: 'homework',
    homework: true,
    fill: 'Plan my homework: ',
    label: 'Plan my homework',
    sub: 'Break a worksheet into steps to tick off',
    icon: 'calendar',
  });
  const topic = quiz ? quiz.title : f ? CPMVIEWS.lessonName(f.lesson) : 'an idea from class';
  items.push({
    style: 'teach',
    fill: `Here’s how I’d explain ${topic}: `,
    label: 'Teach it back',
    sub: 'Explain it in your words and get feedback',
    icon: 'pencil',
  });
  if (!f)
    items.push({
      q: 'Graph y = 2x + 1 and y = -x + 4, and show me where they meet.',
      label: 'Draw a graph',
      sub: 'Lines and curves, drawn exactly',
      icon: 'graph',
    });
  items.push({
    link: '#/unlimited/picture',
    label: 'Questions like a picture',
    sub: 'Practice from a screenshot of homework',
    icon: 'image',
  });
  if (items.length < 6)
    items.push({
      q: 'Draw a bar model: the ratio of boys to girls is 3:5, and there are 40 students in all.',
      label: 'Draw a bar model',
      sub: 'For ratio and word problems',
      icon: 'data',
    });
  return items.slice(0, 6);
}
/** the empty chat's question */
function starters() {
  const prompts = [
    'What would you like to understand?',
    'What are you curious about today?',
    'Which idea should we make clearer?',
    'What would you like to figure out?',
    'What can I help you learn?',
    'Where should we start?',
  ];
  const prompt = prompts[Math.floor(Math.random() * prompts.length)];
  return `<div class="ai-empty"><h2 class="ai-prompt">${prompt}</h2></div>`;
}
/** a tablet has the room under an empty chat's question box for the ways to start (app.css shows them from a tablet's
    width up, and puts them away while the keyboard is open) */
function startersHtml() {
  if (!touchScreen() || current.messages.length) return '';
  const items = startItems();
  return `<div class="ai-starters" role="group" aria-label="Ways to start" data-items="${esc(JSON.stringify(items))}">${items
    .map(
      (it, k) =>
        `<button type="button" class="ai-starter" data-k="${k}"><span class="ai-st-ic" aria-hidden="true">${ICON(it.icon, 20)}</span><b>${esc(it.label)}</b><span class="small muted">${esc(it.sub)}</span></button>`,
    )
    .join('')}</div>`;
}
const examplesHtml = () =>
  UI.starters(subject)
    .map(
      ([label, q]) =>
        `<button type="button" class="chip-btn ai-starter ai-ex" data-q="${esc(q)}" title="${esc(q)}">${esc(label)}</button>`,
    )
    .join('');

/* ---------- a homework plan: a worksheet broken into its problems, to do one at a time and tick off ----------
   Procademy finds the numbered problems itself (in the attached file, or typed one per line), so the plan is
   right there, even when the free AI is busy. "Work on it" asks the tutor for hints only. */
const PLAN_RE =
  /^\s*(plan my homework|make (me )?a (homework )?plan|homework plan|break (this|it|my homework|the worksheet)[^.?!]{0,30}(steps|parts|plan))/i;
const minutesFor = (t: string) =>
  3 + (String(t).split(/\s+/).length > 25 ? 3 : String(t).split(/\s+/).length > 12 ? 1 : 0);
function planItems(text: string, files?: ChatFile[] | null): PlanItem[] {
  const typed = String(text || '')
    .replace(PLAN_RE, '')
    .replace(/^\s*[:,-]?\s*/, '');
  const src = [typed].concat((files || []).map((f) => f.text || '')).join('\n');
  let list: { n: number; text: string }[] = FILES && FILES.problems ? FILES.problems(src) : [];
  if (list.length < 2) {
    // a typed list without numbers: one problem a line
    const lines = typed
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 2);
    if (lines.length >= 2) list = lines.slice(0, 30).map((t, k) => ({ n: k + 1, text: t.slice(0, 300) }));
  }
  return list.map((p) => ({ n: p.n, text: p.text, done: false }));
}
function planHtml(m: ChatMsg, i: number, readOnly: boolean) {
  const items = m.hwplan!.items || [],
    done = items.filter((x) => x.done).length,
    mins = items.reduce((a, x) => a + minutesFor(x.text), 0);
  return `<div class="ai-msg bot ai-plan" data-i="${i}"><div class="bubble">
      <div class="ai-plan-head"><b>Your homework plan</b><span class="tiny muted">${items.length} problems · about ${mins} minutes · ${done} done</span></div>
      <div class="pbar" role="progressbar" aria-label="Problems done" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${items.length}"><span style="width:${items.length ? Math.round((done / items.length) * 100) : 0}%"></span></div>
      <ol class="ai-plan-list">${items
        .map(
          (
            x,
            k,
          ) => `<li class="${x.done ? 'done' : ''}"><label class="ai-plan-check"><input type="checkbox" ${readOnly ? 'disabled' : `data-pdone="${i}:${k}"`} ${x.done ? 'checked' : ''}><span><b>${esc(String(x.n))}.</b> ${T.mathHtml ? T.mathHtml(x.text) : esc(x.text)}</span></label>
        <span class="ai-plan-side"><span class="tiny muted">about ${minutesFor(x.text)} min</span>${readOnly || x.done ? '' : `<button type="button" class="chip-btn" data-pwork="${i}:${k}">Work on it</button>`}</span></li>`,
        )
        .join('')}</ol>
      <p class="tiny muted" style="margin:8px 0 0">${done === items.length && items.length ? 'Every problem is done. Well done.' : 'Do them in order and tick each one off. Work on it asks the tutor for hints, never the answer.'}</p></div></div>`;
}
function makePlan(text: string, files: ChatFile[], begin: () => void) {
  const items = planItems(text, files);
  if (items.length < 2) return false;
  const first = current.title === 'New chat';
  begin();
  current.messages.push({ role: 'assistant', local: true, content: '', hwplan: { items } });
  if (first || /^plan my homework/i.test(current.title)) current.title = 'Homework plan: ' + items.length + ' problems';
  current.style = 'homework';
  putChat(current);
  if (location.hash !== '#/tutor/' + current.id) history.replaceState(null, '', '#/tutor/' + current.id);
  draw();
  return true;
}

/** the line under the question box, the Tutor page's and Home's: how to send, where answers come from, and that AI
    can be wrong. Before the tutor has started (Home), it tells of the engine it will start with. */
function hintText() {
  const cloud = T.state === 'off' ? (UI.pref().engine || 'cloud') === 'cloud' : T.isCloud();
  const from =
    T.state !== 'ready' && T.state !== 'off'
      ? 'starting…'
      : cloud
        ? T.localReady()
          ? 'answers come from the cloud, or this device when it is busy'
          : !T.online()
            ? 'you’re offline, and the free tutor needs the internet'
            : 'questions go to a free AI service, never your name or progress'
        : 'runs on this device';
  // one short line on a touch screen, which has no Enter and Shift+Enter to explain
  if (touchScreen())
    return `${from[0]!.toUpperCase()}${from.slice(1)} · AI isn’t human and can be wrong, so double-check.`;
  return `Enter sends · Shift+Enter for a new line · ${from} · AI isn’t human and can make mistakes; double-check its answers.`;
}
function drawStatus() {
  const hint = root && root.querySelector('#ai-hint');
  if (hint) hint.textContent = hintText();
  const box = root && root.querySelector<HTMLElement>('#ai-status');
  if (!box) return;
  const L = T.local,
    cloud = T.isCloud && T.isCloud();
  const pct = Math.round((L.progress.fraction || 0) * 100);
  const model = L.modelId ? T.model(L.modelId) : null;
  const avg = sessionTimes.length
    ? (sessionTimes.reduce((a, b) => a + b, 0) / sessionTimes.length / 1000).toFixed(1)
    : null;
  const rows: [string, string][] = [];
  rows.push([
    'How it runs',
    cloud
      ? 'Free cloud AI (GPT-OSS 20B)'
      : T.state === 'ready'
        ? T.model(T.modelId).name + ' on this device'
        : 'Starting…',
  ]);
  if (cloud) {
    const u = UI.unlimitedOn();
    rows.push([
      'Unlimited mode',
      !u
        ? 'Off'
        : L.state === 'ready'
          ? 'On · never a wait'
          : L.state === 'loading'
            ? `Getting ready · ${pct}%`
            : L.state === 'unsupported'
              ? 'Not on this device'
              : L.state === 'error'
                ? 'Couldn’t start'
                : 'Starts when you ask',
    ]);
    if (model && u)
      rows.push(['On-device model', model.id === 'builtin' ? 'The browser’s own' : `${model.name} · ${model.size}`]);
  }
  if (T.lastProvider) rows.push(['Last answer', whereFrom(T.lastProvider)]);
  if (avg) rows.push(['Average reply', avg + ' s']);
  /* what changes as the tutor works (the rows, the download's progress) is drawn afresh each time; the controls only
     when they change, so a download's many progress steps never take a checkbox or a button from under the pointer
     or the keyboard */
  const live = box.querySelector<HTMLElement>('.ai-status-live')!,
    tools = box.querySelector<HTMLElement>('.ai-status-tools')!;
  live.innerHTML = `<dl class="ai-dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${cloud && L.state === 'loading' ? `<div class="pbar" style="margin:4px 0 8px"><span style="width:${pct}%"></span></div>` : ''}`;
  const html = `${cloud && L.state !== 'unsupported' ? `<label class="tutor-check small"><input type="checkbox" id="ai-unlimited" ${UI.unlimitedOn() ? 'checked' : ''}><span>Unlimited mode: also run the AI on this device so there is never a wait</span></label>` : ''}
      ${UI.answerCard()}
      ${UI.memoryCard()}
      <button class="btn sm ghost" id="ai-settings" type="button">All tutor settings</button>
      <p class="tiny muted" style="margin:6px 0 0">Chats stay on this device. The tutor can make mistakes; Procademy checks every practice answer itself.</p>`;
  if (tools.dataset.drawn === html) return;
  // drawn afresh: the control that had the keyboard keeps it (found again by what it is, not where it was)
  const keyOf = (el: HTMLElement) => `${el.id}|${JSON.stringify({ ...el.dataset })}|${el.textContent}`;
  const focused = document.activeElement instanceof HTMLElement && tools.contains(document.activeElement);
  const had = focused ? keyOf(document.activeElement as HTMLElement) : null;
  tools.innerHTML = html;
  tools.dataset.drawn = html;
  if (had) [...tools.querySelectorAll<HTMLElement>('button, input, select')].find((el) => keyOf(el) === had)?.focus();
  UI.wireMemory(tools, drawStatus);
  UI.wireAnswerCard(tools, drawStatus);
  const u = tools.querySelector<HTMLInputElement>('#ai-unlimited');
  if (u)
    u.addEventListener('change', () => {
      UI.setPref({ unlimited: u.checked });
      if (u.checked) {
        if (T.local.state === 'error') T.local.state = 'off';
        UI.ensureReady();
      }
      drawStatus();
    });
  box.querySelector('#ai-settings')!.addEventListener('click', () => {
    box.hidePopover();
    UI.showSettings();
  });
}

/* The + in a question box and the add menu it opens: the Tutor page's box (its parts' ids start 'ai') and Home's
   (they start 'home-ask') draw and wire the same menu. What it adds waits in the box's tray: one tray, shown in
   whichever box is on the page, so what Home's box holds goes with its question to the Tutor page. */

/** the + in a question box, which opens its add menu */
function addButtonHtml(p: string) {
  return `<button class="iconbtn ai-clip attach-btn" id="${p}-attach" type="button" aria-label="Add to your question" title="Add to your question" popovertarget="${p}-add-menu" aria-controls="${p}-add-menu" aria-expanded="false">${ICON('plus', 24)}</button>`;
}

/** the add menu (a file, a photo, a drawing, or guided learning), and the hidden pickers it opens */
function addMenuHtml(p: string) {
  return `<div class="ai-add-menu" id="${p}-add-menu" popover aria-label="Add to your question">
                <div class="ai-add-main">
                  <button type="button" class="ai-add-option" id="${p}-upload-option">${ICON('clip', 24)}<span>Upload files</span></button>
                  <button type="button" class="ai-add-option" id="${p}-photo-upload">${ICON('image', 24)}<span>Take a photo</span></button>
                  <hr>
                  <button type="button" class="ai-add-option" id="${p}-canvas-option">${ICON('canvas', 24)}<span>Canvas</span></button>
                  <button type="button" class="ai-add-option" id="${p}-guided-option">${ICON('book', 24)}<span>Guided learning</span></button>
                </div>
              </div>
              <input type="file" id="${p}-file" accept="${FILES.ACCEPT}" multiple hidden>
              <input type="file" id="${p}-photo-file" accept="image/*" capture="environment" hidden>`;
}

/** the Canvas the add menu opens: a drawing for the tutor to look at */
function canvasHtml(p: string) {
  return `<dialog class="ai-canvas-dialog" id="${p}-canvas-dialog" aria-labelledby="${p}-canvas-title"><div class="ai-canvas-head"><h2 id="${p}-canvas-title">Canvas</h2><button type="button" class="iconbtn" id="${p}-canvas-close" aria-label="Close canvas">${ICON('close', 20)}</button></div><p>Draw something for your tutor to look at.</p><canvas id="${p}-drawing" width="720" height="420" aria-label="Drawing area"></canvas><div class="ai-canvas-actions"><button type="button" class="btn" id="${p}-canvas-clear">Clear</button><button type="button" class="btn primary" id="${p}-canvas-add">Add drawing</button></div></dialog>`;
}

/** wire a box's + menu, its tray (#p-tray) and a picture pasted into its question; Guided learning picks the
    guided style in that box (guided) */
function bindAddMenu(scope: ParentNode, p: string, text: HTMLTextAreaElement, guided: () => void): void {
  if (!FILES) return;
  const part = <E extends Element>(name: string) => scope.querySelector<E>(`#${p}-${name}`)!;
  const trayEl = part<HTMLElement>('tray');
  if (!tray) tray = FILES.tray(trayEl, () => drawStatus());
  else tray.mount(trayEl);
  const files = tray;
  const input = part<HTMLInputElement>('file');
  const addMenu = part<HTMLElement>('add-menu');
  addMenu.addEventListener('toggle', (ev) => {
    part('attach').setAttribute('aria-expanded', String((ev as ToggleEvent).newState === 'open'));
  });
  part('upload-option').addEventListener('click', () => {
    addMenu.hidePopover();
    input.click();
  });
  input.addEventListener('change', () => {
    files.add(input.files);
    input.value = '';
  });
  const photo = part<HTMLInputElement>('photo-file');
  part('photo-upload').addEventListener('click', () => {
    addMenu.hidePopover();
    photo.click();
  });
  photo.addEventListener('change', () => {
    files.add(photo.files);
    photo.value = '';
  });
  part('guided-option').addEventListener('click', () => {
    addMenu.hidePopover();
    guided();
    text.focus();
  });
  const drawingDialog = part<HTMLDialogElement>('canvas-dialog');
  const drawing = part<HTMLCanvasElement>('drawing');
  let ink: CanvasRenderingContext2D | null = null;
  const clearDrawing = () => {
    ink = drawing.getContext('2d');
    if (!ink) return;
    ink.fillStyle = '#fff';
    ink.fillRect(0, 0, drawing.width, drawing.height);
    ink.strokeStyle = '#172033';
    ink.lineWidth = 4;
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
  };
  part('canvas-option').addEventListener('click', () => {
    addMenu.hidePopover();
    clearDrawing();
    drawingDialog.showModal();
  });
  part('canvas-close').addEventListener('click', () => drawingDialog.close());
  part('canvas-clear').addEventListener('click', clearDrawing);
  part('canvas-add').addEventListener('click', () => {
    drawing.toBlob((blob) => {
      if (blob) files.add([new File([blob], 'drawing.png', { type: 'image/png' })]);
      drawingDialog.close();
    }, 'image/png');
  });
  let drawingNow = false;
  const point = (ev: PointerEvent) => {
    const box = drawing.getBoundingClientRect();
    return {
      x: ((ev.clientX - box.left) * drawing.width) / box.width,
      y: ((ev.clientY - box.top) * drawing.height) / box.height,
    };
  };
  drawing.addEventListener('pointerdown', (ev) => {
    if (!ink) return;
    drawingNow = true;
    drawing.setPointerCapture(ev.pointerId);
    const { x, y } = point(ev);
    ink.beginPath();
    ink.moveTo(x, y);
    ink.lineTo(x, y);
    ink.stroke();
  });
  drawing.addEventListener('pointermove', (ev) => {
    if (!drawingNow || !ink) return;
    const { x, y } = point(ev);
    ink.lineTo(x, y);
    ink.stroke();
  });
  drawing.addEventListener('pointerup', () => {
    drawingNow = false;
  });
  drawing.addEventListener('pointercancel', () => {
    drawingNow = false;
  });
  text.addEventListener('paste', (ev) => {
    const f = ev.clipboardData && [...ev.clipboardData.files];
    if (f && f.length) {
      ev.preventDefault();
      ev.stopPropagation();
      files.add(f);
    }
  });
}

/** the files waiting to go with the next question: how many are ready, and whether one is still being read */
function waitingFiles() {
  return { ready: tray ? tray.count() : 0, reading: !!tray && tray.busy() };
}

/** turn each .ai-pick select in scope (the tutor page, or Home's question box) into the tutor's own pop-up menu */
function bindPickMenus(scope: ParentNode = root) {
  if (typeof HTMLElement.prototype.showPopover !== 'function') return;
  scope.querySelectorAll<HTMLSelectElement>('.ai-pick select').forEach((select) => {
    const pick = select.parentElement!;
    const label = select.getAttribute('aria-label')!;
    const menuId = select.id + '-menu';
    pick.insertAdjacentHTML(
      'beforeend',
      `<button type="button" class="ai-pick-trigger" aria-label="${esc(label)}" aria-haspopup="menu" aria-expanded="false" popovertarget="${menuId}"></button>
       <div class="ai-pick-menu" id="${menuId}" popover role="menu" aria-label="${esc(label)}">
         <div class="ai-pick-heading" aria-hidden="true">${esc(label)}</div>
         ${Array.from(select.options, (option) => `<button class="ai-pick-option" type="button" role="menuitemradio" tabindex="-1"${option.lang ? ` lang="${esc(option.lang)}"` : ''}>${esc(option.label)}${ICON('check', 16)}</button>`).join('')}
       </div>`,
    );
    const trigger = pick.querySelector<HTMLButtonElement>('.ai-pick-trigger')!;
    const menu = pick.querySelector<HTMLElement>('.ai-pick-menu')!;
    const options = [...menu.querySelectorAll<HTMLButtonElement>('.ai-pick-option')];
    select.hidden = true;

    const sync = () => {
      const selected = select.selectedOptions[0];
      trigger.title = selected ? label + ' · ' + selected.label : label;
      const current = pick.querySelector<HTMLElement>('.ai-pick-current');
      if (current) current.textContent = selected?.label || '';
      if (selected) trigger.setAttribute('aria-description', selected.label);
      else trigger.removeAttribute('aria-description');
      options.forEach((option, i) => {
        const active = i === select.selectedIndex;
        option.setAttribute('aria-checked', String(active));
        option.toggleAttribute('autofocus', active);
      });
    };
    sync();
    select.addEventListener('change', sync);
    menu.addEventListener('toggle', () => {
      trigger.setAttribute('aria-expanded', String(menu.matches(':popover-open')));
    });
    trigger.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      ev.preventDefault();
      menu.showPopover({ source: trigger });
      (options[select.selectedIndex] || options[0])?.focus();
    });
    options.forEach((option, i) => {
      option.addEventListener('click', () => {
        select.selectedIndex = i;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        menu.hidePopover();
        trigger.focus();
      });
    });
    menu.addEventListener('keydown', (ev) => {
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      let next: HTMLButtonElement | undefined;
      if (ev.key === 'ArrowDown') next = options[(index + 1) % options.length];
      else if (ev.key === 'ArrowUp') next = options[(index + options.length - 1) % options.length];
      else if (ev.key === 'Home') next = options[0];
      else if (ev.key === 'End') next = options.at(-1);
      else if (ev.key === 'Tab') {
        menu.hidePopover();
        trigger.focus();
      } else if (ev.key.length === 1 && ev.key !== ' ' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        const key = ev.key.toLocaleLowerCase();
        next = [...options.slice(index + 1), ...options.slice(0, index + 1)].find((option) =>
          option.textContent.trim().toLocaleLowerCase().startsWith(key),
        );
      }
      if (next) {
        ev.preventDefault();
        next.focus();
      }
    });
  });
}

function chooseTutorOption(id: string, value: string) {
  const select = root.querySelector<HTMLSelectElement>(id)!;
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

function bindChatSearch(onResult: () => void) {
  const dialog = root.querySelector<HTMLDialogElement>('#ai-search-dialog')!;
  const trigger = root.querySelector<HTMLButtonElement>('#ai-search-trigger')!;
  const find = dialog.querySelector<HTMLInputElement>('#ai-find')!;

  trigger.addEventListener('click', () => {
    find.value = '';
    dialog.showModal();
    refreshChatSearch();
    dialog.querySelector('.ai-search-body')!.scrollTop = 0;
    find.focus();
  });
  dialog.querySelector('#ai-search-close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open) trigger.focus({ preventScroll: true });
  });
  find.addEventListener('input', () => {
    refreshChatSearch();
    dialog.querySelector('.ai-search-body')!.scrollTop = 0;
  });
  let backdropPressed = false;
  dialog.addEventListener('pointerdown', (ev) => {
    backdropPressed = ev.target === dialog;
  });
  dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog && backdropPressed) dialog.close();
    if (
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.shiftKey &&
      !ev.altKey &&
      ev.target instanceof Element &&
      ev.target.closest('#ai-search-results a')
    ) {
      dialog.close();
      onResult();
    }
  });
}

function bindHistory() {
  const trigger = root.querySelector<HTMLButtonElement>('#ai-chats-btn')!;
  const page = root.querySelector<HTMLElement>('.ai-page')!;
  const history = root.querySelector<HTMLDialogElement>('#ai-side')!;
  const close = history.querySelector<HTMLButtonElement>('.ai-history-close')!;
  let modal = false;
  let closing: Animation | undefined;

  const sync = () => {
    if (closing) return;
    const drawer =
      historyOpen &&
      typeof history.showModal === 'function' &&
      getComputedStyle(page).getPropertyValue('--ai-history-drawer').trim() === '1';
    if (modal && !drawer) history.close();
    if (drawer && !modal) {
      history.open = false;
      history.showModal();
    }
    modal = drawer;
    if (!modal) history.open = historyOpen;
  };
  const toggle = (open: boolean) => {
    if (open === historyOpen) return;
    historyOpen = open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open && closing) {
      closing.updatePlaybackRate(1);
      closing.play();
      closing = undefined;
    }
    const entrance = history
      .getAnimations?.()
      .find(
        (animation) =>
          'animationName' in animation &&
          (animation.animationName === 'ai-history-enter' || animation.animationName === 'ai-history-reveal'),
      );
    const settle = () => {
      window.APP?.foldForHistory?.(open);
      page.classList.toggle('show-chats', open);
      sync();
      (open ? close : trigger).focus({ preventScroll: true });
    };
    if (!open && entrance) {
      closing = entrance;
      entrance.updatePlaybackRate(-1);
      entrance.play();
      const finish = () => {
        if (closing !== entrance || historyOpen || !page.isConnected) return;
        closing = undefined;
        settle();
      };
      void entrance.finished.then(finish, finish);
    } else {
      settle();
    }
  };

  trigger.addEventListener('click', () => toggle(!historyOpen));
  close.addEventListener('click', () => toggle(false));
  bindChatSearch(() => {
    if (modal) toggle(false);
  });
  history.querySelectorAll<HTMLButtonElement>('[data-chat-filter]').forEach((option) => {
    option.addEventListener('click', () => {
      chatFilter = option.dataset.chatFilter as typeof chatFilter;
      root.querySelector<HTMLButtonElement>('#ai-history-filter')?.classList.toggle('active', chatFilter !== 'all');
      root.querySelector<HTMLElement>('#ai-history-filter-menu')?.hidePopover();
      root.querySelector('#ai-chats')!.innerHTML = chatsHtml(load().chats, current);
      root.querySelectorAll('[data-chat-filter]').forEach((item) => {
        item.setAttribute('aria-checked', String(item === option));
        item.innerHTML = `<span>${item.textContent?.trim()}</span>${item === option ? ICON('check', 18) : ''}`;
      });
    });
  });
  history.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    toggle(false);
  });
  history.addEventListener('click', (ev) => {
    if (!modal) return;
    if (ev.target === history) {
      const bounds = history.getBoundingClientRect();
      if (
        ev.clientX < bounds.left ||
        ev.clientX > bounds.right ||
        ev.clientY < bounds.top ||
        ev.clientY > bounds.bottom
      )
        toggle(false);
    } else if (
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.shiftKey &&
      !ev.altKey &&
      ev.target instanceof Element &&
      ev.target.closest('.ai-chat a')
    ) {
      toggle(false);
    }
  });
  /* by touch, as chat apps work (tutor-touch.ts): where Your chats is a drawer it follows a finger (where the menu
     runs down the side, the page's sideways swipes are the menu's, so there the drawer is opened with History),
     and a press and hold on a chat opens its menu */
  bindDrawerSwipe({
    page,
    drawer: history,
    enabled: () =>
      getComputedStyle(page).getPropertyValue('--ai-history-drawer').trim() === '1' && (historyOpen || !sideDown()),
    isOpen: () => historyOpen,
    open: () => toggle(true),
    close: () => toggle(false),
  });
  bindHoldMenus(history.querySelector<HTMLElement>('#ai-chats')!, {
    row: '.ai-chat',
    open: (row) => {
      if (!row.querySelector('.ai-chat-menu:popover-open'))
        row.querySelector<HTMLButtonElement>('.ai-chat-menu-trigger')?.click(); // its button: the menu sits beside it
    },
  });
  window.APP?.foldForHistory?.(historyOpen);
  sync();
  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(() => {
      if (page.isConnected) {
        window.APP?.foldForHistory?.(historyOpen);
        sync();
      } else resize.disconnect();
    });
    resize.observe(page);
    historyResize = resize;
  }
}

function bind() {
  const chat = current;
  bindPickMenus();
  bindHistory();
  bindKeyboardAway(root.querySelector<HTMLElement>('#ai-thread')!, () => root.querySelector<HTMLElement>('#ai-text'));
  if (touchScreen()) bindStayAtEnd(root.querySelector<HTMLElement>('#ai-thread')!);
  const page = root.querySelector<HTMLElement>('.ai-page')!;
  const settings = root.querySelector<HTMLElement>('#ai-status')!;
  const settingsHead = settings.querySelector<HTMLElement>('.ai-status-head')!;
  let drag: { x: number; y: number; left: number; top: number } | null = null;
  settingsHead.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    const box = settings.getBoundingClientRect();
    drag = { x: event.clientX, y: event.clientY, left: box.left, top: box.top };
    settingsHead.setPointerCapture(event.pointerId);
  });
  settingsHead.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const left = Math.max(
      8,
      Math.min(window.innerWidth - settings.offsetWidth - 8, drag.left + event.clientX - drag.x),
    );
    const top = Math.max(8, Math.min(window.innerHeight - 100, drag.top + event.clientY - drag.y));
    settings.style.position = 'fixed';
    settings.style.inset = 'auto';
    settings.style.left = `${left}px`;
    settings.style.top = `${top}px`;
  });
  const stopDrag = () => {
    drag = null;
  };
  settingsHead.addEventListener('pointerup', stopDrag);
  settingsHead.addEventListener('pointercancel', stopDrag);
  root.querySelector('.ai-toolbar')!.addEventListener('focusin', (ev) => {
    const control = ev.target;
    if (control instanceof HTMLElement && control.matches(':focus-visible')) {
      control.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  });
  root.querySelector('#ai-new')!.addEventListener('click', () => {
    animateComposerOnDraw = 'up';
    location.hash = '#/tutor/new';
  });
  const deleteDialog = root.querySelector<HTMLDialogElement>('#ai-delete-dialog')!;
  const finishDelete = (confirmed: boolean) => {
    if (!confirmed || !pendingDelete) return;
    const { at, chat: gone, wasOpen } = pendingDelete;
    if (activeChat?.id === gone.id) T.stop();
    deleteChat(gone.id);
    if (wasOpen) {
      current = blankChat();
      history.replaceState(null, '', '#/tutor/new');
    }
    draw();
    UI.undoToast('Chat deleted', () => {
      const o2 = load();
      if (o2.chats.some((c) => c.id === gone.id)) return;
      o2.chats.splice(Math.min(at, o2.chats.length), 0, gone);
      save(o2);
      if (wasOpen) location.hash = '#/tutor/' + gone.id;
      else if (root && root.isConnected && document.body.classList.contains('on-ai-page')) draw();
    });
    pendingDelete = null;
  };
  root.querySelector('#ai-chats')!.addEventListener('click', (ev) => {
    const button = (ev.target as HTMLElement).closest<HTMLElement>('[data-del]');
    if (!button) return;
    ev.preventDefault();
    button.closest<HTMLElement>('.ai-chat-menu')?.hidePopover();
    const saved = load().chats;
    const at = saved.findIndex((c) => c.id === button.dataset.del);
    const chatToDelete = saved[at];
    if (!chatToDelete) return;
    pendingDelete = { id: chatToDelete.id, at, chat: chatToDelete, wasOpen: chatToDelete.id === chat.id };
    root.querySelector('#ai-delete-name')!.textContent = chatToDelete.title;
    deleteDialog.showModal();
    root.querySelector<HTMLButtonElement>('#ai-delete-cancel')!.focus();
  });
  root.querySelector('#ai-delete-cancel')!.addEventListener('click', () => deleteDialog.close());
  root.querySelector('#ai-delete-confirm')!.addEventListener('click', () => {
    deleteDialog.close();
    finishDelete(true);
  });
  deleteDialog.addEventListener('close', () => {
    if (pendingDelete) finishDelete(false);
  });
  const about = root.querySelector<HTMLSelectElement>('#ai-about')!,
    level = root.querySelector<HTMLSelectElement>('#ai-level')!;
  about.addEventListener('change', () => {
    chat.about = about.value;
    if (chat.messages.length) putChat(chat);
  });
  level.addEventListener('change', () => {
    chat.level = level.value;
    if (chat.messages.length) putChat(chat);
  });
  root.querySelector('#ai-style')!.addEventListener('change', (ev) => setStyle((ev.target as HTMLSelectElement).value));
  root.querySelector('#ai-mode')!.addEventListener('change', (ev) => setStyle((ev.target as HTMLSelectElement).value));
  root.querySelector('#ai-lang')!.addEventListener('change', (ev) => {
    chat.lang = (ev.target as HTMLSelectElement).value;
    UI.setPref({ lang: chat.lang });
    if (chat.messages.length) putChat(chat);
  });
  UI.wireMic(root.querySelector('#ai-mic'), root.querySelector('#ai-text'), () => current.lang || 'en');
  const shareB = root.querySelector('#ai-share-btn');
  if (shareB)
    shareB.addEventListener('click', () => {
      root.querySelector<HTMLElement>('#ai-status')?.hidePopover();
      if (window.MOVE) shareChat();
      else printPanel();
    });
  const sizeB = root.querySelector('#ai-size')!;
  sizeB.addEventListener('click', () => {
    const k = ((Number(UI.pref().textSize) || 0) + 1) % 3;
    UI.setPref({ textSize: k });
    UI.applyTextSize();
    sizeB.setAttribute('aria-label', `Text size: ${SIZE_NAMES[k]}. Press to change it`);
    V.toast('Text size: ' + SIZE_NAMES[k]);
  });
  UI.applyTextSize();
  const vb = root.querySelector('#ai-voice');
  if (vb)
    vb.addEventListener('click', () => {
      const on = !UI.voiceOn();
      UI.setPref({ voice: on });
      vb.classList.toggle('on', on);
      vb.setAttribute('aria-pressed', String(on));
      if (!on && window.speechSynthesis) speechSynthesis.cancel();
      V.toast(on ? 'Answers will be read aloud' : 'Reading aloud is off');
    });
  root.querySelector('#ai-chats')!.addEventListener('click', (ev) => {
    const pin = (ev.target as HTMLElement).closest<HTMLElement>('[data-pin]'),
      ren = (ev.target as HTMLElement).closest<HTMLElement>('[data-ren]'),
      unread = (ev.target as HTMLElement).closest<HTMLElement>('[data-unread]'),
      share = (ev.target as HTMLElement).closest<HTMLElement>('[data-share]');
    if (unread) {
      ev.preventDefault();
      unread.closest<HTMLElement>('.ai-chat-menu')?.hidePopover();
      const c = getChat(unread.dataset.unread!);
      if (c) {
        const value = !c.unread;
        editChat(c.id, { unread: value });
        if (c.id === current.id) current.unread = value;
        root.querySelector('#ai-chats')!.innerHTML = chatsHtml(load().chats, current);
      }
      return;
    }
    if (share) {
      ev.preventDefault();
      share.closest<HTMLElement>('.ai-chat-menu')?.hidePopover();
      const c = getChat(share.dataset.share!);
      if (c) void shareChat(c);
      return;
    }
    if (pin) {
      ev.preventDefault();
      const c = getChat(pin.dataset.pin!);
      if (c) {
        editChat(c.id, { pinned: !c.pinned });
        if (c.id === current.id) current.pinned = !c.pinned;
        root.querySelector('#ai-chats')!.innerHTML = chatsHtml(load().chats, current);
      }
      return;
    }
    if (ren) {
      ev.preventDefault();
      const row = ren.closest('.ai-chat'),
        c = getChat(ren.dataset.ren!);
      if (!c || !row) return;
      row.innerHTML = `<form class="ai-ren-form"><label class="visually-hidden" for="ai-ren-in">Chat name</label><input id="ai-ren-in" maxlength="60" value="${esc(c.title)}"><button class="btn sm primary" type="submit">Save</button></form>`;
      const f = row.querySelector('form')!,
        inp = row.querySelector('input')!;
      inp.focus();
      inp.select();
      const done = (keep: boolean) => {
        const t = inp.value.replace(/\s+/g, ' ').trim();
        if (keep && t) {
          editChat(c.id, { title: t, autoTitlePending: false, provisionalTitle: false });
          if (c.id === current.id) {
            current.title = t;
            delete current.autoTitlePending;
            delete current.provisionalTitle;
          }
        }
        root.querySelector('#ai-chats')!.innerHTML = chatsHtml(load().chats, current);
      };
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        done(true);
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          done(false);
        }
      });
    }
  });
  const form = root.querySelector<HTMLFormElement>('#ai-form')!,
    text = root.querySelector<HTMLTextAreaElement>('#ai-text')!;
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (activeChat) {
      T.stop();
      return;
    }
    if (!current.messages.length) animateComposerOnDraw = 'down';
    send(text.value);
  });
  text.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      if (activeChat) return;
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });
  text.addEventListener('input', () => {
    text.style.height = 'auto';
    text.style.height = Math.min(220, text.scrollHeight) + 'px';
  });
  text.focus({ preventScroll: true });
  // files: the + menu, a pasted picture, or a file dropped on the chat
  if (FILES) {
    bindAddMenu(root, 'ai', text, () => {
      const style = root.querySelector<HTMLSelectElement>('#ai-style');
      if (style) style.value = 'socratic';
      setStyle('socratic');
    });
    // a screenshot pasted anywhere on the page (not into another box) is attached too
    if (!pasteWired) {
      pasteWired = true;
      document.addEventListener('paste', (ev) => {
        if (!root || !root.isConnected || !document.body.classList.contains('on-ai-page') || !tray) return;
        const t = ev.target as HTMLElement | null;
        if (t && t.closest && t.closest('input, textarea, [contenteditable]')) return;
        const f = ev.clipboardData && [...ev.clipboardData.files];
        if (f && f.length) {
          ev.preventDefault();
          tray.add(f);
        }
      });
    }
    const main = root.querySelector<HTMLElement>('.ai-main')!;
    main.addEventListener('dragover', (ev) => {
      if (ev.dataTransfer && [...ev.dataTransfer.types].includes('Files')) {
        ev.preventDefault();
        main.classList.add('dropping');
      }
    });
    main.addEventListener('dragleave', (ev) => {
      if (!main.contains(ev.relatedTarget as Node | null)) main.classList.remove('dropping');
    });
    main.addEventListener('drop', (ev) => {
      main.classList.remove('dropping');
      if (ev.dataTransfer && ev.dataTransfer.files.length) {
        ev.preventDefault();
        tray!.add(ev.dataTransfer.files);
      }
    });
  }
  bindThread();
}
/** redraw, keeping the thread where it was scrolled (a rating or a tick shouldn't jump to the bottom) */
function redrawHere() {
  const th = root.querySelector<HTMLElement>('#ai-thread'),
    y = th ? th.scrollTop : 0;
  drawKeepingText();
  const t2 = root.querySelector<HTMLElement>('#ai-thread');
  if (t2) t2.scrollTop = y;
}
/** redraw with what is being typed in the box left there */
function drawKeepingText() {
  const typed = root.querySelector<HTMLTextAreaElement>('#ai-text')?.value || '';
  draw();
  const box = root.querySelector<HTMLTextAreaElement>('#ai-text');
  if (box && typed && !box.value) {
    box.value = typed;
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
function bindThread(th = root.querySelector<HTMLElement>('#ai-thread')!) {
  const bots = th.matches('.ai-msg.bot[data-i]') ? [th] : th.querySelectorAll<HTMLElement>('.ai-msg.bot[data-i]');
  bots.forEach((el) => {
    const m = current.messages[Number(el.dataset.i)],
      b = el.querySelector<HTMLElement>('.bubble');
    if (m && !m.pending && !m.quiz && !m.hwplan && !m.failed && !m.local) UI.glossaryLinks(b, 4);
  });
  th.querySelectorAll<HTMLElement>('[data-short]').forEach((b) =>
    b.addEventListener('click', () => {
      UI.rate(current.messages[Number(b.dataset.short)], 'down', 'long');
      send(UI.SHORTER);
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-act="copy-pic"]').forEach((b) =>
    b.addEventListener('click', () => {
      const k = Number(b.dataset.i);
      UI.copyPicture(current.messages[k]!, UI.questionBefore(current.messages, k));
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-retry]').forEach((b) =>
    b.addEventListener('click', () => retry(Number(b.dataset.retry))),
  );
  UI.wireRating(th, current.messages, () => {
    editChat(current.id, { messages: current.messages });
    redrawHere();
  });
  th.querySelectorAll<HTMLInputElement>('[data-pdone]').forEach((c) =>
    c.addEventListener('change', () => {
      const [i, k] = c.dataset.pdone!.split(':').map(Number) as [number, number],
        it = current.messages[i] && current.messages[i].hwplan && current.messages[i].hwplan.items[k];
      if (!it) return;
      it.done = c.checked;
      editChat(current.id, { messages: current.messages });
      redrawHere();
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-pwork]').forEach((b) =>
    b.addEventListener('click', () => {
      const [i, k] = b.dataset.pwork!.split(':').map(Number) as [number, number],
        it = current.messages[i] && current.messages[i].hwplan && current.messages[i].hwplan.items[k];
      if (!it) return;
      chooseTutorOption('#ai-style', 'homework');
      send(`Help me with problem ${it.n}: ${it.text}`);
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-subj]').forEach((b) =>
    b.addEventListener('click', () => {
      subject = b.dataset.subj!;
      th.querySelectorAll('[data-subj]').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
      const ex = th.querySelector('#ai-examples')!;
      ex.innerHTML = examplesHtml();
      ex.querySelectorAll<HTMLElement>('.ai-ex').forEach((x) => x.addEventListener('click', () => send(x.dataset.q)));
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-follow]').forEach((b) =>
    b.addEventListener('click', () => send(b.dataset.follow)),
  );
  th.querySelectorAll<HTMLElement>('[data-practice]').forEach((b) =>
    b.addEventListener('click', () => practiceHere(Number(b.dataset.practice))),
  );
  th.querySelectorAll<HTMLElement>('[data-board]').forEach((b) => {
    const el = b.closest('.ai-msg'),
      bubble = el && el.querySelector<HTMLElement>('.bubble');
    if (UI.stepsOf(bubble).length < 2) {
      b.hidden = true;
      return;
    }
    b.addEventListener('click', () => {
      const um = current.messages
        .slice(0, Number(b.dataset.board))
        .reverse()
        .find((x) => x.role === 'user');
      UI.whiteboard(UI.stepsOf(bubble), um ? titleFrom([um]) : 'Step by step');
    });
  });
  bindQuiz(th);
  th.querySelectorAll<HTMLElement>('[data-picture]').forEach((b) =>
    b.addEventListener('click', () => send(UI.pictureAsk(current.messages.slice(0, Number(b.dataset.picture))))),
  );
  th.querySelectorAll<HTMLElement>('.ai-more-btn').forEach((b) =>
    b.addEventListener('click', () => {
      const g = b.nextElementSibling as HTMLElement,
        on = g.hidden;
      g.hidden = !on;
      b.setAttribute('aria-expanded', String(on));
      b.textContent = on ? 'Less' : 'More';
    }),
  );
  if (th.id === 'ai-thread')
    th.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-ask]');
      if (b) {
        ev.preventDefault();
        send(b.dataset.ask);
      }
    });
  UI.wireRow(th, current.messages, (i) => {
    const again = UI.redoPlan(current.messages, i);
    if (again) void send(again.q, null, again.opts);
  });
  const st = root.querySelector<HTMLElement>('.ai-starters');
  if (st) {
    const items: Starter[] = JSON.parse(st.dataset.items || '[]');
    st.querySelectorAll<HTMLElement>('.ai-ex').forEach((b) => b.addEventListener('click', () => send(b.dataset.q)));
    st.querySelectorAll<HTMLElement>('.ai-starter:not(.ai-ex)').forEach((b) =>
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.k)]!;
        if (it.link) {
          location.hash = it.link;
          return;
        }
        if (it.buddy) {
          const pl = buddyPlan();
          if (pl) startBuddy(pl.skills, pl.title);
          return;
        }
        if (it.homework && FILES) {
          const fi = root.querySelector<HTMLInputElement>('#ai-file');
          if (fi) fi.click();
        }
        if (it.about) chooseTutorOption('#ai-about', it.about);
        if (it.style) chooseTutorOption('#ai-style', it.style);
        if (it.fill) {
          const t = root.querySelector<HTMLTextAreaElement>('#ai-text')!;
          t.value = it.fill;
          t.focus();
          return;
        }
        send(it.q);
      }),
    );
  }
}
function scrollDown() {
  const th = root && root.querySelector<HTMLElement>('#ai-thread');

  if (th) th.scrollTop = current && current.messages.length ? th.scrollHeight : 0;
} // a new chat opens at its top

/** how T.ask fails: offline, a wait before the next free try, or the service to try next */
interface AskError {
  message?: string;
  offline?: boolean;
  wait?: number;
  retry?: string;
}
async function send(text: string | undefined, extra?: Record<string, unknown> | null, opts?: AgainOpts): Promise<void> {
  text = String(text || '').trim();
  if (activeChat || T.busy()) return;
  if (tray && tray.busy()) {
    V.toast('Still reading your file…');
    return;
  }
  if (!text && !(tray && tray.count())) return;
  if (!text) text = FILES_ONLY;
  const chat = current;
  const isCurrent = () => current === chat && root.isConnected && document.body.classList.contains('on-ai-page');
  const files: ChatFile[] = opts?.files || (tray ? tray.peek() : []);
  const from = opts?.from ?? chat.messages.length; // asked again: it takes the place of the question and answer there
  const replaced = chat.messages.slice(from);
  const plan = UI.plan(
    text,
    modelView(chat.messages.slice(0, from)),
    Object.assign(contextFor(chat), extra || {}),
    files,
  );
  // lines of finished work ("3/4 + 1/6 = 11/12"): Procademy checks them with its calculator first
  const checked =
    /check|homework|right|correct/i.test(text) || chat.style === 'check' || chat.style === 'homework'
      ? checkWork([text].concat(files.map((f) => f.text || '')).join('\n'))
      : [];
  if (checked.length)
    plan.ctx = Object.assign({}, plan.ctx || {}, {
      checked: checked.map((x) => `- ${x.line}: ${x.ok ? 'right' : 'not right; it is ' + x.right}`).join('\n'),
    });
  const begin = () => {
    chat.messages.splice(from);
    chat.messages.push({ role: 'user', content: text, files: files.length ? files.map(FILES.keep) : undefined });
    if (chat.title === 'New chat') chat.title = topicTitle(text, chat, files);
    if (opts?.files) return; // asked again: what is waiting in the box stays
    if (tray) tray.take();
    const box = root.querySelector<HTMLTextAreaElement>('#ai-text');
    if (box) box.value = '';
  };
  // a homework plan: Procademy splits the worksheet into its problems itself; if it can't, the tutor is asked
  if (PLAN_RE.test(text)) {
    if (makePlan(text, files, begin)) return;
    plan.ctx = Object.assign({}, plan.ctx || {}, {
      style:
        'Homework plan: list each problem on the worksheet as a numbered step, with about how many minutes it takes. Don’t solve any of them.',
    });
  }
  if (plan.pic || plan.refuse) {
    // a picture is made by the picture AI; no tutor reply needed
    begin();
    chat.messages.push(
      plan.refuse
        ? { role: 'assistant', content: plan.refuse, at: Date.now() }
        : { role: 'assistant', content: `Here is a picture of ${plan.pic!.prompt}.`, pic: plan.pic, at: Date.now() },
    );
    putChat(chat);
    if (location.hash !== '#/tutor/' + chat.id) history.replaceState(null, '', '#/tutor/' + chat.id);
    drawKeepingText();
    return;
  }
  await UI.ensureReady();
  if (activeChat || T.busy() || !isCurrent()) return;
  if (T.state !== 'ready') {
    V.toast('The tutor couldn’t start. Try again in a moment.');
    return;
  }
  const firstMessage = chat.messages.length === 0 && chat.title === 'New chat';
  // the tutor names a chat after its first question with a topic; until then its name is the learner's own words
  const source = nameSource(text, files);
  const naming = (firstMessage || !!chat.provisionalTitle) && namable(source, chat);
  begin();
  if (firstMessage && !naming) chat.provisionalTitle = true;
  if (naming) {
    if (chat.provisionalTitle) {
      chat.title = topicTitle(text, chat, files);
      delete chat.provisionalTitle;
      editChat(chat.id, { title: chat.title, autoTitlePending: true });
    }
    chat.autoTitlePending = true;
  }
  const reply: ChatMsg = {
    role: 'assistant',
    content: '',
    pending: true,
    viz: plan.viz || undefined,
    checked: checked.length ? checked : undefined,
    t0: Date.now(),
  };
  chat.messages.push(reply);
  putChat(chat);
  if (location.hash !== '#/tutor/' + chat.id) history.replaceState(null, '', '#/tutor/' + chat.id);
  const liveThread = () => (isCurrent() ? root.querySelector<HTMLElement>('#ai-thread') : null);
  const liveMessage = (thread: HTMLElement | null) =>
    thread?.querySelector<HTMLElement>(`.ai-msg.bot[data-i="${chat.messages.indexOf(reply)}"]`);
  activeChat = chat;
  drawKeepingText();
  const t0 = performance.now();
  // Provider chunks arrive in uneven bursts. Keep their cumulative text and reveal it on a steady
  // frame clock; only this reply's bubble is touched while it is being written.
  let incoming = '';
  let shown = 0;
  let lastSafeLength = 0;
  let startedAt = 0;
  let frame = 0;
  let followReply = true;
  const safeStreamingText = (value: string): string => {
    // Keep unfinished formatting tokens out of view until their closing token arrives.
    let end = value.length;
    const pairs: Array<[string, string]> = [
      ['```', '```'],
      ['$$', '$$'],
      ['**', '**'],
      ['__', '__'],
      ['`', '`'],
      ['$', '$'],
    ];
    for (const [open, close] of pairs) {
      let at = value.lastIndexOf(open);
      if (at < 0) continue;
      if (open === '```' && at > 0 && value[at - 1] !== '\n') continue;
      if (value.indexOf(close, at + open.length) < 0) end = Math.min(end, at);
    }
    return value.slice(0, end);
  };
  const pumpReply = (now: number) => {
    if (!startedAt) startedAt = now;
    // Reduced motion: no typing effect, each part shows whole as it arrives.
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const target = still
      ? incoming.length
      : Math.min(incoming.length, Math.max(shown + 1, Math.floor(((now - startedAt) * 72) / 1000)));
    const safe = safeStreamingText(incoming.slice(0, target));
    const thread = liveThread();
    const message = liveMessage(thread);
    const bubble = message?.querySelector<HTMLElement>('.bubble');
    if (safe.length > lastSafeLength && bubble && thread) {
      // Render through the existing markdown/math renderer, but never expose an unfinished token.
      bubble.innerHTML = T.render(safe, reply);
      bubble.classList.add('ai-streaming');
      lastSafeLength = safe.length;
      if (followReply) thread.scrollTop = thread.scrollHeight;
    }
    shown = target;
    if (shown < incoming.length) frame = requestAnimationFrame(pumpReply);
    else frame = 0;
  };
  try {
    const full = await T.ask(
      UI.forModel(modelView(chat.messages.slice(0, -1))),
      plan.ctx,
      (partial: string) => {
        reply.content = partial;
        if (!partial) return;
        if (partial.startsWith(incoming)) incoming = partial;
        else incoming += partial.slice(incoming.length);
        const thread = liveThread();
        if (thread && thread.scrollHeight - thread.scrollTop - thread.clientHeight > 64) followReply = false;
        if (!frame) frame = requestAnimationFrame(pumpReply);
      },
      (w: { seconds: number } | null) => {
        const last = liveMessage(liveThread())?.querySelector('.bubble');
        if (last && !reply.content)
          last.innerHTML =
            (reply.viz ? T.render('', reply) : '') +
            (w
              ? `<span class="muted">The free AI services are busy for a moment. Your reply is coming in ${w.seconds} s…</span>`
              : UI.thinkingHtml(reply.t0));
      },
      { prefer: opts?.prefer },
    );
    reply.content =
      full || reply.content || (reply.viz ? '' : 'Sorry, I couldn’t think of an answer. Try asking another way.');
    reply.via = T.lastProvider;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    reply.ms ??= Math.round(performance.now() - t0);
    sessionTimes.push(reply.ms);
    UI.noteTime(reply.ms);
    UI.finish(text, reply);
    UI.verify(reply, plan.ctx);
    UI.speak(reply);
    if (window.BADGES) BADGES.flag('tutor');
  } catch (e) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    reply.content = e && (e as AskError).message ? (e as AskError).message! : 'Sorry, something went wrong.';
    // the tutor couldn't answer: say so at once, with Procademy's own help and Try again (never a wait)
    reply.failed = {
      offline: !!(e && (e as AskError).offline),
      wait: ((e as AskError | null) && (e as AskError).wait) || 0,
      q: text,
      retry: ((e as AskError | null) && (e as AskError).retry) || null,
    };
    const c: TutorCtx = plan.ctx || {};
    reply.helpCtx = c.question
      ? { question: c.question, steps: c.steps, answerShown: c.answerShown, skill: c.skill }
      : c.skill
        ? { skill: c.skill }
        : null;
  }
  if (reply.failed) delete chat.autoTitlePending;
  delete reply.pending;
  delete reply.t0;
  activeChat = null;
  // asked again, with no new answer: the one it had comes back
  const kept = !!reply.failed && !!replaced[1] && !replaced[1].failed;
  if (kept) chat.messages.splice(from, 2, ...replaced);
  if (load().chats.some((saved) => saved.id === chat.id)) putChat(chat);
  refreshChatSearch();
  if (naming && chat.autoTitlePending) void nameChat(chat, source, reply.via === 'device' || !T.isCloud());
  if (document.body.classList.contains('on-ai-page')) {
    const button = root.querySelector('#ai-send');
    button?.setAttribute('aria-label', 'Send');
    button?.classList.remove('stop');
    if (button) button.innerHTML = ICON('send', 20);
    if (kept && isCurrent()) {
      redrawHere();
      V.toast(UI.KEPT);
      return;
    }
    const thread = liveThread();
    const message = liveMessage(thread);
    if (thread && message) {
      const follow = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 64;
      const template = document.createElement('template');
      template.innerHTML = msgHtml(reply, chat.messages.indexOf(reply), false);
      const final = template.content.firstElementChild as HTMLElement;
      message.replaceWith(final);
      bindThread(final);
      if (follow) scrollDown();
      drawStatus();
    }
  }
}

/** ask a failed question again, the other free service first */
function retry(i: number) {
  const m = current.messages[i],
    u = current.messages[i - 1];
  if (activeChat || !m || !m.failed || !u || u.role !== 'user') return;
  send(u.content, null, {
    files: u.files || [],
    from: i - 1,
    prefer: m.failed.retry
      ? [m.failed.retry]
      : T.PROVIDERS.map((p: { id: string }) => p.id).filter((id: string) => id !== T.lastProvider),
  });
}

/* ---------- practice in the chat: Procademy's own questions, checked by Procademy ----------
   "Practice question" under an answer and "Quiz me" make a question from the skill the chat is about (A.question),
   check the answer with the same checker as the practice screen (A.check), and count it toward today. A miss is
   saved for Review like any practice question. The tutor never sees the answer before the learner has tried. */
const QUIZ_N = 5;
const quizQ = (z: ChatQuiz | undefined): Question | null => {
  try {
    return z && A.skills[z.skill] ? A.question(z.skill, z.seed) : null;
  } catch {
    return null;
  }
};
const newSeed = () => 'chat-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const quizMsg = (skill: string, buddy?: number): ChatMsg => ({
  role: 'assistant',
  content: '',
  quiz: Object.assign({ skill, seed: newSeed(), ok: null }, buddy ? { buddy } : {}),
});
function lessonSkills(): string[] {
  const c = S.get().profile.cpm,
    f = c && A.cpmLesson(c.book, c.lesson);
  return f ? f.lesson.skills.filter((id) => A.skills[id] && A.whereIs(id)) : [];
}
/** what "Quiz me" practices: the class lesson, else the skills practiced lately, else what's next in a saved course */
function buddyPlan(): { skills: string[]; title: string } | null {
  const c = S.get().profile.cpm,
    f = c && A.cpmLesson(c.book, c.lesson),
    ls = lessonSkills();
  if (f && ls.length) return { skills: ls, title: CPMVIEWS.lessonName(f.lesson) };
  const rec = S.get()
    .recent.filter((id) => A.skills[id] && A.whereIs(id))
    .slice(0, 3);
  if (rec.length)
    return { skills: rec, title: rec.length === 1 ? H.plain(A.skills[rec[0]!]!.title) : 'what you practiced lately' };
  const co = S.get()
      .profile.enrolled.map((id) => A.courseById(id))
      .filter(Boolean)[0],
    nx = co && A.courseSkills(co).find((id) => S.skill(id).level < 3);
  return nx ? { skills: [nx], title: H.plain(A.skills[nx]!.title) } : null;
}
/** the skill a practice question should come from: the one chosen, else what the question was about, else the lesson */
function skillFor(chat: Chat, text: string) {
  if (String(chat.about).startsWith('skill:') && A.skills[chat.about.slice(6)]) return chat.about.slice(6);
  const rel = related(text || '', gradeNumber(chat)).filter((id) => A.whereIs(id));
  if (rel.length) return rel[0];
  const ls = lessonSkills();
  if (ls.length) return ls[0];
  return S.get().recent.find((id) => A.skills[id] && A.whereIs(id)) || null;
}
const saidHtml = (q: Question, z: ChatQuiz) =>
  q.type === 'choice' ? q.choices![Number(z.said)] || '' : esc(String(z.said == null ? '' : z.said));
const answerHtml = (q: Question) => (q.type === 'choice' ? q.answer : esc(A.answerText(q)));
function quizHtml(m: ChatMsg, i: number, readOnly: boolean) {
  const z = m.quiz!,
    q = quizQ(z);
  if (!q)
    return `<div class="ai-msg bot" data-i="${i}"><div class="bubble muted">This practice question can’t be shown here.</div></div>`;
  const done = z.ok === true || z.ok === false;
  const input = done
    ? ''
    : readOnly
      ? '<p class="small muted">Not answered yet.</p>'
      : q.type === 'choice'
        ? `<div class="ai-quiz-choices" role="group" aria-label="Choose an answer">${q.choices!.map((c, k) => `<button type="button" class="chip-btn" data-qi="${i}" data-qchoice="${k}">${c}</button>`).join('')}</div>`
        : `<form class="ai-quiz-form" data-qi="${i}"><label class="visually-hidden" for="qz-${i}">Your answer</label><input id="qz-${i}" autocomplete="off" spellcheck="false" inputmode="${q.type === 'number' ? 'decimal' : 'text'}" placeholder="Your answer"><button class="btn sm primary" type="submit">Check</button></form>`;
  const fb = done
    ? `<div class="ai-quiz-fb ${z.ok ? 'good' : 'bad'}">${ICON(z.ok ? 'check' : 'cross', 18)}<span>${z.ok ? 'Right, well done.' : `Not quite. You answered ${saidHtml(q, z)}, and the answer is <b>${answerHtml(q)}</b>.`}</span></div>`
    : '';
  const acts =
    done && !readOnly
      ? `<div class="ai-actions"><button type="button" class="chip-btn" data-qboard="${i}">See the steps on a whiteboard</button><button type="button" class="chip-btn" data-qask="${i}">Ask the tutor about it</button>${z.buddy ? '' : `<button type="button" class="chip-btn" data-qmore="${i}">Another one</button>`}</div>`
      : '';
  return `<div class="ai-msg bot ai-quiz" data-i="${i}"><div class="bubble"><div class="tiny muted ai-quiz-head">${z.buddy ? `Question ${z.buddy} of ${QUIZ_N}` : 'A practice question'} · ${A.skills[z.skill]!.title}</div>
      <div class="ai-quiz-q">${q.prompt}</div>${input}<p class="small ai-quiz-msg" role="alert"></p>${fb}</div>${acts}</div>`;
}
function bindQuiz(th: HTMLElement) {
  th.querySelectorAll<HTMLElement>('[data-qchoice]').forEach((b) =>
    b.addEventListener('click', () => answerQuiz(Number(b.dataset.qi), Number(b.dataset.qchoice))),
  );
  th.querySelectorAll<HTMLFormElement>('.ai-quiz-form').forEach((f) =>
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      answerQuiz(Number(f.dataset.qi), f.querySelector('input')!.value);
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-qboard]').forEach((b) =>
    b.addEventListener('click', () => {
      const z = current.messages[Number(b.dataset.qboard)]!.quiz!,
        q = quizQ(z);
      if (q) UI.whiteboard(q.hints, H.plain(A.skills[z.skill]!.title));
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-qask]').forEach((b) =>
    b.addEventListener('click', () => {
      const z = current.messages[Number(b.dataset.qask)]!.quiz!,
        q = quizQ(z);
      if (!q) return;
      send('Explain how to get the answer to this practice question, step by step.', {
        skill: H.plain(A.skills[z.skill]!.title),
        question: H.plain(q.prompt),
        choices: q.type === 'choice' ? q.choices!.map(H.plain) : undefined,
        steps: q.hints.map(H.plain),
        answerShown: true,
        answer: H.plain(A.answerText(q)),
        studentAnswer: H.plain(saidHtml(q, z)) || undefined,
      });
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-qmore]').forEach((b) =>
    b.addEventListener('click', () => {
      const z = current.messages[Number(b.dataset.qmore)]!.quiz!;
      addQuiz(z.skill);
    }),
  );
  th.querySelectorAll<HTMLElement>('[data-again]').forEach((b) =>
    b.addEventListener('click', () => {
      const pl = current.buddyRun;
      if (pl) startBuddy(pl.skills, pl.title);
    }),
  );
}
function addQuiz(skill: string) {
  current.messages.push(quizMsg(skill));
  if (current.title === 'New chat') current.title = 'Practice: ' + H.plain(A.skills[skill]!.title);
  putChat(current);
  if (location.hash !== '#/tutor/' + current.id) history.replaceState(null, '', '#/tutor/' + current.id);
  draw();
  const inp = root.querySelector<HTMLElement>('.ai-quiz:last-child input, .ai-quiz:last-child [data-qchoice]');
  if (inp) inp.focus({ preventScroll: true });
}
/** "Practice question" under an answer: a question from the skill it was about (or, with none, ask the tutor for one) */
function practiceHere(i: number) {
  const um: Partial<ChatMsg> =
    current.messages
      .slice(0, i)
      .reverse()
      .find((x) => x.role === 'user') || {};
  const sid = skillFor(current, um.content || '');
  if (sid) addQuiz(sid);
  else send('Give me one practice question like this. Please don’t tell me the answer until I reply.');
}
function answerQuiz(i: number, input: string | number) {
  const m = current.messages[i],
    z = (m && m.quiz)!,
    q = quizQ(z);
  if (!q || z.ok === true || z.ok === false) return;
  const r = A.check(q, input),
    msg = root.querySelector<HTMLElement>(`.ai-quiz[data-i="${i}"] .ai-quiz-msg`);
  if (r.unreadable || (q.type !== 'choice' && !String(input).trim())) {
    if (msg) msg.textContent = q.type === 'number' ? 'Type a number, like 12, 3/4 or 2.5.' : 'Type your answer first.';
    return;
  }
  z.ok = !!r.correct;
  z.said = q.type === 'choice' ? Number(input) : String(input).trim().slice(0, 60);
  S.countAnswer(z.ok);
  if (z.ok) S.addPoints(10);
  else S.addMissed(z.skill, z.seed);
  if (window.APP) APP.refreshStats();
  if (z.buddy) {
    const run = current.buddyRun || { right: 0, skills: [z.skill], title: '' };
    run.right = (run.right || 0) + (z.ok ? 1 : 0);
    current.buddyRun = run;
    if (z.buddy < QUIZ_N) current.messages.push(quizMsg(run.skills[z.buddy % run.skills.length]!, z.buddy + 1));
    else {
      const n = run.right;
      current.messages.push({
        role: 'assistant',
        local: true,
        summary: true,
        content: `You got **${n} of ${QUIZ_N}** right on ${run.title}. ${n === QUIZ_N ? 'Every one. Excellent work.' : n >= 3 ? 'Nice work. The ones you missed are saved in Review, so you can fix them later.' : 'Keep going: the ones you missed are saved in Review, and each try makes the next one easier.'}`,
      });
    }
  }
  putChat(current);
  draw();
  const nxt = root.querySelector<HTMLElement>('.ai-quiz:last-child input, .ai-quiz:last-child [data-qchoice]');
  if (nxt && z.buddy) nxt.focus({ preventScroll: true });
}
/** "Quiz me": five of Procademy's questions on the lesson or the skills practiced lately, one after another */
function startBuddy(skills: string[], title: string) {
  const chat = current;
  chat.buddyRun = { skills: skills.slice(), title, right: 0 };
  chat.messages.push({
    role: 'assistant',
    local: true,
    content: `Let’s warm up on ${title}. Here are ${QUIZ_N} quick questions, made and checked by Procademy. Answer each one, and I’ll keep score.`,
  });
  chat.messages.push(quizMsg(skills[0]!, 1));
  if (chat.title === 'New chat') chat.title = 'Quiz: ' + title;
  putChat(chat);
  if (location.hash !== '#/tutor/' + chat.id) history.replaceState(null, '', '#/tutor/' + chat.id);
  draw();
  const first = root.querySelector<HTMLElement>('.ai-quiz:last-child input, .ai-quiz:last-child [data-qchoice]');
  if (first) first.focus({ preventScroll: true });
}
function summaryActions(_m: ChatMsg, i: number) {
  const run = current.buddyRun,
    sid = run && run.skills[0];
  const c = S.get().profile.cpm,
    f = c && A.cpmLesson(c.book, c.lesson);
  const more =
    f && run && run.title === CPMVIEWS.lessonName(f.lesson)
      ? `#/unlimited/lesson/${f.book.id}/${encodeURIComponent(f.lesson.id)}`
      : sid
        ? `#/unlimited/skill/${encodeURIComponent(sid)}`
        : '';
  return `<div class="ai-actions"><button type="button" class="chip-btn" data-again="${i}">Another 5 questions</button>${more ? `<a class="chip-btn" href="${more}">Keep practicing</a>` : ''}<a class="chip-btn" href="#/review">Review</a></div>`;
}
/** the conversation as the tutor should see it: a practice question as its words, never its answer before it's tried */
function modelView(msgs: ChatMsg[]): ChatMsg[] {
  return msgs
    .filter((m) => !m.failed)
    .map((m) => {
      if (m.hwplan)
        return {
          role: 'assistant',
          content: `[A homework plan Procademy made from the worksheet: ${m.hwplan.items
            .map((x) => `${x.n}. ${x.text}${x.done ? ' (done)' : ''}`)
            .join(' ')
            .slice(0, 1500)}]`,
        };
      if (!m.quiz) return m;
      const q = quizQ(m.quiz);
      if (!q) return { role: 'assistant', content: '' };
      const z = m.quiz,
        done = z.ok === true || z.ok === false;
      return {
        role: 'assistant',
        content: `[A practice question from Procademy on ${H.plain(A.skills[z.skill]!.title)}: ${H.plain(q.prompt)}${
          q.type === 'choice' ? ' Choices: ' + q.choices!.map(H.plain).join(' | ') + '.' : ''
        } ${done ? `The student answered ${H.plain(saidHtml(q, z))}, which is ${z.ok ? 'right' : 'not right; the checked answer is ' + H.plain(A.answerText(q))}.` : 'The student hasn’t answered it yet.'}]`,
      };
    })
    .filter((m) => m.content || m.viz || m.files);
}

/* ---------- finished work, checked by Procademy's calculator before the tutor reads it ---------- */
const numOf = (v: NonNullable<CalcResult['value']>) => (v.q ? Number(v.n) / Number(v.d) : v.v);
/** lines such as "3/4 + 1/6 = 11/12" or "4. 12 × 3 = 36" in what the learner typed or attached */
function checkWork(text: string): CheckedLine[] {
  const C = window.CALCULATOR;
  if (!C || !C.calc) return [];
  const out: CheckedLine[] = [];
  String(text || '')
    .split(/\n|;/)
    .forEach((raw) => {
      if (out.length >= 12) return;
      const line = raw
        .replace(/^\s*(\(?\d+[.)]|[a-z][.)])\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      const m = /^([^=]{3,60})=\s*(-?[−]?\s*[\d.,]+(?:\s*\/\s*\d+)?(?:\s+\d+\/\d+)?)$/.exec(line);
      if (!m) return;
      const lhs = m[1]!
        .trim()
        .replace(/(\d)\s*[x×*]\s*(\d)/g, '$1×$2')
        .replace(/(\d)\s*[x×*]\s*\(/g, '$1×(')
        .replace(/\)\s*[x×*]\s*(\d)/g, ')×$1');
      if (!/\d/.test(lhs) || !/[+\-−×÷/^()²√]/.test(lhs.replace(/^-/, '')) || /[a-z]/i.test(lhs.replace(/sqrt/gi, '')))
        return;
      let a: CalcResult, b: CalcResult;
      try {
        a = C.calc(lhs, { deg: true });
        b = C.calc(m[2]!.replace(/,/g, '').trim(), { deg: true });
      } catch {
        return;
      }
      if (!a || a.error || !a.value || !b || b.error || !b.value) return;
      const va = numOf(a.value),
        vb = numOf(b.value);
      if (!isFinite(va) || !isFinite(vb)) return;
      out.push({
        line,
        ok: Math.abs(va - vb) <= 1e-9 * Math.max(1, Math.abs(va)),
        right: a.answer ? a.answer.text.replace(/^[=≈]\s*/, '') : String(va),
      });
    });
  return out;
}

/* ---------- printing or saving a chat: a clean copy to print (or save as a PDF), or a text file ---------- */
const PRINT_ROW =
  '<div class="ai-share-row ai-print-row"><span class="small muted">Or keep a copy:</span><button type="button" class="btn sm" id="ai-print-go">Print or save as PDF</button><button type="button" class="btn sm" id="ai-save-txt">Save as a text file</button></div>';
function wirePrintRow(box: HTMLElement) {
  const go = box.querySelector('#ai-print-go'),
    txt = box.querySelector('#ai-save-txt');
  if (go) go.addEventListener('click', () => printChat());
  if (txt)
    txt.addEventListener('click', () => {
      const t = chatText(current);
      UI.download(
        new Blob([t], { type: 'text/plain;charset=utf-8' }),
        'procademy-chat-' +
          (String(current.title)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 40) || 'tutor') +
          '.txt',
      );
      V.toast('Saved as a text file');
    });
}
/** without sharing by link (no MOVE), the strip just prints or saves */
function printPanel() {
  const box = root.querySelector<HTMLElement>('#ai-share');
  if (!box || !current.messages.length) return;
  box.hidden = false;
  box.innerHTML = `<div class="ai-share"><p class="small" style="margin:0 0 8px"><b>Print or save this chat</b> Print it, or choose Save as PDF in the print window. A text file keeps the words.</p>
      ${PRINT_ROW.replace('<span class="small muted">Or keep a copy:</span>', '')}<div class="ai-share-row" style="margin-top:8px"><button type="button" class="btn sm ghost" id="ai-print-x">Close</button></div></div>`;
  wirePrintRow(box);
  box.querySelector('#ai-print-x')!.addEventListener('click', () => {
    box.hidden = true;
    box.innerHTML = '';
  });
}
const when = () => new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
/** the whole chat, every step shown, in a copy made for paper */
function printChat() {
  document.querySelectorAll('#ai-print-view').forEach((x) => x.remove());
  const view = document.createElement('div');
  view.id = 'ai-print-view';
  view.innerHTML = `<h1>${esc(current.title)}</h1><p class="ai-print-sub">A chat with the Procademy tutor · ${esc(when())}</p>
      ${current.messages
        .filter((m) => !m.pending && !m.failed)
        .map(
          (m) =>
            `<div class="ai-print-msg ${m.role === 'user' ? 'you' : 'tutor'}"><div class="ai-print-who">${m.role === 'user' ? 'You' : 'Tutor'}</div>${msgHtml(m, -1, true)}</div>`,
        )
        .join('')}`;
  view.querySelectorAll('[hidden]').forEach((x) => x.removeAttribute('hidden'));
  document.body.appendChild(view);
  document.body.classList.add('print-chat');
  const done = () => {
    document.body.classList.remove('print-chat');
    view.remove();
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  try {
    window.print();
  } catch {
    /* no printer here */
  }
  setTimeout(() => {
    if (!window.matchMedia || !matchMedia('print').matches) done();
  }, 1000);
  (root as HTMLElement & { __printed?: number }).__printed = view.textContent.length; // for the test suite
}
/** the chat as plain text, for a file */
function chatText(chat: Chat): string {
  const out = [`${chat.title}`, `A chat with the Procademy tutor, saved ${when()}`, ''];
  chat.messages
    .filter((m) => !m.pending && !m.failed)
    .forEach((m) => {
      if (m.role === 'user') {
        out.push(
          'You: ' +
            m.content +
            (m.files && m.files.length ? ` [attached: ${m.files.map((f) => f.name).join(', ')}]` : ''),
          '',
        );
        return;
      }
      if (m.quiz) {
        const q = quizQ(m.quiz);
        if (q)
          out.push(
            `Practice question: ${H.plain(q.prompt)}`,
            m.quiz.ok == null
              ? 'Not answered yet.'
              : `You answered ${H.plain(saidHtml(q, m.quiz))}: ${m.quiz.ok ? 'right' : 'not quite; the answer is ' + H.plain(A.answerText(q))}.`,
            '',
          );
        return;
      }
      if (m.hwplan) {
        out.push('Homework plan:');
        m.hwplan.items.forEach((x) => out.push(`  [${x.done ? 'x' : ' '}] ${x.n}. ${x.text}`));
        out.push('');
        return;
      }
      out.push('Tutor: ' + UI.plainAnswer(m), '');
    });
  return out.join('\n');
}

/* ---------- sharing a chat: the whole chat travels inside the link (compressed), never on a server ---------- */
const LINK_MAX = 24000;
/** a message as it travels in a share link */
interface SlimMsg {
  r: string;
  c?: string;
  v?: string;
  q?: { s: string; d: string; ok: boolean | null; a?: number | string | null; b?: number };
  f?: string[];
  p?: [number, string, number][];
}
async function shareChat(chat: Chat = current) {
  const box = root.querySelector<HTMLElement>('#ai-share');
  if (!chat.messages.length || !window.MOVE || !box) return;
  const slim = (m: ChatMsg) => {
    const o: SlimMsg = { r: m.role === 'user' ? 'u' : 'a' };
    if (m.content) o.c = String(m.content).slice(0, 4000);
    if (m.viz) o.v = String(m.viz).slice(0, 2000);
    if (m.quiz) o.q = { s: m.quiz.skill, d: m.quiz.seed, ok: m.quiz.ok, a: m.quiz.said, b: m.quiz.buddy };
    if (m.files && m.files.length) o.f = m.files.slice(0, 3).map((f) => String(f.name || 'file').slice(0, 60));
    if (m.hwplan) o.p = m.hwplan.items.slice(0, 30).map((x) => [x.n, String(x.text).slice(0, 200), x.done ? 1 : 0]);
    return o;
  };
  let msgs = chat.messages
      .filter((m) => !m.pending && !m.pic && !m.failed && (m.content || m.viz || m.quiz || m.hwplan))
      .map(slim),
    code = '',
    cut = false;
  for (;;) {
    code = await MOVE.pack({ v: 1, t: String(chat.title || 'A chat').slice(0, 80), at: Date.now(), m: msgs });
    if (code.length <= LINK_MAX || msgs.length <= 2) break;
    msgs = msgs.slice(2);
    cut = true;
  }
  const url = location.href.split('#')[0] + '#/tutor/shared/' + code;
  box.hidden = false;
  box.innerHTML = `<div class="ai-share"><p class="small" style="margin:0 0 8px"><b>Share this chat</b> The chat travels inside the link itself: nothing is stored online, and whoever opens it can only read it.${cut ? ' The chat is long, so only its newest messages fit.' : ''}</p>
      <div class="ai-share-row"><label class="visually-hidden" for="ai-share-url">Link to this chat</label><input id="ai-share-url" readonly value="${esc(url)}"><button type="button" class="btn sm primary" id="ai-share-copy">Copy link</button><button type="button" class="btn sm ghost" id="ai-share-x">Close</button></div>${PRINT_ROW}</div>`;
  wirePrintRow(box);
  const inp = box.querySelector<HTMLInputElement>('#ai-share-url')!;
  const copy = () => {
    try {
      navigator.clipboard.writeText(url).then(
        () => V.toast('Link copied'),
        () => {
          inp.select();
        },
      );
    } catch {
      inp.select();
    }
  };
  box.querySelector('#ai-share-copy')!.addEventListener('click', copy);
  box.querySelector('#ai-share-x')!.addEventListener('click', () => {
    box.hidden = true;
    box.innerHTML = '';
  });
  inp.addEventListener('focus', () => inp.select());
  copy();
  (root as HTMLElement & { __share?: string }).__share = url; // for the test suite
}
/** a shared link's chat, as it comes out of the link: checked field by field before use */
interface SharedChat {
  v?: unknown;
  t?: unknown;
  at?: unknown;
  m?: {
    r?: unknown;
    c?: unknown;
    v?: unknown;
    q?: { s?: unknown; d?: unknown; ok?: unknown; a?: unknown; b?: unknown };
    f?: unknown;
    p?: unknown;
  }[];
}
/** a shared chat (#/tutor/shared/<code>): read-only, with a way to keep a copy */
async function sharedPage(el: HTMLElement, code: string): Promise<void> {
  root = el;
  el.innerHTML = '<div class="card"><p class="muted" style="margin:0">Opening the shared chat…</p></div>';
  let o: SharedChat | null = null;
  try {
    o = window.MOVE ? ((await MOVE.unpack(code)) as SharedChat | null) : null;
  } catch {
    o = null;
  }
  if (!o || o.v !== 1 || !Array.isArray(o.m)) {
    el.innerHTML = `<div class="card empty"><h1>This chat link doesn’t work</h1><p class="muted">It may have been cut short when it was copied. Ask for the link again.</p><div class="btn-row" style="justify-content:center"><a class="btn primary" href="#/tutor">Open the tutor</a></div></div>`;
    return;
  }
  const msgs = o.m
    .slice(0, 80)
    .map((x) => {
      const m: ChatMsg = {
        role: x.r === 'u' ? 'user' : 'assistant',
        content: typeof x.c === 'string' ? x.c.slice(0, 4000) : '',
      };
      if (typeof x.v === 'string') m.viz = x.v.slice(0, 2000);
      if (x.q && typeof x.q.s === 'string' && A.skills[x.q.s] && typeof x.q.d === 'string')
        m.quiz = {
          skill: x.q.s,
          seed: x.q.d.slice(0, 40),
          ok: x.q.ok === true ? true : x.q.ok === false ? false : null,
          said: typeof x.q.a === 'number' ? x.q.a : typeof x.q.a === 'string' ? x.q.a.slice(0, 60) : null,
          buddy: Number(x.q.b) > 0 ? Math.min(QUIZ_N, Number(x.q.b)) : undefined,
        };
      if (Array.isArray(x.f)) m.files = x.f.slice(0, 3).map((n) => ({ name: String(n).slice(0, 60), kind: 'text' }));
      if (Array.isArray(x.p)) {
        const items = x.p
          .slice(0, 30)
          .filter((r: unknown) => Array.isArray(r))
          .map((r) => ({ n: Number(r[0]) || 0, text: String(r[1] || '').slice(0, 200), done: r[2] === 1 }));
        if (items.length) {
          m.hwplan = { items };
          m.local = true;
        }
      }
      return m;
    })
    .filter((m) => m.content || m.viz || m.quiz || m.hwplan);
  const title = String(o.t || 'A chat').slice(0, 80),
    when = Number(o.at)
      ? new Date(Number(o.at)).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
      : '';
  el.innerHTML = `<div class="ai-shared"><div class="crumbs"><a href="#/tutor">Tutor</a> › <span>A shared chat</span></div>
      <div class="card ai-shared-head"><div><h1>${esc(title)}</h1><p class="small muted" style="margin:0">A chat with the Procademy tutor${when ? `, shared ${esc(when)}` : ''}. You can read it here; nothing in it can be changed.</p></div>
        <button type="button" class="btn primary" id="ai-keep">Save a copy to my chats</button></div>
      <div class="card ai-thread ai-shared-thread">${msgs.map((m, i) => msgHtml(m, i, true)).join('')}</div></div>`;
  el.querySelector('#ai-keep')!.addEventListener('click', () => {
    const chat = blankChat();
    chat.title = 'Shared: ' + title.slice(0, 60);
    chat.messages = msgs;
    putChat(chat);
    V.toast('Saved to your chats');
    location.hash = '#/tutor/' + chat.id;
  });
  H.tutorCtx(null);
}

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' h ago';
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : d + ' days ago';
}

export const TUTORPAGE = {
  tutorPage,
  openNew,
  settleDown,
  bindPickMenus,
  /** whether a question can take a photo or a file (the + in the question box) */
  canAttach: !!FILES,
  /** another question box (Home's) draws the Tutor's own + menu and its Canvas, its parts' ids starting p, then
      wires them with bindAddMenu; the + itself and the tray (#p-attach, #p-tray) are the box's own */
  addMenuHtml: (p: string) => addMenuHtml(p) + canvasHtml(p),
  bindAddMenu,
  waitingFiles,
  /** how the tutor can explain: [value, name, what the tutor is told], the first one where a new chat starts */
  styles: STYLES.map(([value, name, told]) => [value!, name!, told!] as const),
  /** the question box's placeholder for a style, and the line under the box: Home's box shows the Tutor's own */
  placeholder,
  hintText,
  shared: sharedPage,
  related,
  load,
  contextFor,
  checkWork,
  modelView,
  buddyPlan,
  /** Quiz me: five of Procademy's questions on the class lesson or the skills practiced lately. A new chat no longer
      shows its starter card; "Another 5 questions" at the end of a run starts one again */
  quizMe: () => {
    const pl = buddyPlan();
    if (pl) startBuddy(pl.skills, pl.title);
  },
  planItems,
  chatText,
  _setCurrent: (c: Chat) => {
    current = c;
  },
};

window.TUTORPAGE = TUTORPAGE;
