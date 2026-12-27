import { Fragment, useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { STORE } from '../core/store.ts';
import type { Course } from '../core/types.ts';
import { TUTORPAGE } from '../tutor/tutor-page.ts';
import { TUTORUI } from '../tutor/tutor-ui.ts';
import { fly } from '../shell/view-flight.ts';
import { cx } from '../ui/button.tsx';
import { Icon, Level, toast } from '../ui/index.ts';
import { ClassNow } from './cpm-home.tsx';
import { ArrangeHome, type HomeLayout, type HomeSection, readHomeLayout } from './home-arrange.tsx';
import { HomeCourses } from './home-courses.tsx';
import { HomeNotices } from './home-notices.tsx';
import { HomeToday } from './home-today.tsx';
import { HomeWelcome } from './home-welcome.tsx';
import { learnerPickUps, type PickUp } from './home-pick-up.ts';
import { HomeParentNote, HomeTiles } from './home-widgets.tsx';

/** how the tutor should explain, as picked in Home's question box */
const homeAskStyle = (form: HTMLFormElement | null | undefined) =>
  form?.querySelector<HTMLSelectElement>('#home-ask-mode')?.value;

/** the Tutor page is drawn with the question asked from Home */
const questionShown = () => !!document.querySelector('main .ai-page .ai-msg.user');

/** once per drawing of Home's question box: the Tutor's own pop-up menu for how it explains, its + menu (a file, a
    photo, a drawing, or guided learning, added right here) and the mic */
function wireHomeAsk(form: HTMLFormElement | null) {
  if (!form || form.dataset.wired) return;
  form.dataset.wired = '1';
  TUTORPAGE.bindPickMenus(form);
  TUTORUI.wireMic(
    form.querySelector('#home-ask-mic'),
    form.querySelector('#home-ask-q'),
    () => TUTORUI.pref().lang || 'en',
  );
  // the placeholder follows the style picked, as the Tutor page's does ("Paste your working…" to check work)
  const mode = form.querySelector<HTMLSelectElement>('#home-ask-mode')!;
  const box = form.querySelector<HTMLTextAreaElement>('#home-ask-q')!;
  mode.addEventListener('change', () => {
    box.placeholder = TUTORPAGE.placeholder(mode.value);
  });
  if (TUTORPAGE.canAttach)
    TUTORPAGE.bindAddMenu(form, 'home-ask', box, () => {
      mode.value = 'socratic';
      mode.dispatchEvent(new Event('change', { bubbles: true }));
    });
}

/** the Tutor's own line under Home's question box, kept current as the tutor starts and the connection comes and goes */
function HomeAskHint() {
  const [text, setText] = useState(() => TUTORPAGE.hintText());
  useEffect(() => {
    const update = () => setText(TUTORPAGE.hintText());
    const stop = TUTOR.on(update);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      stop();
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return (
    <p className="tiny muted ai-hint" id="home-ask-hint">
      {text}
    </p>
  );
}

function HomeHeader({ setupOpen, onSetup }: { setupOpen: boolean; onSetup?: () => void }) {
  const H = VIEWS._h.home;
  const [choices, setChoices] = useState<ReturnType<typeof H.nowList>>([]);
  const [index, setIndex] = useState(0);
  const ask = useRef<HTMLTextAreaElement>(null);
  const other = useRef<HTMLButtonElement>(null);
  // the + menu and its Canvas, the Tutor's own markup, drawn once (wireHomeAsk wires them)
  const [addMenu] = useState(() => (TUTORPAGE.canAttach ? TUTORPAGE.addMenuHtml('home-ask') : ''));
  const name = STORE.get().profile.name.trim();
  const streak = STORE.streak();
  const roll = setupOpen ? 0 : H.goodRun();
  const next = setupOpen ? null : H.bestNext();
  const target = setupOpen ? null : H.continueTarget();
  const pick = choices[index % choices.length];
  const streakLine =
    roll >= 3
      ? `You’re on a roll: ${roll === 3 ? 'three' : roll} good days in a row, each with your daily goal met.`
      : streak.today
        ? streak.days > 1
          ? `You’re on a ${streak.days}-day streak. Nice work today.`
          : 'You practiced today. Nice work.'
        : streak.days
          ? `Practice today to keep your ${streak.days}-day streak going.`
          : 'Pick a skill to get started.';
  return (
    <>
      <div className="home-head">
        <div className="home-hello">
          <h1>
            {`${H.greeting()}${name ? `, ${name}` : ''}`}
            {window.LEARNERS && LEARNERS.count() > 1 ? (
              <>
                {' '}
                <a className="switch-learner" href="#/profile">
                  Switch learner
                </a>
              </>
            ) : null}
          </h1>
          <p className="muted">
            {next ? (
              <>
                {`${streakLine} Best next: `}
                <a href={next.href}>{next.label}</a>
                {next.after}
              </>
            ) : (
              streakLine
            )}
          </p>
        </div>
        {!setupOpen ? (
          <form
            className="home-ask"
            id="home-ask"
            ref={wireHomeAsk}
            onSubmit={(ev) => {
              ev.preventDefault();
              const box = ask.current;
              const question = box?.value.trim() ?? '';
              const files = TUTORPAGE.waitingFiles();
              if (files.reading) {
                toast('Still reading your file…');
                return;
              }
              if (!box || (!question && !files.ready)) {
                box?.focus();
                return;
              }
              const style = homeAskStyle(ev.currentTarget);
              // the box glides down to its place on the Tutor page as the question opens there (app.css)
              fly(
                () => {
                  box.value = '';
                  TUTORPAGE.openNew(question, { style });
                },
                { className: 'ask-flight', landed: questionShown, onLate: TUTORPAGE.settleDown },
              );
            }}
          >
            {/* the Tutor's own question box (its classes and look, app.css): +, the files it added, the question, how
                the tutor explains, the mic and Send */}
            <div className="ai-box">
              {addMenu ? (
                <>
                  <button
                    type="button"
                    className="iconbtn ai-clip attach-btn"
                    id="home-ask-attach"
                    aria-label="Add to your question"
                    title="Add to your question"
                    popoverTarget="home-ask-add-menu"
                    aria-controls="home-ask-add-menu"
                    aria-expanded="false"
                  >
                    <Icon name="plus" size={24} />
                  </button>
                  <div className="file-tray" id="home-ask-tray" hidden />
                </>
              ) : null}
              <label className="visually-hidden" htmlFor="home-ask-q">
                Ask the tutor
              </label>
              <textarea
                ref={ask}
                id="home-ask-q"
                rows={1}
                autoComplete="off"
                enterKeyHint="send"
                placeholder={TUTORPAGE.placeholder(TUTORPAGE.styles[0]![0])}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) {
                    ev.preventDefault();
                    ev.currentTarget.form?.requestSubmit();
                  }
                }}
                onInput={(ev) => {
                  const box = ev.currentTarget;
                  box.style.height = '';
                  box.style.height = `${Math.min(box.scrollHeight, 220)}px`;
                }}
              />
              <div className="ai-mode">
                <div className="ai-pick ai-mode-pick">
                  <span className="ai-pick-current" />
                  <select id="home-ask-mode" aria-label="How the tutor explains" defaultValue={TUTORPAGE.styles[0]![0]}>
                    {TUTORPAGE.styles.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {TUTORUI.canListen ? (
                <button
                  type="button"
                  className="iconbtn ai-mic mic-btn"
                  id="home-ask-mic"
                  aria-pressed="false"
                  aria-label="Speak your question"
                  title="Speak your question. Your browser may send the recording to its maker to turn it into text."
                  dangerouslySetInnerHTML={{ __html: TUTORUI.micIcon }}
                />
              ) : null}
              <button type="submit" className="ai-send" aria-label="Ask the tutor" title="Ask the tutor">
                <Icon name="send" size={20} />
              </button>
            </div>
            {addMenu ? <div className="home-ask-add" dangerouslySetInnerHTML={{ __html: addMenu }} /> : null}
            <HomeAskHint />
          </form>
        ) : null}
        {setupOpen ? null : (
          <>
            <div className="home-acts">
              <button
                type="button"
                className="btn home-now"
                id="home-now"
                aria-expanded={!!pick}
                aria-controls="now-pick"
                onClick={() => {
                  flushSync(() => {
                    setChoices(pick ? [] : H.nowList());
                    setIndex(0);
                  });
                }}
              >
                <Icon name="sparkle" size={18} />
                {' What should I do now?'}
              </button>
              {target ? (
                <a
                  className="btn primary home-go"
                  id="home-go"
                  href={target.href}
                  data-resume={target.resume}
                  onClick={target.resume ? () => H.resumeSet(target.resume!) : undefined}
                >
                  <span>
                    <b>{target.label}</b>
                    {target.sub ? <small>{target.sub}</small> : null}
                    {target.course ? (
                      <span className="go-course">
                        <span
                          className="go-bar"
                          role="img"
                          aria-label={`${target.course.title}: ${target.pct}% mastered`}
                        >
                          <span style={{ width: `${target.pct}%` }} />
                        </span>
                        <small>{`${target.course.title} · ${target.pct}% mastered`}</small>
                      </span>
                    ) : null}
                  </span>
                  <Icon name="send" size={18} className="go-arrow" />
                </a>
              ) : null}
              {onSetup ? (
                <button type="button" className="btn sm ghost" onClick={onSetup}>
                  Set up Procademy
                </button>
              ) : null}
            </div>
            <p className="small home-tip">{H.dayTip()}</p>
          </>
        )}
      </div>
      <div className="now-pick" id="now-pick" hidden={!pick} aria-live="polite">
        {pick ? (
          <>
            <span className="now-ic">
              <Icon name={pick.icon} size={20} />
            </span>
            <p>
              <b dangerouslySetInnerHTML={{ __html: pick.what }} />{' '}
              <span className="muted" dangerouslySetInnerHTML={{ __html: pick.why }} />
            </p>
            <div className="btn-row">
              <a className="btn sm primary" href={pick.href}>
                {pick.go || 'Go'}
              </a>
              {choices.length > 1 ? (
                <button
                  ref={other}
                  type="button"
                  className="btn sm ghost"
                  id="now-else"
                  onClick={() => {
                    flushSync(() => setIndex(index + 1));
                    other.current?.focus();
                  }}
                >
                  Something else
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}

function RecentSkills({ picks }: { picks: PickUp[] }) {
  if (!picks.length) return null;
  const H = VIEWS._h;
  return (
    <>
      <div className="section-title">
        <h2>Pick up where you left off</h2>
      </div>
      <div className="grid">
        {picks.map(({ id, after }) => {
          const where = ACADEMY.whereIs(id);
          const level = STORE.skill(id).level;
          return (
            <div key={id} className="card tight">
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <Level level={level} big />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div>
                    <a href={H.skillHref(id)}>
                      <b dangerouslySetInnerHTML={{ __html: ACADEMY.skills[id]!.title }} />
                    </a>
                  </div>
                  <div className="small muted">{where ? `${where.course.title} · ${where.unit.title}` : ''}</div>
                  {after ? (
                    <div
                      className="small muted"
                      dangerouslySetInnerHTML={{ __html: `Next after ${ACADEMY.skills[after]!.title}` }}
                    />
                  ) : null}
                </div>
              </div>
              <div className="btn-row">
                <a className="btn sm primary" href={H.practiceHref(id)}>
                  Practice
                </a>
                <span className={`chip lv-${level}`}>{ACADEMY.LEVELS[level]}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function UpNext({ courses, recent }: { courses: Course[]; recent: string[] }) {
  const rows = courses
    .flatMap((course) => {
      const sid = ENGINE.courseOrder(course).find((id) => STORE.skill(id).level < 3 && !recent.includes(id));
      return sid ? [VIEWS._h.skillRow(sid, { where: `${course.title} · ${ACADEMY.whereIs(sid)!.unit.title}` })] : [];
    })
    .slice(0, 3);
  return rows.length ? (
    <>
      <div className="section-title">
        <h2>Up next</h2>
      </div>
      <div className="card">
        <ul className="skills" dangerouslySetInnerHTML={{ __html: rows.join('') }} />
      </div>
    </>
  ) : null;
}

function Dashboard({
  refresh,
  onProfileChange,
  arrange,
  setArrange,
}: {
  refresh(): void;
  onProfileChange(): void;
  arrange: boolean;
  setArrange(open: boolean): void;
}) {
  const [layout, setLayout] = useState(readHomeLayout);
  const [showAll, setShowAll] = useState(false);
  const learner = STORE.get();
  const courses = learner.profile.enrolled.map(ACADEMY.courseById).filter((course) => course !== null);
  const practised = ACADEMY.courses.filter(
    (course) => !courses.includes(course) && ACADEMY.courseSkills(course).some((id) => STORE.skill(id).level > 0),
  );
  const picks = learnerPickUps();
  const recent = picks.map((p) => p.id);
  const shown = layout.order.filter((section) => !layout.hidden.includes(section));
  const recapAt = shown.includes('today') ? 'today' : null;
  const notesAt = shown.includes('tiles') ? 'tiles' : recapAt;
  const openArrange = (open: boolean) => {
    flushSync(() => {
      setArrange(open);
      setShowAll(false);
    });
    document.querySelector<HTMLElement>(open ? '#arrange [data-k] button:not(:disabled)' : '#home-arrange')?.focus();
    if (open) document.getElementById('arrange')?.scrollIntoView({ block: 'nearest' });
  };
  const save = (patch: Partial<HomeLayout>, target: string) => {
    const next = { ...layout, ...patch };
    STORE.setProfile({ homeLayout: next });
    flushSync(() => {
      setLayout(next);
      setShowAll(false);
    });
    const focus = document.querySelector<HTMLInputElement | HTMLButtonElement>(`#arrange ${target}`);
    if (focus && !focus.disabled) focus.focus();
    else document.getElementById('arr-done')?.focus();
  };
  const sections: Record<Exclude<HomeSection, 'today'>, ReactNode> = {
    tiles: <HomeTiles courses={courses} refresh={refresh} />,
    courses: <HomeCourses courses={courses} practised={practised} refresh={refresh} />,
    cpm: <ClassNow />,
    recent: <RecentSkills picks={picks} />,
    next: courses.length ? null : <UpNext courses={practised} recent={recent} />,
  };
  return (
    <>
      <HomeParentNote />
      <div className={cx('home-body', layout.compact && 'home-compact', showAll && 'show-all')}>
        {notesAt ? null : <HomeNotices kind="both" learner={learner} onChange={onProfileChange} />}
        {shown.map((section) => (
          <Fragment key={section}>
            {section === 'today' ? (
              <HomeToday onChange={onProfileChange} />
            ) : (
              <div className="home-sec" data-sec={section}>
                {sections[section]}
              </div>
            )}
            {section === recapAt ? <HomeNotices kind="recap" learner={learner} onChange={onProfileChange} /> : null}
            {section === notesAt ? (
              <HomeNotices kind={recapAt ? 'more' : 'both'} learner={learner} onChange={onProfileChange} />
            ) : null}
          </Fragment>
        ))}
      </div>
      <div className="home-foot">
        <button
          type="button"
          className="btn sm home-all"
          id="home-all"
          hidden={showAll}
          onClick={() => setShowAll(true)}
        >
          Show all of Home
        </button>
        <button
          type="button"
          className="btn sm ghost"
          id="home-arrange"
          aria-expanded={arrange}
          aria-controls="arrange"
          onClick={() => openArrange(!arrange)}
        >
          <Icon name="settings" size={16} />
          {' Arrange Home'}
        </button>
      </div>
      <ArrangeHome layout={layout} open={arrange} save={save} close={() => openArrange(false)} />
    </>
  );
}

function HomeContent({
  refresh,
  arrange,
  setArrange,
}: {
  refresh(): void;
  arrange: boolean;
  setArrange(open: boolean): void;
}) {
  // Re-read shared profile settings after a dashboard action and preserve open controls.
  const [, updateProfile] = useReducer((version: number) => version + 1, 0);
  const [setupOpen, setSetupOpen] = useState(false);
  const openSetup = () => {
    flushSync(() => setSetupOpen(true));
    document.getElementById('wl-h')?.focus();
  };
  const finishSetup = () => {
    refresh();
    document.getElementById('home-now')?.focus();
  };
  useLayoutEffect(() => {
    const root = document.getElementById('main')!;
    const stopPaste = window.UNLIMITED?.wirePaste(root);
    const tour =
      !setupOpen && STORE.get().profile.tourNext
        ? window.setTimeout(() => {
            if (location.hash.replace(/^#\/?/, '') === '') window.APP?.tour?.();
          }, 400)
        : undefined;
    return () => {
      stopPaste?.();
      window.clearTimeout(tour);
    };
  }, [setupOpen]);
  return (
    <>
      <HomeHeader setupOpen={setupOpen} onSetup={VIEWS._h.home.isNew() ? openSetup : undefined} />
      {setupOpen ? (
        <div className={cx('home-body', readHomeLayout().compact && 'home-compact')}>
          <HomeWelcome onFinished={finishSetup} />
        </div>
      ) : (
        <Dashboard refresh={refresh} onProfileChange={updateProfile} arrange={arrange} setArrange={setArrange} />
      )}
    </>
  );
}

let arrangeWasOpen = false;

export function HomeScreen() {
  const [revision, setRevision] = useState(0);
  const [arrange, setArrange] = useState(arrangeWasOpen);
  const refresh = useCallback(() => {
    VIEWS._h.home.prepare();
    flushSync(() => setRevision((current) => current + 1));
  }, []);
  useLayoutEffect(() => {
    VIEWS._h.home.prepare();
    setRevision(1);
  }, []);
  return revision ? (
    <HomeContent
      key={revision}
      refresh={refresh}
      arrange={arrange}
      setArrange={(open) => {
        arrangeWasOpen = open;
        setArrange(open);
      }}
    />
  ) : null;
}
