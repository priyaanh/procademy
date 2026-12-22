// The first visit: one welcome screen asks what to do today, offers one question to try (and the first badge), keeps
// unfinished choices (a grade by age, the course's skill map, a daily goal, a name and a color), and leads to the
// class lesson, the tutor or a parent's setup; a browser in another language is offered the menus in it, once.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { main, page, text, typeInto, user } from '../helpers/index.ts';
import { answerCurrent, fresh, next } from '../helpers/player.ts';
import { free } from '../helpers/stand-ins/tutor.ts';

const A = ACADEMY,
  S = STORE;

/** the browser's languages, as navigator.languages gives them (put back afterwards) */
const previousLanguages = Object.getOwnPropertyDescriptor(navigator, 'languages');
const language = (code: string) => Object.defineProperty(navigator, 'languages', { value: [code], configurable: true });
afterAll(() => {
  if (previousLanguages) Object.defineProperty(navigator, 'languages', previousLanguages);
  else Reflect.deleteProperty(navigator, 'languages');
});

/** the welcome card (its heading changes once a question has been tried) */
const welcome = (name: string | RegExp = 'Welcome to Procademy') => within(page().getByRole('region', { name }));
const openSetup = () => user.click(page().getByRole('button', { name: 'Set up Procademy' }));
const mode = (name: RegExp) =>
  within(page().getByRole('radiogroup', { name: 'What do you want to do today?' })).getByRole('radio', { name });
const grade = (name: string) =>
  within(page().getByRole('radiogroup', { name: /Who is learning\?|setting it up for/ })).getByRole('radio', {
    name,
  });

describe('the welcome: one screen, four choices, practice first', () => {
  beforeAll(async () => {
    S.reset();
    language('en');
    await fresh('#/');
    await openSetup();
  });

  test('welcome: one screen asks what to do today (practice, homework help, the class lesson, a parent), practice first', () => {
    const modes = within(page().getByRole('radiogroup', { name: 'What do you want to do today?' })).getAllByRole(
      'radio',
    );
    expect(modes).toHaveLength(4);
    expect(mode(/^Practice at my level/)).toBeChecked();
    expect(main().querySelector('.tiles')).not.toBeInTheDocument();
    expect(main().querySelector('.empty-saved')).not.toBeInTheDocument();
    expect(page().queryByRole('button', { name: /Arrange Home/ })).not.toBeInTheDocument();
  });

  test('welcome: one question can be tried at once, and it says where progress is saved', () => {
    expect(welcome().getByRole('button', { name: 'Try one question' })).toBeEnabled();
    expect(welcome().getByRole('button', { name: 'Start practicing now' })).toBeDisabled();
    expect(main().querySelector('.wl-foot')).toHaveTextContent(/saved on this device/);
  });

  test('welcome: a question to try before choosing a grade', async () => {
    await user.click(welcome().getByRole('button', { name: 'Try one question' }));
    await waitFor(() => expect(location.hash).toMatch(/^#\/unlimited\/sample\//));
    expect(S.get().profile.wlDraft?.tried).toBeTruthy();
    expect(S.get().profile.welcomed).toBeFalsy();
  });

  test('first badge: the very first answer earns it, said with a small card', async () => {
    for (const x of document.querySelectorAll('.first-badge')) x.remove();
    await waitFor(() => expect(main().querySelector('#check')).toBeInTheDocument());
    await answerCurrent(true);
    await next();
    await waitFor(() => expect(S.get().badges.first).toBeTruthy(), { timeout: 5000 });
    const badge = (await screen.findByText(/Your first badge/, {}, { timeout: 5000 })).closest('.first-badge');
    expect(badge).toHaveAttribute('role', 'status');
    expect(text(badge)).toMatch(/first badge/i);
    for (const x of document.querySelectorAll('.first-badge')) x.remove();
  });
});

describe('an unfinished welcome comes back, with the choices made', () => {
  beforeAll(async () => {
    await fresh('#/');
    await openSetup();
  });

  test('welcome: an unfinished welcome comes back, after the question tried', () => {
    expect(page().getByRole('region', { name: /Welcome back/ })).toBeInTheDocument();
    expect(main().querySelector('.wl-intro')).toHaveTextContent(/tried a question/);
  });

  test('welcome: a grade by age (12 is 7th grade)', async () => {
    await user.selectOptions(welcome(/Welcome back/).getByRole('combobox', { name: 'Or choose by age' }), '12');
    expect(grade('7th grade')).toBeChecked();
    expect(main().querySelector('#wl-age-note')).toHaveTextContent(/12-year-olds are in 7th grade/);
    expect(welcome(/Welcome back/).getByRole('button', { name: 'Start practicing now' })).toBeEnabled();
  });

  test('welcome: a look at the course’s skill map before starting', () => {
    const math7 = A.courseById('math-7')!;
    const units7 = math7.units.filter((u) => u.skills.some((id) => A.skills[id])).length;
    expect(main().querySelector('#wl-plan .wl-map')).toBeInTheDocument();
    expect(main().querySelectorAll('#wl-plan .wl-units li')).toHaveLength(units7);
    expect(main().querySelectorAll('#wl-plan .wl-cells i')).toHaveLength(A.courseSkills(math7).length);
  });

  test('welcome: the daily goal on a slider that shows the minutes', () => {
    const goal = page().getByRole('slider', { name: 'A daily goal' });
    fireEvent.input(goal, { target: { value: '3' } }); // a range is dragged, not typed
    expect(main().querySelector('#wl-goal-out')).toHaveTextContent(/50 questions a day, about 25 minutes/);
    expect(page().getByRole('button', { name: /^Intense: 50 questions/ })).toHaveClass('on');
    expect(goal).toHaveAttribute('aria-valuetext', expect.stringMatching(/25 minutes/));
  });

  test('welcome: a name and an avatar color, shown as they’re chosen', async () => {
    await typeInto(page().getByRole('textbox', { name: /Your name/ }), 'Ana');
    await user.click(page().getByRole('radio', { name: 'Color 7' }));
    const av = main().querySelector<HTMLElement>('#wl-av')!;
    expect(text(av)).toMatch(/A/);
    expect(av.querySelector<HTMLElement>('.avatar')!.style.getPropertyValue('--av').trim()).toBe('140');
  });

  test('welcome: the choices come back just as they were left', async () => {
    await fresh('#/');
    await openSetup();
    expect(grade('7th grade')).toHaveClass('on');
    expect(page().getByRole('textbox', { name: /Your name/ })).toHaveValue('Ana');
    expect(page().getByRole('radio', { name: 'Color 7' })).toHaveClass('on');
    expect(page().getByRole('slider', { name: 'A daily goal' })).toHaveValue('3');
    expect(main().querySelector('#wl-plan')).toBeVisible();
  });

  test('welcome: the choices are kept, and the unfinished welcome is put away', async () => {
    await user.click(page().getByRole('button', { name: 'Start practicing now' }));
    await waitFor(() => expect(location.hash).toBe('#/daily'));
    const pa = S.get().profile;
    expect(pa.name).toBe('Ana');
    expect(pa.avatar?.hue).toBe(140);
    expect(pa.goal).toBe(50);
    expect(pa.grade).toBe(7);
    expect(pa.welcomed).toBeTruthy();
    expect(pa.wlDraft).toBeFalsy();
  });
});

describe('the class lesson from its number', () => {
  beforeAll(async () => {
    S.reset();
    await fresh('#/');
    await openSetup();
  });

  test('welcome: Find my class lesson shows its own box', async () => {
    await user.click(mode(/^Find my class lesson/));
    expect(main().querySelector('[data-pane="cpm"]')).toBeVisible();
    expect(main().querySelector('[data-pane="practice parent"]')).not.toBeVisible();
  });

  test('welcome: a typed lesson number finds that lesson in every CPM book', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Which lesson is your class on?' }), 'Lesson 3-1-2');
    expect(main().querySelectorAll('.wl-lesson')).toHaveLength(A.cpm.filter((b) => A.cpmLesson(b.id, '3.1.2')).length);
    expect(page().getByRole('button', { name: /Core Connections, Course 2.*3\.1\.2/ })).toHaveAttribute(
      'data-book',
      'cc2',
    );
  });

  test('welcome: choosing the book saves the class lesson, and Home shows it', async () => {
    await user.click(page().getByRole('button', { name: /Core Connections, Course 2.*3\.1\.2/ }));
    await waitFor(() => expect(main()).toHaveTextContent(/In class now/));
    const p = S.get().profile;
    expect(p.cpm?.book).toBe('cc2');
    expect(p.cpm?.lesson).toBe('3.1.2');
    expect(p.enrolled).toContain('cpm:cc2');
    expect(p.grade).toBe(7);
  });
});

describe('homework help: straight to the tutor', () => {
  test('welcome: homework help sends the question in the floating tutor', async () => {
    S.reset();
    await fresh('#/');
    await openSetup();
    free();
    const fetch = vi
      .spyOn(TUTOR, 'fetch')
      .mockImplementation(async () =>
        Response.json({ choices: [{ message: { content: 'Start at negative three.' } }] }),
      );
    try {
      await user.click(mode(/^Get homework help/));
      await typeInto(welcome().getByRole('textbox', { name: 'What’s the question?' }), 'How do I add -3 + 5?');
      await user.click(welcome().getByRole('button', { name: 'Ask the tutor' }));
      await waitFor(() =>
        expect(document.querySelector('#tutor .tmsg.assistant')).toHaveTextContent('Start at negative three.'),
      );
      expect(location.hash).toBe('#/');
      expect(document.querySelector('#tutor .tmsg.user')).toHaveTextContent('How do I add -3 + 5?');
      expect(S.get().profile.welcomed).toBeTruthy();
    } finally {
      TUTORUI.close();
      fetch.mockRestore();
    }
  });
});

describe('a parent setting it up', () => {
  beforeAll(async () => {
    S.reset();
    await fresh('#/');
    await openSetup();
  });

  test('welcome: a parent’s path asks who it’s for', async () => {
    await user.click(mode(/^Set it up for my child/));
    expect(main().querySelector('#wl-who')).toHaveTextContent(/setting it up for/);
    expect(main().querySelector('.wl-go-practice')).not.toBeVisible();
    expect(main().querySelector('.wl-go-parent')).toBeVisible();
    expect(page().getByRole('button', { name: 'Set it up' })).toBeDisabled();
  });

  test('welcome: the child’s grade, goal and name are saved, then Family and class opens', async () => {
    await user.click(grade('4th grade'));
    await typeInto(page().getByRole('textbox', { name: /name/i }), 'Sam');
    await user.click(page().getByRole('button', { name: 'Set it up' }));
    await waitFor(() => expect(location.hash).toBe('#/family'));
    const p = S.get().profile;
    expect(p.name).toBe('Sam');
    expect(p.grade).toBe(4);
    expect(p.enrolled).toContain('math-4');
    expect(p.parentSetup).toBeTruthy();
    expect(p.welcomed).toBeTruthy();
  });
});

describe('the menus in the browser’s language, asked once', () => {
  const offer = () => main().querySelector<HTMLElement>('#wl-lang');

  test('welcome: a Spanish browser is offered the menus in Spanish', async () => {
    S.reset();
    language('es-MX');
    await fresh('#/');
    await openSetup();
    expect(offer()).toHaveAttribute('lang', 'es');
    expect(offer()).toHaveTextContent(/español/);
  });

  test('welcome: No, thanks keeps English', async () => {
    await user.click(offer()!.querySelector<HTMLElement>('[data-wl-lang="no"]')!);
    expect(offer()).not.toBeInTheDocument();
    expect(S.get().profile.langAsked).toBeTruthy();
    expect(S.get().profile.lang).toBeFalsy();
  });

  test('welcome: and it isn’t asked again', async () => {
    await fresh('#/');
    await openSetup();
    expect(offer()).not.toBeInTheDocument();
  });

  test('welcome: a Hindi browser is offered Hindi', async () => {
    S.reset();
    language('hi-IN');
    await fresh('#/');
    await openSetup();
    expect(offer()).toHaveAttribute('lang', 'hi');
    expect(offer()!.querySelector('[data-wl-lang="hi"]')).toBeInTheDocument();
  });
});
