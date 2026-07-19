import * as cheerio from 'cheerio';
import type { Book, ParsedPage } from './types.js';

// The site encodes ratings as a CSS class: <p class="star-rating Three">
const RATING_WORDS: Readonly<Record<string, number>> = {
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
};

const parsePrice = (raw: string): number => {
  // Strip currency symbol (and any encoding artifacts) — keep digits and dot.
  const numeric = Number.parseFloat(raw.replace(/[^\d.]/g, ''));
  if (Number.isNaN(numeric)) {
    throw new Error(`Could not parse price from "${raw}"`);
  }
  return numeric;
};

const parseRating = (classAttr: string): number => {
  const word = classAttr
    .split(/\s+/)
    .find((cls) => cls in RATING_WORDS);
  if (!word) {
    throw new Error(`Could not parse rating from class "${classAttr}"`);
  }
  return RATING_WORDS[word];
};

export function parseBooksPage(html: string, pageUrl: string): ParsedPage {
  const $ = cheerio.load(html);

  const books: Book[] = $('article.product_pod')
    .toArray()
    .map((element) => {
      const el = $(element);
      const link = el.find('h3 > a');
      const href = link.attr('href');
      const title = link.attr('title');
      const priceText = el.find('p.price_color').text();
      const ratingClass = el.find('p.star-rating').attr('class') ?? '';

      if (!href || !title) {
        throw new Error(`Malformed product card on ${pageUrl}`);
      }

      return {
        title,
        priceGbp: parsePrice(priceText),
        rating: parseRating(ratingClass),
        // hrefs are relative and their base differs between the front page
        // and /catalogue/ pages — resolving against the current page URL
        // handles both cases.
        url: new URL(href, pageUrl).toString(),
      };
    });

  const nextHref = $('li.next > a').attr('href');
  const nextPageUrl = nextHref ? new URL(nextHref, pageUrl).toString() : null;

  return { books, nextPageUrl };
}
