/* Tools (#/tools): the tools used lately (the latest first), the others that fit what the learner is studying, then
   every tool in groups.
   The list of tools, their examples and what the learner studies stay in views.js (VIEWS._h), which search and
   All pages read too. */
import type { ReactNode } from 'react';
import type { LegacyTool } from '../legacy-globals.d.ts';
import { Card, Icon } from '../ui/index.ts';

/** a style attribute written as it is (React would write margin-top:-4px as margin-top: -4px;) */
const styleAttr = (css: string) => (el: HTMLElement | null) => {
  el?.setAttribute('style', css);
};

/** one tool's card; again: the same tool is in its group below; why: what it fits */
function ToolCard({
  tool: [key, href, name, line, icon],
  again,
  why,
}: {
  tool: LegacyTool;
  again?: boolean;
  why?: string;
}) {
  const example = VIEWS._h.toolTry(key);
  return (
    <Card className="tool-card">
      <span className="tool-ic">
        <Icon {...(icon.startsWith('<') ? { drawing: icon } : { name: icon })} size={22} />
      </span>
      <span className="tool-text">
        <a className={again ? 'tool again' : 'tool'} href={href}>
          <b>{name}</b>
        </a>
        <span className="small muted">{line}</span>
        {example && <a className="tool-try" href={example[1]}>{`Try ${example[0]} →`}</a>}
        {why && <span className="tiny muted tool-why">{`For ${why}`}</span>}
      </span>
    </Card>
  );
}

function ToolGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className="section-title">
        <h2>{title}</h2>
      </div>
      <div className="grid tools fit">{children}</div>
    </>
  );
}

export function ToolsScreen() {
  const H = VIEWS._h;
  const by = Object.fromEntries(H.toolList().map((t) => [t[0], t]));
  // the tools opened lately come first, the latest first; a tool for what you're studying that you just used is
  // listed there, and not again under it
  const used = H.usedTools()
    .filter((k) => by[k])
    .slice(0, 4);
  const fits = H.studyTools();
  const why = Object.fromEntries(fits);
  const study = fits.filter(([k]) => by[k] && !used.includes(k));
  const groups: [string, string[]][] = [
    ['Calculators', ['calc', 'graph']],
    ['Numbers, fractions and ratios', ['fractions', 'integers', 'ratios', 'percent', 'numbers', 'measure']],
    ['Shapes, data and chance', ['shapes', 'geometry', 'data', 'chance']],
    ['Equations', ['tiles', 'steps', 'setup']],
    ['Time, money and place value', ['clock', 'money', 'blocks', 'times']],
    ['Practice and play', H.playKeys()],
    ['Music', ['piano', 'metronome', 'notecards']],
    ['Science and family', ['lab', 'scouts', 'calendar']],
  ];
  return (
    <>
      <h1>Tools</h1>
      <p className="muted" ref={styleAttr('margin-top:-4px')}>
        Hands-on tools for working things out, exploring ideas and practicing.
      </p>
      {used.length > 0 && (
        <ToolGroup title="Used recently">
          {used.map((k) => (
            <ToolCard key={k} tool={by[k]!} again why={why[k]} />
          ))}
        </ToolGroup>
      )}
      {study.length > 0 && (
        <ToolGroup title="For what you’re studying">
          {study.map(([k, fit]) => (
            <ToolCard key={k} tool={by[k]!} again why={fit} />
          ))}
        </ToolGroup>
      )}
      {groups.map(([title, keys]) => (
        <ToolGroup key={title} title={title}>
          {keys
            .filter((k) => by[k])
            .map((k) => (
              <ToolCard key={k} tool={by[k]!} />
            ))}
        </ToolGroup>
      ))}
    </>
  );
}
