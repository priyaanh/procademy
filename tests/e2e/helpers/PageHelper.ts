import { expect, type Locator, type Page } from '@playwright/test';

/**
 * The app as a learner meets it: open a page and wait until it is drawn, reload, and the parts and controls every
 * page shares. Everything is found the way a person finds it (roles, labels, words on screen), so a test keeps
 * passing when a screen is rebuilt. Tests use pageHelper.page for anything this does not cover.
 */
export class PageHelper {
  constructor(public page: Page) {}

  /** open the site at a page (a hash route such as '#/courses') and wait until the app has drawn it */
  async goto(route = '#/') {
    const response = await this.page.goto('./' + route);
    await this.waitForPage();
    return response;
  }

  /** reload, keeping what was saved, and wait until the page is drawn again */
  async reload() {
    await this.page.reload();
    await this.waitForPage();
  }

  /** the app has drawn the page: something in main, and no tool still loading (src/shell/page-flow.ts) */
  async waitForPage() {
    await expect(this.page.locator('main')).not.toBeEmpty();
    await expect(this.page.locator('main .boot-wait')).toHaveCount(0);
  }

  /** the page's own content */
  getMain(): Locator {
    return this.page.getByRole('main');
  }

  /** the page's one main heading */
  getHeading(): Locator {
    return this.page.getByRole('heading', { level: 1 });
  }

  /** a region of the page by its name ('Today', 'Welcome to Procademy'); a string matches the whole name */
  getRegion(name: string | RegExp): Locator {
    return this.page.getByRole('region', { name, exact: typeof name === 'string' });
  }

  getForm(name: string | RegExp): Locator {
    return this.page.getByRole('form', { name });
  }

  getDialog(name: string | RegExp): Locator {
    return this.page.getByRole('dialog', { name, exact: typeof name === 'string' });
  }

  /** a visible piece of text: the sidebar repeats some words, so the first one on screen */
  getVisibleText(text: string | RegExp): Locator {
    return this.page.getByText(text).filter({ visible: true }).first();
  }

  async clickButton(name: string | RegExp, within: Locator | Page = this.page, exact = typeof name === 'string') {
    await within.getByRole('button', { name, exact }).click();
  }

  async fillTextBox(name: string | RegExp, value: string, within: Locator | Page = this.page, exact = false) {
    await within.getByLabel(name, { exact }).fill(value);
  }

  /** choose an option of a select by its value or its words */
  async selectComboOption(name: string, option: string, within: Locator | Page = this.page) {
    await within.getByRole('combobox', { name, exact: true }).selectOption(option);
  }

  /** the note about what is new, shown once after an update */
  getWhatsNew(): Locator {
    return this.page.getByRole('complementary', { name: 'New in Procademy' });
  }

  /** read what is new and put it away (a returning learner sees it first after an update) */
  async dismissWhatsNew() {
    await this.clickButton('Got it', this.getWhatsNew());
  }

  /** move the stopped clock to another moment (the page sees it after a reload) */
  async setTime(time: string | Date) {
    await this.page.clock.setFixedTime(new Date(time));
  }
}
