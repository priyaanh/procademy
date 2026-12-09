/* Runs the on-device tutor model off the page's main thread, so loading and answering never freeze the
   page. Only used over http(s): browsers do not start workers from file:// pages. */
import { WebWorkerMLCEngineHandler } from 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.85/+esm';
const handler = new WebWorkerMLCEngineHandler();
// only the page that started this worker can reach it (its messages carry an empty origin); anything else is ignored
self.onmessage = (msg) => {
  if (msg.origin && msg.origin !== self.location.origin) return;
  handler.onmessage(msg);
};
