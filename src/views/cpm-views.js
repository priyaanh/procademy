/* CPM helpers that the legacy Home, site search, and practice views still use. */

import {
  advanceClassLesson,
  bookHref,
  chapterPracticeHref,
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
  const current = () => {
    advanceClassLesson();
    return S.get().profile.cpm || null;
  };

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
  /** lessons in every book matching q (see matches), at most n: [{ b, ch, l }] */
  const lessonHits = (q, n) =>
    A.cpm.flatMap((b) => (matches(b, q) || []).map((h) => Object.assign({ b }, h))).slice(0, n);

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
  /** a book's chapters with their lessons, numbered as in class (1.1.1, 1.1.2…), for a course page that follows the
      book (views.js skillMap): the chapter of the class lesson open, else the first with a skill still to learn */
  function chaptersHtml(b) {
    const c = current(),
      here = c && c.book === b.id ? c.lesson : null;
    const open =
      b.chapters.find((ch) => ch.lessons.some((l) => l.id === here)) ||
      b.chapters.find((ch) => A.cpmSkills(ch.lessons).some((id) => S.skill(id).level < 3)) ||
      b.chapters[0];
    return b.chapters
      .map((ch) => {
        const ids = A.cpmSkills(ch.lessons),
          linked = ch.lessons.filter((l) => l.skills.some((id) => A.skills[id])),
          done = linked.filter(practiced).length;
        const meta =
          H.plural(ch.lessons.length, 'lesson') +
          (linked.length ? ` · ${done} of ${linked.length} practiced` : '') +
          (ids.length ? ` · ${E.mastery(ids).pct}%` : '');
        return `<details class="chapter sm-ch" data-ch="${ch.n}"${ch === open ? ' open' : ''}><summary><span class="ch-n">Chapter ${ch.n}</span><span class="ch-title">${esc(ch.title)}</span><span class="ch-meta small muted">${meta}</span></summary>
          <ul class="cpm-lessons">${ch.lessons.map((l) => lessonRow(b, l)).join('')}</ul>
          ${ids.length ? `<div class="btn-row"><a class="btn sm" href="${chapterPracticeHref(b, ch)}">Practice all of chapter ${ch.n}</a><a class="btn sm ghost" href="${bookHref(b)}">Open ${esc(b.short)}</a></div>` : ''}</details>`;
      })
      .join('');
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
    searchHits,
    findLessons,
    lessonName,
    lessonHits,
    classNow,
    current,
    advance: advanceClassLesson,
    chaptersHtml,
  };
})();
