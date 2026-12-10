// the parity helpers are plain CommonJS; their shapes for the tests that use them
declare module '*/server.js' {
  const m: {
    start(dir?: string): Promise<{ url: string; stop(): void }>;
    worktree(ref: string): { dir: string; sha: string; remove(): void };
    ROOT: string;
  };
  export default m;
}
declare module '*/site.js' {
  interface Browser {
    js(expr: string, timeout?: number): Promise<any>;
    go(url: string): Promise<void>;
    shot(): Promise<Buffer>;
    errors: string[];
    close(): Promise<void>;
  }
  const m: {
    open(url: string, o?: { width?: number; height?: number; dark?: boolean }): Promise<Browser>;
    visit(b: Browser, route: string): Promise<void>;
    still(b: Browser): Promise<void>;
    quiet(b: Browser, ms?: number): Promise<void>;
    record(b: Browser): Promise<unknown>;
    routesOf(b: Browser): Promise<string[]>;
    fixture: { storage: Record<string, string>; links: Record<string, string> };
  };
  export default m;
}
