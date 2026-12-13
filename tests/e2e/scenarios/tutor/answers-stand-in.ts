/* The free AI services the tutor asks, stood in for on this computer (every journey runs with no network beyond it):
   they answer with the words given, streamed as the services do, and every question sent is kept to look at. */
import type { Page, Route } from '@playwright/test';

/** what the tutor sent: the messages, the first one its instructions and context */
export interface Sent {
  messages: { role: string; content: string }[];
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** answer every question to the free AI services with these words; gives back what was sent */
export async function standInAnswers(page: Page, words: string[] = ['Here it is.']): Promise<Sent[]> {
  const sent: Sent[] = [];
  const answer = async (route: Route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    sent.push(req.postDataJSON() as Sent);
    const body =
      words.map((w) => 'data: ' + JSON.stringify({ choices: [{ delta: { content: w } }] }) + '\n\n').join('') +
      'data: [DONE]\n\n';
    return route.fulfill({ status: 200, headers: { ...CORS, 'Content-Type': 'text/event-stream' }, body });
  };
  await page.route('https://api.llm7.io/**', answer);
  await page.route('https://text.pollinations.ai/**', answer);
  return sent;
}
