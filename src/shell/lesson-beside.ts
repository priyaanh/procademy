/* A wide screen (a tablet held sideways, a computer): a skill's lesson beside its practice, from Lesson beside at
   the top of practice. The choice is kept on this device. */
import { CLOSE_IC, frame } from './frame.ts';
import { DEVICE_SET, devSet, sessionOnScreen } from './phone-device.ts';

const wideEnough = () => window.innerWidth >= 900;
const splitOn = () => !!devSet().lessonBeside;
let dock: HTMLElement | null = null;

function lessonSkill(): string | null {
  const s = sessionOnScreen();
  if (!frame.main.querySelector(':scope > .ex') || !s || !window.ENGINE || ENGINE.isDone(s)) return null;
  try {
    const it = ENGINE.current(s);
    return it && ACADEMY.skills[it.skillId] && ACADEMY.skills[it.skillId]!.learn ? it.skillId : null;
  } catch {
    return null;
  }
}

/** puts the Lesson beside button on practice, and shows or hides the lesson as it is pressed */
export function lessonBeside(): void {
  const main = frame.main,
    sid = wideEnough() ? lessonSkill() : null,
    head = main.querySelector(':scope > .ex .ex-head');
  if (sid && head && !head.querySelector('#lesson-beside')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'lesson-beside';
    b.className = 'btn sm ghost lesson-beside';
    b.innerHTML = `${ICONS.svg('book', 16)}<span>Lesson beside</span>`;
    head.appendChild(b);
    b.addEventListener('click', () => {
      const on = !splitOn();
      try {
        localStorage.setItem(DEVICE_SET, JSON.stringify(Object.assign(devSet(), { lessonBeside: on })));
      } catch {
        /* this visit only */
      }
      lessonBeside();
    });
  }
  const btn = head && head.querySelector('#lesson-beside');
  if (btn) btn.setAttribute('aria-pressed', String(!!sid && splitOn()));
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
  if (dock.dataset.sid === sid) return;
  const def = ACADEMY.skills[sid]!;
  dock.dataset.sid = sid;
  dock.innerHTML = `<div class="ld-head"><b>${def.title}</b><button type="button" class="iconbtn sm" id="ld-close" aria-label="Close the lesson">${CLOSE_IC}</button></div>
      <div class="learn">${def.learn}</div><a class="small" href="#/skill/${encodeURIComponent(sid)}" target="_blank" rel="noopener">Open the whole lesson, with examples</a>`;
  dock.scrollTop = 0;
  dock.querySelector('#ld-close')!.addEventListener('click', () => {
    const b = main.querySelector<HTMLElement>('#lesson-beside');
    if (b) b.click();
  });
}
