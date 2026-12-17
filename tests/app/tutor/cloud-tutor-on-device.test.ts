// The tutor's settings: the cloud tutor or a model on this device (with its download size, remembered), what LLM7's
// policy says about children, a free LLM7 key (kept for this tab unless remembered, sent to LLM7 only, never in a
// backup), which services to use; and starting the tutor again after it was switched off.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, text, tick, typeInto, user } from '../helpers/index.ts';
import {
  askAndWait,
  type Call,
  type DeviceAsk,
  deviceModel,
  free,
  freeServicesOnly,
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
const LIGHT = 'Qwen3-0.6B-q4f16_1-MLC';
const SECRET = 'procademy.secret.v1';
const devCalls: DeviceAsk[] = [];

/** the panel's settings are in a folded Advanced section, so its controls are found as the old suite pressed them */
const inPanel = () => within(panel());
const radio = (name: RegExp) => inPanel().getByRole('radio', { name, hidden: true }) as HTMLInputElement;
const checkbox = (name: RegExp) => inPanel().getByRole('checkbox', { name, hidden: true }) as HTMLInputElement;
const useThis = () => inPanel().getByRole('button', { name: 'Use this', hidden: true });
/** the LLM7 key kept in a storage, if any */
const keyIn = (st: Storage): string | undefined => {
  try {
    return ((JSON.parse(st.getItem(SECRET) || '{}') || {}) as Record<string, string>).llm7;
  } catch {
    return undefined;
  }
};
const forgetKeys = () => {
  localStorage.removeItem(SECRET);
  sessionStorage.removeItem(SECRET);
};

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true, tutor: undefined });
  useStandIn();
  freeServicesOnly();
  await TU.unload();
  localOff();
  TU.engineFactory = deviceModel('On-device answer.', devCalls, 5);
  forgetKeys();
  await go('#/skill/math7.circles');
});
afterAll(async () => {
  forgetKeys();
  restoreNetwork();
  TU.engineFactory = null;
  await TU.unload();
  localOff();
  S.setProfile({ tutor: undefined });
});

describe('choosing how the tutor runs', () => {
  test('tutor: settings offer the cloud tutor (chosen) and on-device models with sizes', async () => {
    UI.showSettings();
    await tick();
    expect(inPanel().getAllByRole('radio', { hidden: true }).length).toBeGreaterThanOrEqual(4);
    expect(text(panel())).toMatch(/about 350 MB/);
    expect(radio(/^Free cloud tutor/)).toBeChecked();
  });

  test('tutor: settings say what LLM7’s policy says about children', async () => {
    await user.click(inPanel().getByText('Advanced'));
    expect(inPanel().getByText(/under 13/)).toBeVisible();
  });
});

describe('a free LLM7 key', () => {
  test('tutor: a pasted key is used, and never put in a backup', async () => {
    forgetKeys();
    await typeInto(inPanel().getByLabelText(/Free LLM7 key/), 'test-key-123');
    await user.click(inPanel().getByRole('button', { name: 'Save' }));
    expect(TU.cloud.tokens.llm7).toBe('test-key-123');
    expect(S.exportJSON()).not.toContain('test-key-123');
  });

  test('tutor: a key is kept for this tab only unless Remember is ticked', () => {
    expect(keyIn(sessionStorage)).toBe('test-key-123');
    expect(keyIn(localStorage)).toBeUndefined();
    expect(checkbox(/Remember this key on this device/)).not.toBeChecked();
  });

  test('tutor: Remember keeps the key on the device, and unticking it moves the key back to this tab only', async () => {
    await user.click(checkbox(/Remember this key on this device/));
    const keptOnDevice = { local: keyIn(localStorage), session: keyIn(sessionStorage) };
    await user.click(checkbox(/Remember this key on this device/));
    expect(keptOnDevice).toEqual({ local: 'test-key-123', session: undefined });
    expect(keyIn(sessionStorage)).toBe('test-key-123');
    expect(keyIn(localStorage)).toBeUndefined();
    expect(TU.cloud.tokens.llm7).toBe('test-key-123');
  });

  test('tutor: unticking LLM7 leaves only Pollinations', async () => {
    await user.click(checkbox(/^LLM7/));
    expect(TU.cloud.use.join()).toBe('pollinations');
    await user.click(checkbox(/^LLM7/)); // and ticked again
  });

  describe('sending it', () => {
    let calls: Call[] = [];
    beforeAll(async () => {
      await user.click(radio(/^Free cloud tutor/));
      await user.click(useThis());
      await tick(30);
    });

    test('tutor: the key is sent to LLM7 only', async () => {
      free();
      calls = await askAndWait('With a key');
      expect(calls).toHaveLength(1);
      expect(calls[0]!.svc).toBe('llm7');
      expect(calls[0]!.auth).toBe('Bearer test-key-123');
    });

    test('tutor: the key is never sent to Pollinations', async () => {
      free();
      net.plan.llm7.push({ status: 429, retry: 30 });
      calls = await askAndWait('Key not for Pollinations');
      expect(calls).toHaveLength(2);
      expect(calls[1]!.svc).toBe('pollinations');
      expect(calls[1]!.auth).toBe('');
    });
  });
});

describe('a model on this device', () => {
  beforeAll(forgetKeys);

  test('tutor: choosing a device model loads it and remembers the choice', async () => {
    UI.showSettings();
    await tick();
    await user.click(radio(/^On this device: Light/));
    await user.click(useThis());
    await until(() => TU.state === 'ready' && !TU.isCloud(), 1000);
    expect(TU.state).toBe('ready');
    expect(TU.isCloud()).toBe(false);
    expect(S.get().profile.tutor!.engine).toBe(LIGHT);
  });

  // switching the tutor off and on again really starts it again (a stale start-up once froze the page here)
  const startCloud = () => Promise.race([TU.start('cloud').then(() => TU.state), tick(1500).then(() => 'timed out')]);

  test('tutor: after being switched off, it starts again', async () => {
    await TU.unload();
    const restarted = await startCloud();
    expect(restarted).toBe('ready');
    expect(TU.isCloud()).toBe(true);
  });

  test('tutor: and again, every time', async () => {
    await TU.unload();
    expect(await startCloud()).toBe('ready');
  });

  test('tutor: the device model answers, with thinking off', async () => {
    await TU.start(LIGHT);
    await askAndWait('Explain', 50);
    await tick(20);
    expect(devCalls).toHaveLength(1);
    expect(devCalls[0]!.extra_body.enable_thinking).toBe(false);
    expect(UI.history().some((x) => x.content === 'On-device answer.')).toBe(true);
  });
});

test('tutor: leaving the exercise clears the question context', async () => {
  await user.click(inPanel().getByRole('button', { name: 'Close the tutor' }));
  await go('#/practice/math7.percent-of');
  expect(UI.getContext()?.question).toBeTruthy(); // on the exercise, the tutor knows the question
  await go('#/settings');
  const c = UI.getContext();
  expect(c === null || !c.question).toBe(true);
});
