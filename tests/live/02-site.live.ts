// What needs real services, in the built site with its security policy on: the policy refuses what an attacker
// would try and blocks nothing the site needs; a photo's words and a PDF's text are read on this device; the QR code
// library loads; the picture AI makes a picture; and the cloud tutor draws a graph asked for in words, and a chart it
// works out itself. By hand only: bun run test:live-tutor.
import { expect, type Page, test } from '@playwright/test';
import { openSite, type Site } from './site.ts';

// one page for the whole file, in order: the last check looks back over everything the page did. A check that fails
// doesn't stop the rest: Playwright opens a new page for them.
let site: Site, page: Page;
type Watched = Window & { __blocked?: string[]; __inline?: unknown; __onerror?: unknown };

test.beforeAll(async ({ playwright }) => {
  // what the site's own policy blocks, kept from before the site's first script
  site = await openSite(playwright, '#/course/math-7', (p) =>
    p.addInitScript(() => {
      const w = window as Watched;
      w.__blocked = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        w.__blocked!.push(`${e.violatedDirective} ${e.blockedURI}`);
        console.log(`CSP blocked: ${e.violatedDirective} ${e.blockedURI}`);
      });
    }),
  );
  page = site.page;
  await page.waitForFunction(() => 'APP' in window && 'TUTORUI' in window && 'FILES' in window, null, {
    timeout: 10_000,
  });
});
test.afterAll(async () => {
  await site.close();
});

test('security: the site carries its policy, and refuses inline scripts, eval and inline event handlers', async () => {
  const r = await page.evaluate(async () => {
    const w = window as Watched;
    const policy = !!document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    const s = document.createElement('script');
    s.textContent = 'window.__inline = 1';
    document.body.appendChild(s);
    // from a timer of the page's own: code Playwright runs itself may use eval whatever the policy says
    const evalBlocked = await new Promise<boolean>((res) =>
      setTimeout(() => {
        try {
          // biome-ignore lint/security/noGlobalEval: the check is that the site's policy refuses it
          window.eval('1');
          res(false);
        } catch {
          res(true);
        }
      }),
    );
    const d = document.createElement('div');
    d.innerHTML = '<img src="x" onerror="window.__onerror = 1">';
    document.body.appendChild(d);
    await new Promise((res) => setTimeout(res, 300));
    s.remove();
    d.remove();
    w.__blocked!.length = 0; // those were meant to be blocked
    return { policy, inline: !!w.__inline, evalBlocked, onerror: !!w.__onerror };
  });
  expect(r.policy, 'the site carries its policy').toBe(true);
  expect(r, 'inline scripts, eval and inline event handlers are all refused').toEqual({
    policy: true,
    inline: false,
    evalBlocked: true,
    onerror: false,
  });
});

test("files: a photo's words are read on this device", async () => {
  const r = await page.evaluate(async () => {
    const cv = document.createElement('canvas');
    cv.width = 900;
    cv.height = 260;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 900, 260);
    g.fillStyle = '#111';
    g.font = 'bold 64px Arial';
    g.fillText('Solve 2x + 3 = 11', 40, 150);
    const png = await new Promise<Blob | null>((res) => cv.toBlob(res, 'image/png'));
    const t0 = performance.now();
    const photo = await FILES.read(new File([png!], 'homework.png', { type: 'image/png' }), () => {});
    return { kind: photo.kind, text: String(photo.text || photo.error || ''), secs: (performance.now() - t0) / 1000 };
  });
  console.log(`photo read in ${r.secs.toFixed(1)} s: "${r.text.replace(/\s+/g, ' ')}"`);
  expect(r.kind).toBe('image');
  expect(r.text).toMatch(/2x/);
  expect(r.text).toMatch(/11/);
});

test("files: a PDF's text is read", async () => {
  // a one-page PDF with one line of text, written out by hand
  const body = 'BT /F1 24 Tf 20 60 Td (Find x: 3x = 12) Tj ET';
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offs: number[] = [];
  objs.forEach((o, i) => {
    offs.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf +=
    `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
    offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const r = await page.evaluate(async (pdf) => {
    const t0 = performance.now();
    const doc = await FILES.read(new File([pdf], 'worksheet.pdf', { type: 'application/pdf' }));
    return {
      kind: doc.kind,
      text: String(doc.text || doc.error || ''),
      thumb: doc.thumb || '',
      secs: (performance.now() - t0) / 1000,
    };
  }, pdf);
  console.log(`PDF read in ${r.secs.toFixed(1)} s: "${r.text.replace(/\s+/g, ' ')}"`);
  expect(r.kind).toBe('pdf');
  expect(r.text).toMatch(/3x\s*=\s*12/);
  expect(r.thumb, 'with a picture of its first page').toMatch(/^data:image\/jpeg/);
});

test('move: the QR code library loads and draws a code', async () => {
  const svg = await page.evaluate(() => MOVE.qr('https://priyaanh.github.io/procademy/#/vs/test'));
  expect(svg).toMatch(/^<svg/);
  expect(svg).toMatch(/<path|<rect/);
});

test('pictures: the picture AI makes a picture (it may be full for a while: Procademy waits and retries)', async () => {
  const r = await page.evaluate(async () => {
    location.hash = '#/tutor/new';
    await new Promise((res) => setTimeout(res, 400));
    const pic = PICTURES.make('a friendly cartoon owl teacher at a chalkboard');
    const holder = document.createElement('div');
    holder.innerHTML = PICTURES.html(pic);
    document.body.appendChild(holder);
    const t0 = performance.now();
    while (performance.now() - t0 < 200_000) {
      if (holder.querySelector('img') || PICTURES.state(pic)?.status === 'error') break;
      await new Promise((res) => setTimeout(res, 250));
    }
    const st: { status?: string; error?: string } = PICTURES.state(pic) || {},
      img = holder.querySelector('img');
    holder.remove();
    return {
      status: st.status,
      error: st.error,
      width: img?.naturalWidth ?? 0,
      secs: Math.round((performance.now() - t0) / 1000),
    };
  });
  console.log(`picture in ${r.secs} s${r.error ? `: ${r.error}` : ''}`);
  expect(r.status).toBe('ready');
  expect(r.width).toBeGreaterThanOrEqual(256);
});

/** ask the tutor panel a question as a learner types it, and wait for its whole answer */
async function ask(q: string) {
  return page.evaluate(async (q) => {
    const UI = TUTORUI,
      n = UI.history().length,
      p = document.getElementById('tutor')!;
    p.querySelector<HTMLTextAreaElement>('#tutor-text')!.value = q;
    p.querySelector('#tutor-form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    const t0 = performance.now();
    while (performance.now() - t0 < 120_000) {
      if (UI.history().length >= n + 2 && !TUTOR.busy() && UI.history()[n + 1]!.content) break;
      await new Promise((res) => setTimeout(res, 250));
    }
    const a = UI.history()[n + 1],
      last = document.querySelector('#tutor .tmsg.assistant:last-child');
    return {
      viz: a?.viz ?? '',
      content: String(a?.content ?? ''),
      graph: !!last?.querySelector('.viz-graph svg'),
      drawn: !!last?.querySelector('.viz-chart svg rect, .viz svg'),
      text: last?.textContent ?? '',
      secs: (performance.now() - t0) / 1000,
    };
  }, q);
}

test('tutor: draws y = x² − 4 when asked in words, and explains where it crosses', async () => {
  await page.evaluate(() => {
    location.hash = '#/course/math-7';
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    TUTORUI.open();
    TUTORUI.reset();
  });
  const r = await ask('Graph y = x^2 - 4 and tell me where it crosses the x-axis.');
  console.log(`(${r.secs.toFixed(1)} s) ${r.content.replace(/\s+/g, ' ').slice(0, 160)}`);
  expect(r.viz).toMatch(/x\^2 - 4/);
  expect(r.content).toMatch(/\b2\b/);
  expect(r.graph, 'the graph is drawn').toBe(true);
});

test('tutor: writes its own drawing when there is nothing to draw from the question', async () => {
  const q = 'Make a bar graph of how many legs a spider, a dog and a bird have.';
  let r = await ask(q);
  if (/busy/.test(r.content)) {
    console.log('(the free services were busy; asking again in a minute)');
    await page.waitForTimeout(60_000);
    r = await ask(q);
  }
  console.log(`(${r.secs.toFixed(1)} s) ${r.content.replace(/\s+/g, ' ').slice(0, 300)}`);
  expect(r.drawn, 'a chart is drawn').toBe(true);
  expect(r.text, 'with no drawing code left showing').not.toMatch(/```/);
});

test('security: nothing the site needs was blocked by its own policy', async () => {
  expect(await page.evaluate(() => (window as Watched).__blocked)).toEqual([]);
});
