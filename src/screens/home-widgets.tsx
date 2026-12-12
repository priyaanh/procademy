import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ACADEMY } from '../core/content.ts';
import { STORE } from '../core/store.ts';
import type { Course } from '../core/types.ts';
import { cx } from '../ui/button.tsx';
import { Icon, toast } from '../ui/index.ts';

/** The first-visit form and the Today planner keep their current controls within their own mounts. */
export function HomeWelcome({ className, refresh }: { className: string; refresh(): void }) {
  const mount = useRef<HTMLDivElement>(null);
  const [content] = useState(() => ({ __html: VIEWS._h.home.welcomeCard() }));
  useLayoutEffect(() => VIEWS._h.home.wireWelcome(mount.current!, refresh), [refresh]);
  return <div className={className} ref={mount} dangerouslySetInnerHTML={content} />;
}

export function HomeToday({ refresh }: { refresh(): void }) {
  const mount = useRef<HTMLDivElement>(null);
  const [content] = useState(() => ({ __html: VIEWS._h.home.todayCard() }));
  useLayoutEffect(() => {
    const root = mount.current!;
    const home = VIEWS._h.home;
    home.wireWhatIs(root);
    home.wireToday(root, refresh);
    const detail = root.querySelector<HTMLElement>('#day-detail');
    const days = root.querySelectorAll<HTMLButtonElement>('.wk-day');
    days.forEach((button) =>
      button.addEventListener('click', () => {
        if (!detail || !button.dataset.day) return;
        const open = button.getAttribute('aria-expanded') !== 'true';
        days.forEach((day) => day.setAttribute('aria-expanded', String(open && day === button)));
        detail.hidden = !open;
        if (open) detail.innerHTML = home.dayDetail(button.dataset.day);
      }),
    );
  }, [refresh]);
  return <div className="home-sec" data-sec="today" ref={mount} dangerouslySetInnerHTML={content} />;
}

export function HomeNotes({ kind }: { kind: 'recap' | 'more' | 'both' }) {
  const mount = useRef<HTMLDivElement>(null);
  const [content] = useState(() => {
    const home = VIEWS._h.home;
    return { __html: (kind !== 'more' ? home.weekRecap() : '') + (kind !== 'recap' ? home.notes() : '') };
  });
  useLayoutEffect(() => {
    if (mount.current) VIEWS._h.home.wireNotes(mount.current);
  }, []);
  return content.__html.trim() ? (
    <div className="home-sec" data-sec="notes" ref={mount} dangerouslySetInnerHTML={content} />
  ) : null;
}

export function HomeTiles({ courses, refresh }: { courses: Course[]; refresh(): void }) {
  const [pickingGoal, setPickingGoal] = useState(false);
  const state = STORE.get();
  const scope = courses.length ? courses.flatMap(ACADEMY.courseSkills) : Object.keys(ACADEMY.skills);
  const mastered = scope.filter((id) => STORE.skill(id).level === 4).length;
  const entries = BADGES.all();
  const earned = entries.filter((badge) => badge.at).sort((a, b) => b.at! - a.at!);
  const next = entries.find((badge) => !badge.at);
  const latest = earned.slice(0, 4);
  const day = state.days[STORE.today()];
  const count = day?.q || 0;
  const goal = BADGES.goal();
  const percentage = Math.min(100, Math.round((count / goal) * 100));
  const met = percentage >= 100;
  const back = !count && BADGES.backToday();
  const minutes = day ? STORE.minutes(day) : 0;
  const time = minutes ? `${minutes} min practiced` : '';
  const label =
    count < goal
      ? `today’s goal · ${time ? `${time}, ` : ''}about ${Math.max(1, Math.round((goal - count) / 2))} min left`
      : `${count} questions today${time ? ` · ${time}` : ''}`;
  return (
    <>
      <div className="tiles">
        <button
          type="button"
          className={cx('tile goal-tile', met && 'met')}
          id="goal-tile"
          aria-label={`Daily goal: ${count} of ${goal} questions.${back ? ` Welcome back: your first answer today earns ${BADGES.BOOST} bonus points.` : ''} Change it`}
          onClick={() => setPickingGoal(!pickingGoal)}
        >
          <span className="goal-ring" style={{ '--p': percentage } as CSSProperties}>
            <span>{met ? '✓' : count}</span>
          </span>
          <span>
            <span className="big">{met ? 'Goal met' : `${count} / ${goal}`}</span>
            <span className="label">{label}</span>
            {back ? (
              <span className="goal-back">{`Welcome back: +${BADGES.BOOST} points with your first answer`}</span>
            ) : null}
          </span>
        </button>
        <a className="tile has-ic" href="#/mastered">
          <span className="tile-ic ic-star">
            <Icon name="star" />
          </span>
          <div className="big">{mastered}</div>
          <div className="label">{`of ${scope.length} skills mastered`}</div>
        </a>
        {/* biome-ignore lint/a11y/useValidAnchor: this link opens Progress and scrolls to its badges section */}
        <a
          className="tile badge-tile has-ic"
          href="#/progress"
          data-to-badges=""
          title={next ? `Next badge: ${next.name}. ${next.how}` : undefined}
          onClick={() =>
            window.addEventListener(
              'hashchange',
              () => {
                setTimeout(() => document.getElementById('badges')?.scrollIntoView({ block: 'start' }), 30);
              },
              { once: true },
            )
          }
        >
          <span className="tile-ic ic-medal">
            <Icon name="medal" />
          </span>
          <div className="big">{earned.length}</div>
          <div className="label">
            {'badges earned'}
            {latest.length ? (
              <span
                className="badge-row"
                role="img"
                aria-label={`Latest: ${latest.map((badge) => badge.name).join(', ')}`}
              >
                {latest.map((badge) => (
                  <span key={badge.id} className="mini-medal" title={badge.name}>
                    <Icon name="medal" size={14} />
                  </span>
                ))}
                <span className="tile-latest">{latest[0]!.name}</span>
              </span>
            ) : null}
            {next ? <span className="tile-next">{`Next: ${next.name}`}</span> : null}
          </div>
        </a>
      </div>
      {pickingGoal ? (
        <div className="card goal-pick" id="goal-pick">
          <b>Daily goal</b>
          <p className="small muted" style={{ margin: '4px 0 8px' }}>
            How many questions a day? Speed sprints and every kind of practice count.
          </p>
          <div className="btn-row" style={{ margin: 0 }}>
            {[10, 20, 30, 50].map((value) => (
              <button
                key={value}
                type="button"
                className={cx('btn sm', value === goal && 'primary')}
                data-goal={value}
                onClick={() => {
                  STORE.setProfile({ goal: value });
                  toast(`Daily goal: ${value} questions`);
                  refresh();
                }}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function HomeParentNote() {
  const [replied, setReplied] = useState(false);
  const [writing, setWriting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const state = STORE.get();
  const saved = state.profile.parentNote;
  const note = !replied && saved?.text && !saved.seen ? saved : null;
  const work = FAMILY.assignedOf(state).filter(
    (assignment) => !assignment.done && !('hidden' in assignment && assignment.hidden),
  );
  const assignment = work[0];
  const reply = (text: string) => {
    if (!note) return;
    STORE.setProfile({ parentNote: { ...note, seen: true, reply: { text, t: Date.now() } } });
    flushSync(() => setReplied(true));
    toast(`Reply saved with the note${note.by ? ` for ${note.by}` : ''}.`);
  };
  return note || assignment ? (
    <section className="card parent-strip" aria-label="From a parent">
      {note ? (
        <>
          <div className="ps-row ps-note">
            <span className="ps-ic">
              <Icon name="person" size={18} />
            </span>
            <p>
              <b>{`${note.by ? `From ${note.by}` : 'A note for you'}:`}</b> <span data-raw="">{note.text}</span>
            </p>
            {/* biome-ignore lint/a11y/useSemanticElements: this group labels the reply buttons */}
            <div className="ps-replies" role="group" aria-label="Reply">
              <button
                className="btn sm"
                type="button"
                id="ps-seen"
                data-reply="Got it, thanks."
                onClick={() => reply('Got it, thanks.')}
              >
                Got it, thanks
              </button>
              <button className="btn sm ghost" type="button" data-reply="Will do." onClick={() => reply('Will do.')}>
                Will do
              </button>
              <button
                className="btn sm ghost"
                type="button"
                id="ps-write"
                aria-expanded={writing}
                aria-controls="ps-form"
                onClick={() => {
                  flushSync(() => setWriting(!writing));
                  if (!writing) input.current?.focus();
                }}
              >
                Reply
              </button>
            </div>
          </div>
          <form
            className="ps-form"
            id="ps-form"
            hidden={!writing}
            onSubmit={(ev) => {
              ev.preventDefault();
              const text = input.current?.value.trim().slice(0, 120);
              if (text) reply(text);
              else input.current?.focus();
            }}
          >
            <label className="visually-hidden" htmlFor="ps-text">
              Your reply
            </label>
            <input
              ref={input}
              id="ps-text"
              type="text"
              maxLength={120}
              autoComplete="off"
              placeholder="Write a short reply"
            />
            <button className="btn sm primary" type="submit">
              Send
            </button>
          </form>
        </>
      ) : null}
      {assignment ? (
        <div className="ps-row">
          <span className="ps-ic">
            <Icon name="target" size={18} />
          </span>
          <p>
            <b data-raw="">{assignment.title}</b>{' '}
            <span className="small muted">{`${assignment.got} of ${assignment.ids.length} ${assignment.ids.length === 1 ? 'skill' : 'skills'} practiced${work.length > 1 ? ` · ${work.length - 1} more assigned` : ''}`}</span>
          </p>
          <a className="btn sm primary" href={FAMILY.setHash(assignment.ids, assignment.title)}>
            Start
          </a>
        </div>
      ) : null}
    </section>
  ) : null;
}
