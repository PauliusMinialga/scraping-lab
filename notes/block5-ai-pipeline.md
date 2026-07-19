# Block 5 — Web Data × AI (LLM extractor + RAG-lite)

This is the heart of the DevRel role: "web data meets AI." Two ideas.

## Part 1 — LLM as an extractor (`npm run extract`)

Same book page, two extraction methods:
- **cheerio selectors** (`p.price_color`, table position) — precise but brittle.
- **LLM + schema** — reads the page like a human; no selectors.

The demo: rename a class in the HTML and re-run. The cheerio price becomes `NaN`;
the LLM still reads it. **That resilience is the whole argument.** Selectors break
on layout change; LLM extraction survives it.

Cost/tradeoff to state honestly in the interview: LLM extraction is far slower and
more expensive per page than a selector, and can occasionally get a field wrong. So
the real-world pattern is a hybrid — selectors for the stable 95%, LLM as the
fallback for pages that break or vary. It's not "LLM replaces scrapers," it's
"LLM makes scrapers robust." That nuance is exactly the DevRel-level take.

Technical notes:
- **Structured outputs** (`output_config.format` with a JSON schema) constrain the
  model to return exactly the shape you defined — no prose preamble, no malformed
  JSON. The schema IS the contract.
- Schema built from Zod via `z.toJSONSchema` (all fields required,
  `additionalProperties: false` — both required for structured outputs).

## Part 2 — RAG-lite (`npm run rag -- "your question"`)

Retrieval-Augmented Generation in three visible steps:
1. **Ingest** — scrape ~60 book descriptions, split into chunks (cached to
   `data/corpus.json` after the first run).
2. **Retrieve** — score chunks by keyword overlap with the question, take top-K.
   (Plain keyword match is the "start simple" version; swapping in vector
   embeddings is the only change needed to make it production-grade.)
3. **Generate** — hand ONLY those chunks to Claude, with a system prompt that says
   "answer only from these sources, cite them, don't guess."

The point of RAG (interview phrasing): **the model answers from YOUR data, not its
training set, and you can see exactly which sources fed each answer.** The system
prompt is the guardrail against hallucination — "if it's not in the sources, say so."

Why this matters for Oxylabs specifically: they sell the *data acquisition* half of
exactly this pipeline. Fresh web data → chunks → retrieval → LLM answer is the
canonical modern use case for scraping, and it's why "web scraping for AI/LLMs" is
their growth story. You built the downstream half; their products are the upstream half.

## Running it (needs an API key)
```bash
export ANTHROPIC_API_KEY=sk-ant-...     # from console.anthropic.com
npm run extract                          # LLM vs cheerio
npm run rag -- "which books are about war?"
```
Model is set in `03-ai-pipeline/src/client.ts` (`MODEL`). Default Opus 4.8;
switch to `claude-haiku-4-5` for cheaper repeated runs — plenty for this task.
