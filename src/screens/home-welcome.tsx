import { type RefObject, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { type Profile, STORE, type WelcomeMode } from '../core/store.ts';
import {
  finishWelcome,
  readWelcomeChoices,
  saveWelcomeDraft,
  skipWelcome,
  WELCOME_MODES,
  type WelcomeChoices,
} from '../core/welcome.ts';
import type { CpmBook, CpmLesson } from '../core/types.ts';
import { numberedLessons } from '../cpm/book-data.ts';
import { TUTORPAGE } from '../tutor/tutor-page.ts';
import { cx } from '../ui/button.tsx';
import { Button, ButtonRow, Icon, toast } from '../ui/index.ts';
import { WelcomePractice, type WelcomePracticeAction } from './welcome-practice.tsx';

const LANGUAGE_OFFER = {
  es: [
    '¿Prefieres los menús y botones en español? Las lecciones y preguntas siguen en inglés.',
    'Sí, en español',
    'No, gracias',
  ],
  hi: ['क्या आप मेनू और बटन हिन्दी में देखना चाहेंगे? पाठ और प्रश्न अंग्रेज़ी में ही रहेंगे।', 'हाँ, हिन्दी में', 'नहीं, धन्यवाद'],
} as const;

function browserOffer(profile: Profile): keyof typeof LANGUAGE_OFFER | null {
  if (profile.lang || profile.langAsked) return null;
  const language = (navigator.languages[0] || navigator.language || '').slice(0, 2).toLowerCase();
  return language === 'es' || language === 'hi' ? language : null;
}

const t = (text: string) => window.LANG?.tr(text) ?? text;

function ClassLessonChoice({
  shown,
  level,
  input,
  choose,
}: {
  shown: boolean;
  level: string | null;
  input: RefObject<HTMLInputElement | null>;
  choose(book: CpmBook, lesson: CpmLesson): void;
}) {
  const [query, setQuery] = useState('');
  const grade = level == null || level.startsWith('adult') ? null : Number(level);
  const hits = numberedLessons(query, grade);
  return (
    <div className="wl-pane" data-pane="cpm" hidden={!shown}>
      <label className="field">
        <span className="label">{t('Which lesson is your class on?')}</span>
        <input
          ref={input}
          id="wl-lesson"
          inputMode="decimal"
          autoComplete="off"
          placeholder={t('The lesson number, like 3.1.2')}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </label>
      <div className="wl-lessons" id="wl-lessons" aria-live="polite">
        {!query.trim() ? (
          <p className="small muted">
            {t(
              'Type the number from the top of your CPM homework. Procademy finds the book, and Home then shows that lesson with practice and help.',
            )}
          </p>
        ) : hits.length ? (
          <>
            <p className="small muted">
              {t(hits.length === 1 ? 'Is this your lesson?' : 'Which book is your class using?')}
            </p>
            <ul className="wl-lesson-list">
              {hits.map(({ book, lesson }) => (
                <li key={`${book.id}:${lesson.id}`}>
                  <button
                    type="button"
                    className="wl-lesson"
                    data-book={book.id}
                    data-lesson={lesson.id}
                    onClick={() => choose(book, lesson)}
                  >
                    <b>{book.title}</b>
                    <span className="small muted">{`${lesson.id} ${lesson.title || lesson.topic || ''}${book.grade === grade ? ' · your grade’s book' : ''}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="small muted">
            {`${t(/\d/.test(query) ? 'No lesson has that number yet. Lesson numbers look like 3.1.2: the chapter, the section, then the lesson.' : 'Type the lesson number, like 3.1.2.')} `}
            <a href="#/cpm">{t('Browse the CPM books')}</a>
          </p>
        )}
      </div>
    </div>
  );
}

export function HomeWelcome({ onFinished }: { onFinished(): void }) {
  const [choices, setChoices] = useState(() => readWelcomeChoices(STORE.get().profile.wlDraft));
  const [{ heading, introduction }] = useState(() => {
    const draft = STORE.get().profile.wlDraft;
    const returning = draft && (draft.level != null || draft.tried || draft.mode);
    return {
      heading: returning ? 'Welcome back' : 'Welcome to Procademy',
      introduction: !returning
        ? 'Free math practice for every age, with a tutor that explains. A couple of quick choices and you’re ready to start.'
        : draft.tried && choices.level == null
          ? 'You tried a question. Choose who is learning, and practice starts at the right level.'
          : 'Your choices are just as you left them. Pick up where you left off.',
    };
  });
  const [language, setLanguage] = useState(() => browserOffer(STORE.get().profile));
  const tutorInput = useRef<HTMLTextAreaElement>(null);
  const cpmInput = useRef<HTMLInputElement>(null);
  const offer = language && LANGUAGE_OFFER[language];

  const update = (patch: Partial<WelcomeChoices>) => {
    const next = { ...choices, ...patch };
    saveWelcomeDraft(next);
    setChoices(next);
  };
  const pickMode = (mode: WelcomeMode) => {
    if (mode === 'practice' || mode === 'parent') {
      update({ mode });
      return;
    }
    flushSync(() => update({ mode }));
    (mode === 'tutor' ? tutorInput : cpmInput).current?.focus();
  };
  const answerLanguage = (accept: boolean) => {
    if (!language) return;
    STORE.setProfile(accept ? { lang: language, langAsked: true } : { langAsked: true });
    if (accept) window.APP?.applyPrefs();
    setLanguage(null);
  };
  const finish = (next: WelcomeChoices, extra?: Pick<Profile, 'cpm' | 'parentSetup'>) => {
    const course = finishWelcome(next, extra);
    window.ACCOUNT?.avatarButton();
    window.APP?.applyPrefs();
    return course;
  };
  const start = (action: WelcomePracticeAction) => {
    if (choices.level == null) {
      if (action === 'sample') {
        saveWelcomeDraft({ ...choices, tried: true });
        const first = ENGINE.courseOrder(ACADEMY.courseById('math-5')!)[0];
        location.hash = `#/unlimited/sample/${encodeURIComponent(first!)}`;
      }
      return;
    }
    if (action === 'parent') {
      finish(choices, { parentSetup: Date.now() });
      location.hash = '#/family';
      const name = choices.name.trim();
      toast(
        `All set${name ? ` for ${name}` : ''}. Here you can see progress, leave a note on Home and assign practice.`,
      );
      return;
    }
    const course = finish(choices);
    const first = course && action === 'sample' ? ENGINE.courseOrder(course)[0] : null;
    location.hash =
      action === 'placement' && course
        ? `#/placement/${course.id}`
        : first
          ? `#/unlimited/sample/${encodeURIComponent(first)}`
          : '#/daily';
  };
  const chooseLesson = (book: CpmBook, lesson: CpmLesson) => {
    const level = choices.level ?? (book.grade == null ? null : String(book.grade));
    finish({ ...choices, level }, { cpm: { book: book.id, lesson: lesson.id } });
    toast(`Lesson ${lesson.id} is now your class lesson.`);
    onFinished();
  };
  return (
    <section className="card welcome" id="welcome" aria-labelledby="wl-h" data-raw="">
      <h2 id="wl-h" tabIndex={-1} lang={window.LANG?.tr(heading) ? LANG.get() : undefined}>
        {t(heading)}
      </h2>
      <p>
        <strong>{t('Practice with Purpose. Perfect Practice Makes Perfect.')}</strong>
      </p>
      <p className="muted wl-intro">{t(introduction)}</p>
      {offer && language ? (
        <div className="wl-lang" id="wl-lang" lang={language}>
          <p>{offer[0]}</p>
          <ButtonRow>
            <Button size="sm" variant="primary" data-wl-lang={language} onClick={() => answerLanguage(true)}>
              {offer[1]}
            </Button>
            <Button size="sm" variant="ghost" data-wl-lang="no" onClick={() => answerLanguage(false)}>
              {offer[2]}
            </Button>
          </ButtonRow>
        </div>
      ) : null}
      <div className="field">
        <span className="label" id="wl-mode-h">
          {t('What do you want to do today?')}
        </span>
        <div className="wl-modes" role="radiogroup" aria-labelledby="wl-mode-h">
          {WELCOME_MODES.map(([mode, icon, title, description]) => (
            // biome-ignore lint/a11y/useSemanticElements: the existing radio cards contain the icon and description inside the button
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={choices.mode === mode}
              className={cx('wl-mode', choices.mode === mode && 'on')}
              data-mode={mode}
              onClick={() => pickMode(mode)}
            >
              <span className="wl-mode-ic">
                <Icon name={icon} size={20} />
              </span>
              <span>
                <b>{t(title)}</b>
                <span className="small muted">{t(description)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <WelcomePractice choices={choices} update={update} start={start} t={t} />
      <div className="wl-pane" data-pane="tutor" hidden={choices.mode !== 'tutor'}>
        <label className="field">
          <span className="label">{t('What’s the question?')}</span>
          <textarea
            ref={tutorInput}
            id="wl-ask"
            rows={2}
            maxLength={600}
            placeholder={t('Type or paste it here, or leave it empty and ask in the tutor')}
          />
        </label>
        <p className="small muted">
          {t(
            'The tutor explains step by step and checks your thinking. It helps you understand the answer instead of just giving it.',
          )}
        </p>
        <ButtonRow>
          <Button
            id="wl-tutor"
            variant="primary"
            onClick={() => {
              const question = tutorInput.current?.value ?? '';
              finish(choices);
              TUTORPAGE.openNew(question);
            }}
          >
            {t('Ask the tutor')}
          </Button>
        </ButtonRow>
      </div>
      <ClassLessonChoice shown={choices.mode === 'cpm'} level={choices.level} input={cpmInput} choose={chooseLesson} />
      <div className="wl-foot">
        <p className="tiny muted">
          {t(
            'Your progress is saved on this device. To keep it safe and use it on other devices too, sign in on the Profile page.',
          )}
        </p>
        <Button
          id="wl-skip"
          variant="ghost"
          size="sm"
          onClick={() => {
            skipWelcome();
            onFinished();
          }}
        >
          {t('Look around first')}
        </Button>
      </div>
    </section>
  );
}
