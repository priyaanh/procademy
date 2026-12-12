import { type FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { ACADEMY } from '../core/content.ts';
import { type Profile, STORE } from '../core/store.ts';
import { dayLabel, homework, weekday } from '../practice/today-data.ts';
import { Button, ButtonLink, ButtonRow, Field, Icon, toast } from '../ui/index.ts';

type PlanForm = 'hw' | 'test';
type ClassLesson = ReturnType<typeof ACADEMY.cpmLesson>;

function HomeworkForm({
  today,
  lesson,
  cancel,
  saved,
}: {
  today: string;
  lesson: ClassLesson;
  cancel(): void;
  saved(): void;
}) {
  const description = useRef<HTMLInputElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const currentLesson = lesson ? `${lesson.book.short} ${lesson.lesson.id}` : '';
  let due = STORE.dayShift(today, 1);
  while (weekday(due) === 0 || weekday(due) === 6) due = STORE.dayShift(due, 1);

  useLayoutEffect(() => {
    description.current?.focus();
    description.current?.setSelectionRange(0, 0);
  }, []);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const date = dateInput.current?.value;
    if (!date || date < STORE.today()) {
      dateInput.current?.focus();
      return;
    }
    const what = description.current?.value.trim().slice(0, 60);
    STORE.setProfile({
      homework: {
        what: what || 'Homework',
        due: date,
        ...(lesson && (!what || what === currentLesson) ? { book: lesson.book.id, lesson: lesson.lesson.id } : {}),
      },
    });
    toast(`Homework due ${dayLabel(date)}. It shows here until then.`);
    saved();
  };

  return (
    <form className="plan-box" id="hw-form" onSubmit={save}>
      <Field
        wrapped
        id="hw-what"
        ref={description}
        type="text"
        label="What’s due"
        maxLength={60}
        defaultValue={currentLesson}
        placeholder="For example: Lesson 3.1.2, problems 1 to 10"
      />
      <Field wrapped id="hw-due" ref={dateInput} type="date" label="Due" min={today} defaultValue={due} />
      <ButtonRow>
        <Button size="sm" variant="primary" type="submit">
          Save
        </Button>
        <Button size="sm" variant="ghost" data-plan-x="" onClick={cancel}>
          Cancel
        </Button>
      </ButtonRow>
    </form>
  );
}

function TestForm({
  today,
  profile,
  lesson,
  cancel,
  saved,
}: {
  today: string;
  profile: Profile;
  lesson: ClassLesson;
  cancel(): void;
  saved(): void;
}) {
  const bookInput = useRef<HTMLSelectElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const books = ACADEMY.cpm;
  const [book, setBook] = useState(
    () =>
      (profile.prep && ACADEMY.cpmById(profile.prep.book)) ||
      lesson?.book ||
      ACADEMY.cpmById((profile.enrolled.find((id) => id.startsWith('cpm:')) ?? '').slice(4)) ||
      books.find((entry) => entry.grade === profile.grade) ||
      books[0],
  );
  useLayoutEffect(() => bookInput.current?.focus(), []);
  const chapter = lesson?.book.id === book?.id ? lesson?.chapter.n : book?.chapters[0]?.n;

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const date = dateInput.current?.value;
    if (!date || date <= STORE.today()) {
      dateInput.current?.focus();
      return;
    }
    const ch = Number(new FormData(event.currentTarget).get('chapter'));
    if (!book || !book.chapters.some((entry) => entry.n === ch)) return;
    STORE.setProfile({ prep: { book: book.id, ch, date, done: {}, tests: [] } });
    toast(`Chapter ${ch} test on ${dayLabel(date)}. Home now has a plan for each day until then.`);
    saved();
  };
  return (
    <form className="plan-box" id="test-form" onSubmit={save}>
      <Field
        wrapped
        kind="select"
        id="ts-book"
        label="Book"
        ref={bookInput}
        value={book?.id ?? ''}
        onChange={(event) => setBook(ACADEMY.cpmById(event.currentTarget.value) ?? undefined)}
      >
        {books.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.title}
          </option>
        ))}
      </Field>
      <Field key={book?.id} wrapped kind="select" id="ts-ch" name="chapter" label="Chapter" defaultValue={chapter}>
        {book?.chapters.map((entry) => (
          <option key={entry.n} value={entry.n}>{`Chapter ${entry.n}: ${entry.title}`}</option>
        ))}
      </Field>
      <Field
        wrapped
        id="ts-date"
        label="Test date"
        ref={dateInput}
        type="date"
        min={STORE.dayShift(today, 1)}
        defaultValue={STORE.dayShift(today, 7)}
      />
      <ButtonRow>
        <Button size="sm" variant="primary" type="submit" disabled={!book?.chapters.length}>
          Make a plan
        </Button>
        <Button size="sm" variant="ghost" data-plan-x="" onClick={cancel}>
          Cancel
        </Button>
      </ButtonRow>
      <p className="tiny muted" style={{ margin: '6px 0 0' }}>
        Test prep works with the CPM books: a short set each day, a practice test the day before, and a warm-up on the
        day.
      </p>
    </form>
  );
}

export function TodayPlans({ profile, today, onChange }: { profile: Profile; today: string; onChange(): void }) {
  const [form, setForm] = useState<PlanForm | null>(null);
  const homeworkButton = useRef<HTMLButtonElement>(null);
  const testButton = useRef<HTMLButtonElement>(null);
  const due = homework(profile, today);
  const test = VIEWS._h.testSoon();
  const lesson = profile.cpm ? ACADEMY.cpmLesson(profile.cpm.book, profile.cpm.lesson) : null;
  const toggle = (kind: PlanForm) => setForm(form === kind ? null : kind);
  const cancel = () => {
    (form === 'hw' ? homeworkButton : testButton).current?.focus();
    setForm(null);
  };
  const saved = () => {
    setForm(null);
    onChange();
  };
  return (
    <>
      <div className="today-plan">
        <span className="small muted">Coming up</span>
        {due ? (
          <span className="plan-item small">
            <Icon name="bookmark" size={16} />
            <span>
              {'Homework due '}
              <b>{due.when}</b>
              {`: ${due.what}`}
              {due.lesson ? (
                <>
                  {' '}
                  · <a href={due.lesson}>practice it</a>
                </>
              ) : null}
              {' · '}
              <ButtonLink
                id="hw-clear"
                onClick={() => {
                  STORE.setProfile({ homework: null });
                  toast('Nice work. Homework handed in.');
                  onChange();
                }}
              >
                Handed in
              </ButtonLink>
            </span>
          </span>
        ) : (
          <button
            ref={homeworkButton}
            type="button"
            className="chip-btn"
            data-plan="hw"
            aria-controls="plan-form"
            aria-expanded={form === 'hw'}
            onClick={() => toggle('hw')}
          >
            <Icon name="plus" size={14} />
            {' Homework due date'}
          </button>
        )}
        {test && profile.prep ? (
          <span className="plan-item small">
            <Icon name="calendar" size={16} />
            <span>
              <a href={`#/prep/${profile.prep.book}/${profile.prep.ch}`}>{test.name}</a>
              {': '}
              <b>{test.when}</b>
            </span>
          </span>
        ) : (
          <button
            ref={testButton}
            type="button"
            className="chip-btn"
            data-plan="test"
            aria-controls="plan-form"
            aria-expanded={form === 'test'}
            onClick={() => toggle('test')}
          >
            <Icon name="plus" size={14} />
            {' Test date'}
          </button>
        )}
      </div>
      <div className="plan-form" id="plan-form" hidden={form == null}>
        {form === 'hw' ? <HomeworkForm today={today} lesson={lesson} cancel={cancel} saved={saved} /> : null}
        {form === 'test' ? (
          <TestForm today={today} profile={profile} lesson={lesson} cancel={cancel} saved={saved} />
        ) : null}
      </div>
    </>
  );
}
