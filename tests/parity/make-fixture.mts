#!/usr/bin/env node
/* Makes tests/fixtures/learner.json: three weeks of a made-up learner, played through the real engine on a frozen
   clock (practice sets right, half right and wrong, hints, a unit test, challenge questions, today's practice, a
   class lesson, saved courses and a CPM book, a note, flashcards), saved exactly as this version of Procademy saves
   it, with the links it makes (moving progress, a challenge, a graph, worked steps, a shared tutor chat).
   The fixture is a record of today's formats: every later version must still read it. So it is made once and
   committed; run this again only to add to it on purpose.
     node tests/parity/make-fixture.mts */
import fs from 'node:fs';
import path from 'node:path';
import { launch, NOW } from './chrome.mts';
import { ROOT, start } from './server.mts';

const JOURNEY = `
  const DAY = 864e5, T0 = ${NOW} - 20 * DAY;
  const setDay = d => __parity.setNow(T0 + d * DAY);
  const A = ACADEMY, S = STORE, E = ENGINE;
  const answer = (s, right) => {
    const q = s.items[s.i].q;
    if (right) return E.answer(s, q.type === 'choice' ? q.answerIndex : q.type === 'number' ? String(q.answer) : q.answer);
    return E.answer(s, q.type === 'choice' ? (q.answerIndex + 1) % q.choices.length : q.type === 'number' ? String(q.answer + 1) : 'not it');
  };
  // pattern(i) → 'right' | 'wrong' | 'hint' (a hint, then right) | 'retry' (wrong, then right)
  const play = (kind, opts, pattern) => {
    const s = E.start(kind, Object.assign({ seed: 'fixture-' + kind + '-' + (opts.skillId || opts.unitId || '') + '-' + S.today() }, opts));
    let i = 0;
    while (!E.isDone(s)) {
      const how = pattern(i++);
      if (how === 'hint') { E.useHint(s); answer(s, true); }
      else if (how === 'retry') { answer(s, false); answer(s, true); }
      else answer(s, how === 'right');
      E.next(s);
    }
    return E.finish(s);
  };
  const all = () => 'right', most = i => (i === 2 || i === 5 ? 'wrong' : 'right'), some = i => (i % 2 ? 'wrong' : 'right');
  const helped = i => (i === 1 ? 'hint' : i === 3 ? 'retry' : 'right');

  const m7 = A.courseById('math-7'), a1 = A.courseById('algebra-1');
  const m7skills = A.courseSkills(m7).filter(id => A.skills[id]), a1skills = A.courseSkills(a1).filter(id => A.skills[id]);

  setDay(0);
  S.setProfile({ name: 'Sam', grade: 7, welcomed: true, theme: 'system', textSize: 'normal' });
  S.enroll('algebra-1', true); S.enroll('cpm:cc2', true); S.enroll('math-7', true);
  S.setProfile({ cpm: { book: 'cc2', lesson: '3.1.2' } });

  const plan = [
    [0, () => { play('practice', { skillId: m7skills[0] }, all); play('practice', { skillId: m7skills[1] }, most); }],
    [1, () => { play('practice', { skillId: m7skills[2] }, some); }],
    [2, () => { play('practice', { skillId: m7skills[3] }, helped); play('practice', { skillId: m7skills[1] }, all); }],
    [3, () => { play('practice', { skillId: a1skills[0] }, all); }],
    [4, () => { play('practice', { skillId: a1skills[1] }, most); S.setNote(a1skills[1], 'Remember: undo adding before undoing multiplying.'); }],
    [7, () => { play('practice', { skillId: m7skills[4] }, all); play('practice', { skillId: m7skills[2] }, most); }],
    [8, () => { play('practice', { skillId: m7skills[5] }, some); }],
    [9, () => { play('practice', { skillId: a1skills[2] }, helped); }],
    [10, () => { play('practice', { skillId: m7skills[6] }, all); play('practice', { skillId: m7skills[7] }, all); }],
    [11, () => { play('practice', { skillId: a1skills[3] }, some); }],
    [14, () => { play('practice', { skillId: m7skills[0] }, all); play('practice', { skillId: m7skills[5] }, most); }],
    [15, () => { play('practice', { skillId: a1skills[0] }, all); }],
    [16, () => { play('unit-test', { courseId: m7.id, unitId: m7.units[0].id }, all); }],
    [17, () => { const id = m7skills.find(x => A.hasChallenge(x)); if (id) play('challenge', { skillId: id }, most); }],
    [18, () => { play('daily', {}, most); S.setWord('absolute-value', { ivl: 3, due: S.today(), seen: 2, right: 2 }); }],
    [19, () => { play('daily', {}, helped); play('review', {}, all); }],
    [20, () => { play('practice', { skillId: a1skills[2] }, all); }],
  ];
  for (const [d, run] of plan) { setDay(d); run(); }
  setDay(20);

  const storage = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (/^procademy\\./.test(k) && !/tutorcache|pictures|backup|speed/.test(k)) storage[k] = localStorage.getItem(k);
  }
  const graph = 'y = 2x + 1\\ny = -x + 4\\nm = 2';
  const links = {
    move: '#/move/' + await MOVE.pack(MOVE.payload()),
    challenge: '#/vs/' + DRAW.encode(JSON.stringify({ k: 'p', id: m7skills[0], seed: 'fixture1', score: 6, total: 7, name: 'Sam' })),
    graph: '#/graph/' + DRAW.encode(graph),
    steps: '#/steps/' + DRAW.encode('2x + 3 = 11\\n2x = 8\\nx = 4'),
    sharedChat: '#/tutor/shared/' + await MOVE.pack({ v: 1, t: 'Fractions of a number', at: Date.now(), m: [
      { r: 'u', c: 'What is 3/4 of 12?' },
      { r: 'a', c: 'Split 12 into 4 equal parts: 12 ÷ 4 = 3. Three of those parts make 3 × 3 = **9**.' }] }),
  };
  const st = S.get();
  return { storage, links, summary: { skills: Object.keys(st.skills).length, levels: Object.values(st.skills).map(s => s.level), days: Object.keys(st.days).length, missed: st.missed.length, points: st.points } };
`;

(async () => {
  const server = await start();
  const b = await launch({ data: {} });
  try {
    await b.go(server.url);
    await b.js(
      'for (let i = 0; i < 200 && !(window.APP && window.ENGINE && window.MOVE); i++) await new Promise(r => setTimeout(r, 50)); if (!window.APP) throw new Error("the app did not start"); return true;',
    );
    const out = await b.js<{ storage: Record<string, string>; links: Record<string, string>; summary: unknown }>(
      JOURNEY,
      120000,
    );
    if (b.errors.length) throw new Error('the page reported errors:\n' + b.errors.slice(0, 5).join('\n'));
    const fixture = {
      about:
        'A made-up learner saved by Procademy as of commit 5028a1a (Stage 1). Later versions must still read it: see tests/parity/make-fixture.mts.',
      now: new Date(NOW).toISOString(),
      storage: out.storage,
      links: out.links,
    };
    const file = path.join(ROOT, 'tests', 'fixtures', 'learner.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
    console.log('wrote tests/fixtures/learner.json:', JSON.stringify(out.summary), Object.keys(out.storage).join(', '));
  } finally {
    await b.close();
    server.stop();
  }
})().catch((e: Error) => {
  console.error(e.message || e);
  process.exit(1);
});
