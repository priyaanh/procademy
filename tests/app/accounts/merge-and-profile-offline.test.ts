// Merging two copies of progress keeps the most of both; without accounts switched on, the profile still works on
// this device (name, grade, avatar color), the tutor explains at that grade, and its replies are warm, clear and
// right for school-age children.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { page, text, typeInto, user } from '../helpers/index.ts';
import { account, openProfile } from '../helpers/stand-ins/firebase.ts';

const S = STORE;

describe('merging two copies of progress keeps the most of both', () => {
  const ma = {
    saved: 1,
    profile: { name: 'Old' },
    skills: { a: { level: 3, tries: 7, right: 7, sets: 1, last: 5 } },
    days: { '2026-10-01': { q: 5, right: 4, pts: 50 } },
    log: [{ t: 1, kind: 'practice' }],
    badges: { first: 100 },
    points: 300,
  };
  const mb = {
    saved: 2,
    profile: { name: 'New' },
    skills: {
      a: { level: 2, tries: 9, right: 6, sets: 2, last: 9 },
      b: { level: 1, tries: 2, right: 1, sets: 1, last: 8 },
    },
    days: { '2026-10-01': { q: 3, right: 3, pts: 30 }, '2026-10-02': { q: 7, right: 6, pts: 70 } },
    log: [
      { t: 2, kind: 'review' },
      { t: 1, kind: 'practice' },
    ],
    badges: { first: 50, perfect: 60 },
    points: 250,
  };
  type Copy = Parameters<typeof ACCOUNT.merge>[0];

  test('accounts: an empty copy (a new computer) never overwrites the account’s profile', () => {
    const mBlank = ACCOUNT.merge({ saved: Date.now() } as Copy, mb as unknown as Copy);
    expect(mBlank.profile.name).toBe('New');
    expect(mBlank.skills.b).toBeTruthy();
  });

  test('accounts: merging keeps the higher level, both histories, the earliest badges; settings from the newer copy', () => {
    const mm = ACCOUNT.merge(ma as unknown as Copy, mb as unknown as Copy);
    expect(mm.skills.a!.level).toBe(3);
    expect(mm.skills.a!.tries).toBe(9);
    expect(mm.skills.b).toBeTruthy();
    expect(mm.days['2026-10-01']!.q).toBe(5);
    expect(mm.days['2026-10-02']!.q).toBe(7);
    expect(mm.log).toHaveLength(2);
    expect(mm.badges.first).toBe(50);
    expect(mm.badges.perfect).toBe(60);
    expect(mm.points).toBe(300);
    expect(mm.profile.name).toBe('New');
  });
});

describe('without accounts switched on, the profile still works on this device', () => {
  beforeAll(() => {
    ACCOUNT.useBackend(null);
    S.reset();
  });

  test('profile: with accounts off it explains, and the profile still works on this device', async () => {
    const m = await openProfile();
    expect(text(account())).toMatch(/aren’t switched on/);
    expect(
      within(page().getByRole('radiogroup', { name: 'Color' })).getAllByRole('radio').length,
    ).toBeGreaterThanOrEqual(8);
    expect(m.querySelectorAll('.av-hue').length).toBeGreaterThanOrEqual(8);
    expect(m.querySelector('.av-opt')).not.toBeInTheDocument();
  });

  test('profile: name, grade and avatar color are saved, and the initial shows in the header', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Name' }), 'Priyaan');
    await user.click(within(page().getByRole('radiogroup', { name: 'Color' })).getByRole('radio', { name: 'Green' }));
    await user.selectOptions(page().getByRole('combobox', { name: 'Grade' }), '7');
    expect(S.get().profile.name).toBe('Priyaan');
    expect(S.get().profile.avatar!.hue).toBe(140);
    expect(S.get().profile.grade).toBe(7);
    expect(document.getElementById('avatar-btn')!.textContent!.trim()).toBe('P');
  });

  test('profile: the tutor explains at the grade set here', () => {
    // a chat as the old suite made it: only what the context reads
    const chat = { about: 'general', level: 'auto', style: 'steps', messages: [] } as unknown as Parameters<
      typeof TUTORPAGE.contextFor
    >[0];
    expect(TUTORPAGE.contextFor(chat).level).toMatch(/^7th grade\b/);
  });
});

describe('the tutor’s replies', () => {
  test('tutor: replies are warm and clear, with emojis removed (numbered ones become 1.) and notation kept', () => {
    // the emoji the tutor might write are built from code points (the files themselves stay free of them)
    const one = String.fromCodePoint(0x31, 0xfe0f, 0x20e3),
      party = String.fromCodePoint(0x1f389);
    expect(TUTOR.clean(`### ${one} Choose a thesis ${party} ✓ checked → next`)).toBe(
      '### 1. Choose a thesis ✓ checked → next',
    );
    expect(TUTOR.SYSTEM).toMatch(/warm, clear and encouraging tone/);
    expect(TUTOR.SYSTEM).toMatch(/use emojis/);
  });

  test('tutor: it helps with every subject, kept right for school-age children', () => {
    expect(TUTOR.SYSTEM).toMatch(/every school subject/);
    expect(TUTOR.SYSTEM).toMatch(/science/);
    expect(TUTOR.SYSTEM).not.toMatch(/back to math/);
    expect(TUTOR.SYSTEM).toMatch(/right for school-age children/);
  });
});
