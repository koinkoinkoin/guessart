/**
 * HTTP helpers shared by the data scripts: descriptive User-Agent (required
 * by Wikimedia), retries, and patience with rate limits.
 * Behind an HTTPS proxy, run the scripts with NODE_USE_ENV_PROXY=1.
 */
const USER_AGENT =
  "guessart-data-prep/0.1 (https://github.com/koinkoinkoin/guessart)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url: string, init: RequestInit, tries = 8): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "User-Agent": USER_AGENT, ...init.headers },
        signal: AbortSignal.timeout(90_000),
      });
      if (res.ok) return res;
      if (res.status === 429) {
        // Rate limited: honour Retry-After (seconds), default to one minute.
        const wait = Number(res.headers.get("retry-after")) || 60;
        console.warn(`  rate limited, waiting ${wait}s`);
        await sleep(wait * 1000);
      }
      const error = new Error(`HTTP ${res.status}`);
      // Other client errors (404...) will not get better by retrying.
      if (res.status >= 400 && res.status < 500 && res.status !== 429)
        (error as Error & { fatal?: boolean }).fatal = true;
      throw error;
    } catch (err) {
      if (attempt >= tries || (err as { fatal?: boolean }).fatal) throw err;
      console.warn(`  retry ${attempt} (${(err as Error).message})`);
      await sleep(attempt * 5000);
    }
  }
}

export async function request(url: string, init: RequestInit = {}): Promise<string> {
  return (await fetchWithRetry(url, init)).text();
}

export async function download(url: string): Promise<Buffer> {
  return Buffer.from(await (await fetchWithRetry(url, {})).arrayBuffer());
}
