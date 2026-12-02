import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

export const SNAPSHOT_SCHEMA_VERSION = 1;

export const GATEWAY_PROFILES = {
  site: {
    baseUrl: 'https://auth.imperal.io',
    endpoints: [
      '/v1/marketplace/apps?per_page=500',
      '/v1/marketplace/stats',
      '/v1/marketplace/categories',
      '/v1/marketplace/pricing-meta',
      '/v1/billing/plans',
    ],
    includeMarketplaceIcons: true,
  },
};

const TEXT_CONTENT_TYPE_RE = /^(text\/|application\/(json|javascript|xml|xhtml\+xml)|image\/svg\+xml)/i;

function isTextContentType(contentType = '') {
  return TEXT_CONTENT_TYPE_RE.test(String(contentType).split(';')[0].trim());
}

export function normalizeUrlKey(rawUrl) {
  const u = new URL(rawUrl);
  return `${u.origin}${u.pathname}${u.search}`;
}

export function normalizePathKey(rawUrl) {
  const u = new URL(rawUrl, 'http://127.0.0.1');
  return `${u.pathname}${u.search}`;
}

async function fetchOneEntry(url, timeoutMs = 15000) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  const contentType = res.headers.get('content-type') || 'application/octet-stream';
  const buf = Buffer.from(await res.arrayBuffer());
  const text = isTextContentType(contentType);
  const parsed = new URL(url);

  return {
    url: normalizeUrlKey(url),
    origin: parsed.origin,
    path: `${parsed.pathname}${parsed.search}`,
    pathname: parsed.pathname,
    status: res.status,
    contentType,
    encoding: text ? 'utf8' : 'base64',
    body: text ? buf.toString('utf8') : buf.toString('base64'),
  };
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function runWorker() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const count = Math.max(1, Math.min(limit, items.length || 1));
  await Promise.all(Array.from({ length: count }, () => runWorker()));
  return results;
}

/**
 * Record live HTTP responses into a deterministic JSON snapshot file.
 * Supports built-in profiles (e.g. `site` -> auth.imperal.io marketplace + billing + icons)
 * as well as explicit `urls`.
 */
export async function recordSnapshot(options = {}) {
  const {
    profile = null,
    baseUrl = null,
    urls = [],
    outFile = null,
    includeMarketplaceIcons = null,
    concurrency = 12,
    timeoutMs = 15000,
  } = options;

  const profileDef = profile ? GATEWAY_PROFILES[profile] : null;
  if (profile && !profileDef) {
    throw new Error(`Unknown snapshot profile "${profile}". Expected: ${Object.keys(GATEWAY_PROFILES).join(', ')}`);
  }

  const effectiveBase = baseUrl || profileDef?.baseUrl || null;
  const targetUrls = [];
  const seen = new Set();

  const addUrl = (u) => {
    const resolved = effectiveBase ? new URL(u, effectiveBase).toString() : new URL(u).toString();
    const key = normalizeUrlKey(resolved);
    if (!seen.has(key)) {
      seen.add(key);
      targetUrls.push(key);
    }
  };

  if (profileDef) {
    for (const ep of profileDef.endpoints) addUrl(ep);
  }
  for (const u of urls) addUrl(u);

  if (targetUrls.length === 0) {
    throw new Error('recordSnapshot requires --profile <name> or at least one URL.');
  }

  const primaryEntries = await mapWithConcurrency(targetUrls, concurrency, (u) => fetchOneEntry(u, timeoutMs));
  const allEntries = [...primaryEntries];

  const wantIcons = includeMarketplaceIcons != null
    ? Boolean(includeMarketplaceIcons)
    : Boolean(profileDef?.includeMarketplaceIcons);

  if (wantIcons && effectiveBase) {
    const listEntry = primaryEntries.find((e) => e.pathname === '/v1/marketplace/apps' && e.status === 200);
    if (listEntry) {
      let parsedList = null;
      try {
        parsedList = JSON.parse(listEntry.body);
      } catch {
        parsedList = null;
      }
      const apps = Array.isArray(parsedList?.apps) ? parsedList.apps : [];
      const iconUrls = [];
      for (const app of apps) {
        if (app && typeof app.app_id === 'string' && app.app_id) {
          const iconUrl = normalizeUrlKey(
            new URL(`/v1/marketplace/apps/${encodeURIComponent(app.app_id)}/icon`, effectiveBase).toString(),
          );
          if (!seen.has(iconUrl)) {
            seen.add(iconUrl);
            iconUrls.push(iconUrl);
          }
        }
      }
      if (iconUrls.length > 0) {
        const iconEntries = await mapWithConcurrency(iconUrls, concurrency, (u) => fetchOneEntry(u, timeoutMs));
        allEntries.push(...iconEntries);
      }
    }
  }

  allEntries.sort((a, b) => a.url.localeCompare(b.url));

  const snapshot = {
    version: SNAPSHOT_SCHEMA_VERSION,
    recordedAt: new Date().toISOString(),
    profile: profile || null,
    baseUrl: effectiveBase,
    entryCount: allEntries.length,
    entries: allEntries,
  };

  if (outFile) {
    const abs = path.resolve(outFile);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify(snapshot, null, 2) + '\n');
  }

  return snapshot;
}

export function loadSnapshot(snapshotOrPath) {
  if (!snapshotOrPath) return null;
  if (typeof snapshotOrPath === 'object' && Array.isArray(snapshotOrPath.entries)) {
    return snapshotOrPath;
  }
  const abs = path.resolve(String(snapshotOrPath));
  const raw = JSON.parse(fs.readFileSync(abs, 'utf8'));
  if (!raw || !Array.isArray(raw.entries)) {
    throw new Error(`Invalid visual-diff snapshot file: ${abs}`);
  }
  return raw;
}

export function buildSnapshotIndex(snapshot) {
  const byUrl = new Map();
  const byPath = new Map();
  const byPathname = new Map();
  const origins = new Set();

  for (const entry of snapshot.entries || []) {
    if (!entry || !entry.url) continue;
    byUrl.set(entry.url, entry);
    if (entry.path) byPath.set(entry.path, entry);
    if (entry.pathname && !byPathname.has(entry.pathname)) {
      byPathname.set(entry.pathname, entry);
    }
    if (entry.origin) origins.add(entry.origin);
  }

  return { byUrl, byPath, byPathname, origins: Array.from(origins).sort() };
}

export function decodeEntryBody(entry) {
  if (!entry) return Buffer.alloc(0);
  return entry.encoding === 'base64'
    ? Buffer.from(entry.body || '', 'base64')
    : Buffer.from(entry.body || '', 'utf8');
}

/**
 * Look up a recorded response for a full URL or path.
 * Priority: exact origin+pathname+search -> exact pathname+search -> pathname fallback.
 */
export function matchSnapshotEntry(index, requestUrl) {
  if (!index || !requestUrl) return null;
  try {
    const fullKey = normalizeUrlKey(requestUrl);
    if (index.byUrl.has(fullKey)) return index.byUrl.get(fullKey);
  } catch {
    // Relative URL (from http.Server req.url)
  }

  const parsed = new URL(requestUrl, 'http://127.0.0.1');
  const pathKey = `${parsed.pathname}${parsed.search}`;
  if (index.byPath.has(pathKey)) return index.byPath.get(pathKey);
  if (index.byPathname.has(parsed.pathname)) return index.byPathname.get(parsed.pathname);
  return null;
}

/**
 * Environment variables that redirect imperal.io SSR/ISR gateway fetches
 * to a local snapshot replay server.
 */
export function siteReplayEnv(replayBaseUrl) {
  const base = String(replayBaseUrl).replace(/\/+$/, '');
  return {
    VISUAL_DIFF_SNAPSHOT_URL: base,
    NEXT_PUBLIC_MARKETPLACE_BASE: `${base}/v1/marketplace`,
    NEXT_PUBLIC_MARKETPLACE_URL: `${base}/v1/marketplace/apps?per_page=500`,
    NEXT_PUBLIC_MARKETPLACE_DETAIL_BASE: `${base}/v1/marketplace/apps`,
    NEXT_PUBLIC_BILLING_PLANS_URL: `${base}/v1/billing/plans`,
    NEXT_PUBLIC_AUTH_URL: base,
  };
}

/**
 * Start a local HTTP replay server that serves frozen responses from a snapshot.
 * Used to make SSR/ISR builds & renders (like imperal.io /marketplace and /pricing)
 * 100% deterministic across before/after comparisons.
 */
export async function startSnapshotServer(snapshotOrPath, options = {}) {
  const { host = '127.0.0.1', port = 0 } = options;
  const snapshot = loadSnapshot(snapshotOrPath);
  const index = buildSnapshotIndex(snapshot);
  let hits = 0;
  let misses = 0;
  const missedPaths = [];

  const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': '*',
      });
      res.end();
      return;
    }

    const reqUrl = req.url || '/';
    const entry = matchSnapshotEntry(index, reqUrl);
    if (!entry) {
      misses++;
      if (missedPaths.length < 50) missedPaths.push(reqUrl);
      res.writeHead(404, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ error: 'snapshot_miss', path: reqUrl }));
      return;
    }

    hits++;
    const body = decodeEntryBody(entry);
    res.writeHead(entry.status || 200, {
      'Content-Type': entry.contentType || 'application/octet-stream',
      'Content-Length': String(body.length),
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'X-Visual-Diff-Snapshot': 'hit',
    });
    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(body);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://${host}:${actualPort}`;

  return {
    server,
    host,
    port: actualPort,
    url,
    entryCount: snapshot.entries.length,
    envForSite: () => siteReplayEnv(url),
    stats: () => ({ hits, misses, missedPaths: missedPaths.slice() }),
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
      }),
  };
}
