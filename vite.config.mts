import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { APP_PORT, deviceViews } from './tools/device-views.mts';

/*
 * Layout: index.html is the entry; public/ is served at the site root as it is (sw.js, the manifest, icons,
 * privacy.html, the offline file); src/ holds the app, which src/main.ts loads.
 *
 * Two builds:
 *  - the website (vite build → dist/): the app bundled, each lazily loaded tool in its own file, and public/
 *    sw.js given the list of every built file to keep for offline use;
 *  - mode "offline" (tools/build-offline.mts): one bundle with everything inlined, which the tool puts inside
 *    a single page that opens from disk.
 * boot.js is the one plain script left: it runs in <head> to set the theme before the first paint, so it is
 * copied as it is and every non-module tag in index.html is kept away from Vite.
 */

const PLAIN = ['src/shell/boot.js'];
export const OFFLINE_OUT = 'node_modules/.procademy-offline';

const LOCAL_REF = /^(?!(?:[a-z][a-z0-9+.-]*:|\/\/|#))/i;

function markPlainTags(html: string): string {
  return html.replace(/<(script|link)\b([^>]*)>/gi, (tag, name: string, attrs: string) => {
    if (/\btype\s*=\s*["']module["']/i.test(attrs) || /\bvite-ignore\b/.test(attrs)) return tag;
    const ref = /\b(?:src|href)\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1];
    if (ref === undefined || !LOCAL_REF.test(ref)) return tag;
    return `<${name} vite-ignore${attrs}>`;
  });
}

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

// kept out of the offline copy: the worker itself, the 7 MB one-file build, and files the site never loads
const NOT_CACHED = /^(sw\.js|procademy-offline\.html|badges\/)/;

function plainFiles(): Plugin {
  let root = '';
  let outDir = '';
  return {
    name: 'procademy-plain-files',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    // served exactly as they are on disk (the dev server would otherwise treat them as modules)
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let path: string;
        try {
          path = decodeURIComponent(new URL(req.url ?? '/', 'http://dev').pathname).slice(1);
        } catch {
          return next();
        }
        if (!PLAIN.includes(path)) return next();
        res.setHeader('Content-Type', 'text/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(readFileSync(resolve(root, path)));
      });
    },
    transformIndexHtml: { order: 'pre', handler: markPlainTags },
    closeBundle() {
      for (const file of PLAIN) cpSync(file, resolve(outDir, file));
    },
  };
}

function offlineShell(): Plugin {
  let outDir = '';
  return {
    name: 'procademy-sw-shell',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      order: 'post',
      handler() {
        const swPath = join(outDir, 'sw.js');
        const files = walk(outDir)
          .map((f) => relative(outDir, f).split(sep).join('/'))
          .filter((f) => !NOT_CACHED.test(f))
          .sort();
        const hash = createHash('sha256');
        for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)));
        const sw = readFileSync(swPath, 'utf8');
        const marker = /\[\s*\/\* build:shell \*\/\s*\]/; // a formatter may put the comment on its own line
        if (!marker.test(sw) || !sw.includes("'procademy-dev'"))
          throw new Error('build: public/sw.js has no build:shell marker or dev VERSION');
        const shell = ['./', ...files.map((f) => './' + f)];
        writeFileSync(
          swPath,
          sw
            .replace(marker, JSON.stringify(shell))
            .replace("'procademy-dev'", `'procademy-b${hash.digest('hex').slice(0, 10)}'`),
        );
      },
    },
  };
}

// Vite drops the vite-ignore attribute but leaves the space in front of it
function tidyIgnoredTags(): Plugin {
  return {
    name: 'procademy-tidy-ignored-tags',
    transformIndexHtml: { order: 'post', handler: (html) => html.replace(/<(script|link) {2}(?=\S)/gi, '<$1 ') },
  };
}

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  // the version shown under the name in the sidebar: CI's build passes the version this commit will be released as
  // (tools/next-version.mts); elsewhere it is the last release's, from package.json
  const version = process.env.APP_VERSION || JSON.parse(readFileSync('package.json', 'utf8')).version;
  return {
    base: './',
    define: { __APP_VERSION__: JSON.stringify(version) },
    publicDir: offline ? false : 'public',
    // React's automatic JSX runtime, compiled by Vite's own oxc: no @vitejs/plugin-react, whose Fast Refresh
    // preamble is an inline script the security policy (index.html) refuses
    oxc: { jsx: { runtime: 'automatic', importSource: 'react' } },
    plugins: [tailwindcss(), plainFiles(), tidyIgnoredTags(), deviceViews(), ...(offline ? [] : [offlineShell()])],
    build: {
      outDir: offline ? OFFLINE_OUT : 'dist',
      emptyOutDir: true,
      target: 'es2020',
      // the tutor's worker stays a file: the security policy allows workers from 'self' and blob:, never data:
      assetsInlineLimit: (file: string) => (file.endsWith('.js') ? false : offline ? true : undefined),
      // the courses are all in the main bundle until they load on demand
      chunkSizeWarningLimit: 5000,
      ...(offline
        ? {
            cssCodeSplit: false,
            modulePreload: false,
            rollupOptions: { output: { inlineDynamicImports: true } },
          }
        : {}),
    },
    // index.html is the only entry; without this the dependency scan also crawls the test pages
    optimizeDeps: { entries: ['index.html'] },
    // the dev site, always on (launchd), with its phone and iPad views beside it (tools/device-views.mts)
    server: {
      port: APP_PORT,
      strictPort: true,
      // what the tests and builds write is not an edit: without this, each run reloads every open page, mid-question
      watch: {
        ignored: ['**/.playwright/**', '**/.parity/**', '**/dist/**', '**/public/procademy-offline.html'],
      },
    },
  };
});
