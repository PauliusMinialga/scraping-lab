// A tiny MCP client that launches the server, lists its tools, and calls
// scrape_url — proof the server works without needing Claude Code wired up yet.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import path from 'node:path';

async function main(): Promise<void> {
  const serverPath = path.join(import.meta.dirname, 'server.ts');
  const transport = new StdioClientTransport({
    command: 'npx',
    args: ['tsx', serverPath],
  });

  const client = new Client({ name: 'smoke-test', version: '1.0.0' });
  await client.connect(transport);

  const { tools } = await client.listTools();
  console.log('Tools exposed:', tools.map((t) => t.name).join(', '));

  const result = await client.callTool({
    name: 'scrape_url',
    arguments: { url: 'https://books.toscrape.com/', format: 'json' },
  });

  const block = Array.isArray(result.content) ? result.content[0] : undefined;
  const text = block && block.type === 'text' ? block.text : '(no text)';
  console.log('\nscrape_url returned (first 400 chars):\n' + text.slice(0, 400));

  await client.close();
}

main().catch((error: unknown) => {
  console.error('Smoke test failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
