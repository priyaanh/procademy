/* What jsdom leaves out of a browser, filled in the way a browser behaves, for every jsdom test (components and the
   app): scrolling, media queries, observers, <dialog>, a canvas with no drawing (the app checks for null), a file's
   blob: address and a Blob read as a stream. What a device may or may not have (vibrate, share, a voice) is left
   out: a test that needs one says so itself. */
const noop = () => {};

window.scrollTo = noop as typeof window.scrollTo;
window.scrollBy = noop as typeof window.scrollBy;
Element.prototype.scrollTo = noop as Element['scrollTo'];
Element.prototype.scrollBy = noop as Element['scrollBy'];
Element.prototype.scrollIntoView = noop;

// a file handed to the learner (a download, a picture) gets a blob: address; Node's own URL.createObjectURL can't
// read jsdom's Blobs, so each gets a fresh address as a browser gives it, and letting one go does nothing
let blobs = 0;
URL.createObjectURL = () => `blob:${location.origin}/${++blobs}`;
URL.revokeObjectURL = noop;

// jsdom's Blob has no stream(), which a link's packing reads through (CompressionStream): the whole Blob, in one piece
Blob.prototype.stream ??= function stream(this: Blob) {
  const blob = this;
  return new ReadableStream<Uint8Array>({
    async start(c) {
      c.enqueue(new Uint8Array(await blob.arrayBuffer()));
      c.close();
    },
  }) as ReturnType<Blob['stream']>;
};

// light mode, full motion, a mouse: the computer Playwright's Chrome is by default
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

// jsdom hides a [popover] and never opens one (it has no showPopover, so the app's own menus leave it alone): hiding a
// popover that is closed does nothing, as in a browser
HTMLElement.prototype.hidePopover ??= () => {};
