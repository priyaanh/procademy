# Procademy's tutor relay

A small Cloudflare Worker between the tutor and an AI model. The tutor asks it first; it asks Cloudflare's own AI
(Workers AI, GPT-OSS 20B: the model the tutor's prompts are written for) with Procademy's free allowance, so a
learner needs no key and no account. When it is busy or the day's allowance is used up, the tutor asks the free
services, LLM7 and Pollinations, instead.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e8f0fe", "primaryTextColor": "#0b1f44", "primaryBorderColor": "#1865f2", "lineColor": "#1865f2", "edgeLabelBackground": "#e8f0fe"}}}%%
flowchart LR
  T["The tutor<br/>in the learner's browser"] -- "question" --> R["This relay<br/>no key, keeps nothing"]
  R -- "question" --> AI["Workers AI<br/>GPT-OSS 20B"]
  T -. "busy or used up" .-> F["LLM7, then Pollinations"]
```

## What it does

- Takes the tutor's OpenAI-style request (`POST /v1/chat/completions` with `messages` and `stream`) and streams the
  answer back in the same shape, so the tutor talks to it as it talks to the free services. The model's thinking
  is left out.
- Answers only Procademy's pages: `https://priyaanh.github.io`, and `localhost` or `127.0.0.1` on any port while
  developing. Anything else gets 403. (The one-file offline build runs from `file:`, so the tutor leaves the relay
  out there.)
- Checks each request before the model sees it: at most 24 messages and 60,000 characters, roles `system`, `user`
  and `assistant`, plain text. The model, the reply's length (2,048 tokens) and everything else are the relay's
  choice, not the page's.
- Gives each network 12 questions a minute (Cloudflare's rate limit binding, approximate and per location); more
  gets 429 with `Retry-After: 60`, and the tutor asks LLM7 meanwhile.
- When the day's free allowance is used up (Workers AI error 4006), answers 429 with `code: quota_exceeded` and
  the seconds until midnight UTC, the shape the tutor already reads from LLM7: it remembers the wait on the device
  and uses the free services until then. Any other trouble is a 503 with `Retry-After: 20`.
- Keeps nothing: no logs (`observability` is off), no storage, no analytics.

## Limits and cost

On the Workers **Free** plan the relay cannot cost money: Workers AI gives 10,000 neurons a day, and when they are
used up it stops until midnight UTC. GPT-OSS 20B costs about 18,000 neurons per million tokens read and 27,000 per
million written, so a typical tutor question (a few thousand tokens of lesson and question in, a few hundred out)
is roughly 60 to 100 neurons: on the order of 100 to 150 questions a day, shared by everyone. After that the free
services take over. Moving the account to Workers Paid raises the allowance (billed per use beyond it).

## Publishing it

Once, on a Cloudflare account (free):

```
cd relay
bun install
bunx wrangler login      # opens the browser to sign in to Cloudflare
bun run deploy           # publishes https://procademy-tutor.<account-subdomain>.workers.dev
```

It is live at `https://procademy-tutor.procademy.workers.dev` (the account's `workers.dev` subdomain is `procademy`). The first deploy on a new account asks for a `workers.dev` subdomain if it has none. Then put the address it prints,
followed by `/v1/chat/completions`, in `RELAY_URL` in `src/tutor/tutor.ts`. Later changes to `src/index.ts` need
only `bun run deploy` again. CI never deploys the relay.

To try it locally: `bun run dev` (it still calls the real Workers AI, which counts against the allowance).

## Tests

- `tests/unit/tutor-relay.test.ts`: the Worker itself, with a stand-in for Workers AI and the rate limit (who may
  ask, what reaches the model, the stream it gives back, and the busy, rate-limited and used-up answers).
- `tests/app/tutor/cloud-tutor-own-service.test.ts`: the tutor's side (asked first, with no key; LLM7 takes over
  when it is busy or used up; the settings).
