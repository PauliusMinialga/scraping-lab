# Block 6 — MCP Server (the cherry on top)

## What it is
The Day 1 scraper, wrapped as an **MCP server** exposing one tool: `scrape_url`.
An LLM client (Claude Code, Claude Desktop) can now call the scraper *itself* —
no human copy-pasting output into a chat. The model decides to scrape, gets clean
data back, and reasons over it live.

## Why it's the strongest demo for this role
- The job posting **names MCP explicitly**, and you use it daily.
- It's the clearest possible statement of "web data meets AI": your scraper stops
  being a script a person runs and becomes a **capability the model reaches for
  on its own**. That's exactly where the industry is heading — and where Oxylabs'
  products (proxies, Scraper APIs, Web Unblocker) plug in as the upstream engine
  behind a tool like this.

## The interview one-liner
"MCP is the USB-C port for AI tools — a standard way to expose any capability to
any LLM client. I took my scraper and made it something Claude can call directly,
so the model can pull live web data mid-conversation instead of working from
stale training data."

## Three technical points worth knowing (they map to real design decisions)
1. **stdio transport** — the client launches the server as a subprocess and talks
   JSON-RPC over stdin/stdout. Consequence: the server must NEVER print to stdout
   except protocol messages; all logs go to stderr. (A stray `console.log` breaks
   the protocol — a classic first-timer bug.)
2. **Clean, don't dump** — `clean.ts` strips scripts/styles/nav and collapses
   whitespace. Handing a model raw HTML wastes its context on markup; handing it
   readable text is the whole value-add. "Scraping for AI" = fetch + clean.
3. **Errors as results, not exceptions** — a failed fetch returns
   `{ isError: true }` inside the tool result so the model can see what happened
   and adapt (try a different URL, tell the user), instead of the call crashing.

## Run it
```bash
npm run mcp:test        # proves it works: lists tools, calls scrape_url
# connect to Claude Code:
claude mcp add scraping-lab -- npx tsx <repo>/04-mcp-server/src/server.ts
```
See `04-mcp-server/README.md` for the full connect/remove flow.

## Honest limitations (good "what's next" answers)
- Only handles static HTML (uses the fetch-based scraper, not Playwright) — a
  JS-rendered page would come back empty. Natural extension: a `render: true`
  option that routes through the Block 3 browser scraper.
- No proxy/anti-bot handling — hit a protected site and it'd get blocked. That's
  precisely the gap Oxylabs products fill; an obvious integration point.
