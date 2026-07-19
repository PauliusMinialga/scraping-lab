# scraping-lab MCP server

Wraps the Day 1 scraper as an [MCP](https://modelcontextprotocol.io) server so an
LLM client (Claude Code, Claude Desktop) can call `scrape_url` as a tool.

## Tool

**`scrape_url`** — fetch a public web page and return cleaned content.
- `url` (string, required) — absolute URL to fetch
- `format` ("text" | "json", optional) — plain text (default) or structured JSON
  (`title`, `headings`, `text`, `links`)

## Try it without a client

```bash
npm run mcp:test      # launches the server, lists tools, calls scrape_url
```

## Connect it to Claude Code

From anywhere, register the server (adjust the path if your repo lives elsewhere):

```bash
claude mcp add scraping-lab -- npx tsx /Users/pauliusmipauliusnialga/Desktop/prep/scraping-lab/04-mcp-server/src/server.ts
```

Then in a Claude Code session, ask something like:
*"Use scrape_url to get https://books.toscrape.com and tell me the first five book titles."*
Claude will call the tool on its own and answer from the live result.

Remove it later with:

```bash
claude mcp remove scraping-lab
```

## How it works

- **stdio transport** — the client launches this process and speaks JSON-RPC over
  stdin/stdout. That's why the server logs to stderr only; stdout is reserved for
  the protocol.
- **clean, don't dump** — `clean.ts` strips scripts/styles/nav and collapses
  whitespace so the model gets readable content, not raw markup.
- **errors as results** — a failed fetch returns `isError: true` inside the tool
  result so the model can see the failure and adapt, instead of the call throwing.
