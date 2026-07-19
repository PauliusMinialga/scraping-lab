// Block 5, part 1: LLM as an extractor — the core "web data meets AI" insight.
//
// A cheerio selector like `p.price_color` is precise but brittle: the moment the
// site renames that class, it silently breaks. An LLM reads the page the way a
// human would, so it survives layout changes selectors can't. We prove it by
// extracting the SAME data both ways from the SAME page, then breaking the
// markup and watching only the selector fail.
import * as cheerio from 'cheerio';
import { z } from 'zod';
import { makeClient, MODEL } from './client.js';
import { fetchWithRetry } from '../../01-static-scraper/src/http.js';

const SAMPLE_URL =
  'https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html';

// The schema is the contract. With structured outputs the model is constrained
// to return exactly this shape — no "here's the JSON you asked for" preamble to
// strip, no malformed-JSON parsing.
const BookSchema = z.object({
  title: z.string(),
  priceGbp: z.number(),
  availability: z.string(),
  description: z.string(),
  upc: z.string(),
});

type Book = z.infer<typeof BookSchema>;

// Zod adds a top-level "$schema" meta key; the API's json_schema format only
// wants the schema body, so drop it.
function jsonSchemaBody(schema: z.ZodType): Record<string, unknown> {
  const { $schema, ...body } = z.toJSONSchema(schema) as Record<string, unknown>;
  void $schema;
  return body;
}

// The brittle way: hand-written selectors tuned to this exact markup.
function extractWithCheerio(html: string): Partial<Book> {
  const $ = cheerio.load(html);
  return {
    title: $('h1').text(),
    priceGbp: Number.parseFloat($('p.price_color').text().replace(/[^\d.]/g, '')),
    availability: $('p.availability').text().trim().replace(/\s+/g, ' '),
    // UPC lives in an unlabeled table — position-dependent and fragile.
    upc: $('table tr').eq(0).find('td').text(),
  };
}

// The resilient way: hand the model the visible text and a schema. No selectors.
async function extractWithLlm(pageText: string): Promise<Book> {
  const client = makeClient();
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    output_config: { format: { type: 'json_schema', schema: jsonSchemaBody(BookSchema) } },
    messages: [
      {
        role: 'user',
        content:
          'Extract the book details from this product page text. ' +
          'priceGbp is the numeric price in GBP.\n\n' +
          pageText,
      },
    ],
  });

  const block = message.content[0];
  if (block.type !== 'text') {
    throw new Error(`Expected a text block, got ${block.type}`);
  }
  return BookSchema.parse(JSON.parse(block.text));
}

async function main(): Promise<void> {
  const html = await fetchWithRetry(SAMPLE_URL);
  const pageText = cheerio.load(html)('article.product_page').text().replace(/\s+/g, ' ').trim();

  console.log('=== cheerio (selectors) ===');
  console.log(JSON.stringify(extractWithCheerio(html), null, 2));

  console.log('\n=== LLM (schema, no selectors) ===');
  console.log(JSON.stringify(await extractWithLlm(pageText), null, 2));

  console.log(
    '\nNow rename a class in the HTML (e.g. price_color) and re-run:\n' +
      '  the cheerio price becomes NaN; the LLM still reads it correctly.\n' +
      'That resilience is the whole argument for LLM extraction over selectors.',
  );
}

main().catch((error: unknown) => {
  console.error('Extraction failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
