/* A wide screen (a tablet held sideways, a computer): a skill's lesson beside its practice, open by default while practicing.
   The learner can close it and the choice is kept on this device. */
import { CLOSE_IC, frame } from './frame.ts';
import { ICONS } from './icons.ts';
import { DEVICE_SET, devSet, sessionOnScreen } from './phone-device.ts';

const wideEnough = () => window.innerWidth >= 900;
let visitPreference: boolean | undefined;
const splitOn = () => visitPreference ?? devSet().lessonBeside ?? Boolean(sessionOnScreen()?.hints);
let dock: HTMLElement | null = null;

function lessonSkill(): string | null {
  const s = sessionOnScreen();
  if (!frame.main.querySelector(':scope > .ex .question') || !s || !window.ENGINE || ENGINE.isDone(s)) return null;
  try {
    const it = ENGINE.current(s);
    return it && ACADEMY.skills[it.skillId] && ACADEMY.skills[it.skillId]!.learn ? it.skillId : null;
  } catch {
    return null;
  }
}

function highlightHint(container: HTMLElement, sid: string) {
  const text =
    frame.main.querySelector('#hints .hint:last-of-type .hint-body')?.textContent ||
    Array.from(frame.main.querySelectorAll('#hints .hint-body, #hints .rule-body')).at(-1)?.textContent ||
    '';
  const match = text && ENGINE.lessonFor(sid, text);
  const learn = container.querySelector('.learn');
  const next =
    match &&
    learn &&
    Array.from(learn.children).find(
      (el) => ACADEMY.normText(el.textContent) === ACADEMY.normText(ACADEMY.stripTags(match.html)),
    );
  const previous = container.querySelector('.lesson-match');
  if (previous === next) return;
  previous?.classList.remove('lesson-match');
  if (next) {
    next.classList.add('lesson-match');
    container.scrollTop += next.getBoundingClientRect().top - container.getBoundingClientRect().top - 54;
  }
}

function mobileLesson(sid: string | null) {
  const main = frame.main;
  const existing = document.querySelector<HTMLDialogElement>('#practice-lesson-sheet');
  if (!sid || (existing && existing.dataset.sid !== sid)) existing?.close();
  const head = main.querySelector(':scope > .ex .ex-head');
  const old = main.querySelector('#mobile-lesson');
  if (!sid || !head) {
    old?.remove();
    return;
  }
  if (old) return;
  // in the header's first row, before Pause: where a wide screen has Lesson beside, and no extra row of tools
  const button = document.createElement('button');
  button.id = 'mobile-lesson';
  button.className = 'btn ghost sm';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `${ICONS.svg('book', 16)}<span>Lesson</span>`;
  head.insertBefore(button, head.querySelector(':scope > .ex-acts'));
  button.onclick = () => {
    const current = lessonSkill();
    if (!current) return;
    const def = ACADEMY.skills[current]!;
    const dialog = document.createElement('dialog');
    dialog.id = 'practice-lesson-sheet';
    dialog.dataset.sid = current;
    dialog.setAttribute('aria-labelledby', 'lesson-sheet-title');
    dialog.innerHTML = `<div class="ld-head"><h2 id="lesson-sheet-title">${def.title}</h2><button type="button" class="iconbtn sm" aria-label="Close lesson">${CLOSE_IC}</button></div>
      <div class="learn">${def.learn}</div><a class="small" href="#/skill/${encodeURIComponent(current)}" target="_blank" rel="noopener">Open the whole lesson, with examples</a>`;
    document.body.append(dialog);
    dialog.querySelector('button')!.onclick = () => dialog.close();
    dialog.addEventListener(
      'close',
      () => {
        dialog.remove();
        if (button.isConnected)
          (main.querySelector<HTMLElement>('#ans:not(:disabled), #choices button:not(:disabled)') || button).focus();
      },
      { once: true },
    );
    dialog.showModal();
    highlightHint(dialog, current);
  };
}

/** puts the Lesson beside button on practice, and shows or hides the lesson as it is pressed */
export function lessonBeside(): void {
  const main = frame.main,
    current = lessonSkill(),
    sid = wideEnough() ? current : null,
    head = main.querySelector(':scope > .ex .ex-head');
  mobileLesson(wideEnough() || !sessionOnScreen()?.hints ? null : current);
  if (sid && head && !head.querySelector('#lesson-beside')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'lesson-beside';
    b.className = 'btn sm ghost lesson-beside';
    b.title = 'The lesson for this skill, beside the questions'; // a narrow column shows the book alone (app.css)
    b.innerHTML = `${ICONS.svg('book', 16)}<span>Lesson beside</span>`;
    head.appendChild(b);
    b.addEventListener('click', () => {
      const on = !splitOn();
      visitPreference = on;
      try {
        localStorage.setItem(DEVICE_SET, JSON.stringify(Object.assign(devSet(), { lessonBeside: on })));
      } catch {
        /* this visit only */
      }
      lessonBeside();
    });
  }
  const btn = head && head.querySelector('#lesson-beside');
  if (!sid) btn?.remove();
  else btn?.setAttribute('aria-pressed', String(splitOn()));
  const show = !!sid && splitOn();
  document.body.classList.toggle('lesson-split', show);
  if (!sid || !show) {
    if (dock) {
      dock.remove();
      dock = null;
    }
    return;
  }
  if (!dock) {
    dock = document.createElement('aside');
    dock.className = 'lesson-dock';
    dock.setAttribute('aria-label', 'The lesson');
    document.body.appendChild(dock);
  }
  if (dock.dataset.sid === sid) {
    highlightHint(dock, sid);
    return;
  }
  const def = ACADEMY.skills[sid]!;
  dock.dataset.sid = sid;
  dock.innerHTML = `<div class="ld-head"><b>${def.title}</b><button type="button" class="iconbtn sm" id="ld-close" aria-label="Close the lesson">${CLOSE_IC}</button></div>
      <div class="learn">${def.learn}</div><a class="small" href="#/skill/${encodeURIComponent(sid)}" target="_blank" rel="noopener">Open the whole lesson, with examples</a>`;
  dock.scrollTop = 0;
  highlightHint(dock, sid);
  dock.querySelector('#ld-close')!.addEventListener('click', () => {
    const b = main.querySelector<HTMLElement>('#lesson-beside');
    if (b) {
      b.click();
      b.focus();
    }
  });
}
