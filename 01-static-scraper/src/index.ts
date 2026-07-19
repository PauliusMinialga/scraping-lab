import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fetchWithRetry, delay, BARE_HEADERS } from './http.js';
import { parseBooksPage } from './parse.js';
import type { Book } from './types.js';

const START_URL = 'https://books.toscrape.com/';
// Polite delay between requests — this is a demo site, but the habit matters.
const DELAY_BETWEEN_REQUESTS_MS = 300;
const OUTPUT_DIR = path.join(import.meta.dirname, '..', 'data');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'books.json');

async function scrapeAllBooks(): Promise<readonly Book[]> {
  let allBooks: readonly Book[] = [];
  let currentUrl: string | null = START_URL;
  let pageCount = 0;

  while (currentUrl) {
    const html = await fetchWithRetry(currentUrl, { headers: BARE_HEADERS });
    const { books, nextPageUrl } = parseBooksPage(html, currentUrl);

    allBooks = [...allBooks, ...books];
    pageCount += 1;
    console.log(`page ${pageCount}: +${books.length} books (total ${allBooks.length})`);

    currentUrl = nextPageUrl;
    if (currentUrl) {
      await delay(DELAY_BETWEEN_REQUESTS_MS);
    }
  }

  return allBooks;
}

async function main(): Promise<void> {
  console.log(`Scraping ${START_URL} ...`);
  const startedAt = Date.now();

  const books = await scrapeAllBooks();

  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(OUTPUT_FILE, JSON.stringify(books, null, 2), 'utf-8');

  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`\nDone: ${books.length} books in ${seconds}s → ${OUTPUT_FILE}`);
}

main().catch((error: unknown) => {
  console.error('Scrape failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
