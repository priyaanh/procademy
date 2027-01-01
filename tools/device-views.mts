/*
 * Three always-on localhosts, one Vite process: the dev site as it is (http://localhost:43127, a computer), and in a
 * phone-sized frame (http://localhost:43128) and an iPad-sized one (http://localhost:43129), each the real site,
 * live as code changes. The two frames are tools/device-view.html, filled in for each device and served by small
 * servers this plugin starts beside Vite's own, so they come and go with it (launchd's com.procademy.dev included).
 * In a frame the site is worked by touch, with a stand-in keyboard (device-touch.mts).
 * Dev only: not in any build, and not on a test's dev server, which runs on a port of its own.
 */
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { Plugin } from 'vite';

/** the dev site's own port (vite.config.mts), which the frames show */
export const APP_PORT = 43127;

/** each device's port, and its screen in CSS pixels, held upright (its page turns it sideways) */
export const DEVICES = [
  { name: 'Phone', port: 43128, width: 390, height: 844, bezel: 12, radius: 52 }, // an iPhone 15
  { name: 'iPad', port: 43129, width: 820, height: 1180, bezel: 16, radius: 36 }, // an iPad Air
] as const;

type Device = (typeof DEVICES)[number];

/** the device page, filled in for one device */
export function devicePage(template: string, device: Device): string {
  const fill: Record<string, string | number> = {
    NAME: device.name,
    WIDTH: device.width,
    HEIGHT: device.height,
    BEZEL: device.bezel,
    RADIUS: device.radius,
    APP_PORT,
    PHONE_PORT: DEVICES[0].port,
    IPAD_PORT: DEVICES[1].port,
  };
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key: string) => String(fill[key]));
}

/** listen, trying again for a few seconds while a restarting Vite still holds the port */
function listen(server: Server, port: number, host: string | undefined, warn: (msg: string) => void, tries = 20) {
  server.once('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && tries > 1) setTimeout(() => listen(server, port, host, warn, tries - 1), 250);
    else warn(`device view: port ${port} is taken (${err.code}), so that view is off`);
  });
  server.listen(port, host);
}

export function deviceViews(): Plugin {
  let port: number | undefined;
  return {
    name: 'procademy-device-views',
    apply: 'serve',
    configResolved(config) {
      port = config.server.port;
    },
    transformIndexHtml(_html, ctx) {
      if (port !== APP_PORT || ctx.path !== '/index.html') return;
      return [{ tag: 'script', attrs: { type: 'module', src: '/tools/device-touch.mts' }, injectTo: 'head-prepend' }];
    },
    configureServer(server) {
      const { host, middlewareMode } = server.config.server;
      if (middlewareMode || !server.httpServer || port !== APP_PORT) return;
      const listenOn = typeof host === 'string' ? host : host ? undefined : 'localhost';
      const servers = DEVICES.map((device) => {
        const view = createServer((req, res) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405).end();
            return;
          }
          if (!/^\/(\?.*)?$/.test(req.url ?? '/')) {
            res.writeHead(404).end();
            return;
          }
          // read afresh each time, so a change to the page shows on the next reload
          const page = devicePage(readFileSync(new URL('./device-view.html', import.meta.url), 'utf8'), device);
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(req.method === 'HEAD' ? undefined : page);
        });
        listen(view, device.port, listenOn, (msg) => server.config.logger.warn(msg));
        return view;
      });
      server.httpServer.once('close', () => {
        for (const view of servers) view.close();
      });
      const printUrls = server.printUrls.bind(server);
      server.printUrls = () => {
        printUrls();
        for (const device of DEVICES)
          server.config.logger.info(`  ${`${device.name}:`.padEnd(9)}http://localhost:${device.port}/`);
      };
    },
  };
}
