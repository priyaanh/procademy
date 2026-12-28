/*
 * The practice player as it is drawn (views.js exercise()'s markup, element for element): Pick up where you left
 * off?, a question with its tools, answer, feedback, hints and buttons, and the summary. It reads the PlayerModel
 * (model.ts) and calls it back; a new render number draws everything afresh, as the old innerHTML did.
 */
import { type CSSProperties, Fragment, type ReactNode, useLayoutEffect, useState } from 'react';
import type { Item } from '../../core/engine.ts';
import type { Question } from '../../core/types.ts';
import { Button, ButtonRow, cx } from '../../ui/button.tsx';
import { type DotMark, QuestionDots } from '../../ui/dots.tsx';
import { Icon } from '../../ui/icon.tsx';
import { Keypad } from '../../ui/keypad.tsx';
import { NumberLine } from '../../ui/number-line.tsx';
import { FLAG_WHY, LENS, type LineSpec, type PlayerModel } from './model.ts';

const P = () => VIEWS._h.player;
const html = (h: string | number) => ({ __html: String(h) });

/** the app's own HTML in an element that adds no box of its own (a picture among the children of a grid) */
function Raw({ h }: { h: string }) {
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={html(h)} />;
}

/** a hint's Read aloud button (COACH.speakBtn's markup; COACH's own listener reads data-say) */
function SayButton({ say, label }: { say: string; label: string }) {
  if (!window.COACH || !COACH.canSpeak()) return null;
  return (
    <button type="button" className="btn ghost sm say-btn" data-say={say} aria-label={label} title={label}>
      Read aloud
    </button>
  );
}

/** Back, to where the set was started from */
function BackLink({ m }: { m: PlayerModel }) {
  return (
    <a className="btn sm ghost back" href={m.opts.back || '#/'}>
      ← <span className="back-long">{m.opts.backLabel || 'Back'}</span>
      <span className="back-short">Back</span>
    </a>
  );
}

export interface PlayerViewProps {
  model: PlayerModel;
  /** the render: a new number draws the player afresh */
  n: number;
  /** each update (in place) */
  v: number;
}

export function PlayerView({ model: m, n }: PlayerViewProps): ReactNode {
  useLayoutEffect(() => {
    if (n) m.afterRender();
  }, [m, n]);
  return (
    <Fragment key={n}>
      {m.mode === 'gone' ? null : m.mode === 'resume' ? (
        <Resume m={m} />
      ) : m.mode === 'summary' ? (
        <div className="card summary" dangerouslySetInnerHTML={html(m.summaryHtml)} />
      ) : (
        <QuestionCard m={m} />
      )}
    </Fragment>
  );
}

/** a set paused earlier: pick it up, or start over */
function Resume({ m }: { m: PlayerModel }) {
  const held = m.held!,
    items = held.items.length,
    at = Math.min(Number(held.i) + 1, items);
  return (
    <>
      <div className="ex-head">
        <BackLink m={m} />
        <h1>{String(held.title || m.s.title)}</h1>
      </div>
      <div className="card resume-card">
        <h2>Pick up where you left off?</h2>
        <p className="muted">{`You paused this set at question ${at} of ${items}.`}</p>
        <ButtonRow>
          <Button variant="primary" id="resume" onClick={() => m.resume()}>
            Continue the set
          </Button>
          <Button id="restart" onClick={() => m.restart()}>
            Start over
          </Button>
        </ButtonRow>
      </div>
    </>
  );
}

/** a dot for each question, or unlimited practice's running score */
function Progress({ m }: { m: PlayerModel }) {
  const { s } = m;
  if (m.endless) {
    const t = ENGINE.tally(s),
      lv = ENGINE.levelOf(s);
    return (
      <div className="ul-tally">
        <span>
          Answered <b>{t.n}</b>
        </span>
        <span>
          Correct on the first try <b>{t.right}</b>
        </span>
        <span>
          Streak <b>{t.streak}</b>
          {t.best > t.streak ? ` (best ${t.best})` : ''}
        </span>
        <span
          className={`adapt lv-${lv}`}
          title="Questions get harder after two right in a row, and easier after a miss"
        >
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          {['Easier questions', 'Steady', 'Harder questions'][lv]}
        </span>
        <Button size="sm" id="stop" onClick={() => m.summary()}>
          End session
        </Button>
      </div>
    );
  }
  const marks: DotMark[] = s.items.map((_it, k) => {
    const r = s.results[k];
    return r?.done ? (ENGINE.counts(r) ? 'right' : r.correct ? 'hinted' : 'wrong') : '';
  });
  return <QuestionDots marks={marks} current={s.i} />;
}

/** a practice set's length, in Settings before its first answer: 5, 7 or 10 */
function LengthPick({ m }: { m: PlayerModel }) {
  return (
    <div className="opt-row len-pick">
      <span className="opt-text">
        <b id="len-l">Questions</b>
        <span>How many in this set</span>
      </span>
      <div className="seg" role="radiogroup" aria-labelledby="len-l">
        {LENS.map((k) => (
          // biome-ignore lint/a11y/useSemanticElements: the pill buttons app.css styles (.seg button), as every page has them
          <button
            key={k}
            type="button"
            role="radio"
            data-len={k}
            aria-checked={k === m.s.items.length}
            onClick={() => m.pickLength(k)}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}

/** the player's settings, in one drop-down (a sheet on a phone): a practice set's length before its first answer,
    then sound, a timer, going on by itself, focus mode */
function OptionsMenu({ m, lenPick }: { m: PlayerModel; lenPick: boolean }) {
  const p = P().playerPref(),
    { s, relaxed } = m;
  const row = (id: string, label: string, help: string, on: boolean, set: (v: boolean) => void) => (
    <label className="opt-row" htmlFor={id}>
      <span className="opt-text">
        <b>{label}</b>
        <span>{help}</span>
      </span>
      <input type="checkbox" className="switch" id={id} defaultChecked={on} onChange={(ev) => set(ev.target.checked)} />
    </label>
  );
  return (
    <div className="ex-opts">
      <button
        type="button"
        className="btn ghost sm"
        id="opts-btn"
        aria-expanded={m.optsOpen}
        aria-controls="opts-panel"
        title="The set’s length, sound, a timer and more"
        onClick={() => m.toggleOpts()}
      >
        <Icon name="settings" size={16} />
        <span className="opts-word">Settings</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {/* biome-ignore lint/a11y/useSemanticElements: the settings' group, as on the old page (a fieldset would add a border and a legend) */}
      <div className="opts-panel" id="opts-panel" role="group" aria-label="Practice settings" hidden={!m.optsOpen}>
        <div className="opts-head">
          <span className="opts-h" id="opts-h">
            Practice settings
          </span>
          <button
            type="button"
            className="btn ghost sm opts-x"
            id="opts-x"
            aria-label="Close the settings"
            onClick={() => m.hideOpts()}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        {lenPick ? (
          <>
            <p className="opts-sec">This set</p>
            <LengthPick m={m} />
            <p className="opts-sec">While you practice</p>
          </>
        ) : null}
        {row('sound', 'Sound', 'A sound, and a buzz on phones, for each answer', !!p.sound, (v) => m.setSound(v))}
        {m.limitMs || s.stopwatch || relaxed
          ? null
          : row('opt-timer', 'Timer', 'Show how long this set is taking', !!p.timer, (v) => m.setTimer(v))}
        {relaxed
          ? null
          : row('opt-auto', 'Go on by itself', 'After a right answer, the next question comes up', !!p.auto, (v) =>
              m.setAuto(v),
            )}
        {s.hints && !relaxed
          ? row(
              'opt-why',
              'Ask why it works',
              'After a right answer, a short question about why it works',
              !!p.why,
              (v) => m.setWhy(v),
            )
          : null}
        {window.LANG && LANG.NAMES ? (
          <label className="opt-row" htmlFor="opt-fb">
            <span className="opt-text">
              <b>Feedback language</b>
              <span>Right-or-wrong messages and tips</span>
            </span>
            <select id="opt-fb" defaultValue={m.fbLang()} onChange={(ev) => m.setFeedbackLang(ev.target.value)}>
              {Object.entries(LANG.NAMES).map(([c, name]) => (
                <option key={c} value={c}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {row('opt-focus', 'Focus mode', 'Hide the menus while you practice', !!p.focus, (v) => m.setFocusMode(v))}
        {window.ESQ && ESQ.covers(m.item.skillId)
          ? row('opt-es', 'Questions in Spanish (en español)', 'The English is a tap away', !!p.es, (v) =>
              m.setSpanish(v),
            )
          : null}
      </div>
    </div>
  );
}

/** what's wrong with this question? */
function FlagBox({ m, it }: { m: PlayerModel; it: Item }) {
  const f = m.flagged(it);
  const [why, setWhy] = useState(f ? f.why : FLAG_WHY[0]![0]);
  const [note, setNote] = useState(f?.note || '');
  return (
    // biome-ignore lint/a11y/useSemanticElements: the flag form's group, as on the old page
    <div className="flag-box" id="flag-box" role="group" aria-labelledby="flag-h">
      <p className="flag-h" id="flag-h">
        <b>What’s wrong with this question?</b>
      </p>
      <div className="seg" id="flag-why" role="radiogroup" aria-labelledby="flag-h">
        {FLAG_WHY.map(([v, l]) => (
          // biome-ignore lint/a11y/useSemanticElements: the pill buttons app.css styles (.seg button), as every page has them
          <button key={v} type="button" role="radio" data-v={v} aria-checked={why === v} onClick={() => setWhy(v)}>
            {l}
          </button>
        ))}
      </div>
      <input
        type="text"
        id="flag-note"
        maxLength={300}
        placeholder="Add a note (optional)"
        aria-label="A note about the problem (optional)"
        value={note}
        onChange={(ev) => setNote(ev.target.value)}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            m.flagSave(why, note);
          }
        }}
      />
      <ButtonRow>
        <Button size="sm" variant="primary" id="flag-save" onClick={() => m.flagSave(why, note)}>
          {f ? 'Save' : 'Flag it'}
        </Button>
        <Button size="sm" variant="ghost" id="flag-cancel" onClick={() => m.flagCancel()}>
          Cancel
        </Button>
        {f ? (
          <Button size="sm" variant="ghost" id="flag-remove" onClick={() => m.flagRemove()}>
            Remove the flag
          </Button>
        ) : null}
      </ButtonRow>
    </div>
  );
}

/** the answer: choices (or an answer by hand), or a box to type in with its keypad */
function AnswerArea({ m, q }: { m: PlayerModel; q: Question }) {
  const sp = m.handsOf(q),
    done = m.phase === 'done',
    r = m.s.results[m.s.i];
  if (q.type === 'choice') {
    const useHands = !!sp && m.handsOn(sp.kind) && !(done && m.lastPick === 'list');
    // once it's over, each wrong choice says why it's wrong, where the device can tell
    const whyNot = (k: number) => {
      const w = done && k !== q.answerIndex && window.COACH && COACH.whyChoice ? COACH.whyChoice(q, k) : null;
      return w ? (
        <p className="why-not" data-raw="" lang={m.fbLang()}>
          <span className="visually-hidden">Why not: </span>
          {m.T(w)}
        </p>
      ) : null;
    };
    const sw =
      sp && !done ? (
        <button type="button" className="btn-link hands-switch" id="hands-switch" onClick={() => m.switchHands()}>
          {useHands
            ? 'Choose from a list instead'
            : sp.kind === 'order'
              ? 'Drag them into order instead'
              : 'Click the point on a grid instead'}
        </button>
      ) : null;
    const inGrid = useHands && sp.kind === 'grid';
    return (
      <>
        {useHands ? (
          <>
            <div className={`hands hands-${sp.kind}`} id="hands" dangerouslySetInnerHTML={html(m.handsHtml)} />
            <p className="visually-hidden" id="hands-live" aria-live="polite" />
          </>
        ) : null}
        <ul className="choices" id="choices" hidden={useHands}>
          {q.choices!.map((ch, k) => (
            // the choices of a question never move: their place is their key
            <li key={k}>
              <button
                type="button"
                data-k={k}
                aria-pressed={m.selected === k}
                disabled={done}
                className={
                  done ? (k === q.answerIndex ? 'is-right' : k === m.selected ? 'is-wrong' : undefined) : undefined
                }
                onClick={done ? undefined : () => m.pick(k)}
              >
                <span className="key" aria-hidden="true">
                  {k + 1}
                </span>
                <span dangerouslySetInnerHTML={html(ch)} />
              </button>
              {whyNot(k)}
            </li>
          ))}
        </ul>
        {inGrid ? null : sw}
      </>
    );
  }
  const isNum = q.type === 'number';
  const pre = q.unit === '$';
  const pad = isNum && m.padOn(),
    mk = isNum && ENGINE.mathKeys && ENGINE.mathKeys(q);
  const line = sp && sp.kind === 'line' ? (sp as LineSpec) : null;
  const typed = m.typed();
  const preview = /[/^√]/.test(typed) && !done;
  return (
    <>
      <div className="row ans-row">
        {pre ? (
          <span className="unit" style={{ margin: 0 }}>
            $
          </span>
        ) : null}
        <input
          id="ans"
          className={cx('ans-input', m.lastSlip === 'sign' && !done && 'sign-off')}
          type="text"
          inputMode={pad || (m.ink && isNum) ? 'none' : 'text'}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Your answer"
          placeholder={isNum ? 'Your answer' : 'Type your answer'}
          defaultValue={typed}
          disabled={done}
        />
        {q.unit && !pre ? <span className="unit" dangerouslySetInnerHTML={html(q.unit)} /> : null}
        {isNum && !done ? (
          <button
            type="button"
            className="btn sm ghost pad-toggle"
            id="pad-toggle"
            aria-controls="ans-pad"
            aria-expanded={pad}
            onClick={() => m.togglePad()}
          >
            {pad ? 'Hide keypad' : 'Keypad'}
          </button>
        ) : null}
        {isNum && !done && P().canInk() ? (
          <button
            type="button"
            className="btn sm ghost"
            id="ink-toggle"
            aria-expanded={!!m.ink}
            title="Write each digit with a finger or a pen"
            onClick={() => m.toggleInk()}
          >
            {m.ink ? 'Stop writing' : 'Write it'}
          </button>
        ) : null}
      </div>
      <div
        className="ans-preview"
        id="ans-preview"
        aria-hidden="true"
        hidden={!preview}
        dangerouslySetInnerHTML={html(preview ? P().previewHtml(typed) : '')}
      />
      {isNum && !done && m.ink ? <div id="ink-slot" /> : null}
      {isNum && !done ? <Keypad math={!!mk} open={pad} undoEmpty={!m.undo.length} onKey={(k) => m.typeKey(k)} /> : null}
      {line && m.handsOn('line') ? (
        <div className="hands hands-line" id="hands">
          <NumberLine
            spec={line}
            value={m.lineValue(line)}
            done={done}
            ok={!!r?.correct}
            narrow={(m.root.clientWidth || innerWidth) < 600}
            onChange={(v) => m.lineSet(v)}
          />
        </div>
      ) : null}
      {line && !done ? (
        <button type="button" className="btn-link hands-switch" id="hands-switch" onClick={() => m.switchHands()}>
          {m.handsOn('line') ? 'Hide the number line' : 'Use a number line'}
        </button>
      ) : null}
      <div
        className="help"
        dangerouslySetInnerHTML={html(
          isNum
            ? `Fractions like <b>3/4</b>, mixed numbers like <b>1 1/2</b>, decimals and percents are all fine.${mk ? ' A power or a root works too, like <b>√85</b> or <b>2^5</b>.' : ''}`
            : (q.help as string | undefined) || 'Accents and capital letters don’t matter.',
        )}
      />
    </>
  );
}

/** the nudge or the rule, the learner's own answer, each hint shown so far, a picture, and the answer once revealed */
function HintsArea({ m, q }: { m: PlayerModel; q: Question }) {
  const { s } = m;
  const it = m.item,
    r = s.results[s.i],
    shown = q.hints.slice(0, m.hintsShown);
  const revealed = r?.revealed,
    rule = ENGINE.ruleOf ? ENGINE.ruleOf(it.skillId) : null;
  // the learner's own answer, once hints are out: what it shows, and the step it matches
  const tried =
    r?.tries &&
    !r.correct &&
    m.phase !== 'done' &&
    (m.nudged || m.hintsShown > 0) &&
    (m.lastInput != null || m.lastPick != null) &&
    m.lastSaid;
  const mine =
    tried && window.COACH && COACH.aboutAnswer
      ? COACH.aboutAnswer(q, q.type === 'choice' ? (m.lastPick === 'hands' ? null : m.selected) : m.lastInput)
      : null;
  const pic = m.hintsShown > 0 && ENGINE.model ? ENGINE.model(q) : null;
  const sayLabel = 'Read this hint aloud';
  const step = (hh: string, k: number) => {
    const easy = ENGINE.simpler ? ENGINE.simpler(hh) : hh,
      src = ENGINE.lessonFor ? ENGINE.lessonFor(it.skillId, hh, m.nudged ? rule : null) : null,
      isEasy = m.plainer.has(k) && easy !== hh;
    return (
      // the hints of a question never move: their place is their key
      <div
        key={k}
        className={cx('hint', m.animFrom >= 0 && k >= m.animFrom && 'hint-in')}
        style={{ '--k': Math.max(0, k - Math.max(m.animFrom, 0)) } as CSSProperties}
      >
        <div className="hn">
          <span>
            {k === q.hints.length - 1 ? 'Last step' : `Hint ${k + 1}`}
            {mine && mine.step === k ? (
              <>
                {' '}
                <span className="ya-here">Your answer is here</span>
              </>
            ) : null}
          </span>
          <SayButton say={isEasy ? easy : hh} label={sayLabel} />
        </div>
        <div className="hint-body" dangerouslySetInnerHTML={html(isEasy ? easy : hh)} />
        {easy !== hh || src ? (
          <div className="hint-acts">
            {easy !== hh ? (
              <button
                type="button"
                className="btn-link"
                data-plain={k}
                aria-pressed={isEasy}
                onClick={() => m.togglePlain(k)}
              >
                {isEasy ? 'Show the original' : 'Say it more simply'}
              </button>
            ) : null}
            {src ? (
              <button
                type="button"
                className="btn-link"
                data-lesson={k}
                aria-expanded={m.fromLesson.has(k)}
                onClick={() => m.toggleLesson(k)}
              >
                From the lesson
              </button>
            ) : null}
          </div>
        ) : null}
        {src && m.fromLesson.has(k) ? (
          <div className="lesson-bit">
            <div className="lb-h">From the lesson</div>
            <div className="learn" dangerouslySetInnerHTML={html(src.html)} />
            <a className="small" href={VIEWS._h.skillHref(it.skillId)} target="_blank" rel="noopener">
              Open the whole lesson
            </a>
          </div>
        ) : null}
      </div>
    );
  };
  return (
    <div className={cx('hints', m.relaxed && 'big')} id="hints">
      {m.nudged ? (
        rule ? (
          <div className={cx('hint nudge rule-box', m.animNudge && 'hint-in')}>
            <div className="hn">
              <span>The rule</span>
              <SayButton say={rule} label={sayLabel} />
            </div>
            <div className="rule-body" dangerouslySetInnerHTML={html(rule)} />
          </div>
        ) : (
          <div className={cx('hint nudge', m.animNudge && 'hint-in')}>
            <div className="hn">
              <span>Nudge</span>
              <SayButton say={M.esc(m.nudgeOf(it))} label={sayLabel} />
            </div>
            {m.nudgeOf(it)}
          </div>
        )
      ) : null}
      {mine ? (
        <div className="your-ans">
          <span className="ya-label">Your answer</span> <b data-raw="">{m.lastSaid}</b>
          <span className="ya-line">{mine.line}</span>
        </div>
      ) : null}
      {shown.map(step)}
      {pic ? (
        <div className={cx('hint-pic', m.picture && 'open')}>
          {m.picture ? (
            <Raw
              h={`<div class="hn"><span>A picture</span></div>${pic.svg}<p class="small">${M.esc(pic.caption)}</p>`}
            />
          ) : null}
          <button
            type="button"
            className="btn sm ghost"
            id="hint-pic"
            aria-expanded={m.picture}
            onClick={() => m.togglePicture()}
          >
            {m.picture ? 'Hide the picture' : 'Show a picture'}
          </button>
        </div>
      ) : null}
      {revealed && !r.correct ? (
        <div className="hint">
          <div className="hn">Answer</div>
          <b dangerouslySetInnerHTML={html(ACADEMY.answerText(q))} />
        </div>
      ) : null}
    </div>
  );
}

/** a worked example of the same kind, beside the question (a fresh question of the skill, every step shown) */
function SideExample({ m, it }: { m: PlayerModel; it: Item }) {
  let wq: Question | null = null;
  for (
    let j = 0;
    j < 6 &&
    (!wq || ACADEMY.normText(ACADEMY.stripTags(wq.prompt)) === ACADEMY.normText(ACADEMY.stripTags(it.q.prompt)));
    j++
  )
    wq = ACADEMY.question(it.skillId, `side-${it.seed}-${m.sideN}-${j}`);
  const w = wq!;
  const ans = w.type === 'choice' ? w.choices![w.answerIndex!]! : ACADEMY.answerText(w);
  const choices =
    w.type === 'choice'
      ? `<ol class="we-choices" type="A">${w.choices!.map((c, k) => `<li class="${k === w.answerIndex ? 'is-right' : ''}">${c}</li>`).join('')}</ol>`
      : '';
  return (
    <aside className="ex-side" aria-labelledby="side-h">
      <div className="side-top">
        <b id="side-h">A worked example</b>
        <span className="side-btns">
          <Button size="sm" variant="ghost" id="side-new" onClick={() => m.anotherSide()}>
            Another one
          </Button>
          <Button size="sm" variant="ghost" id="side-close" label="Close the example" onClick={() => m.closeSide()}>
            Close
          </Button>
        </span>
      </div>
      <p className="tiny muted side-note">A different question of the same kind, worked out step by step.</p>
      <div className="we-q side-q" dangerouslySetInnerHTML={html(w.prompt + choices)} />
      <ol className="we-steps">
        {w.hints.map((h, k) => (
          // the steps of a worked example never move: their place is their key
          <li
            key={k}
            className="hint"
            dangerouslySetInnerHTML={html(
              `<div class="hn">${k === w.hints.length - 1 ? 'Last step' : 'Step ' + (k + 1)}</div>${h}`,
            )}
          />
        ))}
      </ol>
      <div className="feedback good">
        <span>
          Answer: <b dangerouslySetInnerHTML={html(ans)} />
        </span>
      </div>
    </aside>
  );
}

const WHY_CHIP: Record<string, string> = {
  review: 'Review',
  mistake: 'Correcting a mistake',
  new: 'New skill',
  again: 'Second chance',
  similar: 'A similar one',
};

/** the question on screen, with everything around it */
function QuestionCard({ m }: { m: PlayerModel }) {
  const { s, opts, relaxed, endless } = m;
  const it = m.item,
    q = it.q,
    r = s.results[s.i],
    done = m.phase === 'done';
  const canHint = !!s.hints && m.hintsShown < q.hints.length && !done;
  const canSkip = !done && !it.skipped && !endless && s.kind !== 'placement' && s.i < s.items.length - 1 && !r?.done;
  const left = s.items.length - s.i - 1;
  const t = ENGINE.tally(s),
    sp = m.handsOf(q),
    handsShown = !!sp && sp.kind !== 'line' && m.handsOn(sp.kind) && !(done && m.lastPick === 'list');
  // a practice set can be 5, 7 or 10 questions: chosen before the first answer
  const lenPick = s.kind === 'practice' && !opts.result && s.results.every((x) => !x) && s.i === 0;
  const fl = m.flagged(it);
  const { clockText } = P();
  const clock = m.limitMs || s.stopwatch;
  const pause = m.canPause && !m.limitMs && !s.stopwatch && !s.lives;
  const misses = m.misses();
  const acts =
    clock || m.selfTimer() || s.lives || pause ? (
      <span className="ex-acts">
        {clock ? (
          <span
            className="stat-pill ex-clock"
            id="ex-clock"
            role="timer"
            aria-label={s.stopwatch ? 'Time so far' : 'Time left'}
          >
            {clockText(s.stopwatch ? Date.now() - m.t0 : m.limitMs - (Date.now() - m.t0))}
          </span>
        ) : null}
        {m.selfTimer() ? (
          <span className="stat-pill ex-clock ex-timer" id="ex-timer" role="timer" aria-label="Time so far">
            {clockText(Date.now() - m.t0)}
          </span>
        ) : null}
        {s.lives ? (
          <span
            className="lives"
            role="img"
            aria-label={`${s.lives - Math.min(s.lives, misses)} of ${s.lives} lives left`}
          >
            {Array.from({ length: s.lives }, (_, k) => (
              // one heart for each life, in order
              <i key={k} className={k < s.lives! - misses ? 'on' : ''} />
            ))}
          </span>
        ) : null}
        {pause ? (
          <Button
            size="sm"
            variant="ghost"
            id="pause"
            title="Save this set and finish it later"
            onClick={() => m.doPause()}
          >
            Pause
          </Button>
        ) : null}
      </span>
    ) : null;
  const side = m.sideOpen && !!s.hints;
  const question = <div className="question" dangerouslySetInnerHTML={html(m.questionHtml)} />;
  const work = m.workEq(it);
  const main = (
    <>
      {question}
      <div id="scratch-slot" />
      <div className="answer">
        <AnswerArea m={m} q={q} />
      </div>
      {work ? (
        <details
          className="steps-work"
          id="work"
          open={m.workOpen}
          onToggle={(ev) => (m.workOpen = ev.currentTarget.open)}
        >
          <summary>Show your work: each step is checked</summary>
          <div className="steps-box" id="work-box" />
          <p className="tiny muted" style={{ margin: '6px 0 0' }}>
            Each line is checked as you type, by calculation. Checking a finished line (like <b>x = 4</b>) counts as a
            hint.
          </p>
        </details>
      ) : null}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: the feedback's own buttons are pressed here (its HTML is the old page's) */}
      <div
        id="feedback"
        aria-live="polite"
        onClick={(ev) => m.feedbackClick(ev.target)}
        dangerouslySetInnerHTML={html(m.lastFeedback)}
      />
      <HintsArea m={m} q={q} />
      {s.hints ? (
        <button
          type="button"
          className="btn-link side-link"
          id="side-btn2"
          aria-expanded={side}
          onClick={() => m.toggleSide('link')}
        >
          {side ? 'Hide the worked example' : 'See a worked example'}
        </button>
      ) : null}
    </>
  );
  const nextLabel =
    s.outOfLives || m.timeUp()
      ? 'See how you did'
      : !endless && s.i + 1 === s.items.length
        ? 'Finish'
        : 'Next question';
  return (
    <>
      <div className="ex-head">
        <BackLink m={m} />
        <h1>{s.title}</h1>
        <Progress m={m} />
        {endless ? null : (
          <span className="tiny muted ex-left">
            {left ? `${left} left` : 'The last one'}
            {t.streak >= 3 ? (
              <>
                {' '}
                <span className="ex-streak" title="Right on the first try, in a row">{`${t.streak} in a row`}</span>
              </>
            ) : null}
          </span>
        )}
        {acts}
      </div>
      <div className="card">
        {opts.banner || relaxed ? (
          <div
            className="ex-banner"
            dangerouslySetInnerHTML={html(
              opts.banner ||
                '<b>Relaxed mode:</b> no timer, and the rule is shown from the start. Take all the time and hints you need.',
            )}
          />
        ) : null}
        <div className="q-tools">
          {it.why ? <span className={`chip why-${it.why}`}>{WHY_CHIP[it.why]}</span> : null}
          {window.COACH && COACH.canSpeak() ? (
            <Button
              variant="ghost"
              size="sm"
              className="say-q"
              id="read-q"
              pressed={false}
              title="Read aloud: each sentence is highlighted as it is read"
              onClick={(ev) => m.readAloud(ev.currentTarget)}
            >
              <Icon name="speaker" size={16} />
              <span className="tool-word">Read aloud</span>
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            id="scratch-btn"
            pressed={m.scratchOpen}
            title="Scratch pad: draw or write your working"
            onClick={() => m.toggleScratch()}
          >
            <Icon name="pencil" size={16} />
            <span className="tool-word">Scratch pad</span>
          </Button>
          {s.hints ? (
            <Button
              variant="ghost"
              size="sm"
              id="side-btn"
              pressed={side}
              label="Worked example"
              title="Worked example: one of the same kind, beside the question"
              onClick={() => m.toggleSide('top')}
            >
              <Icon name="book" size={16} />
              <span className="side-word">Example</span>
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            className="flag-btn"
            id="flag-btn"
            expanded={m.flagOpen}
            pressed={!!fl}
            title="Tell us about a confusing or broken question"
            label={fl ? 'Flagged' : 'Flag this question'}
            onClick={() => m.toggleFlag()}
          >
            <Icon name="flag" size={16} />
            <span className="flag-word">{fl ? 'Flagged' : 'Flag'}</span>
          </Button>
          <OptionsMenu m={m} lenPick={lenPick} />
        </div>
        {m.flagOpen ? <FlagBox m={m} it={it} /> : null}
        {side ? (
          <div className="ex-split">
            <div className="ex-main">{main}</div>
            <SideExample m={m} it={it} />
          </div>
        ) : (
          main
        )}
        {m.asking ? (
          // biome-ignore lint/a11y/useSemanticElements: the question's group, as on the old page
          <div className="giveup-ask" role="group" aria-labelledby="giveup-h">
            <p id="giveup-h">
              <b>See the answer now?</b>{' '}
              <span className="muted">
                {`${s.hints ? 'A hint shows just the next step.' : ''}${s.kind === 'spot' ? '' : `${s.hints ? ' ' : ''}A question you don’t know comes back in Review.`}`}
              </span>
            </p>
            <ButtonRow>
              <Button size="sm" variant="primary" id="giveup-yes" onClick={() => m.giveUpYes()}>
                Show the answer
              </Button>
              <Button size="sm" id="giveup-no" onClick={() => m.giveUpNo()}>
                Keep trying
              </Button>
            </ButtonRow>
          </div>
        ) : null}
        <div className="ex-foot">
          {s.hints ? (
            <Button
              id="hint"
              disabled={!canHint}
              title={
                !m.nudged ? 'A gentle reminder first. It doesn’t count as a hint.' : 'Each hint shows one more step'
              }
              onClick={() => m.doHint()}
            >
              {canHint && !m.nudged ? 'Nudge' : 'Hint'}
              {canHint && m.nudged ? (
                <>
                  {' '}
                  <span className="muted small">{`(${q.hints.length - m.hintsShown} remaining)`}</span>
                </>
              ) : null}
            </Button>
          ) : null}
          {!done && !m.asking ? (
            <Button variant="ghost" id="giveup" onClick={() => m.giveUpAsk()}>
              I don’t know
            </Button>
          ) : null}
          {s.hints || done ? (
            <Button variant="ghost" id="ask-tutor" onClick={() => m.askTutor()}>
              {done ? 'Ask the tutor' : 'Help with this one'}
            </Button>
          ) : null}
          {canSkip ? (
            <Button
              variant="ghost"
              id="skip"
              title="This question moves to the end of the set"
              onClick={() => m.doSkip()}
            >
              Skip for now
            </Button>
          ) : null}
          {done && !ENGINE.counts(r) && ENGINE.canSimilar(s) && !s.outOfLives && !m.timeUp() ? (
            <Button id="similar" title="Another question like this one, right after it" onClick={() => m.similarOne()}>
              Try a similar one
            </Button>
          ) : null}
          <span className="spacer" />
          <span className="ex-go">
            <span className="muted small ex-count">
              {endless ? `Question ${s.i + 1}` : `${s.i + 1} of ${s.items.length}`}
            </span>
            {done ? (
              <Button variant="primary" id="next" onClick={() => m.doNext()}>
                {nextLabel}
              </Button>
            ) : (
              <Button variant="primary" id="check" disabled={!m.canCheck(q)} onClick={() => m.doCheck()}>
                Check
              </Button>
            )}
          </span>
        </div>
        {m.fine && !done ? (
          // the old page's words, as it wrote them (one run of text between the keys)
          <p
            className="ex-keys tiny muted"
            dangerouslySetInnerHTML={html(
              `Keys: <kbd>Enter</kbd> checks${q.type === 'choice' ? `${handsShown ? '' : ` · <kbd>1</kbd> to <kbd>${q.choices!.length}</kbd> or the arrow keys choose`}${s.hints && canHint ? ' · <kbd>H</kbd> takes a hint' : ''}${canSkip ? ' · <kbd>S</kbd> skips for now' : ''}` : ''}`,
            )}
          />
        ) : null}
      </div>
    </>
  );
}
