// Block 3, the "feel the difference" experiment.
// quotes.toscrape.com/js/ renders its content with JavaScript AFTER the HTML
// arrives. cheerio only sees the raw HTML the server sent — it has no JS engine,
// so to it the page looks empty. A real browser runs the JS and sees the quotes.
//
// This is the whole reason browser-based scraping exists. Run it and watch
// cheerio find 0 quotes while Playwright finds 10.
import * as cheerio from 'cheerio';
import { chromium } from 'playwright';

const JS_PAGE = 'https://quotes.toscrape.com/js/';

async function countWithCheerio(): Promise<number> {
  const response = await fetch(JS_PAGE);
  const html = await response.text();
  const $ = cheerio.load(html);
  return $('.quote').length;
}

async function countWithPlaywright(): Promise<number> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(JS_PAGE, { waitUntil: 'networkidle' });
    return await page.locator('.quote').count();
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  const [cheerioCount, playwrightCount] = await Promise.all([
    countWithCheerio(),
    countWithPlaywright(),
  ]);

  console.log(`\ncheerio (raw HTML, no JS):   ${cheerioCount} quotes found`);
  console.log(`Playwright (real browser):   ${playwrightCount} quotes found`);
  console.log(
    cheerioCount === 0 && playwrightCount > 0
      ? '\n→ The content is not in the HTML. It is drawn by JS. cheerio is blind here.'
      : '\n→ Unexpected result — inspect the page.',
  );
}

main().catch((error: unknown) => {
  console.error('Experiment failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
