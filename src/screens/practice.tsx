import { useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { ACADEMY } from '../core/content.ts';
import { ENGINE, type Finished, type Hands, type PackedSession, type Session } from '../core/engine.ts';
import { untag } from '../core/math.ts';
import { STORE, type FlaggedQuestion } from '../core/store.ts';
import type { Question } from '../core/types.ts';

type AnswerState = 'fresh' | 'wrong' | 'right' | 'revealed';
type SavedPractice = PackedSession & { kind: 'practice'; title: string; i: number };

function practiceLength(): number {
  const value = Number(STORE.get().profile.player?.len);
  return [5, 7, 10].includes(value) ? value : ENGINE.PRACTICE_N;
}

function makeSession(skillId: string, length = practiceLength()): Session {
  return ENGINE.start('practice', { skillId, n: length });
}

function pausedSessions(): Record<string, SavedPractice> {
  return (STORE.get().profile.paused || {}) as Record<string, SavedPractice>;
}

function savePaused(key: string, packed: SavedPractice | null): void {
  const all = new Map(Object.entries(pausedSessions()));
  if (packed) all.set(key, packed);
  else all.delete(key);
  STORE.setProfile({
    paused: Object.fromEntries([...all].sort((a, b) => (b[1].t || 0) - (a[1].t || 0)).slice(0, 6)),
  });
}

function validPaused(value: SavedPractice | undefined): value is SavedPractice {
  return !!value && value.kind === 'practice' && Date.now() - (value.t || 0) < 3 * 864e5;
}

function devicePlayerPrefs(): Record<string, unknown> {
  try {
    const value = JSON.parse(localStorage.getItem('procademy.player.v1') || 'null');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

function saveDevicePlayerPrefs(patch: Record<string, unknown>): void {
  try {
    localStorage.setItem('procademy.player.v1', JSON.stringify({ ...devicePlayerPrefs(), ...patch }));
  } catch {
    // Keep the choice for this screen if storage is unavailable.
  }
}

function QuestionPrompt({ question }: { question: Question }) {
  return <div className="question" dangerouslySetInnerHTML={{ __html: question.prompt }} />;
}

function QuestionDots({ session }: { session: Session }) {
  const done = session.results.filter((result) => result?.done);
  const first = done.filter((result) => ENGINE.counts(result)).length;
  const hinted = done.filter((result) => !ENGINE.counts(result) && result?.correct).length;
  const missed = done.length - first - hinted;
  const extra = done.length
    ? `: ${[
        [first, 'right the first time'],
        [hinted, 'right after a hint or another try'],
        [missed, 'missed'],
      ]
        .filter(([count]) => count)
        .map(([count, label]) => `${count} ${label}`)
        .join(', ')}`
    : '';
  return (
    <div className="dots" role="img" aria-label={`Question ${session.i + 1} of ${session.items.length}${extra}`}>
      {session.items.map((_item, index) => {
        const result = session.results[index];
        let status = index === session.i ? 'current' : '';
        if (result?.done) status = ENGINE.counts(result) ? 'right' : result.correct ? 'hinted' : 'wrong';
        return <span className={status} key={index} />;
      })}
    </div>
  );
}

function NumberLineInput({
  spec,
  value,
  disabled,
  onChange,
}: {
  spec: Extract<Hands, { kind: 'line' }>;
  value: number | null;
  disabled: boolean;
  onChange(value: number): void;
}) {
  const count = Math.round((spec.max - spec.min) / spec.step);
  const width = 640;
  const padding = 18;
  const unit = (width - padding * 2) / count;
  const x = (number: number) => padding + ((number - spec.min) / spec.step) * unit;
  const pick = (clientX: number, rect: DOMRect) => {
    const edge = padding / width;
    const ratio = Math.max(0, Math.min(1, ((clientX - rect.left) / rect.width - edge) / (1 - edge * 2)));
    const raw = spec.min + ratio * (spec.max - spec.min);
    onChange(Number((spec.min + Math.round((raw - spec.min) / spec.step) * spec.step).toFixed(6)));
  };
  const labelEvery = count > 40 ? Math.max(spec.label, 10) : spec.label;
  return (
    <div
      className="nline-wrap"
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Number line: drag the marker to your answer"
      aria-valuemin={spec.min}
      aria-valuemax={spec.max}
      aria-valuenow={value ?? spec.min}
      aria-valuetext={value == null ? 'no answer yet' : String(value)}
      aria-disabled={disabled}
      onPointerUp={(event) => !disabled && pick(event.clientX, event.currentTarget.getBoundingClientRect())}
      onKeyDown={(event) => {
        if (disabled) return;
        const step =
          event.key === 'ArrowRight' || event.key === 'ArrowUp'
            ? 1
            : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
              ? -1
              : 0;
        if (step) {
          event.preventDefault();
          onChange(Number(Math.max(spec.min, Math.min(spec.max, (value ?? spec.start) + step * spec.step)).toFixed(6)));
        }
      }}
    >
      <svg className="nline" viewBox={`0 0 ${width} 100`} aria-hidden="true">
        <line className="nl-axis" x1={padding - 10} y1="44" x2={width - padding + 10} y2="44" />
        {Array.from({ length: count + 1 }, (_, index) => {
          const number = Number((spec.min + index * spec.step).toFixed(6));
          const major = Math.abs(number / labelEvery - Math.round(number / labelEvery)) < 1e-9;
          return (
            <g key={number}>
              <line
                className={`nl-tick${major ? 'big' : ''}`}
                x1={x(number)}
                y1={major ? 34 : 38}
                x2={x(number)}
                y2={major ? 54 : 50}
              />
              {major ? (
                <text className="nl-num" x={x(number)} y="74" textAnchor="middle">
                  {number < 0 ? `−${Math.abs(number)}` : number}
                </text>
              ) : null}
            </g>
          );
        })}
        {spec.start !== spec.min ? (
          <>
            <circle className="nl-start" cx={x(spec.start)} cy="44" r="6" />
            <text className="nl-tag" x={x(spec.start)} y="94" textAnchor="middle">
              start
            </text>
          </>
        ) : null}
        <path
          className="nl-jump"
          d={value != null ? `M${x(spec.start)} 30 Q${(x(spec.start) + x(value)) / 2} 8 ${x(value)} 30` : ''}
        />
        {value != null ? (
          <g className="nl-mark" transform={`translate(${x(value)} 44)`}>
            <circle r="9" />
            <text y="-16" textAnchor="middle">
              {value < 0 ? `−${Math.abs(value)}` : value}
            </text>
          </g>
        ) : null}
      </svg>
    </div>
  );
}

const PAD_KEYS = [
  ['7', '7', 'Seven'],
  ['8', '8', 'Eight'],
  ['9', '9', 'Nine'],
  ['⌫', 'del', 'Delete'],
  ['4', '4', 'Four'],
  ['5', '5', 'Five'],
  ['6', '6', 'Six'],
  ['a/b', 'frac', 'Fraction: the top, then the bottom'],
  ['1', '1', 'One'],
  ['2', '2', 'Two'],
  ['3', '3', 'Three'],
  ['−', '-', 'Minus'],
  ['0', '0', 'Zero'],
  ['.', '.', 'Decimal point'],
  ['space', ' ', 'Space, for a mixed number'],
  ['%', '%', 'Percent'],
] as const;
const MATH_KEYS = [
  ['xʸ', '^', 'To the power of'],
  ['√', '√', 'Square root'],
  ['(', '(', 'Open parenthesis'],
  [')', ')', 'Close parenthesis'],
] as const;
const FLAG_REASONS = [
  ['confusing', 'It’s confusing'],
  ['answer', 'The answer looks wrong'],
  ['broken', 'Something doesn’t show right'],
] as const;

function ResumeCard({
  session,
  held,
  onResume,
  onRestart,
}: {
  session: Session;
  held: SavedPractice;
  onResume(): void;
  onRestart(): void;
}) {
  return (
    <div className="ex">
      <div className="ex-head">
        <a className="btn sm ghost back" href="#/">
          ← <span className="back-long">Back</span>
          <span className="back-short">Back</span>
        </a>
        <h1>{held.title || session.title}</h1>
      </div>
      <div className="card resume-card">
        <h2>Pick up where you left off?</h2>
        <p className="muted">
          You paused this set at question {Math.min(held.i + 1, held.items.length)} of {held.items.length}.
        </p>
        <div className="btn-row">
          <button className="btn primary" type="button" id="resume" onClick={onResume}>
            Continue the set
          </button>
          <button className="btn" type="button" id="restart" onClick={onRestart}>
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}

function PracticeQuestion({
  session,
  state,
  onState,
  onNext,
  onSkip,
  onLengthChange,
}: {
  session: Session;
  state: AnswerState;
  onState(state: AnswerState): void;
  onNext(): void;
  onSkip(): void;
  onLengthChange(length: number): void;
}) {
  const item = ENGINE.current(session);
  const [input, setInput] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [hintCount, setHintCount] = useState(0);
  const [notice, setNotice] = useState('');
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [lineValue, setLineValue] = useState<number | null>(null);
  const [flagOpen, setFlagOpen] = useState(false);
  const existingFlag = (STORE.get().profile.flagged || []).find(
    (flag) => flag.skill === item?.skillId && flag.seed === item?.seed,
  );
  const [flagWhy, setFlagWhy] = useState(existingFlag?.why || 'confusing');
  const [flagNote, setFlagNote] = useState(existingFlag?.note || '');
  const [padOpen, setPadOpen] = useState(() => {
    const saved = devicePlayerPrefs().pad;
    return typeof saved === 'boolean' ? saved : !window.matchMedia('(pointer: fine)').matches;
  });
  if (!item) return null;
  const question = item.q;
  const hands = question.type === 'number' ? ENGINE.hands(question) : null;
  const numberLine = hands?.kind === 'line' ? hands : null;
  const result = session.results[session.i];
  const hinted = !!result?.hinted;

  const check = () => {
    let value: unknown =
      question.type === 'choice' ? choice : numberLine && lineValue != null ? lineValue : input.trim();
    if (value == null || value === '') {
      setNotice(question.type === 'choice' ? 'Choose an answer first.' : 'Type an answer first.');
      return;
    }
    if (question.type === 'number' && typeof value === 'string') {
      const parsed = ENGINE.readAnswer(question, value);
      if (parsed.stop) {
        setNotice(untag(parsed.stop));
        return;
      }
      value = parsed.input ?? value;
      if (question.unit !== '%' && /%\s*$/.test(String(value))) {
        const percent = ACADEMY.parseNumber(String(value).replace(/%\s*$/, ''));
        if (Number.isFinite(percent)) value = String(+(percent / 100).toPrecision(12));
      } else if (Number.isNaN(ACADEMY.parseNumber(String(value))) && ENGINE.mathKeys(question)) {
        const evaluated = ENGINE.typedValue(String(value));
        if (Number.isFinite(evaluated)) value = String(evaluated);
      }
    }
    const checked = ENGINE.answer(session, value);
    if (checked.unreadable) {
      setNotice(question.type === 'number' ? 'That doesn’t look like a number. Try again.' : 'Try another answer.');
      return;
    }
    setNotice('');
    if (checked.correct) {
      session.results[session.i]!.done = true;
      onState('right');
    } else if (session.hints) onState('wrong');
    else {
      ENGINE.reveal(session);
      onState('revealed');
    }
  };

  const useHint = () => {
    if (hintCount === 0) {
      ENGINE.useHint(session);
      setHintCount(1);
      setNotice('Think about the rule that connects the numbers.');
      return;
    }
    setHintCount((count) => Math.min(question.hints.length, count + 1));
    ENGINE.useHint(session);
  };

  const pressPadKey = (key: string) => {
    if (key === 'undo') {
      const previous = undoStack.at(-1);
      if (previous !== undefined) {
        setInput(previous);
        setUndoStack((stack) => stack.slice(0, -1));
      }
      return;
    }
    const next = key === 'del' ? input.slice(0, -1) : key === 'clear' ? '' : input + (key === 'frac' ? '/' : key);
    setUndoStack((stack) => [...stack, input]);
    setInput(next);
    setLineValue(null);
  };

  return (
    <>
      <div className="q-tools">
        <button
          type="button"
          className="btn ghost sm flag-btn"
          aria-expanded={flagOpen}
          aria-pressed={!!existingFlag}
          aria-label={existingFlag ? 'Flagged' : 'Flag this question'}
          onClick={() => setFlagOpen((open) => !open)}
        >
          <span className="flag-word">{existingFlag ? 'Flagged' : 'Flag'}</span>
        </button>
        {item.why ? (
          <span className={`chip why-${item.why}`}>{item.why === 'review' ? 'Review' : 'Practice'}</span>
        ) : null}
        {session.i === 0 && session.results.every((entry) => !entry) ? (
          <div className="len-pick">
            <span className="small muted" id="len-l">
              Questions
            </span>
            <div className="seg" role="radiogroup" aria-labelledby="len-l">
              {[5, 7, 10].map((length) => (
                // biome-ignore lint/a11y/useSemanticElements: practice lengths use the existing segmented radio-button pattern
                <button
                  type="button"
                  role="radio"
                  aria-checked={length === session.items.length}
                  key={length}
                  onClick={() => {
                    onLengthChange(length);
                  }}
                >
                  {length}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      {item.skillId !== session.skillId ? <div className="lead">{ACADEMY.skills[item.skillId]?.title}</div> : null}
      <QuestionPrompt question={question} />
      {flagOpen ? (
        // biome-ignore lint/a11y/useSemanticElements: keep the existing player flag-box group pattern
        <div className="flag-box" role="group" aria-labelledby="flag-question-title">
          <p className="flag-h" id="flag-question-title">
            <b>What’s wrong with this question?</b>
          </p>
          <div className="seg" role="radiogroup" aria-labelledby="flag-question-title">
            {FLAG_REASONS.map(([value, label]) => (
              // biome-ignore lint/a11y/useSemanticElements: these buttons follow the existing segmented radio-button pattern
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={flagWhy === value}
                onClick={() => setFlagWhy(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={300}
            placeholder="Add a note (optional)"
            aria-label="A note about the problem (optional)"
            value={flagNote}
            onChange={(event) => setFlagNote(event.target.value)}
          />
          <div className="btn-row">
            <button
              type="button"
              className="btn sm primary"
              onClick={() => {
                const flags = (STORE.get().profile.flagged || []).filter(
                  (flag) => !(flag.skill === item.skillId && flag.seed === item.seed),
                );
                const entry: FlaggedQuestion = {
                  skill: item.skillId,
                  seed: item.seed,
                  why: flagWhy,
                  note: flagNote.trim().slice(0, 300),
                  t: Date.now(),
                };
                STORE.setProfile({ flagged: [entry, ...flags].slice(0, 40) });
                setFlagOpen(false);
              }}
            >
              {existingFlag ? 'Save' : 'Flag it'}
            </button>
            <button type="button" className="btn sm ghost" onClick={() => setFlagOpen(false)}>
              Cancel
            </button>
            {existingFlag ? (
              <button
                type="button"
                className="btn sm ghost"
                onClick={() => {
                  STORE.setProfile({
                    flagged: (STORE.get().profile.flagged || []).filter(
                      (flag) => !(flag.skill === item.skillId && flag.seed === item.seed),
                    ),
                  });
                  setFlagOpen(false);
                }}
              >
                Remove the flag
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {question.type === 'choice' ? (
        <ul className="choices" id="choices">
          {(question.choices || []).map((text, index) => (
            <li key={index}>
              <button
                type="button"
                data-k={index}
                aria-pressed={choice === index}
                onClick={() => setChoice(index)}
                dangerouslySetInnerHTML={{
                  __html: `<span class="key" aria-hidden="true">${index + 1}</span><span>${text}</span>`,
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="row ans-row">
          <input
            id="ans"
            className="ans-input"
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Your answer"
            placeholder={question.type === 'number' ? 'Your answer' : 'Type your answer'}
            value={input}
            inputMode={question.type === 'number' && padOpen ? 'none' : question.type === 'number' ? 'decimal' : 'text'}
            onChange={(event) => {
              setInput(event.target.value);
              setLineValue(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && state !== 'right' && state !== 'revealed') check();
            }}
            disabled={state === 'right' || state === 'revealed'}
          />
          {question.unit ? <span className="unit">{question.unit}</span> : null}
          {question.type === 'number' ? (
            <button
              type="button"
              className="btn sm ghost pad-toggle"
              id="pad-toggle"
              aria-controls="ans-pad"
              aria-expanded={padOpen}
              onClick={() => {
                setPadOpen((open) => !open);
                saveDevicePlayerPrefs({ pad: !padOpen });
              }}
            >
              {padOpen ? 'Hide keypad' : 'Keypad'}
            </button>
          ) : null}
        </div>
      )}
      {question.type === 'number' && padOpen && state !== 'right' && state !== 'revealed' ? (
        // biome-ignore lint/a11y/useSemanticElements: the keypad is a group of answer actions, not form fields
        <div
          className={`ans-pad${ENGINE.mathKeys(question) ? 'has-math' : ''}`}
          id="ans-pad"
          role="group"
          aria-label="Number keypad"
        >
          {[
            ...PAD_KEYS,
            ...(ENGINE.mathKeys(question) ? MATH_KEYS : []),
            ['Undo', 'undo', 'Undo'] as const,
            ['Clear', 'clear', 'Clear the answer'] as const,
          ].map(([label, key, aria]) => (
            <button
              type="button"
              className={`ans-key${key === 'del' ? 'del' : ''}${key === 'undo' || key === 'clear' ? 'wide' : ''}`}
              data-key={key}
              aria-label={aria}
              disabled={key === 'undo' && undoStack.length === 0}
              key={key}
              onClick={() => pressPadKey(key)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      {numberLine ? (
        <div className="hands hands-line" id="hands">
          <NumberLineInput
            spec={numberLine}
            value={lineValue}
            disabled={state === 'right' || state === 'revealed'}
            onChange={(value) => {
              setLineValue(value);
              setInput(String(value));
            }}
          />
        </div>
      ) : null}
      {question.type === 'number' ? (
        <div className="help">
          Fractions like <b>3/4</b>, mixed numbers like <b>1 1/2</b>, decimals and percents are all fine.
        </div>
      ) : typeof question.help === 'string' && question.help ? (
        <div className="help" dangerouslySetInnerHTML={{ __html: question.help }} />
      ) : null}
      {notice ? (
        <p className="muted" role="status">
          {notice}
        </p>
      ) : null}
      {state === 'wrong' ? (
        <div className="feedback bad">
          <b>Not quite.</b>
          <p>Try once more, or ask for a hint.</p>
        </div>
      ) : null}
      {state === 'right' ? (
        <div className="feedback good">
          <b>Correct</b>
          <p>{hinted ? 'You got there with a hint.' : 'Nice work.'}</p>
        </div>
      ) : null}
      {state === 'revealed' ? (
        <div className="feedback bad">
          <b>The answer is {ACADEMY.answerText(question)}.</b>
          <p>This question will come back in Review.</p>
        </div>
      ) : null}
      {hintCount > 0 ? (
        <div className="hints" id="hints">
          {question.hints.slice(0, Math.max(0, hintCount - 1)).map((hint, index) => (
            <div className="hint" key={index} dangerouslySetInnerHTML={{ __html: hint }} />
          ))}
        </div>
      ) : null}
      <div className="btn-row">
        {state === 'right' || state === 'revealed' ? null : (
          <button type="button" className="btn primary" onClick={check}>
            Check
          </button>
        )}
        {state !== 'right' && state !== 'revealed' && question.hints.length ? (
          <button type="button" className="btn ghost" id="hint" onClick={useHint}>
            {hintCount ? 'Show next step' : 'Nudge'}
          </button>
        ) : null}
        {state !== 'right' && state !== 'revealed' ? (
          <>
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                ENGINE.reveal(session);
                onState('revealed');
              }}
            >
              I don’t know
            </button>
            {session.i < session.items.length - 1 ? (
              <button type="button" className="btn-link" onClick={onSkip}>
                Skip for now
              </button>
            ) : null}
          </>
        ) : null}
        {state === 'right' || state === 'revealed' ? (
          <button type="button" className="btn primary" onClick={onNext}>
            {session.i === session.items.length - 1 ? 'See results' : 'Next'}
          </button>
        ) : null}
      </div>
    </>
  );
}

function PracticeSummary({ session, result, onAgain }: { session: Session; result: Finished; onAgain(): void }) {
  const level = STORE.skill(session.skillId!).level;
  const levelName = ['Not started', 'Started', 'Familiar', 'Proficient', 'Mastered'][level] || 'Started';
  return (
    <div className="ex">
      <div className="card summary">
        <h1>Set complete</h1>
        <p className="score">
          {result.right} / {result.total}
        </p>
        <p>{levelName}</p>
        <div className="btn-row">
          <button type="button" className="btn primary" onClick={onAgain}>
            Practice again
          </button>
          <a className="btn" href="#/">
            Home
          </a>
        </div>
      </div>
    </div>
  );
}

export function PracticeScreen({ skillId }: { skillId: string }) {
  const location = useLocation();
  const key = `#${location.pathname}`;
  const skill = ACADEMY.skills[skillId];
  const where = ACADEMY.whereIs(skillId);
  const [session, setSession] = useState<Session | null>(() => (skill && where ? makeSession(skillId) : null));
  const [answerState, setAnswerState] = useState<AnswerState>('fresh');
  const [summary, setSummary] = useState<Finished | null>(null);
  const held = pausedSessions()[key];
  const canResume = validPaused(held);
  const back = where ? `#/unit/${where.course.id}/${where.unit.id}` : '#/courses';

  useLayoutEffect(() => {
    const main = document.getElementById('main') as (HTMLElement & { __session?: Session }) | null;
    if (main && session) main.__session = session;
  }, [session]);

  if (!skill || !where || !session)
    return (
      <div className="card empty">
        <h1>Skill not found</h1>
      </div>
    );

  const startOver = () => {
    savePaused(key, null);
    setSession(makeSession(skillId));
    setSummary(null);
    setAnswerState('fresh');
  };
  const changeLength = (length: number) => {
    STORE.setProfile({ player: { ...STORE.get().profile.player, len: length } });
    setSession(makeSession(skillId, length));
    setAnswerState('fresh');
  };
  const skip = () => {
    if (ENGINE.skip(session)) setSession({ ...session });
  };
  const resume = () => {
    if (!held) return;
    savePaused(key, null);
    setSession(ENGINE.unpack(held));
    setSummary(null);
    setAnswerState('fresh');
  };
  const next = () => {
    ENGINE.next(session);
    setAnswerState('fresh');
    if (ENGINE.isDone(session)) {
      const finished = ENGINE.finish(session);
      savePaused(key, null);
      setSummary(finished);
      if (window.APP) APP.refreshStats();
    } else setSession({ ...session });
  };
  const pause = () => {
    savePaused(key, ENGINE.pack(session) as SavedPractice);
    window.location.hash = back;
  };

  if (canResume) return <ResumeCard session={session} held={held} onResume={resume} onRestart={startOver} />;
  if (summary) return <PracticeSummary session={session} result={summary} onAgain={startOver} />;

  const item = ENGINE.current(session);
  const questionState = answerState === 'fresh' ? 'fresh' : answerState;
  return (
    <div className="ex ex-playing">
      <div className="ex-head">
        <a className="btn sm ghost back" href={back}>
          ← <span className="back-long">{where.unit.title}</span>
          <span className="back-short">Back</span>
        </a>
        <h1>{session.title}</h1>
        <QuestionDots session={session} />
        <span className="tiny muted ex-left">
          {session.items.length - session.i - 1 || 'The last one'} {session.items.length - session.i - 1 ? 'left' : ''}
        </span>
        <span className="ex-acts">
          <button
            className="btn sm ghost"
            type="button"
            id="pause"
            title="Save this set and finish it later"
            onClick={pause}
          >
            Pause
          </button>
        </span>
      </div>
      <div className="card">
        <PracticeQuestion
          key={`${session.i}:${item?.seed}`}
          session={session}
          state={questionState}
          onState={setAnswerState}
          onNext={next}
          onSkip={skip}
          onLengthChange={changeLength}
        />
      </div>
    </div>
  );
}
