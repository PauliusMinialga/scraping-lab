// Block 1 bonus experiment: what does the server actually SEE when you
// send a request with no headers vs "browser-like" headers?
// httpbingo.org/headers echoes back exactly what arrived.
// (httpbin.org does the same but is chronically overloaded — we got a real
// 503 from it, which is exactly the transient error retries exist for.)
import { BARE_HEADERS, BROWSER_HEADERS } from './http.js';

const ECHO_URL = 'https://httpbingo.org/headers';

async function echoHeaders(
  label: string,
  headers: Readonly<Record<string, string>>,
): Promise<void> {
  const response = await fetch(ECHO_URL, { headers });
  if (!response.ok) {
    throw new Error(`httpbin returned HTTP ${response.status}`);
  }
  const body = (await response.json()) as { headers: Record<string, string> };
  console.log(`\n=== ${label} — what the server saw ===`);
  console.log(JSON.stringify(body.headers, null, 2));
}

async function main(): Promise<void> {
  await echoHeaders('BARE (fetch defaults)', BARE_HEADERS);
  await echoHeaders('BROWSER-LIKE', BROWSER_HEADERS);
  console.log(
    '\nCompare: which one would YOU flag as a bot if you ran a website?',
  );
}

main().catch((error: unknown) => {
  console.error('Experiment failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
