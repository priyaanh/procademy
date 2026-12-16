/*
 * Every shared component (src/ui/) in each variant and state, on one page, in light or dark: open
 * http://localhost:43127/src/ui/gallery.html with `bun run dev`. Not part of the site build or its routes.
 */
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Button,
  ButtonLink,
  ButtonRow,
  Card,
  Chip,
  ChipButton,
  Dialog,
  Field,
  ICON_NAMES,
  Icon,
  Keypad,
  Level,
  NumberLine,
  QuestionDots,
  SearchBox,
  Segmented,
  SegmentedRow,
  Sheet,
  Switch,
  Tabs,
  Toast,
  toast,
} from './index.ts';

type Theme = 'device' | 'light' | 'dark';
const THEMES = [
  { value: 'device', label: 'Device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const isTheme = (v: string | null): v is Theme => v === 'device' || v === 'light' || v === 'dark';

function applyTheme(t: Theme) {
  if (t === 'device') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <Card as="section" labelledBy={`${id}-h`} id={id}>
      <h2 id={`${id}-h`}>{title}</h2>
      {note ? <p className="small muted">{note}</p> : null}
      {children}
    </Card>
  );
}

/** a labelled line of examples */
function Line({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div style={{ marginTop: 14 }}>
      <h3 className="small muted" style={{ margin: '0 0 6px', fontWeight: 600 }}>
        {name}
      </h3>
      <div className="row" style={{ flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {children}
      </div>
    </div>
  );
}

/** the Ratio table tool's picture (views.js TOOL_PICS) */
const RATIO_TABLE = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 12h18M9 5v14M15 5v14"/>';

function Icons() {
  return (
    <Section id="icons" title="Icon" note="Every icon (src/shell/icons.ts and the breadcrumbs' line icons), 20 px.">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 10 }}>
        {ICON_NAMES.map((n) => (
          <div key={n} className="small muted" style={{ display: 'grid', justifyItems: 'center', gap: 4 }}>
            <span style={{ color: 'var(--ink)' }}>
              <Icon name={n} />
            </span>
            {n}
          </div>
        ))}
      </div>
      <Line name="Sizes 16, 18, 22; the star filled">
        <Icon name="star" size={16} />
        <Icon name="star" size={18} />
        <Icon name="star" size={22} />
        <Icon name="star" size={22} filled />
      </Line>
      <Line name="A drawing of its own (a tool with no icon in the shared set), 22">
        <Icon drawing={RATIO_TABLE} size={22} />
      </Line>
    </Section>
  );
}

function Buttons() {
  const [pressed, setPressed] = useState(false);
  return (
    <Section id="buttons" title="Button, ButtonRow, ButtonLink">
      <Line name="Default size: default, primary, ghost">
        <Button>Default</Button>
        <Button variant="primary">Primary</Button>
        <Button variant="ghost">Ghost</Button>
      </Line>
      <Line name="Small: default, primary, ghost">
        <Button size="sm">Default</Button>
        <Button size="sm" variant="primary">
          Primary
        </Button>
        <Button size="sm" variant="ghost">
          Ghost
        </Button>
      </Line>
      <Line name="With an icon; as links">
        <Button icon="timer" href="#buttons">
          Race the computer
        </Button>
        <Button size="sm" icon="calendar" href="#buttons">
          Past puzzles
        </Button>
        <Button variant="primary" icon="bookmark">
          Print it
        </Button>
      </Line>
      <Line name="Disabled: each variant, and a link (aria-disabled)">
        <Button disabled>Default</Button>
        <Button variant="primary" disabled>
          Primary
        </Button>
        <Button variant="ghost" disabled>
          Ghost
        </Button>
        <Button size="sm" href="#buttons" disabled>
          A link
        </Button>
      </Line>
      <Line name="Pressed (aria-pressed): press it">
        <Button size="sm" variant="ghost" icon="book" pressed={pressed} onClick={() => setPressed(!pressed)}>
          {pressed ? 'Pressed' : 'Not pressed'}
        </Button>
      </Line>
      <Line name="Keyboard focus (the ring app.css draws)">
        <Button variant="primary" id="focus-demo">
          Focused
        </Button>
        <Button id="focus-demo-2">Default</Button>
      </Line>
      <Line name="A row of buttons, centered">
        <div style={{ flex: '1 1 100%' }}>
          <ButtonRow center>
            <Button variant="primary">Try again</Button>
            <Button href="#buttons">Home</Button>
          </ButtonRow>
        </div>
      </Line>
      <Line name="A link to another site: opens in a new tab">
        <Button size="sm" href="https://homework.cpm.org/" external>
          Homework help ↗
        </Button>
      </Line>
      <Line name="ButtonLink, inside a sentence and small">
        <p style={{ margin: 0 }}>
          Busy day: today’s goal is 5. <ButtonLink>Undo</ButtonLink>
        </p>
        <p className="small muted" style={{ margin: 0 }}>
          3 units done for now <ButtonLink small>Show them</ButtonLink>
        </p>
      </Line>
    </Section>
  );
}

function Cards() {
  return (
    <Section
      id="cards"
      title="Card"
      note="Default, tight and empty (cards inside a card, to compare), a card that is a link, and one in a book's color."
    >
      <div className="grid">
        <Card>
          <h3>Default</h3>
          <p className="muted small">22 by 24 px of padding.</p>
          <ButtonRow>
            <Button size="sm">An action</Button>
          </ButtonRow>
        </Card>
        <Card variant="tight">
          <h3>Tight</h3>
          <p className="muted small">14 by 16 px; buttons line up along the bottom in a grid.</p>
          <ButtonRow>
            <Button size="sm">An action</Button>
          </ButtonRow>
        </Card>
        <Card variant="empty">
          <h3>Empty</h3>
          <p className="muted">Nothing to show yet.</p>
          <Button variant="primary" href="#cards">
            Home
          </Button>
        </Card>
      </div>
      <Card className="cpm-now" courseHue={150}>
        <div className="small muted">Core Connections, Course 2 · Chapter 3</div>
        <h3 style={{ margin: '2px 0 4px' }}>A card in a book’s color (CPM’s In class now)</h3>
        <ButtonRow>
          <Button variant="primary" size="sm">
            Today’s homework
          </Button>
        </ButtonRow>
      </Card>
      <div className="help-grid">
        <Card href="#cards" className="help-card">
          <span className="help-ic">
            <Icon name="home" size={22} />
          </span>
          <span>
            <b>A card that is a link</b>
            <span className="small muted">The whole card opens its page (Help)</span>
          </span>
        </Card>
      </div>
    </Section>
  );
}

function Chips() {
  const [subject, setSubject] = useState('all');
  const [later, setLater] = useState(true);
  return (
    <Section id="chips" title="Chip, ChipButton">
      <Line name="Chip: default, up, down, levels 1 to 4">
        <Chip>3 skills</Chip>
        <Chip tone="up">Up a level</Chip>
        <Chip tone="down">Down a level</Chip>
        <Chip level={1}>Familiar</Chip>
        <Chip level={2}>Proficient</Chip>
        <Chip level={3}>Mastered</Chip>
        <Chip level={4}>Gold</Chip>
      </Line>
      <Line name="Level: a skill's dots, 0 to 4, then big; in a skill link">
        {[0, 1, 2, 3, 4].map((l) => (
          <Level key={l} level={l} />
        ))}
        <Level level={3} big />
        <ChipButton href="#chips">
          <Level level={2} />
          {' Add negative numbers'}
        </ChipButton>
      </Line>
      <Line name="ChipButton: links">
        <ChipButton href="#chips">slope</ChipButton>
        <ChipButton href="#chips">y-intercept</ChipButton>
      </Line>
      <Line name="A filter (pressed fills it): press one">
        {['all', 'Number', 'Algebra', 'Geometry'].map((s) => (
          <ChipButton key={s} pressed={s === subject} onClick={() => setSubject(s)}>
            {s === 'all' ? 'All subjects' : s}
          </ChipButton>
        ))}
      </Line>
      <Line name="With an icon; pressed and not; disabled">
        <ChipButton icon="bookmark" pressed={later} onClick={() => setLater(!later)}>
          {later ? 'Saved to study later' : 'Study later'}
        </ChipButton>
        <ChipButton icon="send">Share</ChipButton>
        <ChipButton disabled>Next level</ChipButton>
      </Line>
    </Section>
  );
}

function Fields() {
  return (
    <Section id="fields" title="Field">
      <Field
        id="g-user"
        label="Username"
        help="Not your full name. Nobody else sees it."
        autoComplete="off"
        placeholder="3–20 letters, numbers, - or _"
      />
      <Field id="g-email" label="Email" optional type="email" placeholder="A parent’s email is fine" />
      <Field id="g-grade" kind="select" label="Grade" help="Practice starts at your level." defaultValue="7">
        <option value="6">Grade 6</option>
        <option value="7">Grade 7</option>
        <option value="8">Grade 8</option>
      </Field>
      <Field id="g-reqs" kind="textarea" rows={3} label="Requirements" help="One per line." />
      <Field
        id="g-pin"
        label="PIN"
        type="text"
        defaultValue="12"
        help="Four numbers."
        error="That PIN is too short. Use four numbers."
      />
      <Field id="g-off" label="Disabled" type="text" disabled defaultValue="Can’t be changed" />
      <SearchBox id="g-find" label="Find a course" placeholder="Find a course: “7th”, “algebra”, “geometry”…" />
      <Card as="form" className="cpm-pick" onSubmit={(ev) => ev.preventDefault()}>
        <h3>A small form: labels around their lists, in a row, its button flush below</h3>
        <div className="cpm-pick-row">
          <Field wrapped kind="select" id="g-book" label="Book" defaultValue="cc2">
            <option value="cc1">Core Connections, Course 1</option>
            <option value="cc2">Core Connections, Course 2</option>
          </Field>
          <Field wrapped kind="select" id="g-lesson" label="Lesson">
            <optgroup label="Chapter 1: Introduction and Probability">
              <option value="1.1.1">1.1.1 Analyzing Data and Using Variables</option>
              <option value="1.1.2">1.1.2 Investigating Integers</option>
            </optgroup>
          </Field>
        </div>
        <ButtonRow flush>
          <Button variant="primary" size="sm" type="submit">
            Save my class lesson
          </Button>
        </ButtonRow>
      </Card>
    </Section>
  );
}

function Settings() {
  const [read, setRead] = useState(true);
  const [size, setSize] = useState('m');
  const [len, setLen] = useState('10');
  return (
    <Card as="section" className="set-card" labelledBy="settings-h" id="settings">
      <h2 id="settings-h">Switch, SegmentedRow, Segmented</h2>
      <Switch
        id="g-read"
        label="Read questions aloud"
        help="Each new question is read out."
        checked={read}
        onChange={setRead}
      />
      <Switch id="g-saver" label="Data saver" checked={false} />
      <SegmentedRow
        id="g-size"
        label="Text size"
        help="For every page."
        options={[
          { value: 's', label: 'A', ariaLabel: 'Smaller' },
          { value: 'm', label: 'A', ariaLabel: 'Normal' },
          { value: 'l', label: 'A+', ariaLabel: 'Larger' },
        ]}
        value={size}
        onChange={setSize}
      />
      <SegmentedRow
        id="g-lang"
        label="Language"
        options={[
          { value: 'en', label: 'English' },
          { value: 'es', label: 'Español', lang: 'es' },
        ]}
        value="en"
      />
      <div className="set-row">
        <span className="set-label" id="g-len-l">
          Segmented alone
        </span>
        <Segmented
          labelledBy="g-len-l"
          options={['5', '10', '20'].map((v) => ({ value: v, label: v }))}
          value={len}
          onChange={setLen}
        />
      </div>
    </Card>
  );
}

function TabsDemo() {
  const [on, setOn] = useState('#/settings');
  return (
    <Section
      id="tabs"
      title="Tabs"
      note="Links between sibling pages, the page on screen filled (aria-current); then a tablist narrowing one page's list (aria-selected)."
    >
      <div
        onClickCapture={(ev) => {
          const a = ev.target instanceof Element ? ev.target.closest('a') : null;
          if (a) {
            ev.preventDefault();
            setOn(a.getAttribute('href') ?? '');
          }
        }}
      >
        <Tabs
          label="Your profile and settings"
          className="me-tabs"
          current={on}
          tabs={[
            { href: '#/profile', label: 'Profile' },
            { href: '#/settings', label: 'Settings' },
          ]}
        />
        <Tabs
          role="tablist"
          label="Show"
          current={on.startsWith('#/courses') ? on : '#/courses'}
          tabs={[
            { href: '#/courses', label: 'All' },
            { href: '#/courses/saved', label: 'Saved' },
          ]}
        />
      </div>
    </Section>
  );
}

function Overlays() {
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [wide, setWide] = useState(false);
  return (
    <Section
      id="overlays"
      title="Sheet, Dialog, Toast"
      note="Open each: focus moves in, Esc closes and focus comes back, a click outside closes."
    >
      <ButtonRow>
        <Button id="open-sheet" expanded={sheet} controls="g-sheet" onClick={() => setSheet(!sheet)}>
          Open the sheet
        </Button>
        <Button id="open-dialog" onClick={() => setDialog(true)}>
          Open a dialog
        </Button>
        <Button id="open-wide" onClick={() => setWide(true)}>
          Open the wide dialog
        </Button>
        <Button id="open-toast" onClick={() => toast('Saved to your home page')}>
          Show a toast
        </Button>
      </ButtonRow>
      <Line name="The toast, drawn in place">
        {/* a transform makes this box the toast's frame: it sits at its bottom (higher on a phone, above the tab bar) */}
        <div style={{ position: 'relative', transform: 'translateZ(0)', height: 200, flex: '1 1 100%' }}>
          <Toast>Saved to your home page</Toast>
        </div>
      </Line>
      <Sheet open={sheet} onClose={() => setSheet(false)} id="g-sheet" label="More pages">
        <div className="more-a">
          <div className="more-pages">
            {(
              [
                ['school', 'Family and class', 'Progress for everyone you help'],
                ['person', 'Profile', 'Your account, and who is learning'],
                ['settings', 'Settings', 'Theme, text size and more'],
              ] as const
            ).map(([ic, name, what]) => (
              <a key={name} className="more-page" href="#overlays">
                <span className="more-ic">
                  <Icon name={ic} />
                </span>
                <span>
                  <b>{name}</b>
                  <small>{what}</small>
                </span>
              </a>
            ))}
          </div>
        </div>
        <div className="more-b">
          <section className="more-sec">
            <h3 className="more-h">Recent</h3>
            <ul className="more-links">
              <li>
                <a href="#overlays">Fractions</a>
              </li>
              <li>
                <a href="#overlays">Graphing calculator</a>
              </li>
            </ul>
          </section>
        </div>
      </Sheet>
      <Dialog open={dialog} onClose={() => setDialog(false)} id="g-dialog" title="Keyboard shortcuts">
        <p className="muted">A panel with a heading and Close. On a phone it rises from the bottom.</p>
        <ButtonRow>
          <Button variant="primary" onClick={() => setDialog(false)}>
            Done
          </Button>
        </ButtonRow>
      </Dialog>
      <Dialog open={wide} onClose={() => setWide(false)} wide label="The picture, larger">
        <div className="zoom-body" style={{ color: 'var(--ink)', display: 'grid', placeItems: 'center' }}>
          <Icon name="shapes" size={160} />
        </div>
        <ButtonRow center>
          <Button variant="primary" onClick={() => setWide(false)}>
            Close
          </Button>
        </ButtonRow>
      </Dialog>
    </Section>
  );
}

/** the practice player's parts: the dots, the keypad, the number line */
function Player() {
  const [math, setMath] = useState(false);
  const [open, setOpen] = useState(true);
  const [typed, setTyped] = useState('');
  const [at, setAt] = useState<number | null>(null);
  const line = { min: -30, max: 20, step: 1, label: 10, start: -5 };
  return (
    <Section
      id="player"
      title="QuestionDots, Keypad, NumberLine"
      note="The practice player's parts: a dot for each question, the number keypad, and the number line to answer on."
    >
      <Line name="Dots: a new set, part way (right, right after a hint, missed), the last one">
        <QuestionDots marks={['', '', '', '', '', '', '']} current={0} />
        <QuestionDots marks={['right', 'hinted', 'wrong', '', '', '', '']} current={3} />
        <QuestionDots marks={['right', 'right', 'right', 'hinted', 'right', 'right', '']} current={6} />
      </Line>
      <Line name="Keypad">
        <Button size="sm" pressed={math} onClick={() => setMath(!math)}>
          Powers and roots
        </Button>
        <Button size="sm" pressed={!open} onClick={() => setOpen(!open)}>
          Closed
        </Button>
        <span className="small muted">Typed: {typed || 'nothing yet'}</span>
      </Line>
      <div style={{ maxWidth: 360, marginTop: 10 }}>
        <Keypad
          math={math}
          open={open}
          undoEmpty={!typed}
          onKey={(k) => setTyped(k === 'clear' ? '' : k === 'undo' || k === 'del' ? typed.slice(0, -1) : typed + k)}
        />
      </div>
      <Line name="Number line: click, drag or use the arrow keys">
        <NumberLine spec={line} value={at} onChange={setAt} />
      </Line>
      <Line name="Answered right, answered wrong, and on a phone">
        <NumberLine spec={line} value={11} done ok />
        <NumberLine spec={line} value={-12} done />
        <NumberLine spec={line} value={3} narrow />
      </Line>
    </Section>
  );
}

function Gallery() {
  const saved = new URLSearchParams(location.search).get('theme');
  const [theme, setTheme] = useState<Theme>(isTheme(saved) ? saved : 'device');
  useLayoutEffect(() => applyTheme(theme), [theme]);
  return (
    <>
      <div className="row between" style={{ flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>UI kit</h1>
        <Segmented
          label="Theme"
          options={THEMES}
          value={theme}
          onChange={(v) => {
            if (isTheme(v)) setTheme(v);
          }}
        />
      </div>
      <p className="muted">
        The shared components in src/ui, each drawing the markup and classes the old screens write by hand.
      </p>
      <Icons />
      <Buttons />
      <Cards />
      <Chips />
      <Fields />
      <Settings />
      <TabsDemo />
      <Overlays />
      <Player />
    </>
  );
}

const main = document.getElementById('main');
if (main) createRoot(main).render(<Gallery />);
