// [TOOL][DEBUG][HARNESS][NETWORK][DEBUG-HARNESS-01][v1.0][ACTIVE]

import type { RequestInfo, RequestInit } from 'bun';

// [FUNCTION][IMPLEMENTATION][DEBUG][FETCH-WRAPPER-01][v1.0][ACTIVE]
// Drop-in debugging harness using Bun's native BUN_CONFIG_VERBOSE_FETCH

export const fx = {
  fetch: async (url: RequestInfo, init?: RequestInit) => {
    const isDryRun = process.argv.includes('--dry-run');
    const verbose = (Bun.env.BUN_CONFIG_VERBOSE_FETCH as string | undefined) ?? 'false';

    if (isDryRun) {
      // Still produce the same log Bun would print, but skip the wire
      const method = init?.method ?? 'GET';
      console.log(`[dry-run] Would fetch  ${method} ${url}`);

      // In dry-run with curl tracing, show what the curl command would look like
      if (verbose === 'curl') {
        const curlCmd = generateCurlCommand(url, init);
        console.log(`curl ${curlCmd}`);
      }

      return new Response(null, { status: 200 }); // fake so planner keeps running
    }

    // Add custom labeling header when verbose mode is enabled
    if (verbose !== 'false') {
      const pathname = new URL(url.toString()).pathname;
      (init ??= {}).headers = {
        ...init.headers,
        'X-SMD-Chunk': pathname, // e.g. /static/app.bundle.js.map
      };
    }

    // REAL fetch; Bun itself will print when BUN_CONFIG_VERBOSE_FETCH is set
    return fetch(url, init);
  },
};

// [FUNCTION][IMPLEMENTATION][DEBUG][CURL-GENERATOR-01][v1.0][ACTIVE]
// Generate cURL command equivalent for dry-run tracing

export function generateCurlCommand(url: RequestInfo, init?: RequestInit): string {
  const urlStr = url.toString();
  const method = init?.method ?? 'GET';
  const headers = init?.headers as Record<string, string> || {};

  let cmd = `--http1.1 "${urlStr}" -X ${method}`;

  // Add headers
  for (const [key, value] of Object.entries(headers)) {
    cmd += ` -H "${key}: ${value}"`;
  }

  // Add proxy if configured
  const proxyUrl = Bun.env.HTTP_PROXY || Bun.env.HTTPS_PROXY;
  if (proxyUrl) {
    cmd += ` -x "${proxyUrl}"`;
  }

  cmd += ' --compressed';

  return cmd;
}

// [FUNCTION][IMPLEMENTATION][DEBUG][ENV-HELPER-01][v1.0][ACTIVE]
// Helper to set verbose fetch mode from CLI options

export const setVerboseFetch = (mode: 'true' | 'curl' | 'false' = 'true') => {
  process.env.BUN_CONFIG_VERBOSE_FETCH = mode;
};

// [FUNCTION][IMPLEMENTATION][DEBUG][DRY-RUN-DETECT-01][v1.0][ACTIVE]
// Detect if we're in dry-run mode

export const isDryRun = () => process.argv.includes('--dry-run');

// [FUNCTION][IMPLEMENTATION][DEBUG][VERBOSE-DETECT-01][v1.0][ACTIVE]
// Get current verbose fetch mode

export const getVerboseMode = () => Bun.env.BUN_CONFIG_VERBOSE_FETCH ?? 'false';
