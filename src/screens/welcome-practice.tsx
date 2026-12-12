import { type CSSProperties, useState } from 'react';
import { AVATAR_HUES, AVATAR_PERSON_PATHS } from '../core/avatar.ts';
import { ACADEMY } from '../core/content.ts';
import { WELCOME_GOALS, type WelcomeChoices, welcomeCourse } from '../core/welcome.ts';
import { cx } from '../ui/button.tsx';
import { Button } from '../ui/index.ts';

type Translate = (text: string) => string;
const goalLine = (goal: number) => `${goal} questions a day, about ${Math.round(goal / 2)} minutes`;
const ages = Array.from({ length: 14 }, (_, index) => index + 4);
const gradeForAge = (age: number) => Math.max(0, Math.min(12, age - 5));

function GradeChoice({
  level,
  parent,
  pick,
  t,
}: {
  level: string | null;
  parent: boolean;
  pick(level: string): void;
  t: Translate;
}) {
  const [age, setAge] = useState('');
  const years = Number(age);
  const levels = [
    ...Array.from({ length: 13 }, (_, grade) => [String(grade), VIEWS.ordinal(grade)] as const),
    ['adult-basics', 'Adult: everyday math'],
    ['adult-algebra', 'Adult: algebra'],
  ] as const;
  const ageMessage =
    years >= 18
      ? 'That’s Adult: everyday math. Choose Adult: algebra above for algebra.'
      : years
        ? `${years === 4 ? 'Most 4- and 5-year-olds are' : `Most ${years}-year-olds are`} in ${VIEWS.ordinal(gradeForAge(years))}. Choose another grade above if that’s not right.`
        : '';
  return (
    <div className="field">
      <span className="label" id="wl-who">
        {t(parent ? 'Who are you setting it up for?' : 'Who is learning?')}
      </span>
      <div className="wl-levels" role="radiogroup" aria-labelledby="wl-who">
        {levels.map(([value, label]) => (
          // biome-ignore lint/a11y/useSemanticElements: the existing grade choices use selectable buttons with the chip styles
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={value === level}
            className={cx('chip-btn', value === level && 'on')}
            data-level={value}
            onClick={() => {
              setAge('');
              pick(value);
            }}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div className="wl-age">
        <label htmlFor="wl-age">{t('Or choose by age')}</label>
        <select
          id="wl-age"
          value={age}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setAge(value);
            if (value) pick(Number(value) >= 18 ? 'adult-basics' : String(gradeForAge(Number(value))));
          }}
        >
          <option value="">{t('Age')}</option>
          {ages.map((value) => (
            <option key={value} value={value}>
              {value === 4 ? t('4 or younger') : value}
            </option>
          ))}
          <option value="18">{t('18 or older')}</option>
        </select>
        <span className="small muted" id="wl-age-note" aria-live="polite">
          {t(ageMessage)}
        </span>
      </div>
    </div>
  );
}

function DailyGoal({ goal, pick, t }: { goal: number; pick(goal: number): void; t: Translate }) {
  const index = WELCOME_GOALS.findIndex(([value]) => value === goal);
  const label = t(WELCOME_GOALS[index]![1]);
  const description = t(goalLine(goal));
  return (
    <div className="field">
      <label className="label" htmlFor="wl-goal">
        {t('A daily goal')}
      </label>
      <div className="wl-goal-box">
        <p className="wl-goal-out" id="wl-goal-out">
          <b>{label}</b> <span className="muted">{description}</span>
        </p>
        <input
          type="range"
          id="wl-goal"
          className="wl-range"
          min="0"
          max={WELCOME_GOALS.length - 1}
          step="1"
          value={index}
          aria-valuetext={`${label}: ${description}`}
          onChange={(event) => {
            const target = WELCOME_GOALS[Number(event.currentTarget.value)];
            if (target) pick(target[0]);
          }}
        />
        <div className="wl-ticks">
          {WELCOME_GOALS.map(([value, name], position) => (
            <button
              key={value}
              type="button"
              className={cx('wl-tick', value === goal && 'on')}
              data-goal={value}
              style={{ '--at': position / (WELCOME_GOALS.length - 1) } as CSSProperties}
              aria-label={`${t(name)}: ${t(goalLine(value))}`}
              onClick={() => pick(value)}
            >
              <b>{t(name)}</b>
              <span>{t(`${Math.round(value / 2)} min`)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function LearnerAppearance({
  name,
  hue,
  parent,
  update,
  t,
}: Pick<WelcomeChoices, 'name' | 'hue'> & {
  parent: boolean;
  update(patch: Partial<Pick<WelcomeChoices, 'name' | 'hue'>>): void;
  t: Translate;
}) {
  const initial = window.ACCOUNT?.avatarOf({ name, avatar: { hue } }).initial;
  return (
    <div className="wl-me">
      <span className="wl-av" id="wl-av">
        <span className="avatar" aria-hidden="true" style={{ '--av': hue } as CSSProperties}>
          {initial || (
            <svg
              viewBox="0 0 24 24"
              width="60%"
              height="60%"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: AVATAR_PERSON_PATHS }}
            />
          )}
        </span>
      </span>
      <label className="field wl-name">
        <span className="label" id="wl-name-l">
          {t(parent ? 'Their name' : 'Your name')} <span className="muted">{t('(optional)')}</span>
        </span>
        <input
          id="wl-name"
          maxLength={40}
          autoComplete="off"
          value={name}
          placeholder={t('For the greeting on Home')}
          onChange={(event) => update({ name: event.currentTarget.value })}
        />
      </label>
      <div className="field">
        <span className="label" id="wl-hue-l">
          {t('A color')}
        </span>
        <div className="av-hues" role="radiogroup" aria-labelledby="wl-hue-l">
          {AVATAR_HUES.map((value, index) => (
            // biome-ignore lint/a11y/useSemanticElements: the existing color choices are swatch buttons with accessible names
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={value === hue}
              aria-label={t(`Color ${index + 1}`)}
              className={cx('av-hue', value === hue && 'on')}
              data-hue={value}
              style={{ '--av': value } as CSSProperties}
              onClick={() => update({ hue: value })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function WeekPreview({
  level,
  goal,
  parent,
  t,
}: Pick<WelcomeChoices, 'level' | 'goal'> & { parent: boolean; t: Translate }) {
  const course = welcomeCourse(level);
  const units = course?.units.filter((unit) => unit.skills.some((id) => ACADEMY.skills[id])) ?? [];
  const { plural } = VIEWS._h;
  return (
    <div className="wl-plan" id="wl-plan" hidden={level == null} aria-live="polite">
      {level != null ? (
        <>
          <b>{t(parent ? 'Their plan for this week' : 'Your plan for this week')}</b>
          <ul>
            <li>
              {course ? (
                <>
                  Practice from <b>{course.title}</b>
                  {`, starting where ${parent ? 'they need' : 'you need'} it`}
                </>
              ) : (
                t('Practice any skill you like')
              )}
            </li>
            <li>{t(`${goalLine(goal)}, with a puzzle of the day at ${parent ? 'their' : 'your'} level`)}</li>
            <li>{t('5 days a week; a streak saver is earned for every 7 days in a row')}</li>
          </ul>
          {course && units.length ? (
            <details className="wl-map" key={course.id}>
              <summary>
                {t(
                  `Preview the skill map: ${plural(units.length, 'unit')}, ${plural(ACADEMY.courseSkills(course).length, 'skill')}`,
                )}
              </summary>
              <ol className="wl-units">
                {units.map((unit) => {
                  const ids = unit.skills.filter((id) => ACADEMY.skills[id]);
                  return (
                    <li key={unit.id}>
                      <span className="t">{unit.title}</span>
                      <span className="wl-cells" role="img" aria-label={t(plural(ids.length, 'skill'))}>
                        {ids.map((id, index) => (
                          <i key={`${id}-${index}`} />
                        ))}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <p className="tiny muted" style={{ margin: '6px 0 0' }}>
                {t(
                  'Each square is a skill. It fills in as the skill moves up a level: Attempted, Familiar, Proficient, then Mastered.',
                )}
              </p>
            </details>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export type WelcomePracticeAction = 'placement' | 'practice' | 'sample' | 'parent';

export function WelcomePractice({
  choices,
  update,
  start,
  t,
}: {
  choices: WelcomeChoices;
  update(patch: Partial<WelcomeChoices>): void;
  start(action: WelcomePracticeAction): void;
  t: Translate;
}) {
  const { mode, level, goal, name, hue } = choices;
  const parent = mode === 'parent';
  return (
    <div className="wl-pane" data-pane="practice parent" hidden={mode !== 'practice' && !parent}>
      <GradeChoice level={level} parent={parent} pick={(value) => update({ level: value })} t={t} />
      <DailyGoal goal={goal} pick={(value) => update({ goal: value })} t={t} />
      <LearnerAppearance name={name} hue={hue} parent={parent} update={update} t={t} />
      <WeekPreview level={level} goal={goal} parent={parent} t={t} />
      <div className="btn-row wl-go-practice" hidden={parent}>
        <Button id="wl-place" variant="primary" disabled={level == null} onClick={() => start('placement')}>
          {t('Find my starting point')}
        </Button>
        <Button id="wl-start" disabled={level == null} onClick={() => start('practice')}>
          {t('Start practicing now')}
        </Button>
        <Button id="wl-try" onClick={() => start('sample')}>
          {t('Try one question')}
        </Button>
      </div>
      <div className="btn-row wl-go-parent" hidden={!parent}>
        <Button id="wl-parent" variant="primary" disabled={level == null} onClick={() => start('parent')}>
          {t('Set it up')}
        </Button>
      </div>
      <p className="tiny muted wl-note" id="wl-note">
        {t(
          parent
            ? 'Then the Family and class page shows their progress, and lets you leave a note on their Home or assign practice.'
            : 'Finding your starting point takes a few minutes: one question from each unit, so practice begins where you need it. Or try one question first, before choosing anything.',
        )}
      </p>
    </div>
  );
}
