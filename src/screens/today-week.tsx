import { Fragment, useState } from 'react';
import { ACADEMY } from '../core/content.ts';
import { type Learner, STORE } from '../core/store.ts';
import { DAY_NAMES, dayDetail, dayLabel, practiceDays, restDay, weekProgress } from '../practice/today-data.ts';
import { cx } from '../ui/button.tsx';
import { Button, ButtonLink, Icon, toast } from '../ui/index.ts';

function PracticeDetail({ state, day }: { state: Learner; day: string }) {
  const { count, kept, skills } = dayDetail(state, day);
  const { plural, skillHref } = VIEWS._h;
  return (
    <>
      <b>{dayLabel(day)}</b>
      {count?.q ? (
        <>
          {`: ${plural(count.q, 'question')}, ${count.right || 0} right first time`}
          {skills.length ? (
            <>
              {'. Skills: '}
              {skills.slice(0, 4).map((id, index) => (
                <Fragment key={id}>
                  {index ? ', ' : ''}
                  <a href={skillHref(id)} dangerouslySetInnerHTML={{ __html: ACADEMY.skills[id]!.title }} />
                </Fragment>
              ))}
              {skills.length > 4 ? `, and ${skills.length - 4} more` : ''}
            </>
          ) : null}
          {'.'}
        </>
      ) : kept ? (
        ': no practice, but a streak saver kept your streak.'
      ) : (
        ': no practice.'
      )}
    </>
  );
}

export function TodayWeek({
  state,
  today,
  complete,
  onChange,
}: {
  state: Learner;
  today: string;
  complete: boolean;
  onChange(): void;
}) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [streakHelp, setStreakHelp] = useState(false);
  const days = practiceDays(state, today);
  const streak = STORE.streak().days;
  const savers = state.savers.n;
  const selectRestDay = (value: string) => {
    const day = value === '' ? null : Number(value);
    STORE.setProfile({ restDay: day });
    toast(
      day == null
        ? 'No rest day. Every day counts toward your streak.'
        : `${DAY_NAMES[day]} is your rest day. Your streak keeps going without practice that day.`,
    );
    onChange();
  };
  return (
    <>
      <div className="today-head">
        <div>
          <h2 id="today-h">{complete ? 'You’ve finished today’s plan' : 'Today'}</h2>
          <p className="small muted" style={{ margin: 0 }}>
            {`${streak ? `${streak}-day streak` : 'No streak yet'} · `}
            <span>
              {savers ? VIEWS._h.plural(savers, 'streak saver') : 'earn a streak saver with 7 days in a row'}
            </span>{' '}
            <button
              type="button"
              className="whatis-btn"
              data-whatis="streak"
              aria-expanded={streakHelp}
              aria-controls="wi-streak"
              aria-label="What is this?"
              title="What is this?"
              onClick={() => setStreakHelp(!streakHelp)}
            >
              <Icon name="info" size={15} />
            </button>
            <span className="whatis-text" id="wi-streak" hidden={!streakHelp}>
              {
                'Your streak is how many days in a row you have practiced. A streak saver keeps it going if you miss a day: you earn one for every 7 days in a row, and can hold 2. A rest day keeps it going too, once a week.'
              }
              <label className="rest-pick">
                {'A rest day each week '}
                <select
                  id="rest-day"
                  value={restDay(state.profile) ?? ''}
                  onChange={(event) => selectRestDay(event.currentTarget.value)}
                >
                  <option value="">None</option>
                  {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                    <option key={day} value={day}>
                      {DAY_NAMES[day]}
                    </option>
                  ))}
                </select>
              </label>
            </span>
          </p>
        </div>
        <ol className="week" aria-label="The last 7 days">
          {days.map((entry) => (
            <li
              key={entry.day}
              className={cx(entry.did ? 'did' : entry.kept ? 'kept' : entry.rest ? 'rest' : '', entry.today && 'today')}
            >
              <button
                type="button"
                className="wk-day"
                data-day={entry.day}
                aria-expanded={openDay === entry.day}
                aria-controls="day-detail"
                aria-label={`${dayLabel(entry.day)}${entry.did ? ': practiced' : entry.kept ? ': kept by a streak saver' : entry.rest ? ': your rest day' : ''}`}
                onClick={() => setOpenDay(openDay === entry.day ? null : entry.day)}
              >
                <span>{entry.label}</span>
                <i aria-hidden="true">{entry.did ? <Icon name="check" size={14} /> : null}</i>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="day-detail small" id="day-detail" hidden={openDay == null} aria-live="polite">
        {openDay ? <PracticeDetail state={state} day={openDay} /> : null}
      </div>
    </>
  );
}

export function TodayGoal({
  state,
  today,
  goal,
  onChange,
}: {
  state: Learner;
  today: string;
  goal: number;
  onChange(): void;
}) {
  const week = weekProgress(state, today);
  const busy = state.profile.busy?.day === today ? state.profile.busy : null;
  const lower = Math.max(5, Math.round(goal / 10) * 5);
  return (
    <div className="today-row">
      <div className="week-goal">
        <span className="small">
          <b>{`This week: ${week.days} of ${week.goal} days`}</b>
          {week.days >= week.goal ? ' · goal reached' : ''}
        </span>
        <span className="pbar" role="img" aria-label={`${week.days} of ${week.goal} days this week`}>
          <span style={{ width: `${Math.min(100, (week.days / week.goal) * 100)}%` }} />
        </span>
      </div>
      {busy ? (
        <span className="small muted busy-note">
          {`Busy day: today’s goal is ${goal}. `}
          <ButtonLink
            id="busy-undo"
            onClick={() => {
              STORE.setProfile({ goal: busy.goal, busy: null });
              toast(`Today’s goal is ${busy.goal} questions again.`);
              onChange();
            }}
          >
            Undo
          </ButtonLink>
        </span>
      ) : (state.days[today]?.q || 0) < goal && goal > 5 ? (
        <Button
          id="busy"
          size="sm"
          variant="ghost"
          className="busy-btn"
          onClick={() => {
            STORE.setProfile({ busy: { day: today, goal }, goal: lower });
            toast(`Today’s goal is ${lower} questions. It goes back to ${goal} tomorrow.`);
            onChange();
          }}
        >{`Busy day? Lower today’s goal to ${lower}`}</Button>
      ) : null}
    </div>
  );
}
