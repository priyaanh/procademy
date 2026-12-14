// Downloading the on-device tutor: from Procademy's own copy, six files at a time, biggest first, resumed and
// retried; Light on computers with little memory, and Light again when a larger model can't download. The network
// and the browser's storage are stand-ins: each file streams in two halves, and a plan says what its next tries do
// (blocked, cut off part way, or not found).
import { afterAll, describe, expect, test } from 'vitest';
import { tick } from '../helpers/index.ts';

const TT = TUTOR;
const LIGHT = 'Qwen3-0.6B-q4f16_1-MLC',
  STD = 'Qwen3-1.7B-q4f16_1-MLC';
const kept = { fetch: TT.fetch, retryWait: TT.retryWait, builtinState: TT.builtinState };
const off = () => ({ state: 'off' as const, progress: { text: '', fraction: 0 }, modelId: null, error: '' });

/** the browser's cache storage, in memory: each cache a map of address to bytes */
const store = {
  all: {} as Record<string, Map<string, ArrayBuffer>>,
  async open(n: string) {
    this.all[n] ||= new Map();
    const c = this.all[n];
    return {
      match: async (u: string) => (c.has(u) ? new Response(c.get(u)) : undefined),
      put: async (u: string, r: Response) => {
        c.set(u, await r.arrayBuffer());
      },
    };
  },
};
const stored = (n: string, u: string) => store.all[n]?.get(u);

// a model of nine weight files of different sizes, its tokenizer and its program
const base = 'https://m.test/X/resolve/main/',
  lib = 'https://m.test/libs/x.wasm';
const sizes = [3, 9, 1, 7, 5, 8, 2, 6, 4].map((k) => k * 200000);
const shard = (i: number) => `${base}params_shard_${i}.bin`;
const bytes: Record<string, number> = { [`${base}tokenizer.json`]: 30000, [lib]: 50000 };
sizes.forEach((n, i) => {
  bytes[shard(i)] = n;
});
const jsons: Record<string, unknown> = {
  [`${base}tensor-cache.json`]: { records: sizes.map((n, i) => ({ dataPath: `params_shard_${i}.bin`, nbytes: n })) },
  [`${base}mlc-chat-config.json`]: { tokenizer_files: ['tokenizer.json', 'vocab.json'] },
};
const cfg = { model_list: [{ model_id: 'X', model: 'https://m.test/X', model_lib: lib }] };

type Try = 'block' | 'cut' | 404;
let inflight = 0,
  most = 0,
  started: string[] = [],
  plan: Record<string, Try[]> = {};

/** a file's bytes in two halves, a moment apart; cut: the connection drops after the first half */
const stream = (n: number, cut: boolean, end: () => void) => {
  let half = false;
  return new ReadableStream<Uint8Array>({
    async pull(c) {
      await tick(3);
      if (!half) {
        half = true;
        c.enqueue(new Uint8Array(Math.ceil(n / 2)));
        return;
      }
      end();
      if (cut) c.error(new TypeError('network error'));
      else {
        c.enqueue(new Uint8Array(Math.floor(n / 2)));
        c.close();
      }
    },
  });
};
const network = async (url: RequestInfo | URL): Promise<Response> => {
  const u = String(url),
    how = (plan[u] || []).shift();
  started.push(u);
  if (how === 'block') throw new TypeError('Failed to fetch');
  if (how === 404) return new Response('Not found', { status: 404 });
  if (jsons[u]) return new Response(JSON.stringify(jsons[u]), { headers: { 'Content-Type': 'application/json' } });
  inflight++;
  most = Math.max(most, inflight);
  return new Response(stream(bytes[u]!, how === 'cut', () => inflight--));
};

/** what the download told as it went */
const steps: { progress: number; text: string }[] = [];
const seen = (p: { progress?: number; text?: string }) => {
  steps.push({ progress: p.progress ?? 0, text: p.text ?? '' });
};
const forward = () => steps.every((p, i) => !i || p.progress >= steps[i - 1]!.progress);
const files = () => started.filter((u) => !jsons[u]);
const download = () => TT.fetchModel(cfg, 'X', seen);

TT.fetch = network;
TT.cacheStorage = store as unknown as CacheStorage;
TT.retryWait = 1;

afterAll(() => {
  TT.fetch = kept.fetch;
  TT.cacheStorage = null;
  TT.retryWait = kept.retryWait;
  TT.builtinState = kept.builtinState;
  TT.engineFactory = null;
  TT.local = off();
});

describe('a download from start to end', () => {
  let done = false;

  test('tutor download: six files at a time, the small files of unknown size first, then the biggest first', async () => {
    done = await download();
    const bySize = sizes
      .map((n, i) => [n, shard(i)] as const)
      .sort((a, b) => b[0] - a[0])
      .map((x) => x[1]);
    expect(done).toBe(true);
    expect(most).toBe(6);
    expect(files()).toEqual([`${base}tokenizer.json`, lib, ...bySize]);
  });

  test('tutor download: every file goes, whole, into the storage the library reads (weights and tokenizer, settings, program)', () => {
    for (const u of Object.keys(bytes))
      expect((stored('webllm/model', u) || stored('webllm/wasm', u))?.byteLength, u).toBe(bytes[u]);
    expect(stored('webllm/wasm', lib)).toBeDefined();
    expect(stored('webllm/config', `${base}mlc-chat-config.json`)).toBeDefined();
    expect(stored('webllm/model', `${base}tensor-cache.json`)).toBeDefined();
    expect(stored('webllm/model', lib)).toBeUndefined();
  });

  test('tutor download: progress is told by the byte, in MB, and reaches the end', () => {
    const last = steps[steps.length - 1]!;
    expect(forward()).toBe(true);
    expect(last.progress).toBe(1);
    expect(last.text).toMatch(/^Downloading the tutor: 9 of 9 MB$/);
  });

  test('tutor download: a model already here downloads nothing', async () => {
    started = [];
    steps.length = 0;
    done = await download();
    expect(done).toBe(true);
    expect(started).toEqual([]);
    expect(steps).toEqual([]);
  });

  test('tutor download: an interrupted download carries on from where it stopped', async () => {
    const lost = [0, 4, 7].map(shard);
    for (const u of lost) store.all['webllm/model']!.delete(u);
    await download();
    expect(files().sort()).toEqual(lost.sort());
    expect(steps[0]!.progress).toBeGreaterThanOrEqual(0.6);
  });
});

describe('a school Wi-Fi that drops now and then', () => {
  test('tutor download: a file that fails, even part way, is tried again', async () => {
    started = [];
    steps.length = 0;
    store.all = {};
    plan = { [shard(1)]: ['block'], [shard(5)]: ['cut', 'cut'], [`${base}tokenizer.json`]: [404] };
    const done = await download();
    const tries = (u: string) => started.filter((x) => x === u).length;
    expect(done).toBe(true);
    expect(tries(shard(1))).toBe(2);
    expect(tries(shard(5))).toBe(3);
    expect(tries(`${base}tokenizer.json`)).toBe(2);
    expect(stored('webllm/model', shard(5))?.byteLength).toBe(bytes[shard(5)]);
  });

  test('tutor download: a retry never moves the progress bar backwards', () => {
    expect(forward()).toBe(true);
    expect(steps[steps.length - 1]!.progress).toBe(1);
  });
});

test('tutor download: a file that is blocked is tried three times, then reported as a network problem', async () => {
  store.all = {};
  started = [];
  plan = { [shard(2)]: ['block', 'block', 'block'] };
  const err = await download().then(
    () => null,
    (e: Error & { network?: boolean }) => e,
  );
  // the other lanes finish the file they started
  for (let k = 0; k < 100 && inflight; k++) await tick(10);
  expect(err?.network).toBe(true);
  expect(started.filter((u) => u === shard(2))).toHaveLength(3);
});

describe('Light comes from Procademy’s own copy; the larger models stay as the library lists them', () => {
  test('tutor download: Light comes from Procademy’s own address, the larger models from Hugging Face', () => {
    const hf = {
      model_id: STD,
      model: `https://huggingface.co/mlc-ai/${STD}`,
      model_lib: `https://raw.githubusercontent.com/x/${STD}.wasm`,
    };
    const fake = {
      prebuiltAppConfig: {
        useIndexedDBCache: false,
        model_list: [
          {
            model_id: LIGHT,
            model: `https://huggingface.co/mlc-ai/${LIGHT}`,
            model_lib: 'https://raw.githubusercontent.com/x/Qwen3-0.6B-q4f16_1_cs1k-webgpu.wasm',
          },
          hf,
        ],
      },
    };
    const own = TT.appConfig(fake as unknown as Parameters<typeof TT.appConfig>[0]) as ReturnType<
      typeof TT.appConfig
    > & { useIndexedDBCache?: boolean };
    const light = own.model_list[0]!;
    expect(TT.home).toBe('https://priyaanh.github.io/procademy-models/');
    expect(light.model).toBe(`${TT.home + LIGHT}/resolve/main/`);
    expect(light.model_lib).toBe(`${TT.home}libs/Qwen3-0.6B-q4f16_1_cs1k-webgpu.wasm`);
    expect(own.model_list[1]).toBe(hf);
    expect(fake.prebuiltAppConfig.model_list[0]!.model).toMatch(/huggingface/);
    expect(own.useIndexedDBCache).toBe(false);
  });

  test('tutor download: the model library comes from Procademy’s own copy too (jsDelivr only if that fails)', () => {
    expect(TT.LIB).toBe(`${TT.home}lib/web-llm-0.2.85.js`);
    expect(TT.LIB_CDN).toMatch(/cdn\.jsdelivr\.net\/npm\/@mlc-ai\/web-llm@0\.2\.85/);
  });
});

test('tutor download: a computer with 4 GB of memory or less gets Light, which downloads three times faster', async () => {
  const nav = (k: string, v: unknown) => Object.defineProperty(navigator, k, { value: v, configurable: true });
  TT.builtinState = async () => 'unavailable';
  let small: string | null, big: string | null;
  try {
    nav('gpu', { requestAdapter: async () => ({}) });
    nav('deviceMemory', 4);
    small = await TT.localChoice();
    nav('deviceMemory', 8);
    big = await TT.localChoice();
  } finally {
    Reflect.deleteProperty(navigator, 'gpu');
    Reflect.deleteProperty(navigator, 'deviceMemory');
  }
  const narrow = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  expect(small).toBe(LIGHT);
  expect(big).toBe(narrow ? LIGHT : STD);
});

describe('a larger model that can’t download here: Light instead', () => {
  type Engine = Awaited<ReturnType<NonNullable<typeof TT.engineFactory>>>;
  const tried: string[] = [];

  test('tutor download: when a larger model can’t download, the tutor uses Light instead', async () => {
    TT.engineFactory = async (id) => {
      tried.push(id);
      if (id !== LIGHT) throw new TypeError('Failed to fetch');
      return { chat: { completions: { create: async () => (async function* () {})() } } } as unknown as Engine;
    };
    TT.local = off();
    await TT.prepareLocal(STD);
    expect(tried).toEqual([STD, LIGHT]);
    expect(TT.local.state).toBe('ready');
    expect(TT.local.modelId).toBe(LIGHT);
  });

  test('tutor download: when Light can’t download either, it stops and says so', async () => {
    tried.length = 0;
    TT.engineFactory = async (id) => {
      tried.push(id);
      throw new TypeError('Failed to fetch');
    };
    TT.local = off();
    await TT.prepareLocal(LIGHT);
    expect(tried).toEqual([LIGHT]);
    expect(TT.local.state).toBe('error');
    expect(TT.local.error).toBeTruthy();
  });
});
