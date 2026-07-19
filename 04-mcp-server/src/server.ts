// Block 6: the scraper as an MCP server.
//
// MCP (Model Context Protocol) is how an LLM client (Claude Code, Claude
// Desktop, etc.) calls YOUR code as a tool. Instead of a human running a
// scraper and pasting the output into a chat, the model itself decides to call
// `scrape_url`, gets clean data back, and reasons over it — live.
//
// This is the whole "web data meets AI" story in one executable: the scraper
// from Day 1 becomes a capability the model can reach for on its own. The job
// posting names MCP explicitly; this is the strongest possible demo of it.
//
// Transport is stdio: the client launches this process and talks to it over
// stdin/stdout. That's why nothing here prints to stdout except protocol
// messages — logs go to stderr (console.error), never stdout.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { fetchWithRetry } from '../../01-static-scraper/src/http.js';
import { cleanHtml } from './clean.js';

const server = new McpServer({
  name: 'scraping-lab',
  version: '1.0.0',
});

server.registerTool(
  'scrape_url',
  {
    title: 'Scrape a URL',
    description:
      'Fetch a web page and return its cleaned, readable content. Use this ' +
      'when you need the current contents of a specific public web page. ' +
      'Returns plain text by default, or structured JSON (title, headings, ' +
      'text, links) when format is "json".',
    inputSchema: {
      url: z.string().url().describe('The absolute URL of the page to fetch'),
      format: z
        .enum(['text', 'json'])
        .optional()
        .describe('Output shape: "text" (default) or "json"'),
    },
  },
  async ({ url, format = 'text' }) => {
    try {
      const html = await fetchWithRetry(url);
      const page = cleanHtml(html, url);

      const output =
        format === 'json'
          ? JSON.stringify(page, null, 2)
          : `# ${page.title}\n\n${page.text}`;

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      // Return the error INSIDE the tool result (isError: true) rather than
      // throwing — this lets the model see what went wrong and adapt, instead
      // of the whole tool call blowing up.
      const message = error instanceof Error ? error.message : String(error);
      return {
        content: [{ type: 'text', text: `Failed to scrape ${url}: ${message}` }],
        isError: true,
      };
    }
  },
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // stderr is safe; stdout is reserved for the MCP protocol.
  console.error('scraping-lab MCP server running on stdio');
}

main().catch((error: unknown) => {
  console.error('MCP server failed to start:', error);
  process.exit(1);
});
