/* What jsdom leaves out of a browser, filled in the way a browser behaves, for every jsdom test (components and the
   app): scrolling, media queries, observers, <dialog>, and a canvas with no drawing (the app checks for null). */
const noop = () => {};

window.scrollTo = noop as typeof window.scrollTo;
Element.prototype.scrollTo = noop as Element['scrollTo'];
Element.prototype.scrollIntoView = noop;

// light mode, full motion, a mouse: the computer the browser suite pinned (tests/cdp.mts)
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: noop,
  removeListener: noop,
  addEventListener: noop,
  removeEventListener: noop,
  dispatchEvent: () => false,
})) as typeof window.matchMedia;

class Observer {
  observe = noop;
  unobserve = noop;
  disconnect = noop;
  takeRecords = () => [];
}
globalThis.ResizeObserver ??= Observer as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver ??= Observer as unknown as typeof IntersectionObserver;

HTMLCanvasElement.prototype.getContext = (() => null) as HTMLCanvasElement['getContext'];

// jsdom has <dialog> but not its methods: open and close it as a browser does, close firing the close event
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.show ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (!this.open) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};
