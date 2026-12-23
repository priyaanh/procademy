/**
 * Minor and patch updates for every package.json git tracks (the bun-update skill).
 *
 *   node .claude/skills/bun-update/scripts/npm-bumps.mts            report only
 *   node .claude/skills/bun-update/scripts/npm-bumps.mts --write    also rewrite the package.json files
 *
 *   --min-age-days=N   skip releases younger than N days (default 3), so a hijacked release has time to be caught
 *   --allow=a,b        no age rule for these packages (a security fix that can't wait)
 *   --dir=relay        only this folder (repeatable)
 *
 * A version moves to the newest stable release in its own line: the same major, and for 0.x the same minor, since
 * semver treats a 0.x minor as breaking. The pin style stays as it was ("1.2.3", "^1.2.3", "~1.2.3"). Majors,
 * deprecated releases and prereleases are reported, never taken. Afterwards, run `bun install` in each changed folder.
 *
 * The report ends with every breaking update not taken (majors, and minors of 0.x packages): where the package is
 * used, its version now and the newest, the majors in between, when the newest came out, and where to read about it.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

type Doc = {
  'dist-tags'?: { latest?: string };
  versions?: Record<string, { deprecated?: string }>;
  time?: Record<string, string>;
  repository?: string | { url?: string };
  homepage?: string;
};
type Ver = [number, number, number];

const args = process.argv.slice(2);
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const write = args.includes('--write');
const minAgeDays = Number(option('min-age-days') ?? 3);
const allow = new Set((option('allow') ?? '').split(',').filter(Boolean));
const onlyDirs = args.filter((a) => a.startsWith('--dir=')).map((a) => path.normalize(a.slice(6)));

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter((f) => path.basename(f) === 'package.json' && !f.includes('node_modules/'))
  .filter((f) => !onlyDirs.length || onlyDirs.includes(path.dirname(f)));

const parse = (v: string): Ver | null => {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const cmp = (a: Ver, b: Ver) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const sameLine = (a: Ver, b: Ver) => a[0] === b[0] && (a[0] !== 0 || a[1] === b[1]);
const daysOld = (iso: string | undefined) => (iso ? (Date.now() - Date.parse(iso)) / 86_400_000 : Infinity);
const newest = (vs: string[]) =>
  vs.reduce<string | null>((best, v) => (!best || cmp(parse(v)!, parse(best)!) > 0 ? v : best), null);

/** the package's source as a web address, for reading its release notes */
const sourceOf = (doc: Doc) => {
  const r = typeof doc.repository === 'string' ? doc.repository : doc.repository?.url;
  if (!r) return doc.homepage ?? '';
  const u = r
    .replace(/^git\+/, '')
    .replace(/^(git|ssh):\/\/(git@)?/, 'https://')
    .replace(/^git@github\.com:/, 'https://github.com/')
    .replace(/^github:/, 'https://github.com/')
    .replace(/\.git$/, '');
  return /^[\w.-]+\/[\w.-]+$/.test(u) ? `https://github.com/${u}` : u;
};
/** the release line a version belongs to: its major, or 0.minor for 0.x */
const lineOf = (v: Ver) => (v[0] === 0 ? `0.${v[1]}` : `${v[0]}`);

const docs = new Map<string, Promise<Doc>>();
const fetchDoc = (name: string) => {
  if (!docs.has(name)) {
    const id = name.startsWith('@') ? '@' + encodeURIComponent(name.slice(1)) : encodeURIComponent(name);
    docs.set(
      name,
      fetch(`https://registry.npmjs.org/${id}`, { signal: AbortSignal.timeout(60_000) }).then((r) => {
        if (!r.ok) throw new Error(`${name}: the registry answered ${r.status}`);
        return r.json() as Promise<Doc>;
      }),
    );
  }
  return docs.get(name)!;
};

const SECTIONS = ['dependencies', 'devDependencies', 'optionalDependencies'];
let toUpdate = 0;
let notes = 0;
const changedDirs: string[] = [];
const breaking: string[][] = [];

for (const file of files) {
  const full = path.join(root, file);
  let text = fs.readFileSync(full, 'utf8');
  const pkg = JSON.parse(text);
  const deps: [string, string][] = SECTIONS.flatMap((s) => Object.entries<string>(pkg[s] ?? {}));
  const lines: string[] = [];

  const results = await Promise.all(
    deps.map(async ([name, spec]) => {
      const m = /^([~^]?)(\d+\.\d+\.\d+)$/.exec(spec);
      if (!m) return { name, spec, skip: `"${spec}" is not a plain version: left alone` };
      const [, prefix, current] = m as unknown as [string, string, string];
      const cur = parse(current)!;
      const doc = await fetchDoc(name);
      const stable = Object.keys(doc.versions ?? {}).filter((v) => parse(v) && !doc.versions![v]!.deprecated);
      const latest = parse(doc['dist-tags']?.latest ?? '');
      const inLine = stable.filter((v) => {
        const p = parse(v)!;
        return sameLine(p, cur) && cmp(p, cur) > 0 && (!latest || !sameLine(latest, cur) || cmp(p, latest) <= 0);
      });
      const best = newest(inLine);
      const ripe = newest(inLine.filter((v) => allow.has(name) || daysOld(doc.time?.[v]) >= minAgeDays));
      const ahead = stable.filter((v) => {
        const p = parse(v)!;
        return cmp(p, cur) > 0 && !sameLine(p, cur) && (!latest || cmp(p, latest) <= 0);
      });
      const beyond = newest(ahead);
      const crossed = [
        ...new Set(
          ahead
            .map((v) => parse(v)!)
            .sort(cmp)
            .map(lineOf),
        ),
      ].join(', ');
      const out = beyond ? (doc.time?.[beyond] ?? '').slice(0, 10) : '';
      const bestAge = best ? daysOld(doc.time?.[best]) : 0;
      return { name, spec, prefix, current, best, ripe, beyond, bestAge, crossed, out, source: sourceOf(doc) };
    }),
  );

  for (const r of results) {
    if ('skip' in r) {
      lines.push(`  ${r.name.padEnd(32)} ${r.skip}`);
      notes++;
      continue;
    }
    const said: string[] = [];
    if (r.ripe) {
      said.push(`${r.current} -> ${r.ripe}`);
      toUpdate++;
      if (write) {
        const quoted = (s: string) => JSON.stringify(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        text = text.replace(new RegExp(`(${quoted(r.name)}\\s*:\\s*)${quoted(r.spec)}`, 'g'), (_, key) => {
          return key + JSON.stringify(r.prefix + r.ripe);
        });
      }
    } else if (r.best || r.beyond) said.push(r.current);
    if (r.best && r.best !== r.ripe) {
      said.push(`(${r.best} is ${r.bestAge.toFixed(1)} days old: held back; --allow=${r.name} to take it)`);
      notes++;
    }
    if (r.beyond) {
      const kind = parse(r.current)![0] === 0 && parse(r.beyond)![0] === 0 ? 'a breaking 0.x update' : 'a major';
      said.push(`(${r.beyond} is ${kind}: not taken)`);
      notes++;
      breaking.push([file, r.name, `${r.current} -> ${r.beyond}`, `crosses ${r.crossed}`, r.out, r.source]);
    }
    if (said.length) lines.push(`  ${r.name.padEnd(32)} ${said.join('  ')}`);
  }

  console.log(`${file}${lines.length ? '' : '  (up to date)'}`);
  for (const line of lines) console.log(line);
  if (write && text !== fs.readFileSync(full, 'utf8')) {
    fs.writeFileSync(full, text);
    changedDirs.push(path.dirname(file));
  }
}

console.log('\nBreaking updates not taken (majors, and minors of 0.x packages):');
if (!breaking.length) console.log('  none');
const widths = breaking.reduce((w, row) => row.map((c, i) => Math.max(c.length, w[i] ?? 0)), [] as number[]);
for (const row of breaking) console.log(`  ${row.map((c, i) => c.padEnd(widths[i]!)).join('  ')}`.trimEnd());

console.log(
  `\n${toUpdate} to update, ${notes} note(s).` +
    (minAgeDays > 0 ? ` Releases younger than ${minAgeDays} day(s) are held back.` : '') +
    (write ? `\nRewrote package.json in: ${changedDirs.join(', ') || 'none'}. Now run bun install in each.` : ''),
);
