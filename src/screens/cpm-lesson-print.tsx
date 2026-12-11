import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ACADEMY } from '../core/content.ts';
import type { CpmBook, CpmChapter, CpmLesson } from '../core/types.ts';
import { Button } from '../ui/index.ts';
import type { LessonSkill } from './cpm-lesson-content.tsx';

interface LessonPrintProps {
  book: CpmBook;
  chapter: CpmChapter;
  lesson: CpmLesson;
  skills: LessonSkill[];
}

function LessonSummary({ book, chapter, lesson, skills }: LessonPrintProps) {
  return (
    <article id="skill-print" className="ws-sheet skill-print">
      <header className="ws-head">
        <div>
          <div className="ws-brand">{`Procademy · ${book.title} · Chapter ${chapter.n}: ${chapter.title ?? ''}`}</div>
          <h1>{lesson.title ? `Lesson ${lesson.id}: ${lesson.title}` : `Lesson ${lesson.id}`}</h1>
        </div>
      </header>
      <p className="big-idea">{lesson.topic}</p>
      {skills.slice(0, 4).map(({ skill, idea, example }) => (
        <section key={skill.id}>
          <h2 dangerouslySetInnerHTML={{ __html: skill.title }} />
          {idea ? (
            <p>
              <b>The idea:</b> {idea}
            </p>
          ) : null}
          {example ? (
            <>
              <div className="hw-ex" dangerouslySetInnerHTML={{ __html: `<b>Example:</b> ${example.prompt}` }} />
              <ol className="we-steps">
                {example.hints.map((hint, index) => (
                  <li key={`${index}:${hint}`} dangerouslySetInnerHTML={{ __html: hint }} />
                ))}
              </ol>
              <p>
                <b>Answer:</b>{' '}
                {example.type === 'choice' ? (
                  <span dangerouslySetInnerHTML={{ __html: example.choices?.[example.answerIndex ?? -1] ?? '' }} />
                ) : (
                  ACADEMY.answerText(example)
                )}
              </p>
            </>
          ) : null}
        </section>
      ))}
      <h2>My notes</h2>
      <div className="ws-lines">
        <span />
        <span />
        <span />
      </div>
    </article>
  );
}

export function LessonPrintButton(props: LessonPrintProps) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const cleanUp = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanUp.current?.(), []);

  function print() {
    const main = document.getElementById('main');
    if (!main || cleanUp.current) return;
    const finish = () => {
      cleanUp.current?.();
      setTarget(null);
    };
    const fallback = window.setTimeout(() => {
      if (!window.matchMedia?.('print').matches) finish();
    }, 1000);
    cleanUp.current = () => {
      window.clearTimeout(fallback);
      window.removeEventListener('afterprint', finish);
      document.body.classList.remove('print-skill');
      cleanUp.current = null;
    };
    window.addEventListener('afterprint', finish, { once: true });
    document.body.classList.add('print-skill');
    // The sheet must be in the DOM before opening the browser's print dialog.
    flushSync(() => setTarget(main));
    window.print();
  }

  return (
    <>
      <Button id="lesson-print" variant="ghost" onClick={print}>
        Print a one-page summary
      </Button>
      {target ? createPortal(<LessonSummary {...props} />, target) : null}
    </>
  );
}
