import { useLayoutEffect, useRef } from 'react';
import { ACADEMY } from '../core/content.ts';
import { STORE } from '../core/store.ts';
import type { CpmLesson, Question, Skill } from '../core/types.ts';
import { Button, Level } from '../ui/index.ts';

export interface LessonSkill {
  skill: Skill;
  idea: string;
  example: Question | null;
}

export function lessonSkills(lesson: CpmLesson): LessonSkill[] {
  return lesson.skills.flatMap((id) => {
    const skill = ACADEMY.skills[id];
    if (!skill) return [];
    let example = null;
    try {
      const question = ACADEMY.question(id, `hint:${lesson.id}:${STORE.today()}`);
      if (Array.isArray(question.hints) && question.hints.length) example = question;
    } catch {
      // The skill and its links are still available if its example cannot be made.
    }
    return [{ skill, idea: VIEWS.bigIdea(id), example }];
  });
}

function HomeworkHint({ entry: { skill, idea, example }, open }: { entry: LessonSkill; open: boolean }) {
  const { esc, skillHref, practiceHref } = VIEWS._h;
  return (
    <details className="hw-hint" open={open}>
      <summary>
        <b dangerouslySetInnerHTML={{ __html: skill.title }} />
      </summary>
      {idea ? <p className="small" dangerouslySetInnerHTML={{ __html: `<b>The idea:</b> ${esc(idea)}` }} /> : null}
      {example ? (
        <>
          <div className="small hw-ex" dangerouslySetInnerHTML={{ __html: `<b>Example:</b> ${example.prompt}` }} />
          <p className="small" dangerouslySetInnerHTML={{ __html: `<b>A way to start:</b> ${example.hints[0]}` }} />
        </>
      ) : null}
      <div className="btn-row" style={{ marginTop: 6 }}>
        <Button size="sm" href={skillHref(skill.id)}>
          The full lesson
        </Button>
        <Button size="sm" variant="ghost" href={practiceHref(skill.id)}>
          Practice it
        </Button>
      </div>
    </details>
  );
}

const HINTS_INTRO =
  'For each skill in this lesson: the idea, an example of Procademy’s own, and a way to start. They work for problems like the ones in your book, too.';

/** Glossary buttons are inserted only into the rich text whose contents React renders as HTML. */
export function LessonNotes({ lesson, skills }: { lesson: CpmLesson; skills: LessonSkill[] }) {
  const ideasCard = useRef<HTMLDivElement>(null);
  const hintsCard = useRef<HTMLDivElement>(null);
  const linked = useRef(false);
  const ideas = skills.slice(0, 3).filter(({ idea }) => idea);
  const lines = ideas.length
    ? ideas.map(({ skill, idea }) => ({ id: skill.id, text: idea }))
    : [{ id: lesson.id, text: lesson.topic ?? '' }];
  useLayoutEffect(() => {
    if (linked.current) return;
    const topic = `${lesson.title ?? ''} ${lesson.topic}`;
    window.VOCAB?.linkify(ideasCard.current, { topic });
    window.VOCAB?.linkify(hintsCard.current, { topic });
    linked.current = true;
  }, [lesson]);
  return (
    <>
      <div className="card key-ideas" style={{ marginTop: 16 }} ref={ideasCard}>
        <h2>Key ideas</h2>
        <ul>
          {lines.map(({ id, text }) => (
            <li key={id} dangerouslySetInnerHTML={{ __html: VIEWS._h.esc(text) }} />
          ))}
        </ul>
      </div>
      {skills.length ? (
        <div className="card hw-hints" style={{ marginTop: 16 }} ref={hintsCard}>
          <h2>Homework hints</h2>
          <p className="muted small" dangerouslySetInnerHTML={{ __html: HINTS_INTRO }} />
          {skills.slice(0, 5).map((entry, index) => (
            <HomeworkHint key={entry.skill.id} entry={entry} open={index === 0} />
          ))}
        </div>
      ) : null}
    </>
  );
}

export function LessonPractice({ skills }: { skills: LessonSkill[] }) {
  const { skillHref, practiceHref, testSoon } = VIEWS._h;
  const test = testSoon();
  const progress = STORE.get().skills;
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h2>Practice</h2>
      {skills.length ? (
        <>
          <p className="muted small">
            {
              'The Procademy skills that practice this lesson. Each has a written lesson and its own practice, and they level up as you progress.'
            }
          </p>
          <ul className="skills">
            {skills.map(({ skill: { id, title } }) => {
              const where = ACADEMY.whereIs(id)?.course.title;
              const href = skillHref(id);
              return (
                <li key={id}>
                  <Level level={progress[id]?.level ?? 0} />
                  <div className="name">
                    <a href={href} dangerouslySetInnerHTML={{ __html: title }} />
                    {test?.ids.has(id) ? (
                      <>
                        {' '}
                        <span className="chip test-chip" title={`On your ${test.name}`}>{`Test ${test.when}`}</span>
                      </>
                    ) : null}
                    {where ? <div className="sub">{where}</div> : null}
                  </div>
                  <div className="actions">
                    <Button size="sm" variant="ghost" href={href}>
                      Learn
                    </Button>
                    <Button size="sm" variant="primary" href={practiceHref(id)}>
                      Practice
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="muted">
          {
            'Procademy has no practice for this lesson yet. The tutor can explain it, and CPM’s homework help has a hint for every problem.'
          }
        </p>
      )}
    </div>
  );
}
