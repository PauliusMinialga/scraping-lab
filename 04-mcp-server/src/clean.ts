import * as cheerio from 'cheerio';

export interface CleanPage {
  readonly url: string;
  readonly title: string;
  readonly headings: readonly string[];
  readonly text: string;
  readonly links: readonly { readonly text: string; readonly href: string }[];
}

// Turn raw HTML into something an LLM can actually use: strip the noise
// (scripts, styles, nav chrome), collapse whitespace, keep the meaning.
// This is the "clean" half of a scrape — the part that makes the data useful
// to a model instead of a wall of markup.
export function cleanHtml(html: string, url: string): CleanPage {
  const $ = cheerio.load(html);

  // Remove elements that carry no readable content.
  $('script, style, noscript, svg, iframe').remove();

  const title = $('title').first().text().trim() || $('h1').first().text().trim();

  const headings = $('h1, h2, h3')
    .toArray()
    .map((el) => $(el).text().trim())
    .filter((t) => t.length > 0);

  const text = $('body')
    .text()
    .replace(/\s+/g, ' ')
    .trim();

  const links = $('a[href]')
    .toArray()
    .map((el) => ({
      text: $(el).text().trim(),
      href: new URL($(el).attr('href') ?? '', url).toString(),
    }))
    .filter((l) => l.text.length > 0)
    .slice(0, 50); // cap so a link-heavy page doesn't flood the model's context

  return { url, title, headings, text, links };
}
