#!/usr/bin/env node
/* Builds public/procademy-offline.html: the whole of Procademy in one file, which opens with a double-click and
   works with no internet and no server. Save it anywhere (a laptop, a USB stick) and open it in a browser.

   It runs the app's "offline" build (vite build --mode offline: one bundle, every tool and asset inlined, see
   vite.config.mts) and puts it inside the page: the bundle as one module script, the stylesheet with its fonts
   as data, boot.js, and the tutor's worker as text. The security policy stays: inline scripts are allowed only
   by their SHA-256 hashes, so these run and nothing else inline can. tests/run.sh runs this before every push.
     node tools/build-offline.mts       writes public/procademy-offline.html
   Without the internet the courses, practice, progress and drawings all work; the AI tutor, pictures and
   the readers for attached photos and PDFs need the internet when they are used. */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'procademy-offline.html');
const BUILD = path.join(ROOT, 'node_modules', '.procademy-offline');
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// a script inside a page must not contain "</script" or "<!--"; neither changes what the code means here
// (in a module "<!--" can only be inside a string, where "<\!--" reads the same)
const safeJs = (s: string) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const hashOf = (s: string) => `'sha256-${crypto.createHash('sha256').update(s, 'utf8').digest('base64')}'`;

const vite = spawnSync(
  path.join(ROOT, 'node_modules', '.bin', 'vite'),
  ['build', '--mode', 'offline', '--logLevel', 'error'],
  { cwd: ROOT, encoding: 'utf8' },
);
if (vite.status !== 0) throw new Error('vite build --mode offline failed:\n' + vite.stdout + vite.stderr);

let html = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');
const built = (f: string) => fs.readFileSync(path.join(BUILD, f), 'utf8');
const entry = /<script type="module" crossorigin src="\.\/(assets\/[\w.-]+\.js)"><\/script>\n?/.exec(html);
const style = /<link rel="stylesheet" crossorigin href="\.\/(assets\/[\w.-]+\.css)">\n?/.exec(html);
if (!entry || !style) throw new Error('the offline build has no module entry or stylesheet in its index.html');
const bundle = built(entry[1]!),
  css = built(style[1]!);
if (/\bimport\(`\.\//.test(bundle)) throw new Error('the offline bundle still imports separate chunks');
if (/<\/style/i.test(css)) throw new Error('the stylesheet contains </style');
if (/url\((?!["']?(data:|#))/.test(css)) throw new Error('the stylesheet still points at a file');
const boot = read('src/shell/boot.js'),
  worker = read('src/tutor/tutor-worker.js');

// the build is named by what went into it, so the file only changes when the site does
const build = crypto.createHash('sha256').update([bundle, css, boot, worker].join('\n')).digest('hex').slice(0, 10);

const inline: string[] = []; // the text of every inline script, for the policy
const tag = (code: string, type?: string) => {
  const c = safeJs(code);
  inline.push(c);
  return `<script${type ? ` type="${type}"` : ''}>${c}</script>\n`;
};

// before the app: boot.js (the theme, before the first paint), then what this file needs to know about itself
html = html.replace(
  /<script src="src\/shell\/boot\.js"><\/script>\n?/,
  () =>
    tag(`/* src/shell/boot.js */\n${boot}`) +
    tag(
      `window.PROCADEMY_OFFLINE = ${JSON.stringify({ build })};\nwindow.PROCADEMY_WORKER = ${JSON.stringify(worker)};`,
    ),
);
if (inline.length !== 2) throw new Error('index.html has no src/shell/boot.js script');
html = html
  .replace(entry[0], () => tag(bundle, 'module'))
  .replace(style[0], () => `<style>\n${css}\n</style>\n`)
  .replace(
    /<link rel="icon" href="icon.svg" type="image\/svg\+xml">/,
    `<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(read('public/icon.svg')).toString('base64')}" type="image/svg+xml">`,
  )
  .replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '');

// the policy: the same as the site's, plus exactly these inline scripts
const before = html;
html = html.replace(
  /(http-equiv="Content-Security-Policy" content="[^"]*?script-src [^;"]*)/,
  `$1 ${inline.map(hashOf).join(' ')}`,
);
if (html === before) throw new Error('index.html has no script-src in its Content-Security-Policy');
html = html.replace(
  'scripts only from this site and the pinned libraries on jsDelivr, never inline;',
  'scripts only from this file (each allowed by its SHA-256 hash) and the pinned libraries on jsDelivr;',
);
html = html.replace(
  '<meta charset="utf-8">',
  `<meta charset="utf-8">\n<!-- Procademy, the whole site in one file (build ${build}). Made by tools/build-offline.mts from the files in the repository; edit those, not this. -->\n<meta name="procademy-build" content="${build}">`,
);
const markup = html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, '');
for (const ref of markup.matchAll(/(?:src|href)="(?!data:|#|https?:|mailto:)([^"]+)"/g))
  throw new Error('still points at a file: ' + ref[1]);

fs.writeFileSync(OUT, html);
console.log(
  `procademy-offline.html: ${(html.length / 1024 / 1024).toFixed(1)} MB, ${inline.length} scripts, build ${build}`,
);
