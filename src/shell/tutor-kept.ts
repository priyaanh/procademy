/*
 * The tutor's answer to a question asked before is kept on this device, for when it can't reach the internet.
 * Only a chat's first question is kept: follow-ups depend on the chat.
 */
import type { ChatMessage, TutorContext } from '../tutor/tutor.ts';

interface KeptAnswer {
  a: string;
  t: number;
}
type KeptAsk = typeof TUTOR.ask & { __kept?: boolean };
/** what the test suite reads */
type TutorKeptHook = {
  _tutorKept?: { key: typeof answerKey; put: (k: string, a: unknown) => void; name: () => string };
};

const SAVED_NOTE =
  '\n\n*You asked this before, so this is the answer saved then. Ask again once you’re online for a fresh one.*';

export const normalize = (t: unknown): string =>
  String(t || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .trim();

export const shortHash = (t: string): string => {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + t.length.toString(36);
};

/** the key for a first question in a chat, or null for anything else */
export function answerKey(history: ChatMessage[], ctx: TutorContext | null | undefined): string | null {
  if (!Array.isArray(history) || history.length !== 1 || !history[0] || history[0].role !== 'user') return null;
  const q = String(history[0].content || '');
  if (!normalize(q) || q.length > 800 || /\[attached:/.test(q)) return null;
  const c = ctx || {};
  return shortHash([normalize(q), normalize(c.skill), normalize(c.question), c.answerShown ? 1 : 0].join('|'));
}

export function installTutorKept(): void {
  const cacheKey = () =>
    'procademy.tutorcache.v1' + (window.LEARNERS && LEARNERS.active ? '.' + LEARNERS.active() : '');
  const keptAnswers = (): Record<string, KeptAnswer> => {
    try {
      const v = JSON.parse(localStorage.getItem(cacheKey()) || '{}');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  };
  function keepAnswer(k: string, a: unknown): void {
    const v = keptAnswers();
    v[k] = { a: String(a).slice(0, 6000), t: Date.now() };
    const keep = Object.entries(v)
      .sort((x, y) => y[1].t - x[1].t)
      .slice(0, 30);
    try {
      localStorage.setItem(cacheKey(), JSON.stringify(Object.fromEntries(keep)));
    } catch {
      /* no room: not kept */
    }
  }
  if (window.TUTOR && typeof TUTOR.ask === 'function' && !(TUTOR.ask as KeptAsk).__kept) {
    const ask0 = TUTOR.ask;
    const ask: KeptAsk = async function (this: unknown, ...args: Parameters<typeof ask0>): Promise<string> {
      const [history, context, onDelta] = args;
      const k = answerKey(history, context),
        kept = k && keptAnswers()[k];
      const fromKept = (saved: KeptAnswer) => {
        const a = saved.a + SAVED_NOTE;
        if (onDelta) onDelta(a);
        TUTOR.lastProvider = 'saved';
        return a;
      };
      if (kept && navigator.onLine === false) return fromKept(kept);
      try {
        const a = await ask0.apply(this, args);
        if (k && a && String(a).trim().length > 20) keepAnswer(k, a);
        return a;
      } catch (e) {
        const err = e as { offline?: unknown; failed?: unknown } | null;
        if (kept && err && (err.offline || err.failed)) return fromKept(kept);
        throw e;
      }
    };
    TUTOR.ask = ask;
    ask.__kept = true;
    (APP as typeof APP & TutorKeptHook)._tutorKept = { key: answerKey, put: keepAnswer, name: cacheKey };
  }
}
