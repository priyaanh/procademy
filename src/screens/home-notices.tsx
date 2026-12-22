import { Fragment, useState, useSyncExternalStore } from 'react';
import { homework } from '../practice/today-data.ts';
import { ACADEMY } from '../core/content.ts';
import { type Learner, type Profile, STORE } from '../core/store.ts';
import { HOME_NEWS } from '../core/welcome.ts';
import { cx } from '../ui/button.tsx';
import { Button, ButtonRow, Icon, Level } from '../ui/index.ts';

type Recap = NonNullable<ReturnType<typeof REPORT.homeRecap>>;
type Reminder = NonNullable<ReturnType<typeof PREP.homeReminder>>;
type InstallOffer = NonNullable<ReturnType<typeof INSTALL.homeOffer>>;

function WeeklyRecap({ recap, dismiss }: { recap: Recap; dismiss(): void }) {
  const { skillHref, practiceHref } = VIEWS._h;
  const { days, questions, accuracy, goal, leveledUp, lines, next } = recap;
  const stats = [
    [days, 'of 7 days'],
    [questions, questions === 1 ? 'question' : 'questions'],
    [`${accuracy}%`, 'right first time'],
    [leveledUp.length, 'skills leveled up'],
  ] as const;
  return (
    <section className="card recap" id="recap" aria-labelledby="recap-title">
      <div className="row between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <h2 id="recap-title" style={{ margin: 0 }}>
          Your week in review
        </h2>
        <Button id="recap-x" size="sm" variant="ghost" onClick={dismiss}>
          Got it
        </Button>
      </div>
      <p className="small muted" style={{ margin: '2px 0 10px' }}>
        {recap.dates}
      </p>
      <div className="recap-stats">
        {stats.map(([value, label]) => (
          <div key={label}>
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <p style={{ margin: '10px 0 0' }}>
        {days >= goal
          ? `You reached your goal of ${goal} days. Great work!`
          : `Your goal is ${goal} days a week, and this week is a fresh start.`}
      </p>
      <ul className="recap-lines">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {leveledUp.length ? (
        <p className="small" style={{ margin: '6px 0 0' }}>
          {'Leveled up: '}
          {leveledUp.slice(0, 3).map((id, index) => (
            <Fragment key={id}>
              {index ? ', ' : ''}
              <a href={skillHref(id)} dangerouslySetInnerHTML={{ __html: ACADEMY.skills[id]!.title }} />
            </Fragment>
          ))}
          {leveledUp.length > 3 ? `, and ${leveledUp.length - 3} more.` : '.'}
        </p>
      ) : null}
      {next ? (
        <p className="small recap-next">
          <b>For this week:</b>{' '}
          <a href={practiceHref(next.id)} dangerouslySetInnerHTML={{ __html: ACADEMY.skills[next.id]!.title }} />{' '}
          <span className="muted">{`· ${next.why}`}</span>
        </p>
      ) : null}
      <ButtonRow>
        <Button size="sm" href="#/report" onClick={() => REPORT.setNextPeriod('lastweek')}>
          See the full report
        </Button>
      </ButtonRow>
    </section>
  );
}

/** homework due before the test (or with no test planned): first, laid out as the test reminder it stands in for */
function NextAssignment({ assignment }: { assignment: NonNullable<ReturnType<typeof homework>> }) {
  return (
    <section className="card prep-home" aria-labelledby="homework-home-title">
      <div className="daily-main">
        <div>
          <h2 id="homework-home-title">Next assignment</h2>
          <p className="muted small">{`${assignment.what} · due ${assignment.when}`}</p>
        </div>
        {assignment.lesson ? (
          <ButtonRow flush>
            <Button variant="primary" href={assignment.lesson}>
              Practice this lesson
            </Button>
          </ButtonRow>
        ) : null}
      </div>
    </section>
  );
}

function TestPrepReminder({ reminder }: { reminder: Reminder }) {
  const { chapter, title, book, when, percent, done, task, taskHref, planHref } = reminder;
  return (
    <section className={cx('card prep-home', done && 'done')} aria-labelledby="prep-home-title">
      <div className="daily-main">
        <div>
          <h2 id="prep-home-title">{`Chapter ${chapter} test ${when}`}</h2>
          <p className="muted small">{`${book} · ${title} · ${percent}% ready · ${reminder.scheduled}: ${task}${done ? ' (complete)' : ''}`}</p>
        </div>
        <ButtonRow flush>
          <Button variant={done ? 'default' : 'primary'} href={taskHref}>
            {done ? 'Repeat' : 'Start'}
          </Button>
          <Button variant="ghost" href={planHref}>
            View plan
          </Button>
        </ButtonRow>
      </div>
    </section>
  );
}

const PRACTICE_REWARDS = [
  [
    'star',
    'Points',
    'Every right answer earns points (fewer after a hint), and a finished set or a level up earns extra.',
  ],
  ['flame', 'Streak', 'Practice on days in a row to grow it. A streak saver covers a missed day.'],
  ['medal', 'Badges', 'Real milestones, like your first mastered skill. See them all on the Progress page.'],
] as const;
const SKILL_LEVELS = [
  [1, 'You have tried it.'],
  [2, '70% right the first time in a practice set.'],
  [3, 'Every answer right the first time in a practice set.'],
  [4, 'Right again later, in a unit test or a challenge.'],
] as const;

function ProgressIntro({ dismiss }: { dismiss(): void }) {
  return (
    <section className="card levels-note" id="levels-note" aria-labelledby="levels-note-title">
      <div className="row between" style={{ gap: 8, flexWrap: 'wrap' }}>
        <h2 id="levels-note-title" style={{ margin: 0 }}>
          How Procademy keeps track
        </h2>
        <Button id="levels-x" size="sm" variant="ghost" onClick={dismiss}>
          Got it
        </Button>
      </div>
      <ul className="how-list">
        {PRACTICE_REWARDS.map(([icon, name, description]) => (
          <li key={name}>
            <span className="how-ic">
              <Icon name={icon} size={18} />
            </span>
            <span>
              <b>{name}</b> <span className="muted small">{description}</span>
            </span>
          </li>
        ))}
      </ul>
      <h3 className="how-h">Skill levels</h3>
      <ul className="levels-list">
        {SKILL_LEVELS.map(([level, description]) => (
          <li key={level}>
            <Level level={level} />
            <span>
              <b>{ACADEMY.LEVELS[level]}</b> <span className="muted small">{description}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const UPDATE_LINKS = [
  ['#/course/calculus', 'A Calculus course'],
  ['#/balance', 'Balance, a new daily puzzle'],
  ['#/notes', 'Notes on every lesson'],
  ['#/family', 'Family and class'],
  ['#/settings', 'Menus in Spanish or Hindi'],
  ['#/courses', 'Find your starting point in any course'],
  ['#/unlimited', 'Twenty more ready-made topics'],
  ['#/settings', 'Get the app'],
  ['#/new', 'A daily plan, with streak savers'],
  ['#/sprint/add', 'Addition and subtraction facts'],
  ['#/unlimited', 'Practice any topic, in any subject'],
  ['#/unlimited', 'Unlimited practice for every skill'],
  ['#/tutor', 'The tutor now helps with every subject'],
  ['#/fractions', 'Fraction lab'],
  ['#/integers', 'Integer tiles'],
  ['#/search/fraction', 'Search now finds tools'],
  ['#/leap', 'Leap, a number-line puzzle'],
  ['#/shapes', 'Shapes and space'],
  ['#/percent', 'Percents and money'],
  ['#/calc', 'An exact-fraction calculator'],
  ['#/numbers', 'Number explorer'],
  ['#/data', 'Data and statistics'],
] as const;

function HomeUpdates({ dismiss }: { dismiss(): void }) {
  return (
    <section className="card news" id="news" aria-labelledby="news-title">
      <div className="row between">
        <h2 id="news-title" style={{ margin: 0 }}>
          New in Procademy
        </h2>
        <Button id="news-x" size="sm" variant="ghost" onClick={dismiss}>
          Dismiss
        </Button>
      </div>
      <div className="news-items">
        {UPDATE_LINKS.map(([href, title]) => (
          <a key={title} className="chip-btn" href={href}>
            {title}
          </a>
        ))}
      </div>
      <p className="small" style={{ margin: '10px 0 0' }}>
        <a href="#/new">View all updates →</a>
      </p>
    </section>
  );
}

function HomeInstall({ offer }: { offer: InstallOffer }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="install-slot" data-install="home">
      {offer === 'waiting' ? null : (
        <section className="card install-card" id="install-home" aria-labelledby="install-home-title">
          <img src="icon-192.png" alt="" width="52" height="52" className="install-icon" />
          <div className="install-text">
            <h2 id="install-home-title">Get the Procademy app</h2>
            <p className="small muted">{INSTALL.description}</p>
            <ButtonRow>
              {offer === 'prompt' ? (
                <Button size="sm" variant="primary" data-install-act="go" onClick={INSTALL.install}>
                  Install
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  data-install-act="how"
                  expanded={expanded}
                  controls="install-home-how"
                  onClick={() => setExpanded(!expanded)}
                >
                  Show me how
                </Button>
              )}
              <Button size="sm" variant="ghost" data-install-act="later" onClick={INSTALL.dismissHome}>
                Not now
              </Button>
            </ButtonRow>
            <div className="install-how" id="install-home-how" hidden={offer === 'prompt' || !expanded}>
              <ol className="install-steps">
                {INSTALL.steps.map(([start, action, end]) => (
                  <li key={action}>
                    {start}
                    <b>{action}</b>
                    {end}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export function HomeNotices({
  kind,
  learner,
  onChange,
}: {
  kind: 'recap' | 'more' | 'both';
  learner: Learner;
  onChange(): void;
}) {
  const offer = useSyncExternalStore(INSTALL.onChange, INSTALL.homeOffer);
  const recap = kind !== 'more' ? REPORT.homeRecap(learner) : null;
  const showOther = kind !== 'recap';
  const reminder = showOther ? PREP.homeReminder(learner.profile.prep) : null;
  const assignment = showOther && homework(learner.profile);
  const homeworkFirst = assignment && (!reminder || learner.profile.homework!.due <= learner.profile.prep!.date);
  const intro =
    showOther &&
    !learner.profile.levelsSeen &&
    (learner.log.length > 0 || Object.values(learner.skills).some((skill) => skill.level > 0));
  const news = showOther && learner.profile.seenNews !== HOME_NEWS && !VIEWS._h.home.isNew();
  const install = showOther ? offer : null;
  if (!recap && !intro && !homeworkFirst && !reminder && !news && !install) return null;
  const dismiss = (patch: Partial<Profile>) => {
    STORE.setProfile(patch);
    onChange();
  };
  return (
    <div className="home-sec" data-sec="notes">
      {recap ? <WeeklyRecap recap={recap} dismiss={() => dismiss({ recapSeen: recap.currentWeek })} /> : null}
      {intro ? <ProgressIntro dismiss={() => dismiss({ levelsSeen: true })} /> : null}
      {homeworkFirst && assignment ? (
        <NextAssignment assignment={assignment} />
      ) : reminder ? (
        <TestPrepReminder reminder={reminder} />
      ) : null}
      {news ? <HomeUpdates dismiss={() => dismiss({ seenNews: HOME_NEWS })} /> : null}
      {install ? <HomeInstall offer={install} /> : null}
    </div>
  );
}
