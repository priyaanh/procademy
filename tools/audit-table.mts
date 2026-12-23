#!/usr/bin/env node
/**
 * `bun audit` for every folder with a bun.lock, as one Markdown table. Changes nothing. CI's build job writes it to
 * the run's summary page; the bun-update skill (.claude/skills/bun-update) ends its report with it.
 *
 *   node tools/audit-table.mts                  the table
 *   node tools/audit-table.mts --save=<file>    also keep these findings, to compare later
 *   node tools/audit-table.mts --since=<file>   add the findings gone since <file> was saved
 *
 * One row per advisory: the folder, the package and the version installed, the severity, the advisory, what it is,
 * which of the folder's own dependencies bring it in (`bun why`, leaving out peer links), and what would fix it
 * (`bun audit fix --dry-run`): a fix bun can make now, the version it needs and what holds it back (a dependent's
 * range, or a copy bundled inside another package), or no fixed release at all. A folder bun audit could not check
 * (no network, the advisory service down) says so, rather than passing as clean.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

type Advisory = { id: number; url: string; title: string; severity: string; vulnerable_versions: string };
type Blocker = { dependent: string; range: string; bundled: boolean };
type DryRun = {
  fixes?: { name: string; from: string; to: string; downgrade: boolean; newerThanMinimumReleaseAge?: boolean }[];
  blocked?: { name: string; from: string; to: string; blockers: Blocker[] }[];
  unfixable?: { name: string; from: string; advisories: string[] }[];
};
type Row = {
  where: string;
  pkg: string;
  installed: string;
  severity: string;
  advisory: string;
  url: string;
  problem: string;
  through: string;
  fix: string;
};

const args = process.argv.slice(2);
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const folders = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter((f) => path.basename(f) === 'bun.lock' && !f.includes('node_modules/'))
  .map((f) => path.dirname(f));

const run = (cwd: string, ...a: string[]) => {
  const r = spawnSync('bun', a, { cwd: path.join(root, cwd), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return `${r.stdout ?? ''}${r.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
};
const json = <T,>(text: string): T => JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1) || '{}');
const label = (dir: string) => (dir === '.' ? 'site' : dir);
const cell = (s: string) => s.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const SEVERITY = ['critical', 'high', 'moderate', 'low', 'info'];

/** the versions installed, and the folder's own dependencies that bring the package in */
const why = (dir: string, name: string, rootName: string) => {
  const installed = new Set<string>();
  const through = new Set<string>();
  let chain: { text: string; peer: boolean }[] = [];
  for (const line of run(dir, 'why', name).split('\n')) {
    const top = /^(\S+)@(\S+)$/.exec(line);
    if (top && top[1] === name) {
      installed.add(top[2]!);
      chain = [];
      continue;
    }
    const at = line.search(/[├└]─ /);
    if (at < 0) continue;
    const depth = (at - 2) / 3 + 1;
    const content = line.slice(at + 3).replace(/ \(requires .*\)$/, '');
    const peer = /^(optional )?peer /.test(content);
    const text = content.replace(/^((dev|optional|peer) )+/, '');
    chain = chain.slice(0, depth - 1);
    chain.push({ text, peer });
    if (text === rootName && !chain.some((c) => c.peer)) {
      through.add(chain.length === 1 ? 'direct dependency' : chain[chain.length - 2]!.text);
    }
  }
  return { installed: [...installed].join(', '), through: [...through].join(', ') || '?' };
};

const fixOf = (dry: DryRun, name: string) => {
  const blocked = dry.blocked?.find((b) => b.name === name);
  if (blocked) {
    const bundled = blocked.blockers.filter((b) => b.bundled).map((b) => b.dependent);
    const ranges = blocked.blockers.filter((b) => !b.bundled).map((b) => `${b.dependent} wants ${b.range}`);
    const more = ranges.length > 2 ? ` and ${ranges.length - 2} more` : '';
    return (
      `needs ${blocked.to}` +
      (bundled.length ? `; bundled inside ${bundled.join(', ')}` : '') +
      (ranges.length && !bundled.length ? `; held back by ${ranges.slice(0, 2).join(', ')}${more}` : '')
    );
  }
  const fix = dry.fixes?.find((f) => f.name === name && !f.downgrade);
  if (fix)
    return `\`bun audit fix\`: ${fix.from} -> ${fix.to}${fix.newerThanMinimumReleaseAge ? ' (a very new release)' : ''}`;
  if (dry.unfixable?.some((u) => u.name === name)) return 'no fixed release published';
  return 'see the advisory';
};

const rows: Row[] = [];
const clean: string[] = [];
for (const dir of folders) {
  const checked = /checked (\d+)/.exec(run(dir, 'audit'))?.[1];
  const raw = run(dir, 'audit', '--json');
  if (!raw.includes('{')) {
    clean.push(`${label(dir)}: **could not be checked**: ${cell(raw.split('\n').find(Boolean) ?? 'bun audit failed')}`);
    continue;
  }
  const found = json<Record<string, Advisory[]>>(raw);
  if (!Object.keys(found).length) {
    clean.push(`${label(dir)}: no known vulnerabilities${checked ? ` (${checked} packages checked)` : ''}`);
    continue;
  }
  const dry = json<DryRun>(run(dir, 'audit', 'fix', '--dry-run', '--json'));
  const rootName = JSON.parse(fs.readFileSync(path.join(root, dir, 'package.json'), 'utf8')).name;
  for (const [pkg, advisories] of Object.entries(found)) {
    const { installed, through } = why(dir, pkg, rootName);
    const fix = fixOf(dry, pkg);
    for (const a of advisories) {
      const advisory = /GHSA-[\w-]+/.exec(a.url)?.[0] ?? String(a.id);
      rows.push({
        where: label(dir),
        pkg,
        installed,
        severity: a.severity,
        advisory,
        url: a.url,
        problem: a.title,
        through,
        fix,
      });
    }
  }
  const count = (s: string) =>
    Object.values(found)
      .flat()
      .filter((a) => a.severity === s).length;
  const bySeverity = SEVERITY.map((s) => [s, count(s)] as const).filter(([, n]) => n);
  const total = Object.values(found).flat().length;
  clean.push(
    `${label(dir)}: ${total} advisories (${bySeverity.map(([s, n]) => `${n} ${s}`).join(', ')}) in ` +
      `${Object.keys(found).length} package(s)${checked ? `, of ${checked} checked` : ''}`,
  );
}

const key = (r: Row) => `${r.where} ${r.pkg} ${r.advisory}`;
const since = option('since');
const gone: Row[] = since
  ? (JSON.parse(fs.readFileSync(since, 'utf8')) as Row[])
      .filter((was) => !rows.some((r) => key(r) === key(was)))
      .map((was) => ({ ...was, installed: '-', fix: '**fixed this run**' }))
  : [];
const save = option('save');
if (save) fs.writeFileSync(save, JSON.stringify(rows, null, 2));

const order = (r: Row) => SEVERITY.indexOf(r.severity);
const sorted = rows.sort((a, b) => order(a) - order(b) || a.where.localeCompare(b.where) || a.pkg.localeCompare(b.pkg));
const table = [...sorted, ...gone];
if (table.length) {
  console.log('| Where | Package | Installed | Severity | Advisory | Problem | Comes in through | Fix |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of table) {
    const cells = [r.where, r.pkg, r.installed, r.severity, `[${r.advisory}](${r.url})`, r.problem, r.through, r.fix];
    console.log(`| ${cells.map(cell).join(' | ')} |`);
  }
  console.log('');
}
for (const line of clean) console.log(`- ${line}`);
if (gone.length) console.log(`- fixed this run: ${gone.length} advisories`);
