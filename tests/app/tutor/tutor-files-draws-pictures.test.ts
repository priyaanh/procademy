// The tutor draws, makes pictures and reads files: a graph asked for is drawn at once and the AI is told what it
// shows, the AI's own marks join that graph, a graph described in words is drawn; pictures come from the picture AI
// (waiting when it is full, refusing what is not right for school); files are judged by their bytes, nothing in them
// runs, and a CSV table becomes a chart. (Photos need a real canvas: tests/e2e/scenarios/tutor/tutor-photos.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, text, tick, typeInto, user } from '../helpers.ts';
import { free, settled, standIn } from './answers-stand-in.ts';

const UI = TUTORUI,
  F = FILES;
const net = standIn(['A line ', 'that rises.']);
const panel = () => document.getElementById('tutor')!;
const inPanel = () => within(panel());
const lastBot = () => panel().querySelector<HTMLElement>('.tmsg.assistant:last-child')!;
const sentSystem = () => net.asked[net.asked.length - 1]!.body.messages[0]!.content;

/** send a question from the panel (without waiting for the answer) */
async function submit(q: string) {
  await typeInto(inPanel().getByRole('textbox', { name: 'Your question' }), q);
  await user.click(inPanel().getByRole('button', { name: 'Send' }));
}
/** send a question and wait for the answer */
async function ask(q: string) {
  await submit(q);
  await tick(30);
  await settled(200);
}

beforeAll(async () => {
  STORE.reset();
  STORE.setProfile({ welcomed: true, tutor: undefined, cpm: null });
  free();
  await go('#/courses');
  UI.open();
  UI.reset();
  await tick(20);
});
afterAll(() => {
  net.restore();
  UI.close();
  UI.reset();
});

describe('the tutor draws', () => {
  test('tutor: "graph y = 2x + 1" is drawn at once, before the AI answers', async () => {
    await submit('graph y = 2x + 1');
    expect(lastBot()).toBeInTheDocument();
    expect(lastBot().querySelector('.viz-graph svg')).toBeInTheDocument();
    await settled(200);
  });

  test('tutor: the AI is told what was drawn, with its key points, and how to draw', () => {
    const sys = sentSystem();
    expect(sys).toMatch(/already drawn/);
    expect(sys).toMatch(/y-intercept \(0, 1\)/);
    expect(sys).toMatch(/```graph/);
  });

  test('tutor: the answer explains under the graph', () => {
    expect(lastBot().querySelectorAll('.viz-graph')).toHaveLength(1);
    expect(text(lastBot())).toMatch(/rises/);
  });

  test('tutor: when the AI draws too, its marks join the one graph', async () => {
    net.words = ['Here it is:\n```graph\n', 'y = 2x + 1\n', 'point (0, 1) "start"\n```\n', 'It starts at 1.'];
    await ask('graph y = 2x + 1 again');
    expect(lastBot().querySelectorAll('.viz-graph')).toHaveLength(1);
    expect(lastBot().querySelector('svg')!.textContent).toMatch(/start/);
    expect(text(lastBot())).not.toMatch(/```/);
  });

  test('tutor: an answer that only describes a graph in words gets drawn', async () => {
    net.words = ['The line is ', 'y = 3x - 2.'];
    await ask('draw the graph of the line with slope 3 and y-intercept -2');
    expect(lastBot().querySelector('.viz-graph')).toBeInTheDocument();
    expect(text(lastBot().querySelector('.viz-legend'))).toMatch(/3x/);
  });
});

describe('pictures: the picture AI, with a stand-in network that is busy at first', () => {
  const picCalls: string[] = [];
  const realFetch = PICTURES.fetch;
  // a picture's bytes: the picture AI's answer only has to be a JPEG of a real size
  const jpeg = new Uint8Array(4000).fill(7);
  jpeg.set([0xff, 0xd8, 0xff, 0xe0]);

  beforeAll(() => {
    // jsdom (under Vitest) can't make an object URL for the picture's bytes; a browser can
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:stand-in');
    PICTURES._reset();
    PICTURES.fetch = async (url) => {
      picCalls.push(String(url));
      return picCalls.length === 1
        ? new Response('full', { status: 503, headers: { 'Retry-After': '1', 'Content-Type': 'image/jpeg' } })
        : new Response(jpeg, { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
    };
  });
  afterAll(() => {
    PICTURES.fetch = realFetch;
    PICTURES._reset();
    vi.restoreAllMocks();
  });

  test('pictures: asking for a picture goes to the picture AI, not the tutor', async () => {
    const n = net.asked.length;
    await submit('draw me a picture of a castle on a hill');
    await tick(30);
    expect(net.asked).toHaveLength(n);
    expect(lastBot().querySelector('figure.pic')).toBeInTheDocument();
  });

  test('pictures: when the service is full it waits and tries again by itself; safe mode is always on', async () => {
    await expect.poll(() => lastBot().querySelector('figure.pic img'), { timeout: 8000, interval: 25 }).not.toBeNull();
    expect(picCalls).toHaveLength(2);
    expect(picCalls[0]).toMatch(/safe=true/);
    expect(picCalls[0]).toMatch(/castle%20on%20a%20hill/);
  });

  test('pictures: requests not right for school are refused before anything is sent', async () => {
    const n = picCalls.length;
    await submit('draw a picture of a gun');
    await tick(40);
    expect(picCalls).toHaveLength(n);
    expect(text(lastBot())).toMatch(/can’t create that picture/);
  });

  test('pictures: math drawings stay with Procademy’s exact drawings', () => {
    expect(PICTURES.wants('graph y = x')).toBeNull();
    expect(PICTURES.wants('draw a triangle with sides 3, 4 and 5')).toBeNull();
    expect(PICTURES.wants('draw me a dog')?.prompt).toBe('a dog');
  });
});

describe('files: only pictures, PDFs and text, judged by their bytes; nothing in them can run', () => {
  const bytes = (s: string) => new TextEncoder().encode(s);

  test('files: pictures, PDFs and text are recognised by their bytes', () => {
    expect(F.sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), 'a.png')).toBe('png');
    expect(F.sniff(bytes('%PDF-1.7'), 'x.pdf')).toBe('pdf');
    expect(F.sniff(bytes('a,b\n1,2'), 'd.csv')).toBe('text');
  });

  test('files: web pages, SVGs and programs are refused, whatever they are called', () => {
    expect(F.sniff(bytes('<svg onload="alert(1)">'), 'pic.png')).toBeNull();
    expect(F.sniff(bytes('<!doctype html><script>alert(1)</script>'), 'notes.txt')).toBeNull();
    expect(F.sniff(new Uint8Array([0x4d, 0x5a, 0x90, 0]), 'game.txt')).toBeNull();
    expect(F.sniff(bytes('MZ'), 'run.exe')).toBeNull();
  });

  test('files: an SVG dressed up as a picture is not opened', async () => {
    const evil = await F.read(
      new File(['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'], 'cute.png', { type: 'image/png' }),
    );
    expect(evil.error).toBeTruthy();
    expect(evil.kind).toBeFalsy();
  });

  test('files: a CSV table is drawn as a chart', async () => {
    UI.reset();
    await tick(20);
    const tray = panel().querySelector<HTMLElement>('#tutor-tray')!;
    await user.upload(
      panel().querySelector<HTMLInputElement>('#tutor-file')!,
      new File(['fruit,count\nApples,5\nBananas,3\nCherries,8'], 'fruit.csv', { type: 'text/csv' }),
    );
    await expect
      .poll(() => [...tray.querySelectorAll('.tray-state')].some((s) => s.textContent!.trim()), { timeout: 3000 })
      .toBe(false);
    expect(tray.querySelectorAll('.tray-item')).toHaveLength(1);
    net.words = ['Cherries are the most popular.'];
    await ask('make a bar graph of this');
    expect(lastBot().querySelector('.viz-chart svg rect')).toBeInTheDocument();
    expect(text(lastBot())).toMatch(/Cherries/);
  });
});
