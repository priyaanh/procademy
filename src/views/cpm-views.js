/* The CPM pages: every middle and high school CPM book, chapter by chapter and lesson by lesson.
   Each lesson links to Procademy practice for it, the tutor, and CPM's own homework help.
   The pages are built from the cpm/<book>.ts data, and mastery updates live as skills level up. The list of every
   book (#/cpm) is src/screens/cpm-home.tsx and the book page is src/screens/cpm-book.tsx. */

import {
  allLessons,
  bookHref,
  bookStats,
  homeworkHref,
  lessonHref,
  lessonName,
  lessonPracticeHref,
  matches,
  practiced,
} from '../cpm/book-data.ts';

(function () {
  const A = window.ACADEMY,
    E = window.ENGINE,
    S = window.STORE,
    V = window.VIEWS;
  const H = V._h,
    esc = H.esc;
  const bookVar = (b) =>
    `style="--course-h:${b.hue == null ? 215 : b.hue};--course:hsl(${b.hue == null ? 215 : b.hue} 70% 45%);--course-deep:hsl(${b.hue == null ? 215 : b.hue} 65% 27%)"`;
  const current = () => {
    advance();
    return S.get().profile.cpm || null;
  };
  /** the class lesson moves ahead by itself when a pace is set: a lesson every school day (1) or every other (0.5),
      counted in school days (Monday to Friday) since it was set, and never past the end of the book */
  function advance() {
    const c = S.get().profile.cpm;
    if (!c || !c.pace || !c.since || !c.from) return;
    const b = A.cpmById(c.book);
    if (!b) return;
    const all = allLessons(b),
      i0 = all.findIndex((l) => l.id === c.from);
    if (i0 < 0) return;
    let days = 0;
    for (let d = S.dayShift(c.since, 1), k = 0; d <= S.today() && k < 400; d = S.dayShift(d, 1), k++) {
      const w = new Date(d + 'T12:00').getDay();
      if (w > 0 && w < 6) days++;
    }
    const to = all[Math.min(all.length - 1, i0 + Math.floor(days * c.pace))];
    if (to && to.id !== c.lesson) S.setProfile({ cpm: Object.assign({}, c, { lesson: to.id }) });
  }
  /** lessons after this one in its chapter, and the chapter's test date if one is planned */
  function leftInChapter(b, ch, l) {
    const left = ch.lessons.length - 1 - ch.lessons.indexOf(l),
      pp = S.get().profile.prep;
    const date =
      pp && pp.book === b.id && Number(pp.ch) === ch.n && pp.date && pp.date >= S.today()
        ? new Date(pp.date + 'T12:00').toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          })
        : '';
    return left > 0
      ? `${plural(left, 'lesson')} left in chapter ${ch.n}, then the chapter test${date ? ` (${date})` : ''}`
      : `The last lesson of chapter ${ch.n}: the chapter test is next${date ? ` (${date})` : ''}`;
  }
  const plural = H.plural;

  function levels(l) {
    return l.skills
      .filter((id) => A.skills[id])
      .map((id) => H.lvl(S.skill(id).level))
      .join('');
  }
  function neighbours(b, l) {
    const all = allLessons(b),
      i = all.indexOf(l);
    return { prev: all[i - 1] || null, next: all[i + 1] || null };
  }
  /* ---------- in-class card for the home page ---------- */
  /** the class lesson, with what its card shows (Home, and the CPM books page in src/screens/cpm-home.tsx), or null */
  function classNow() {
    const c = current();
    if (!c) return null;
    const found = A.cpmLesson(c.book, c.lesson);
    if (!found) return null;
    const { book: b, lesson: l, chapter: ch } = found;
    return {
      title: b.title,
      short: b.short,
      chapter: l.chapter,
      name: lessonName(l),
      topic: l.topic,
      hue: b.hue == null ? 215 : b.hue,
      left: leftInChapter(b, ch, l),
      levels: levels(l),
      ask: `Explain CPM lesson ${lessonName(l)} to me: ${l.topic}`,
      bookHref: bookHref(b),
      lessonHref: lessonHref(b, l),
      practiceHref: l.skills.some((id) => A.skills[id]) ? lessonPracticeHref(b, l) : null,
      homeworkHref: homeworkHref(b, l),
      prep:
        A.cpmSkills(ch.lessons).length && !S.get().profile.prep ? { href: `#/prep/${b.id}/${ch.n}`, n: ch.n } : null,
    };
  }
  function homeCard() {
    const n = classNow();
    if (!n) return '';
    return `<div class="section-title"><h2>In class now</h2><a href="${n.bookHref}">${esc(n.short)} →</a></div>
      <div class="card cpm-now" ${bookVar(n)}><div class="row between"><div style="min-width:0"><div class="small muted">${esc(n.title)} · Chapter ${n.chapter}</div>
        <h3 style="margin:2px 0 4px"><a href="${n.lessonHref}">${esc(n.name)}</a></h3><div class="small">${esc(n.topic)}</div><div class="small muted cpm-left">${esc(n.left)}</div></div><div class="cpm-levels">${n.levels}</div></div>
        <div class="btn-row">${n.practiceHref ? `<a class="btn primary sm" href="${n.practiceHref}">Today’s homework</a>` : ''}
          ${H.explainBtn('Explain this lesson', n.ask)}
          <a class="btn sm" href="${n.homeworkHref}" target="_blank" rel="noopener">Homework help ↗</a>
          ${n.prep ? `<a class="btn sm ghost" href="${n.prep.href}">Prepare for the chapter ${n.prep.n} test</a>` : ''}</div></div>`;
  }

  /** lessons in every book matching q (see matches), at most n: [{ b, ch, l }] */
  const lessonHits = (q, n) =>
    A.cpm.flatMap((b) => (matches(b, q) || []).map((h) => Object.assign({ b }, h))).slice(0, n);

  /** the lesson to continue with: the class lesson in this book, else the first with practice not yet Proficient */
  function nextLesson(b) {
    const c = current();
    if (c && c.book === b.id) {
      const f = A.cpmLesson(b.id, c.lesson);
      if (f) return f.lesson;
    }
    return allLessons(b).find((l) => l.skills.some((id) => A.skills[id] && S.skill(id).level < 3)) || allLessons(b)[0];
  }
  function bookCard(b, opts) {
    opts = opts || {};
    const st = bookStats(b),
      c = current(),
      mine = c && c.book === b.id,
      nx = opts.continue ? nextLesson(b) : null;
    return `<div class="card course-card" ${bookVar(b)} data-filter="${esc(A.normText(b.title + ' ' + b.short + ' cpm ' + b.band))}" data-band="cpm"${opts.drag ? ` data-id="cpm:${esc(b.id)}"` : ''}>
      <div class="row between" style="align-items:flex-start"><span class="course-head">${H.mono(b.icon, 'icon mono')}${H.courseArt ? H.courseArt(b.id) : ''}</span><span class="card-tools">${opts.drag ? H.dragHandle(b.title) : ''}${H.saveBtn('cpm:' + b.id, b.title)}</span></div>
      <h3><a class="card-link" href="${bookHref(b)}">${esc(b.title)}</a>${mine ? ' <span class="chip up">In class</span>' : ''}</h3>
      ${opts.continue ? '' : `<p>${plural(b.chapters.length, 'chapter')} · ${plural(st.lessons, 'lesson')} · practice for ${st.linked} of them</p>`}
      <div class="row between small muted"><span>${opts.continue ? plural(st.lessons, 'lesson') : st.ids.length + ' skills'}</span><span>${st.m.pct}% mastered</span></div>
      <div class="pbar"><span style="width:${st.m.pct}%"></span></div>
      ${nx ? `<a class="btn primary sm continue" href="${lessonHref(b, nx)}">Continue: ${esc(lessonName(nx))}</a>` : ''}</div>`;
  }

  function lessonRow(b, l, opts) {
    opts = opts || {};
    const c = current(),
      here = c && c.book === b.id && c.lesson === l.id;
    const has = l.skills.some((id) => A.skills[id]),
      tried = practiced(l);
    return `<li class="${here ? 'here' : ''}" data-lesson="${esc(l.id)}">
      <a class="cpm-num" href="${lessonHref(b, l)}">${esc(l.id)}</a>
      <div class="cpm-what"><a href="${lessonHref(b, l)}"><b>${esc(l.title || 'Lesson ' + l.id)}</b></a>${here ? ' <span class="chip up">In class</span>' : ''}${opts.book ? ` <span class="chip">${esc(b.short)}</span>` : ''}${has && !opts.book ? (tried ? ' <span class="chip lesson-done">Practiced</span>' : ' <span class="chip lesson-todo">Not practiced yet</span>') : ''}
        <div class="small muted">${esc(l.topic)}</div></div>
      <div class="cpm-levels" role="img" aria-label="Skill levels">${levels(l)}</div>
      <div class="actions">${has ? `<a class="btn sm primary" href="${lessonPracticeHref(b, l)}">Practice</a>` : ''}
        <button class="btn sm ghost tutor-ask" data-ask="${esc(`Explain CPM lesson ${lessonName(l)}: ${l.topic}`)}" aria-label="Explain lesson ${esc(l.id)} with the tutor">Explain</button>
        <a class="btn sm ghost" href="${homeworkHref(b, l)}" target="_blank" rel="noopener" aria-label="CPM homework help for lesson ${esc(l.id)}">Help ↗</a></div></li>`;
  }
  /* ---------- one lesson ---------- */
  function cpmLesson(root, bookId, lessonId) {
    const found = A.cpmLesson(bookId, lessonId);
    if (!found) return V.notFound(root);
    const { book: b, chapter: ch, lesson: l } = found;
    const { prev, next } = neighbours(b, l);
    const ids = l.skills.filter((id) => A.skills[id]);
    const c = current(),
      here = c && c.book === b.id && c.lesson === l.id;
    root.innerHTML = `
      <div class="crumbs"><a href="#/cpm">CPM books</a> › <a href="${bookHref(b)}">${esc(b.short)}</a> › <span>Chapter ${ch.n}: ${esc(ch.title)}</span></div>
      <div class="hero" ${bookVar(b)}>
        <div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.04em">Lesson ${esc(l.id)} · ${esc(b.short)}</div>
        <h1>${esc(l.title || 'Lesson ' + l.id)}</h1>
        <p>${esc(l.topic)}</p>
        <div class="btn-row">${ids.length ? `<a class="btn primary" href="${lessonPracticeHref(b, l)}">Practice this lesson · ${E.PRACTICE_N} questions</a>` : ''}
          ${H.explainBtn('Explain this lesson', `Explain CPM lesson ${lessonName(l)} to me step by step: ${l.topic}`)}
          <a class="btn" href="${homeworkHref(b, l)}" target="_blank" rel="noopener">CPM homework help ↗</a>
          ${ids.length ? `<a class="btn ghost" href="#/worksheet/lesson/${b.id}/${encodeURIComponent(l.id)}">Print a worksheet</a><button class="btn ghost" type="button" id="lesson-print">Print a one-page summary</button>` : ''}
          ${H.toolLinks('', (l.title || '') + ' ' + l.topic)}
          <button class="btn ${here ? '' : 'ghost'}" id="in-class">${here ? 'In class now' : 'Mark as my class lesson'}</button></div>
        ${
          here
            ? `<div class="cpm-pace"><span class="small muted">${esc(leftInChapter(b, ch, l))}. Move ahead by itself:</span><div class="seg" role="radiogroup" aria-label="Move the class lesson ahead by itself">${[
                [0, 'Off'],
                [1, 'Every school day'],
                [0.5, 'Every other school day'],
              ]
                .map(
                  ([v, t]) =>
                    `<button type="button" role="radio" aria-checked="${Number(c.pace || 0) === v}" data-pace="${v}">${t}</button>`,
                )
                .join('')}</div></div>`
            : ''
        }
      </div>
      ${(() => {
        const ideas = ids
          .slice(0, 3)
          .map((id) => (V.bigIdea ? V.bigIdea(id) : ''))
          .filter(Boolean);
        const list = ideas.length ? ideas : [l.topic];
        return `<div class="card key-ideas" style="margin-top:16px"><h2>Key ideas</h2><ul>${list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
      })()}
      ${
        ids.length
          ? `<div class="card hw-hints" style="margin-top:16px"><h2>Homework hints</h2><p class="muted small">For each skill in this lesson: the idea, an example of Procademy’s own, and a way to start. They work for problems like the ones in your book, too.</p>
        ${ids
          .slice(0, 5)
          .map((id, k) => {
            const ex = example(id, l);
            return `<details class="hw-hint" ${k ? '' : 'open'}><summary><b>${A.skills[id].title}</b></summary>
          ${V.bigIdea && V.bigIdea(id) ? `<p class="small"><b>The idea:</b> ${esc(V.bigIdea(id))}</p>` : ''}
          ${ex ? `<div class="small hw-ex"><b>Example:</b> ${ex.q.prompt}</div><p class="small"><b>A way to start:</b> ${ex.q.hints[0]}</p>` : ''}
          <div class="btn-row" style="margin-top:6px"><a class="btn sm" href="${H.skillHref(id)}">The full lesson</a><a class="btn sm ghost" href="#/practice/${encodeURIComponent(id)}">Practice it</a></div></details>`;
          })
          .join('')}</div>`
          : ''
      }
      <div class="card" style="margin-top:16px"><h2>Practice</h2>
        ${
          ids.length
            ? `<p class="muted small">The Procademy skills that practice this lesson. Each has a written lesson and its own practice, and they level up as you progress.</p><ul class="skills">${ids.map((id) => H.skillRow(id, { where: A.whereIs(id).course.title })).join('')}</ul>`
            : `<p class="muted">Procademy has no practice for this lesson yet. The tutor can explain it, and CPM’s homework help has a hint for every problem.</p>`
        }
      </div>
      <div class="row between" style="margin-top:16px">${prev ? `<a class="btn sm" href="${lessonHref(b, prev)}">← ${esc(lessonName(prev))}</a>` : '<span></span>'}${next ? `<a class="btn sm" href="${lessonHref(b, next)}">${esc(lessonName(next))} →</a>` : ''}</div>`;
    H.bindExplain(root);
    // the math words in the key ideas and the hints open the glossary, as in a skill's lesson
    if (window.VOCAB)
      [root.querySelector('.key-ideas'), root.querySelector('.hw-hints')].forEach((el) =>
        VOCAB.linkify(el, { topic: (l.title || '') + ' ' + l.topic }),
      );
    const pr = root.querySelector('#lesson-print');
    if (pr) pr.addEventListener('click', () => printLesson(b, ch, l, ids));
    H.tutorCtx({
      course: b.title,
      lesson: lessonName(l),
      notes: `${l.topic} Chapter ${ch.n}: ${ch.title}.${ids.length ? ' Skills practiced: ' + ids.map((id) => H.plain(A.skills[id].title)).join(', ') + '.' : ''}`,
    });
    root.querySelectorAll('[data-pace]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const pace = Number(btn.dataset.pace);
        S.setProfile({
          cpm: pace ? { book: b.id, lesson: l.id, pace, from: l.id, since: S.today() } : { book: b.id, lesson: l.id },
        });
        V.toast(pace ? 'Your class lesson will move ahead by itself.' : 'Your class lesson stays where it is.');
        cpmLesson(root, bookId, lessonId);
      }),
    );
    root.querySelector('#in-class').addEventListener('click', () => {
      S.setProfile({ cpm: here ? null : { book: b.id, lesson: l.id } });
      V.toast(here ? 'Your class lesson was cleared.' : `Lesson ${l.id} is now shown on your home page.`);
      cpmLesson(root, bookId, lessonId);
    });
  }

  /** a worked example for a skill, the same all day for a lesson (Procademy's own question, never the book's) */
  function example(id, l) {
    try {
      const q = A.question(id, 'hint:' + l.id + ':' + S.today());
      return q && Array.isArray(q.hints) && q.hints.length ? { q } : null;
    } catch {
      return null;
    }
  }
  /** one printed page for a lesson: its idea, its skills' big ideas, and one worked example each */
  function printLesson(b, ch, l, ids) {
    document.querySelectorAll('#skill-print').forEach((x) => x.remove());
    const sheet = document.createElement('article');
    sheet.id = 'skill-print';
    sheet.className = 'ws-sheet skill-print';
    sheet.innerHTML = `<header class="ws-head"><div><div class="ws-brand">Procademy · ${esc(b.title)} · Chapter ${ch.n}: ${esc(ch.title)}</div><h1>Lesson ${esc(l.id)}${l.title ? ': ' + esc(l.title) : ''}</h1></div></header>
      <p class="big-idea">${esc(l.topic)}</p>
      ${ids
        .slice(0, 4)
        .map((id) => {
          const ex = example(id, l);
          const ans = ex ? (ex.q.type === 'choice' ? ex.q.choices[ex.q.answerIndex] : A.answerText(ex.q)) : '';
          return `<h2>${A.skills[id].title}</h2>
        ${V.bigIdea && V.bigIdea(id) ? `<p><b>The idea:</b> ${esc(V.bigIdea(id))}</p>` : ''}
        ${ex ? `<div class="hw-ex"><b>Example:</b> ${ex.q.prompt}</div><ol class="we-steps">${ex.q.hints.map((h) => `<li>${h}</li>`).join('')}</ol><p><b>Answer:</b> ${ans}</p>` : ''}`;
        })
        .join('')}
      <h2>My notes</h2><div class="ws-lines"><span></span><span></span><span></span></div>`;
    document.getElementById('main').appendChild(sheet);
    document.body.classList.add('print-skill');
    const done = () => {
      document.body.classList.remove('print-skill');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(() => {
      if (!window.matchMedia || !matchMedia('print').matches) done();
    }, 1000);
  }

  /* ---------- practice a lesson or a chapter ---------- */
  function cpmPractice(root, bookId, lessonId) {
    const found = A.cpmLesson(bookId, lessonId);
    if (!found) return V.notFound(root);
    const { book: b, lesson: l } = found;
    const ids = l.skills.filter((id) => A.skills[id]);
    if (!ids.length) {
      location.replace(lessonHref(b, l));
      return;
    }
    const { next } = neighbours(b, l);
    const start = () =>
      H.exercise(
        root,
        E.start('mix', { skills: ids, title: `${b.short} · ${lessonName(l)}`, cpm: { book: b.id, lesson: l.id } }),
        {
          back: lessonHref(b, l),
          backLabel: 'Lesson ' + l.id,
          again: start,
          next: next ? { href: lessonHref(b, next), label: 'Next: ' + lessonName(next) } : null,
        },
      );
    start();
  }
  function cpmChapterPractice(root, bookId, n) {
    const b = A.cpmById(bookId),
      ch = b && b.chapters.find((c) => c.n === Number(n));
    if (!ch) return V.notFound(root);
    const ids = A.cpmSkills(ch.lessons);
    if (!ids.length) {
      location.replace(bookHref(b));
      return;
    }
    const start = () =>
      H.exercise(
        root,
        E.start('mix', {
          skills: ids,
          n: Math.min(10, Math.max(ids.length, 7)),
          title: `${b.short} · Chapter ${ch.n}: ${ch.title}`,
          cpm: { book: b.id, chapter: ch.n },
        }),
        { back: bookHref(b), backLabel: b.short, again: start, againLabel: 'Start another round' },
      );
    start();
  }

  /** CPM lessons for the site search */
  function searchHits(q) {
    if (!A.cpm.length) return '';
    const hits = lessonHits(q, 15);
    return hits.length
      ? `<div class="section-title"><h2>CPM lessons</h2></div><div class="card"><ul class="cpm-lessons">${hits.map((h) => lessonRow(h.b, h.l, { book: true })).join('')}</ul></div>`
      : '';
  }

  /** lessons that match a search, the learner's own book first: [{ href, title, where }] */
  function findLessons(q, n) {
    const mine = (S.get().profile.cpm || {}).book;
    const books = A.cpm.slice().sort((x, y) => (y.id === mine) - (x.id === mine));
    return books
      .flatMap((b) =>
        (matches(b, q) || []).map((h) => ({
          href: lessonHref(b, h.l),
          title: `${b.short} ${lessonName(h.l)}`,
          where: `${b.title} · Chapter ${h.ch.n}`,
        })),
      )
      .slice(0, n || 15);
  }

  window.CPMVIEWS = {
    cpmLesson,
    cpmPractice,
    cpmChapterPractice,
    homeCard,
    searchHits,
    findLessons,
    lessonName,
    bookCard,
    lessonHits,
    classNow,
    current,
    advance,
  };
})();
