/* CPM helpers that the legacy Home, site search, and practice views still use. */

import {
  advanceClassLesson,
  allLessons,
  bookHref,
  bookSaveId,
  bookSearchText,
  bookStats,
  homeworkHref,
  leftInChapter,
  lessonHref,
  lessonName,
  lessonPracticeHref,
  matches,
  neighbours,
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
    advanceClassLesson();
    return S.get().profile.cpm || null;
  };
  const plural = H.plural;

  function levels(l) {
    return l.skills
      .filter((id) => A.skills[id])
      .map((id) => H.lvl(S.skill(id).level))
      .join('');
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
      nx = opts.continue ? nextLesson(b) : null,
      id = bookSaveId(b);
    return `<div class="card course-card" ${bookVar(b)} data-filter="${esc(bookSearchText(b))}" data-band="cpm"${opts.drag ? ` data-id="${esc(id)}"` : ''}>
      <div class="row between" style="align-items:flex-start"><span class="course-head">${H.mono(b.icon, 'icon mono')}${H.courseArt ? H.courseArt(b.id) : ''}</span><span class="card-tools">${opts.drag ? H.dragHandle(b.title) : ''}${H.saveBtn(id, b.title)}</span></div>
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
    advance: advanceClassLesson,
  };
})();
