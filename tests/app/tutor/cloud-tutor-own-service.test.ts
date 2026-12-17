// Procademy's own tutor service (relay/, on Cloudflare Workers), with a stand-in network: it is asked first, with no
// key; when it is busy for a minute, or its day's allowance is used up, LLM7 answers straight away, and a used-up day
// is remembered on this device; the settings list it first with its own privacy page, and it can be switched off.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, page, text, tick, user } from '../helpers/index.ts';
import {
  askAndWait,
  type Call,
  free,
  localOff,
  net,
  panel,
  restoreNetwork,
  until,
  useStandIn,
} from '../helpers/stand-ins/tutor.ts';

const S = STORE,
  TU = TUTOR,
  UI = TUTORUI;
const WAITS = 'procademy.aiwait.v1';
/** the panel's settings are in a folded Advanced section, so its controls are found hidden or not */
const checkbox = (name: RegExp) => within(panel()).getByRole('checkbox', { name, hidden: true }) as HTMLInputElement;
const savedWait = (id: string): number => Number((JSON.parse(localStorage.getItem(WAITS) || '{}') || {})[id] || 0);

beforeAll(async () => {
  localStorage.removeItem(WAITS);
  S.reset();
  S.setProfile({ welcomed: true, tutor: undefined });
  useStandIn();
  await TU.unload();
  localOff();
});
afterAll(async () => {
  localStorage.removeItem(WAITS);
  restoreNetwork();
  await TU.unload();
  S.setProfile({ tutor: undefined });
});

describe('asked first', () => {
  test('own service: the tutor asks Procademy’s own service first, with no key, and the answer comes back', async () => {
    await go('#/skill/math7.circles');
    await user.click(page().getByRole('button', { name: 'Ask the tutor to explain', hidden: true }));
    await until(() => UI.history().length === 2 && !TU.busy() && UI.history()[1]!.content, 1200);
    const first = net.calls[0]!;
    expect(first.svc).toBe('procademy');
    expect(first.url).toMatch(/^https:\/\/procademy-tutor\.[a-z0-9-]+\.workers\.dev\/v1\/chat\/completions$/);
    expect(first.auth).toBe('');
    expect(first.body.stream).toBe(true);
    expect(first.body.messages[0]!.role).toBe('system');
    expect(first.body).not.toHaveProperty('reasoning_effort');
    expect(net.calls).toHaveLength(1);
    expect(TU.lastProvider).toBe('procademy');
    expect(UI.history()[1]!.content).toContain('Step 1');
  });

  test('own service: the panel names it with the free services', () => {
    expect(text(panel().querySelector('#tutor-note'))).toMatch(/Procademy, LLM7 and Pollinations/);
  });
});

describe('when it can’t answer', () => {
  let calls: Call[] = [];

  test('own service: busy for a minute (too many questions from one network), LLM7 answers straight away', async () => {
    free();
    net.plan.procademy.push({ status: 429, retry: 60 });
    calls = await askAndWait('Show me another example');
    expect(calls.map((c) => c.svc)).toEqual(['procademy', 'llm7']);
    expect(calls[1]!.t - calls[0]!.t).toBeLessThan(500);
    expect(TU.lastProvider).toBe('llm7');
    expect(savedWait('procademy')).toBe(0); // a minute's wait isn't kept for later visits
  });

  test('own service: its day’s allowance used up, LLM7 answers, and the wait is remembered on this device', async () => {
    free();
    net.plan.procademy.push({ status: 429, retry: 7200, code: 'quota_exceeded' });
    calls = await askAndWait('And another');
    expect(calls.map((c) => c.svc)).toEqual(['procademy', 'llm7']);
    const kept = savedWait('procademy');
    expect(kept).toBeGreaterThan(Date.now() + 7000e3);
    expect(kept).toBeLessThanOrEqual(Date.now() + 7200e3);
  });

  test('own service: until the allowance comes back, questions go straight to LLM7', async () => {
    calls = await askAndWait('One more');
    expect(calls.map((c) => c.svc)).toEqual(['llm7']);
  });
});

describe('in settings', () => {
  beforeAll(async () => {
    UI.showSettings();
    await tick();
  });

  test('own service: listed first, with how it answers and Procademy’s own privacy page', () => {
    const boxes = within(panel()).getAllByRole('checkbox', { hidden: true }) as HTMLInputElement[];
    const services = boxes.filter((b) => b.classList.contains('tutor-provider')).map((b) => b.value);
    expect(services).toEqual(['procademy', 'llm7', 'pollinations']);
    const row = checkbox(/^Procademy/).closest('label')!;
    expect(row).toHaveTextContent(/answers at once, up to a daily limit/);
    expect(within(row).getByRole('link', { name: 'privacy', hidden: true })).toHaveAttribute('href', 'privacy.html');
    expect(checkbox(/^Procademy/)).toBeChecked();
  });

  test('own service: the note about LLM7 and children names the services left without it', () => {
    expect(text(panel())).toMatch(/Uncheck it to use only Procademy and Pollinations\./);
  });

  test('own service: unticking it leaves LLM7 and Pollinations, and the choice is kept', async () => {
    await user.click(checkbox(/^Procademy/));
    expect(TU.cloud.use).toEqual(['llm7', 'pollinations']);
    expect(S.get().profile.tutor!.cloudOff).toEqual(['procademy']);
    await user.click(checkbox(/^Procademy/)); // and ticked again
    expect(TU.cloud.use).toEqual(['procademy', 'llm7', 'pollinations']);
  });
});
