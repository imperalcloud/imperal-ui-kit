import {
  buildSnapshotIndex,
  decodeEntryBody,
  loadSnapshot,
  matchSnapshotEntry,
} from './snapshot.mjs';

/**
 * Node.js `--import` preload that intercepts `globalThis.fetch` and serves
 * recorded responses from a visual-diff snapshot JSON file.
 *
 * Usage:
 *   VISUAL_DIFF_SNAPSHOT=/abs/path/to/snapshot.json \
 *   NODE_OPTIONS="--import /abs/path/to/tools/visual-diff/fetch-replay-preload.mjs" \
 *   next build   # or: next start
 *
 * Why this exists:
 *   Next.js inlines `NEXT_PUBLIC_*` variables at build time, so changing env
 *   vars at `next start` time does not redirect compiled SSR/ISR fetches.
 *   Intercepting `globalThis.fetch` freezes every gateway request (catalog,
 *   stats, categories, pricing-meta, billing plans, app icons) for BOTH
 *   `next build` and `next start` without touching application code.
 *
 * Optional env:
 *   VISUAL_DIFF_SNAPSHOT_STRICT=1  -> return 503 for unmatched requests to
 *                                     recorded snapshot origins instead of
 *                                     falling through to the live network.
 */
const snapshotPath = process.env.VISUAL_DIFF_SNAPSHOT;

if (snapshotPath && typeof globalThis.fetch === 'function') {
  const snapshot = loadSnapshot(snapshotPath);
  const index = buildSnapshotIndex(snapshot);
  const originSet = new Set(index.origins);
  const strict = process.env.VISUAL_DIFF_SNAPSHOT_STRICT === '1';
  const originalFetch = globalThis.fetch.bind(globalThis);

  function extractUrl(input) {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.toString();
    if (input && typeof input.url === 'string') return input.url;
    return null;
  }

  function extractMethod(input, init) {
    const raw = init?.method || (input && typeof input === 'object' ? input.method : null) || 'GET';
    return String(raw).toUpperCase();
  }

  globalThis.fetch = async function visualDiffReplayFetch(input, init) {
    const urlStr = extractUrl(input);
    const method = extractMethod(input, init);

    if (urlStr && (method === 'GET' || method === 'HEAD')) {
      let parsedOrigin = null;
      try {
        parsedOrigin = new URL(urlStr).origin;
      } catch {
        parsedOrigin = null;
      }

      if (parsedOrigin && originSet.has(parsedOrigin)) {
        const entry = matchSnapshotEntry(index, urlStr);
        if (entry) {
          const body = method === 'HEAD' ? null : decodeEntryBody(entry);
          return new Response(body, {
            status: entry.status || 200,
            headers: {
              'content-type': entry.contentType || 'application/octet-stream',
              'cache-control': 'no-store',
              'x-visual-diff-snapshot': 'hit',
            },
          });
        }
        if (strict) {
          return new Response(
            JSON.stringify({ error: 'visual_diff_snapshot_miss', url: urlStr }),
            {
              status: 503,
              headers: {
                'content-type': 'application/json; charset=utf-8',
                'x-visual-diff-snapshot': 'miss',
              },
            },
          );
        }
      }
    }

    return originalFetch(input, init);
  };
}
