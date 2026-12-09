/* Runs the on-device tutor model off the page's main thread, so loading and answering never freeze the
   page. Only used over http(s): browsers do not start workers from file:// pages.
   The page names the copy of the WebLLM library it loaded (Procademy's own, or jsDelivr's) as the worker's
   name, and the worker loads the same one. Messages that arrive while it loads wait for it. */
const CDN = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.85/+esm';
const LIB = /^https:\/\/[^\s"'<>]+\.js$|^https:\/\/cdn\.jsdelivr\.net\/npm\/@mlc-ai\/web-llm@[\d.]+\/\+esm$/.test(
  self.name,
)
  ? self.name
  : CDN;
let handler = null;
const waiting = [];
// only the page that started this worker can reach it (its messages carry an empty origin); anything else is ignored
self.onmessage = (msg) => {
  if (msg.origin && msg.origin !== self.location.origin) return;
  if (handler) handler.onmessage(msg);
  else waiting.push(msg);
};
import(/* @vite-ignore */ LIB)
  .catch(() => import(/* @vite-ignore */ CDN))
  .then((lib) => {
    handler = new lib.WebWorkerMLCEngineHandler();
    waiting.splice(0).forEach((msg) => handler.onmessage(msg));
  });
