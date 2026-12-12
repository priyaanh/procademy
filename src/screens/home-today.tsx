import { Fragment, useLayoutEffect, useMemo, useState } from 'react';
import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { type Learner, STORE } from '../core/store.ts';
import type { Question } from '../core/types.ts';
import {
  dailyWorkedProblem,
  firstWeekTasks,
  gradeSuggestions,
  myCourse,
  rememberDailyProblem,
  somethingNew,
  todayActivities,
  weekday,
  weeklyRun,
} from '../practice/today-data.ts';
import { cx } from '../ui/button.tsx';
import { Button, Chip, Icon } from '../ui/index.ts';
import { TodayPlans } from './today-plans.tsx';
import { TodayGoal, TodayWeek } from './today-week.tsx';

function FirstWeek({ state, today, onChange }: { state: Learner; today: string; onChange(): void }) {
  const tasks = firstWeekTasks(state, today);
  if (!tasks.length) return null;
  return (
    <div className="first-week" id="first-week">
      <span className="small fw-h">
        <b>Your first week</b>{' '}
        <span className="muted">{`${tasks.filter((task) => task.done).length} of ${tasks.length}`}</span>
      </span>
      <ul>
        {tasks.map(({ label, href, done }) => (
          <li key={href} className={done ? 'done' : ''}>
            {done ? (
              <>
                <Icon name="check" size={14} />
                <span>
                  {label}
                  <span className="visually-hidden"> (done)</span>
                </span>
              </>
            ) : (
              <>
                <i aria-hidden="true" />
                <a href={href}>{label}</a>
              </>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="iconbtn sm"
        id="fw-x"
        aria-label="Hide the first-week list"
        title="Hide"
        onClick={() => {
          STORE.setProfile({ firstWeekDone: true });
          onChange();
        }}
      >
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}

function DailyProblemSolution({ question }: { question: Question }) {
  const choices = question.type === 'choice' ? question.choices : undefined;
  const answer = choices?.[question.answerIndex ?? -1] ?? ACADEMY.answerText(question);
  return (
    <details className="pod-how">
      <summary>How to solve it</summary>
      <div className="question" dangerouslySetInnerHTML={{ __html: question.prompt }} />
      {choices ? (
        <ol className="we-choices" type="A">
          {choices.map((choice, index) => (
            <li key={index} dangerouslySetInnerHTML={{ __html: choice }} />
          ))}
        </ol>
      ) : null}
      <p className="small">
        {'The answer is '}
        <b dangerouslySetInnerHTML={{ __html: String(answer) }} />
        {'.'}
      </p>
      {question.hints.map((hint, index) => (
        <div key={index} className="hint" dangerouslySetInnerHTML={{ __html: hint }} />
      ))}
    </details>
  );
}

type Reminder = ReturnType<typeof VIEWS.reviewReminder>;

function TodayNotes({
  state,
  today,
  hasNewPractice,
  reminder,
}: {
  state: Learner;
  today: string;
  hasNewPractice: boolean;
  reminder: Reminder;
}) {
  const { profile } = state;
  const fresh = somethingNew();
  const weeklyCourse = myCourse(profile);
  const done = profile.weekly?.[ENGINE.weekOf(today)];
  const run = weeklyCourse && done ? weeklyRun(profile) : 0;
  const daysLeft = 7 - ((weekday(today) + 6) % 7);
  const completed = !!state.days[today]?.daily;
  const tomorrow = STORE.dayShift(today, 1);
  const due = completed
    ? Math.min(
        5,
        Object.entries(state.skills).filter(
          ([id, skill]) =>
            ACADEMY.skills[id] &&
            ACADEMY.whereIs(id) &&
            skill.tries &&
            skill.level &&
            skill.due &&
            skill.due <= tomorrow,
        ).length,
      )
    : 0;
  const suggestions = gradeSuggestions(profile);
  const { plural, skillHref } = VIEWS._h;
  if (!fresh && !weeklyCourse && !completed && !suggestions.length && !reminder) return null;
  return (
    <ul className="today-notes small">
      {fresh ? (
        <li className="today-new">
          <Icon name="sparkle" size={16} />
          <span>
            {'Something new today: '}
            <a href={skillHref(fresh)} dangerouslySetInnerHTML={{ __html: ACADEMY.skills[fresh]!.title }} />{' '}
            <span className="muted">{`· ${ACADEMY.whereIs(fresh)!.course.title}`}</span>
          </span>
        </li>
      ) : null}
      {weeklyCourse ? (
        <li className="today-wk">
          <Icon name="trophy" size={16} />
          <span>
            {'This week’s challenge: '}
            <a href="#/weekly">{done ? 'solved' : 'not solved yet'}</a>
            {done ? (
              run > 1 && (
                <>
                  {' '}
                  <span className="muted">{`· ${run} weeks in a row`}</span>
                </>
              )
            ) : (
              <>
                {' '}
                <span className="muted">{`· ${daysLeft === 1 ? 'a new one tomorrow' : `a new one in ${daysLeft} days`}`}</span>
              </>
            )}
          </span>
        </li>
      ) : null}
      {completed ? (
        <li className="today-tmr">
          <Icon name="calendar" size={16} />
          <span>{`Tomorrow: ${due ? `${plural(due, 'skill')} to review` : 'no reviews due'}${hasNewPractice || fresh ? ', and something new' : ''}.`}</span>
        </li>
      ) : null}
      {suggestions.length ? (
        <li className="small today-grade">
          <Icon name="star" size={16} />
          <span>
            {`For ${profile.adult ? 'adult learners' : VIEWS.ordinal(profile.grade!)}: `}
            {suggestions.map(([href, title], index) => (
              <Fragment key={href}>
                {index ? (
                  <>
                    {' '}
                    <span className="muted" aria-hidden="true">
                      ·
                    </span>{' '}
                  </>
                ) : null}
                <a href={href}>{title}</a>
              </Fragment>
            ))}
          </span>
        </li>
      ) : null}
      {reminder ? (
        <li className="today-remind">
          <Icon name="review" size={16} />
          <span>
            {`${reminder.text} `}
            <a href="#/review/five">Start a quick round</a>
          </span>
        </li>
      ) : null}
    </ul>
  );
}

export function HomeToday({ onChange }: { onChange(): void }) {
  const state = STORE.get();
  const today = STORE.today();
  const goal = window.BADGES?.goal() ?? 20;
  const plan = ENGINE.dailyPlan();
  const activities = todayActivities(state, today, plan);
  const complete = activities.every((item) => item.done) && (state.days[today]?.q || 0) >= goal;
  const solved = state.profile.pod === today;
  const worked = useMemo(() => (solved ? dailyWorkedProblem(today) : null), [solved, today]);
  const [reminder] = useState(() => VIEWS.reviewReminder());
  useLayoutEffect(() => {
    reminder?.seen();
  }, [reminder]);
  useLayoutEffect(() => {
    if (!solved) rememberDailyProblem(today);
  }, [solved, today]);
  return (
    <div className="home-sec" data-sec="today">
      <section className={cx('card today-card daily-card', complete && 'all-done')} aria-labelledby="today-h">
        <TodayWeek state={state} today={today} complete={complete} onChange={onChange} />
        <TodayGoal state={state} today={today} goal={goal} onChange={onChange} />
        <FirstWeek state={state} today={today} onChange={onChange} />
        <ul className="today-list">
          {activities.map((item) => (
            <li key={item.title} className={item.done ? 'done' : ''}>
              <span className="today-ic">
                <Icon name={item.done ? 'check' : item.icon} size={22} />
              </span>
              <div className="today-what">
                <b>{item.title}</b>
                {item.done ? (
                  <>
                    {' '}
                    <Chip tone="up">Done</Chip>
                  </>
                ) : null}
                <span className="small muted">
                  {item.morePuzzles ? (
                    <>
                      {`${item.summary} `}
                      <a href="#/puzzles">More puzzles</a>
                    </>
                  ) : (
                    item.summary
                  )}
                </span>
                {item.href === '#/unlimited/day' && worked ? <DailyProblemSolution question={worked} /> : null}
              </div>
              <Button size="sm" variant={item.done ? 'default' : 'primary'} href={item.href}>
                {item.done ? item.again : item.start}
              </Button>
            </li>
          ))}
        </ul>
        <div className="today-more">
          <span className="small muted">{complete ? 'That’s everything for today. Want more?' : 'Want more?'}</span>
          <Button size="sm" icon="timer" href="#/unlimited/quick">
            5 minutes
          </Button>
          <Button size="sm" icon="unlimited" href="#/unlimited">
            Unlimited practice
          </Button>
          <Button size="sm" icon="image" href="#/unlimited/picture">
            Questions like a picture
          </Button>
          {state.missed.length ? (
            <Button size="sm" icon="review" href="#/review/five">
              5 mistakes
            </Button>
          ) : null}
        </div>
        <TodayNotes state={state} today={today} hasNewPractice={plan.fresh.length > 0} reminder={reminder} />
        <TodayPlans profile={state.profile} today={today} onChange={onChange} />
      </section>
    </div>
  );
}
