// The two header profiles for the "what does the server see" experiment.
// Node's fetch (undici) sends almost nothing by default — no User-Agent,
// no Accept-Language. That absence is itself a bot signal.
export const BARE_HEADERS: Readonly<Record<string, string>> = {};

export const BROWSER_HEADERS: Readonly<Record<string, string>> = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

export const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Statuses worth retrying: rate limiting (429) and transient server errors.
// A 403 is NOT here on purpose — retrying a block just digs the hole deeper.
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

interface FetchOptions {
  readonly headers?: Readonly<Record<string, string>>;
  readonly maxRetries?: number;
  readonly baseBackoffMs?: number;
}

export async function fetchWithRetry(
  url: string,
  options: FetchOptions = {},
): Promise<string> {
  const { headers = BROWSER_HEADERS, maxRetries = 3, baseBackoffMs = 1000 } = options;

  let lastError: Error = new Error(`fetch failed: ${url}`);

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetch(url, { headers });

      if (response.ok) {
        return await response.text();
      }

      if (!RETRYABLE_STATUSES.has(response.status)) {
        throw new Error(`HTTP ${response.status} for ${url} (not retryable)`);
      }

      // A polite scraper honors Retry-After when the server provides it.
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterMs = retryAfterHeader
        ? Number.parseInt(retryAfterHeader, 10) * 1000
        : baseBackoffMs * 2 ** attempt;

      lastError = new Error(`HTTP ${response.status} for ${url}`);
      if (attempt < maxRetries) {
        console.warn(
          `  ${response.status} on ${url} — retrying in ${retryAfterMs}ms (attempt ${attempt + 1}/${maxRetries})`,
        );
        await delay(retryAfterMs);
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('not retryable')) {
        throw error;
      }
      // Network-level failure (DNS, reset, timeout) — also worth a retry.
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries) {
        const backoffMs = baseBackoffMs * 2 ** attempt;
        console.warn(`  network error on ${url} — retrying in ${backoffMs}ms`);
        await delay(backoffMs);
      }
    }
  }

  throw lastError;
}
