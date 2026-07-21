# scraping-lab

A fullstack developer's first serious look at web scraping — built in two days to
understand how web data extraction actually works, where it breaks, and where it
meets the AI stack.

I've built the *other* side of this before: my systems capstone at Codam (42 network)
was an HTTP/1.1 server written from scratch in C++, including the request parser and
CGI handler. So headers, status codes, and body parsing felt like home territory.
What was new was standing on the client side and realizing the server isn't just
parsing your request — it's *judging* you.

Four small projects, each one lesson deeper:

| # | Project | One-line takeaway |
|---|---------|-------------------|
| 01 | [`01-static-scraper`](./01-static-scraper) | Scraping is reverse-engineering someone's CSS — and your HTTP client rats you out |
| 02 | [`02-browser-scraper`](./02-browser-scraper) | When pages render with JS, an HTML parser is blind; a headless browser sees — but confesses it's a bot |
| 03 | [`03-ai-pipeline`](./03-ai-pipeline) | LLM extraction survives layout changes that break selectors; RAG turns scraped pages into something you can talk to |
| 04 | [`04-mcp-server`](./04-mcp-server) | Wrap the scraper as an MCP tool and an AI assistant can fetch web data on its own |

Longer notes per topic live in [`notes/`](./notes).

## 01 — Static scraper (fetch + cheerio)

Scrapes all 1,000 books from [books.toscrape.com](https://books.toscrape.com) across
50 pages into clean JSON — polite delay between requests, retry with backoff on
429/5xx (honoring `Retry-After`), and loud failures when the page structure doesn't
match expectations.

**What I learned:** extracting data from HTML means reverse-engineering the page's
CSS structure, and that structure is a contract nobody promised you. Also: bare
Node `fetch` sends `User-Agent: node` — the headers experiment
(`npm run experiment:headers`) shows exactly how different a bare client looks from
a browser. The server sees everything.

## 02 — Browser scraper (Playwright)

Scrapes [quotes.toscrape.com/js/](https://quotes.toscrape.com/js/), where content is
rendered by JavaScript. The demo (`npm run demo:cheerio-fails`) makes the point
bluntly: cheerio finds **0** quotes in the raw HTML, Playwright finds **10** on the
rendered page.

**What I learned:** there are two layers of bot detection — one at the network edge
before your request even reaches the site, and one inside the browser, where the
page's own JavaScript examines you. The fingerprint experiment
(`npm run experiment:fingerprint`) points a headless browser at a fingerprinting
test page and captures a wall of red flags: `navigator.webdriver: true`,
"HeadlessChrome" in the UA, no plugins. The browser confesses. And the uncomfortable
insight: anti-bot systems can't read intent, only fingerprints — a legitimate
scraper has to clear exactly the same walls as a malicious one. That's why proxy
infrastructure is a real industry and not a hack: IP addresses carry reputations,
and one IP makes you credible while another gets you blocked before anyone reads
your request.

## 03 — AI pipeline (Claude API)

Two experiments in what "web data meets AI" actually means:

- **`npm run extract`** — the same product page is parsed twice: once with cheerio
  selectors, once by an LLM with structured outputs (a Zod schema converted to JSON
  Schema). Then the page layout changes. The selectors return `null`; the LLM reads
  the page like a human would and extracts every field anyway.
- **`npm run rag -- "your question"`** — scrapes a small documentation corpus,
  chunks it, retrieves relevant chunks per question, and answers grounded in them.
  Like talking to a PDF — except the corpus is live web data you gathered yourself.

**What I learned:** selectors are the cheap, fast happy path; LLM extraction is the
fallback that survives structural change — at a cost per page. The honest
architecture uses both. This pairing (deterministic parse first, model when
structure breaks) was the moment the whole "AI needs web data, web data needs AI"
framing stopped being a slogan for me.

Requires `ANTHROPIC_API_KEY` in the environment.

## 04 — MCP server

The scraper from day one, wrapped as a [Model Context Protocol](https://modelcontextprotocol.io)
server exposing a single tool: `scrape_url` (returns cleaned text or JSON). The
smoke test (`npm run mcp:test`) launches the server over stdio, lists the tool,
calls it, and validates the response — and [`04-mcp-server/README.md`](./04-mcp-server/README.md)
documents connecting it to Claude Code so an AI assistant can pull web data live.

**What I learned:** MCP is the missing plumbing between "I have a scraper" and "my
AI assistant can use it." One tool definition and the model decides when to call it.
This is the clearest picture I've seen of where AI-driven data workflows are heading.

## Running it

```bash
npm install
npx playwright install chromium   # for 02 only

npm run scrape:books              # 01: full scrape → data/books.json
npm run experiment:headers        # 01: bare client vs browser-like headers
npm run demo:cheerio-fails        # 02: cheerio 0 vs Playwright 10
npm run scrape:quotes             # 02: JS-rendered scrape → data/quotes.json
npm run experiment:fingerprint    # 02: headless fingerprint wall + screenshot
npm run extract                   # 03: selectors vs LLM (needs ANTHROPIC_API_KEY)
npm run rag -- "some question"    # 03: RAG over scraped docs (needs ANTHROPIC_API_KEY)
npm run mcp:test                  # 04: MCP server smoke test
npm run typecheck                 # tsc --noEmit across all four projects
```

Node 24+, TypeScript, no build step (`tsx`).

## Ethics

Everything here scrapes dedicated practice targets
([books.toscrape.com](https://books.toscrape.com), [quotes.toscrape.com](https://quotes.toscrape.com))
or test pages built for exactly this purpose, at low volume, with delays. The
fingerprinting experiment *observes* detection — it doesn't bypass anything. Anti-bot
systems on real sites are someone's infrastructure; understanding the mechanism is
the point, defeating it is not.

---

If you'd like to read more, I wrote about this on my blog:
[pauliusminialga.com/writing/scraping-lab](https://www.pauliusminialga.com/writing/scraping-lab)
