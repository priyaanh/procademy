// Several learners on one computer (Profile's "Who is practicing?", with PINs), a daily reminder for the calendar,
// a move link as a QR code, and Home's list of what is new.
import { screen, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';

const S = STORE;
const CHATS = 'procademy.chats.v1';

/** the learners on Profile: one button each, then Add a learner */
const learnerList = () => within(main().querySelector<HTMLElement>('.learner-list')!);
const learnerButton = (name: string) => learnerList().getByRole('button', { name: new RegExp(name) });
/** where Profile asks for a new learner's name or a PIN */
const more = () => within(main().querySelector<HTMLElement>('#ln-more')!);

/** jsdom can't download a file: the reminder makes one from a Blob URL, so stand in for it as a browser would */
const urls = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
/* jsdom's Blob has no stream(), which a move link is squeezed through: read it as a browser's would */
const hadStream = 'stream' in Blob.prototype;
if (!hadStream)
  Blob.prototype.stream = function (this: Blob) {
    const blob = this;
    return new ReadableStream<Uint8Array>({
      async start(c) {
        c.enqueue(new Uint8Array(await blob.arrayBuffer()));
        c.close();
      },
    }) as ReturnType<Blob['stream']>;
  };

beforeAll(() => {
  for (const k of Object.keys(localStorage)) if (/^procademy\.(learners|learner\.)/.test(k)) localStorage.removeItem(k);
  localStorage.setItem(CHATS, JSON.stringify({ chats: [{ id: 'c1', title: 'Big brother chat', messages: [] }] }));
  ACCOUNT.useBackend(null);
  S.reset();
  S.setProfile({ name: 'Priyaan', avatar: { hue: 265 } });
  S.setSkill('math7.add-negatives', { level: 3, tries: 7, right: 7, sets: 1, last: Date.now() });
  URL.createObjectURL = () => 'blob:procademy-reminder';
  URL.revokeObjectURL = () => {};
  // jsdom can't follow a download link either; the app only needs the click to happen
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterAll(() => {
  URL.createObjectURL = urls.create;
  URL.revokeObjectURL = urls.revoke;
  if (!hadStream) delete (Blob.prototype as Partial<Blob>).stream;
  vi.restoreAllMocks();
  for (const k of Object.keys(localStorage))
    if (/^procademy\.(learners|learner\.|chats)/.test(k)) localStorage.removeItem(k);
});

describe('several learners on one computer', () => {
  test('learners: Profile shows who is practising, with a button to add another', async () => {
    await go('#/profile');
    expect(LEARNERS.count()).toBe(1);
    expect(learnerList().getAllByRole('button')).toHaveLength(2);
    expect(learnerList().getByRole('button', { name: 'Add a learner' })).toBeInTheDocument();
    expect(learnerButton('Priyaan')).toHaveAttribute('aria-pressed', 'true');
  });

  test('learners: a PIN must be 4 digits', async () => {
    await user.click(learnerList().getByRole('button', { name: 'Add a learner' }));
    await typeInto(more().getByLabelText('Name'), 'Asha');
    await typeInto(more().getByLabelText(/^PIN/), '12');
    await user.click(more().getByRole('button', { name: 'Add and switch' }));
    expect(more().getByRole('alert')).toHaveTextContent(/4 digits/);
    expect(LEARNERS.count()).toBe(1);
  });

  test('learners: a new learner starts fresh, with their own tutor chats', async () => {
    await typeInto(more().getByLabelText(/^PIN/), '1234');
    await user.click(more().getByRole('button', { name: 'Add and switch' }));
    await waitFor(() => expect(LEARNERS.count()).toBe(2));
    expect(S.get().profile.name).toBe('Asha');
    expect(Object.keys(S.get().skills)).toHaveLength(0);
    expect(localStorage.getItem(CHATS)).toBeNull();
    await waitFor(() => expect(learnerButton('Asha')).toHaveAttribute('aria-pressed', 'true'));
  });

  test('learners: Home offers a switch when there is more than one', async () => {
    S.setSkill('math7.circles', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
    await go('#/');
    const hello = page().getByRole('heading', { level: 1 });
    expect(within(hello).getByRole('link', { name: 'Switch learner' })).toBeInTheDocument();
  });

  test('learners: switching back brings back that learner’s own progress and chats', async () => {
    await go('#/profile');
    await user.click(learnerButton('Priyaan'));
    await waitFor(() => expect(S.get().profile.name).toBe('Priyaan'));
    expect(S.skill('math7.add-negatives').level).toBe(3);
    expect(S.get().skills['math7.circles']).toBeUndefined();
    expect(localStorage.getItem(CHATS) ?? '').toMatch(/Big brother chat/);
  });

  test('learners: a wrong PIN does not switch', async () => {
    await waitFor(() => expect(learnerButton('Priyaan')).toHaveAttribute('aria-pressed', 'true'));
    await user.click(learnerButton('Asha'));
    await typeInto(more().getByRole('textbox', { name: 'PIN' }), '9999');
    await user.click(more().getByRole('button', { name: 'Switch' }));
    await waitFor(() => expect(more().getByRole('alert')).toHaveTextContent(/isn’t right/));
    expect(S.get().profile.name).toBe('Priyaan');
  });

  test('learners: the right PIN switches', async () => {
    await typeInto(more().getByRole('textbox', { name: 'PIN' }), '1234');
    await user.click(more().getByRole('button', { name: 'Switch' }));
    await waitFor(() => expect(S.get().profile.name).toBe('Asha'));
    expect(S.skill('math7.circles').level).toBe(2);
  });

  test('learners: a learner can be removed, with everything of theirs', async () => {
    const ashaId = LEARNERS.active();
    await LEARNERS.switchTo('l1');
    expect(LEARNERS.remove(ashaId)).toBe(true);
    expect(LEARNERS.count()).toBe(1);
    expect(localStorage.getItem('procademy.learner.' + ashaId)).toBeNull();
  });
});

describe('a daily reminder', () => {
  test('reminder: a calendar file with a daily 5 pm reminder that opens today’s practice', async () => {
    await go('#/profile');
    await user.selectOptions(page().getByRole('combobox', { name: /Every day at/ }), '17');
    await user.click(page().getByRole('button', { name: 'Add to calendar' }));
    expect(ACCOUNT._lastIcs).toMatch(/RRULE:FREQ=DAILY/);
    expect(ACCOUNT._lastIcs).toMatch(/DTSTART:\d{8}T170000/);
    expect(ACCOUNT._lastIcs).toMatch(/#\/daily/);
  });
});

describe('QR codes', () => {
  let qrText: string | null = null;
  beforeAll(() => {
    // a stand-in QR maker, so the tests need no internet
    MOVE.qrLib = () => ({
      addData(t: string) {
        qrText = t;
      },
      make() {},
      createSvgTag() {
        return '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';
      },
    });
  });
  afterAll(() => {
    MOVE.qrLib = null;
  });

  test('QR: a move link can be shown as a QR code for a phone', async () => {
    MOVE._last = null;
    await user.click(page().getByRole('button', { name: 'Create a transfer link' }));
    const out = within(main().querySelector<HTMLElement>('#mv-out')!);
    await user.click(await out.findByRole('button', { name: 'Show QR code' }));
    await waitFor(() => expect(main().querySelector('#mv-out .qr svg')).toBeInTheDocument());
    expect(MOVE._last).toBeTruthy();
    expect(qrText).toBe(MOVE._last);
  });

  test('QR: a link too long for a QR code says to email it instead', () => {
    expect(MOVE.qrButton(document.createElement('div'), 'x'.repeat(3000))).toBeDisabled();
  });
});

describe('what’s new', () => {
  const news = () => screen.queryByRole('region', { name: 'New in Procademy' });

  test('what’s new: Home lists the new things, with links', async () => {
    S.setProfile({ seenNews: null, welcomed: true } as Parameters<typeof S.setProfile>[0]);
    await go('#/');
    expect(news()).toBeInTheDocument();
    const links = within(news()!).getAllByRole('link', { name: (n) => !/View all updates/.test(n) });
    expect(links.length).toBeGreaterThanOrEqual(8);
  });

  test('what’s new: Got it puts it away for good', async () => {
    await user.click(within(news()!).getByRole('button', { name: 'Dismiss' }));
    await go('#/');
    expect(news()).not.toBeInTheDocument();
    expect(text(main())).not.toMatch(/New in Procademy/);
  });
});
