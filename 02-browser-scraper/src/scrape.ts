// Block 3 main build: a Playwright scraper for a JS-rendered site.
// quotes.toscrape.com/js/ builds its DOM from a JS array on page load and
// paginates with a "Next" button. cheerio can't touch it (see
// why-cheerio-fails.ts) — we need a real browser.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';

const START_URL = 'https://quotes.toscrape.com/js/';
const OUTPUT_DIR = path.join(import.meta.dirname, '..', 'data');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'quotes.json');

interface Quote {
  readonly text: string;
  readonly author: string;
  readonly tags: readonly string[];
}

async function scrapeCurrentPage(page: Page): Promise<readonly Quote[]> {
  // waitForSelector = the core browser-scraping skill: don't read the DOM until
  // the thing you want actually exists. The JS needs a beat to render.
  await page.waitForSelector('.quote');

  // page.$$eval runs this function INSIDE the browser, against the live DOM,
  // and returns plain serializable data back to Node. The callback is browser
  // JS, not Node — no cheerio, no imports available in there.
  return page.$$eval('.quote', (elements) =>
    elements.map((el) => ({
      text: el.querySelector('.text')?.textContent?.trim() ?? '',
      author: el.querySelector('.author')?.textContent?.trim() ?? '',
      tags: Array.from(el.querySelectorAll('.tag')).map(
        (tag) => tag.textContent?.trim() ?? '',
      ),
    })),
  );
}

async function scrapeAllQuotes(page: Page): Promise<readonly Quote[]> {
  let allQuotes: readonly Quote[] = [];
  let pageNum = 0;

  // Loop until the "Next" button disappears — same "follow the link, don't
  // hardcode page count" resilience principle as the static scraper.
  for (;;) {
    const quotes = await scrapeCurrentPage(page);
    allQuotes = [...allQuotes, ...quotes];
    pageNum += 1;
    console.log(`page ${pageNum}: +${quotes.length} quotes (total ${allQuotes.length})`);

    const nextButton = page.locator('li.next > a');
    if ((await nextButton.count()) === 0) {
      break;
    }
    await nextButton.click();
    await page.waitForLoadState('networkidle');
  }

  return allQuotes;
}

async function main(): Promise<void> {
  const browser: Browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    console.log(`Scraping ${START_URL} with a real browser ...`);
    await page.goto(START_URL, { waitUntil: 'networkidle' });

    const quotes = await scrapeAllQuotes(page);

    await mkdir(OUTPUT_DIR, { recursive: true });
    await writeFile(OUTPUT_FILE, JSON.stringify(quotes, null, 2), 'utf-8');
    console.log(`\nDone: ${quotes.length} quotes → ${OUTPUT_FILE}`);
  } finally {
    // Always close the browser, even on error — a leaked Chromium process is
    // the #1 way to accidentally chew through memory in browser scraping.
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error('Scrape failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
