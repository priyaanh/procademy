import { expect, type Locator, type Page, type Route } from '@playwright/test';

/** what the tutor sent: the messages, the first one its instructions and context */
export interface Sent {
  messages: { role: string; content: string }[];
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** The tutor panel, opened as a learner opens it, and the free AI services it asks, stood in for on this computer
    (every journey runs with no network beyond it): they answer with the words given, streamed as the services do,
    and every question sent is kept to look at. */
export class TutorHelper {
  constructor(readonly page: Page) {}

  /** the tutor panel beside the page */
  get panel(): Locator {
    return this.page.getByRole('complementary', { name: 'Procademy tutor' });
  }

  /** open the panel with the tutor's key (its floating button says so), and wait until it is there */
  async open(): Promise<Locator> {
    await this.page.keyboard.press('t');
    await expect(this.panel).toBeVisible();
    return this.panel;
  }

  /** answer every question to the AI services (Procademy's own and the free ones) with these words; gives back what
      was sent */
  async standInAnswers(words: string[] = ['Here it is.']): Promise<Sent[]> {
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
    await this.page.route('https://procademy-tutor.*.workers.dev/**', answer);
    await this.page.route('https://api.llm7.io/**', answer);
    await this.page.route('https://text.pollinations.ai/**', answer);
    return sent;
  }
}
