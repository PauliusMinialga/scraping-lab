// Block 5, part 2: RAG-lite — "ask questions about pages I scraped."
//
// Retrieval-Augmented Generation, stripped to its skeleton so the moving parts
// are visible:
//   1. INGEST   — scrape a handful of pages, split into chunks.
//   2. RETRIEVE — given a question, find the most relevant chunks (here by plain
//                 keyword overlap; a real system swaps this for vector search).
//   3. GENERATE — hand ONLY those chunks to the model and let it answer.
//
// The point of RAG: the model answers from YOUR data, not its training set, and
// you can see exactly which sources fed each answer. Keyword scoring is the
// honest "start simple" version — replacing step 2 with embeddings is the only
// change needed to make it production-grade.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { makeClient, MODEL } from './client.js';
import { fetchWithRetry, delay } from '../../01-static-scraper/src/http.js';

const CORPUS_URL = 'https://books.toscrape.com/catalogue/page-1.html';
const PAGES_TO_INGEST = 3; // ~60 books' worth of descriptions
const TOP_K = 4;
const CACHE_FILE = path.join(import.meta.dirname, '..', 'data', 'corpus.json');

interface Chunk {
  readonly source: string;
  readonly text: string;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'it', 'for', 'on',
  'what', 'which', 'who', 'how', 'does', 'do', 'are', 'that', 'this', 'with',
]);

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

// --- 1. INGEST -------------------------------------------------------------

async function bookLinksFromListing(listingUrl: string): Promise<string[]> {
  const html = await fetchWithRetry(listingUrl);
  const $ = cheerio.load(html);
  return $('article.product_pod h3 > a')
    .toArray()
    .map((el) => new URL($(el).attr('href') ?? '', listingUrl).toString());
}

async function buildCorpus(): Promise<Chunk[]> {
  const chunks: Chunk[] = [];
  for (let page = 1; page <= PAGES_TO_INGEST; page += 1) {
    const listing = `https://books.toscrape.com/catalogue/page-${page}.html`;
    const links = await bookLinksFromListing(listing);

    for (const link of links) {
      const html = await fetchWithRetry(link);
      const $ = cheerio.load(html);
      const title = $('h1').text().trim();
      const description = $('#product_description ~ p').text().trim();
      if (description) {
        chunks.push({ source: title, text: `${title}. ${description}` });
      }
      await delay(150);
    }
    console.log(`ingested listing page ${page} (${chunks.length} chunks so far)`);
  }
  return chunks;
}

async function loadCorpus(): Promise<Chunk[]> {
  try {
    return JSON.parse(await readFile(CACHE_FILE, 'utf-8')) as Chunk[];
  } catch {
    console.log('No cached corpus — scraping one now (first run only)...');
    const chunks = await buildCorpus();
    await mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await writeFile(CACHE_FILE, JSON.stringify(chunks, null, 2), 'utf-8');
    return chunks;
  }
}

// --- 2. RETRIEVE -----------------------------------------------------------

function retrieve(question: string, corpus: readonly Chunk[]): Chunk[] {
  const queryTerms = new Set(tokenize(question));
  return [...corpus]
    .map((chunk) => {
      const chunkTerms = tokenize(chunk.text);
      const score = chunkTerms.filter((term) => queryTerms.has(term)).length;
      return { chunk, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K)
    .map(({ chunk }) => chunk);
}

// --- 3. GENERATE -----------------------------------------------------------

async function answer(question: string, context: readonly Chunk[]): Promise<string> {
  if (context.length === 0) {
    return "No relevant pages found in the corpus — I won't guess.";
  }
  const client = makeClient();
  const sources = context
    .map((chunk, i) => `[${i + 1}] ${chunk.source}\n${chunk.text}`)
    .join('\n\n');

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    // The system prompt is the guardrail: answer ONLY from the provided sources.
    // This is what stops RAG from hallucinating outside your data.
    system:
      'You answer questions using ONLY the provided book sources. ' +
      'If the answer is not in them, say so plainly. Cite sources by their [n] number.',
    messages: [
      { role: 'user', content: `Sources:\n${sources}\n\nQuestion: ${question}` },
    ],
  });

  const block = message.content[0];
  return block.type === 'text' ? block.text : '(no text in response)';
}

async function main(): Promise<void> {
  const question = process.argv.slice(2).join(' ').trim();
  if (!question) {
    console.error('Usage: npm run rag -- "your question about the books"');
    process.exitCode = 1;
    return;
  }

  const corpus = await loadCorpus();
  const relevant = retrieve(question, corpus);

  console.log(`\nRetrieved ${relevant.length} chunk(s):`);
  relevant.forEach((c, i) => console.log(`  [${i + 1}] ${c.source}`));

  console.log('\nAnswer:\n' + (await answer(question, relevant)));
}

main().catch((error: unknown) => {
  console.error('RAG failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
