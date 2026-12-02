import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  buildSnapshotIndex,
  decodeEntryBody,
  loadSnapshot,
  matchSnapshotEntry,
} from './snapshot.mjs';

const DEFAULT_WIDTHS = [375, 768, 1440];
const DEFAULT_THEMES = ['dark', 'light'];

export const PROJECT_PROFILES = {
  site: {
    defaultUrl: 'http://127.0.0.1:3131',
    routes: ['/', '/pricing', '/marketplace', '/webbee-code'],
    widths: DEFAULT_WIDTHS,
    themes: DEFAULT_THEMES,
    freezeAnimations: true,
  },
  panel: {
    defaultUrl: 'https://panel.imperal.io',
    routes: ['/assistant', '/workspace/conversations', '/workspace/ops', '/workspace/agents'],
    widths: DEFAULT_WIDTHS,
    themes: DEFAULT_THEMES,
    freezeAnimations: true,
  },
  desktop: {
    defaultUrl: 'http://127.0.0.1:4173',
    routes: ['/'],
    widths: [1280, 1440],
    themes: DEFAULT_THEMES,
    freezeAnimations: true,
  },
};

const FREEZE_CSS = `
*, *::before, *::after {
  animation-duration: 0s !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0s !important;
  transition-delay: 0s !important;
  scroll-behavior: auto !important;
  caret-color: transparent !important;
}
`;

export function findChromeBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome/Brave/Chromium binary found; set CHROME_PATH or pass --cdp-port.');
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', (err) => reject(new Error(`CDP WebSocket error: ${err?.message || err}`)));
      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
          else res(msg.result);
        } else if (msg.method) {
          const key = `${msg.sessionId || ''}:${msg.method}`;
          const fns = this.listeners.get(key) || [];
          for (const fn of fns) fn(msg.params, msg.sessionId);
        }
      });
    });
  }

  on(method, fn, sessionId = '') {
    const key = `${sessionId}:${method}`;
    const arr = this.listeners.get(key) || [];
    arr.push(fn);
    this.listeners.set(key, arr);
    return () => {
      const cur = this.listeners.get(key) || [];
      this.listeners.set(key, cur.filter((x) => x !== fn));
    };
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout waiting for ${method}`));
        }
      }, 30000);
      this.pending.set(id, {
        resolve: (r) => { clearTimeout(timer); resolve(r); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    if (this.ws) {
      try { this.ws.close(); } catch {}
    }
  }
}

async function launchHeadlessChrome() {
  const bin = findChromeBinary();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-visual-diff-chrome-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-sync',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];

  const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Timed out starting Chrome. stderr: ${stderr.slice(-500)}`)), 20000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}). stderr: ${stderr.slice(-500)}`));
    });
  });

  return {
    wsUrl,
    cleanup: () => {
      try { proc.kill('SIGTERM'); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

async function resolveBrowserWs(cdpPort) {
  if (cdpPort) {
    const res = await fetch(`http://127.0.0.1:${cdpPort}/json/version`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`CDP port ${cdpPort} returned HTTP ${res.status}`);
    const info = await res.json();
    if (!info.webSocketDebuggerUrl) throw new Error(`CDP port ${cdpPort} missing webSocketDebuggerUrl`);
    return { wsUrl: info.webSocketDebuggerUrl, cleanup: () => {} };
  }
  return launchHeadlessChrome();
}

export function routeToSlug(route) {
  const clean = String(route).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!clean) return 'home';
  return clean.replace(/[^a-zA-Z0-9_-]+/g, '_');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Capture a full matrix of screenshots for (routes x widths x themes).
 * Works either against headless Chrome (default) or an existing --cdp-port browser.
 */
export async function captureShots(options) {
  const {
    baseUrl,
    routes = ['/'],
    widths = DEFAULT_WIDTHS,
    themes = DEFAULT_THEMES,
    outDir,
    cdpPort = null,
    freezeAnimations = true,
    viewportOnly = false,
    settleMs = 350,
    height = 900,
    snapshot = null,
    maskSelectors = [],
  } = options;

  if (!baseUrl) throw new Error('captureShots requires baseUrl');
  if (!outDir) throw new Error('captureShots requires outDir');

  const loadedSnapshot = snapshot ? loadSnapshot(snapshot) : null;
  const snapshotIndex = loadedSnapshot ? buildSnapshotIndex(loadedSnapshot) : null;
  const snapshotOriginSet = snapshotIndex ? new Set(snapshotIndex.origins) : null;
  const normalizedMaskSelectors = Array.isArray(maskSelectors)
    ? maskSelectors.map((s) => String(s).trim()).filter(Boolean)
    : [];

  fs.mkdirSync(outDir, { recursive: true });
  const browser = await resolveBrowserWs(cdpPort);
  const client = new CdpClient(browser.wsUrl);
  let targetId = null;
  let offFetchPaused = null;

  try {
    await client.connect();
    const created = await client.send('Target.createTarget', { url: 'about:blank' });
    targetId = created.targetId;
    const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });

    await client.send('Page.enable', {}, sessionId);
    await client.send('Runtime.enable', {}, sessionId);
    await client.send('Network.enable', {}, sessionId);

    let activeSnapshotHits = 0;
    let activeSnapshotMisses = 0;
    if (snapshotIndex && snapshotIndex.origins.length > 0) {
      await client.send('Fetch.enable', {
        patterns: snapshotIndex.origins.map((origin) => ({
          urlPattern: `${origin}/*`,
          requestStage: 'Request',
        })),
      }, sessionId);
      offFetchPaused = client.on('Fetch.requestPaused', async (p) => {
        const reqUrl = p.request?.url || '';
        const method = String(p.request?.method || 'GET').toUpperCase();
        try {
          if ((method === 'GET' || method === 'HEAD') && reqUrl) {
            let parsedOrigin = null;
            try { parsedOrigin = new URL(reqUrl).origin; } catch {}
            if (parsedOrigin && snapshotOriginSet.has(parsedOrigin)) {
              const entry = matchSnapshotEntry(snapshotIndex, reqUrl);
              if (entry) {
                activeSnapshotHits++;
                const bodyBuf = method === 'HEAD' ? Buffer.alloc(0) : decodeEntryBody(entry);
                await client.send('Fetch.fulfillRequest', {
                  requestId: p.requestId,
                  responseCode: entry.status || 200,
                  responseHeaders: [
                    { name: 'content-type', value: entry.contentType || 'application/octet-stream' },
                    { name: 'access-control-allow-origin', value: '*' },
                    { name: 'cache-control', value: 'no-store' },
                    { name: 'x-visual-diff-snapshot', value: 'hit' },
                  ],
                  body: bodyBuf.toString('base64'),
                }, sessionId);
                return;
              }
              activeSnapshotMisses++;
            }
          }
          await client.send('Fetch.continueRequest', { requestId: p.requestId }, sessionId);
        } catch {
          // Target or navigation may have moved on before the request resolved.
        }
      }, sessionId);
    }

    const shots = [];

    for (const route of routes) {
      const targetUrl = new URL(route, baseUrl).toString();
      const slug = routeToSlug(route);

      for (const theme of themes) {
        for (const width of widths) {
          const consoleErrors = [];
          const pageErrors = [];
          const failedRequests = [];
          activeSnapshotHits = 0;
          activeSnapshotMisses = 0;
          let mainStatus = null;
          let mainRequestId = null;
          const requestUrls = new Map();

          const offConsole = client.on('Runtime.consoleAPICalled', (p) => {
            if (p.type === 'error') {
              const text = (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').trim();
              if (text) consoleErrors.push(text);
            }
          }, sessionId);
          const offExc = client.on('Runtime.exceptionThrown', (p) => {
            const text = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception';
            pageErrors.push(text);
          }, sessionId);
          const offReq = client.on('Network.requestWillBeSent', (p) => {
            if (p.requestId && p.request?.url) {
              requestUrls.set(p.requestId, { url: p.request.url, type: p.type || 'Other' });
            }
            if (p.type === 'Document' && !mainRequestId) {
              mainRequestId = p.requestId;
            }
          }, sessionId);
          const offResp = client.on('Network.responseReceived', (p) => {
            if (p.requestId === mainRequestId) {
              mainStatus = p.response?.status ?? null;
            }
            const status = p.response?.status ?? 0;
            if (status >= 400) {
              failedRequests.push({
                url: p.response?.url || requestUrls.get(p.requestId)?.url || '',
                type: p.type || requestUrls.get(p.requestId)?.type || 'Other',
                status,
              });
            }
          }, sessionId);
          const offFail = client.on('Network.loadingFailed', (p) => {
            if (p.canceled) return;
            const info = requestUrls.get(p.requestId) || { url: '', type: p.type || 'Other' };
            failedRequests.push({
              url: info.url,
              type: p.type || info.type,
              errorText: p.errorText || 'loadingFailed',
            });
          }, sessionId);

          try {
            await client.send('Emulation.setDeviceMetricsOverride', {
              width,
              height,
              deviceScaleFactor: 1,
              mobile: width < 600,
            }, sessionId);

            await client.send('Emulation.setEmulatedMedia', {
              features: [
                { name: 'prefers-color-scheme', value: theme },
                ...(freezeAnimations ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : []),
              ],
            }, sessionId);

            const navigateAndWait = async () => {
              mainRequestId = null;
              mainStatus = null;
              failedRequests.length = 0;

              let loadedResolve;
              const loadPromise = new Promise((r) => { loadedResolve = r; });
              const offLoad = client.on('Page.loadEventFired', () => loadedResolve(), sessionId);
              try {
                await client.send('Page.navigate', { url: targetUrl }, sessionId);
                await Promise.race([loadPromise, sleep(15000)]);
              } finally {
                offLoad();
              }

              // Wait for full document readiness, stylesheets, eager image decode, fonts, and optional animation freeze.
              const readyEval = await client.send('Runtime.evaluate', {
                awaitPromise: true,
                returnByValue: true,
                expression: `(async () => {
                  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
                  const deadline = Date.now() + 10000;
                  while (document.readyState !== 'complete' && Date.now() < deadline) {
                    await sleep(40);
                  }

                  // Wait until every <link rel="stylesheet"> has attached its CSSStyleSheet.
                  while (Date.now() < deadline) {
                    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
                    if (links.every((l) => Boolean(l.sheet))) break;
                    await sleep(50);
                  }

                  document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
                  try {
                    localStorage.setItem('imperal-theme', ${JSON.stringify(theme)});
                    localStorage.setItem('theme', ${JSON.stringify(theme)});
                  } catch {}

                  // Force eager loading & decode for all <img> elements (including below-the-fold lazy images)
                  // so full-page screenshots are deterministic regardless of viewport height.
                  const imgs = Array.from(document.querySelectorAll('img'));
                  await Promise.all(imgs.map((img) => new Promise((resolve) => {
                    try {
                      if (img.loading === 'lazy') img.loading = 'eager';
                      if (img.complete && img.naturalWidth > 0) {
                        if (typeof img.decode === 'function') {
                          img.decode().then(resolve, resolve);
                        } else {
                          resolve();
                        }
                        return;
                      }
                      const timer = setTimeout(resolve, 6000);
                      const done = () => {
                        clearTimeout(timer);
                        if (typeof img.decode === 'function') {
                          img.decode().then(resolve, resolve);
                        } else {
                          resolve();
                        }
                      };
                      img.addEventListener('load', done, { once: true });
                      img.addEventListener('error', done, { once: true });
                    } catch {
                      resolve();
                    }
                  })));

                  if (${JSON.stringify(freezeAnimations)}) {
                    document.documentElement.classList.add('atmos-paused');
                    let st = document.getElementById('__imp_visual_diff_freeze__');
                    if (!st) {
                      st = document.createElement('style');
                      st.id = '__imp_visual_diff_freeze__';
                      st.textContent = ${JSON.stringify(FREEZE_CSS)};
                      document.head.appendChild(st);
                    }
                    if (typeof document.getAnimations === 'function') {
                      for (const anim of document.getAnimations()) {
                        try {
                          const timing = anim.effect && typeof anim.effect.getTiming === 'function'
                            ? anim.effect.getTiming()
                            : null;
                          if (timing && timing.iterations === Infinity) {
                            anim.pause();
                            anim.currentTime = 0;
                          } else {
                            anim.finish();
                          }
                        } catch {}
                      }
                    }
                    for (const svg of document.querySelectorAll('svg')) {
                      try {
                        if (typeof svg.pauseAnimations === 'function') svg.pauseAnimations();
                        if (typeof svg.setCurrentTime === 'function') svg.setCurrentTime(0);
                      } catch {}
                    }
                  }

                  if (document.fonts && document.fonts.ready) {
                    await document.fonts.ready;
                  }
                  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

                  const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
                  const stylesheetsLoaded = links.filter((l) => Boolean(l.sheet)).length;
                  const stylesheetsPending = links.length - stylesheetsLoaded;
                  const imagesBroken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).length;
                  return {
                    stylesheetsLoaded,
                    stylesheetsPending,
                    imagesTotal: imgs.length,
                    imagesBroken,
                  };
                })()`,
              }, sessionId);
              return readyEval.result?.value || {};
            };

            let readyInfo = await navigateAndWait();
            const cssFailed = failedRequests.some((r) => r.type === 'Stylesheet' || /\.css(\?|$)/.test(r.url));
            if (readyInfo.stylesheetsPending > 0 || cssFailed) {
              await sleep(250);
              readyInfo = await navigateAndWait();
            }

            if (settleMs > 0) await sleep(settleMs);

            const metricsEval = await client.send('Runtime.evaluate', {
              returnByValue: true,
              expression: `(() => {
                const de = document.documentElement;
                const maskSelectors = ${JSON.stringify(normalizedMaskSelectors)};
                const viewportOnlyFlag = ${JSON.stringify(Boolean(viewportOnly))};
                const maskRects = [];
                for (const selector of maskSelectors) {
                  let nodes = [];
                  try {
                    nodes = Array.from(document.querySelectorAll(selector));
                  } catch {
                    nodes = [];
                  }
                  for (const el of nodes) {
                    const r = el.getBoundingClientRect();
                    if (!r || r.width <= 0 || r.height <= 0) continue;
                    const ox = viewportOnlyFlag ? 0 : window.scrollX;
                    const oy = viewportOnlyFlag ? 0 : window.scrollY;
                    const x = Math.max(0, Math.floor(r.left + ox));
                    const y = Math.max(0, Math.floor(r.top + oy));
                    const right = Math.ceil(r.right + ox);
                    const bottom = Math.ceil(r.bottom + oy);
                    const w = right - x;
                    const h = bottom - y;
                    if (w > 0 && h > 0) {
                      maskRects.push({ x, y, width: w, height: h, selector });
                    }
                  }
                }
                return {
                  url: location.href,
                  title: document.title,
                  theme: de.getAttribute('data-theme'),
                  innerWidth: window.innerWidth,
                  scrollWidth: de.scrollWidth,
                  scrollHeight: Math.max(de.scrollHeight, document.body ? document.body.scrollHeight : 0),
                  hasOverflowX: de.scrollWidth > window.innerWidth + 1,
                  maskRects,
                };
              })()`,
            }, sessionId);

            const metrics = metricsEval.result?.value || {};
            const shotOptions = viewportOnly
              ? { format: 'png' }
              : { format: 'png', captureBeyondViewport: true };
            const shot = await client.send('Page.captureScreenshot', shotOptions, sessionId);

            const fileName = `${slug}-${width}-${theme}.png`;
            const filePath = path.join(outDir, fileName);
            fs.writeFileSync(filePath, Buffer.from(shot.data, 'base64'));

            shots.push({
              file: fileName,
              route,
              url: targetUrl,
              width,
              theme,
              httpStatus: mainStatus,
              hasOverflowX: Boolean(metrics.hasOverflowX),
              scrollWidth: metrics.scrollWidth ?? null,
              scrollHeight: metrics.scrollHeight ?? null,
              stylesheetsLoaded: readyInfo.stylesheetsLoaded ?? null,
              stylesheetsPending: readyInfo.stylesheetsPending ?? null,
              imagesTotal: readyInfo.imagesTotal ?? null,
              imagesBroken: readyInfo.imagesBroken ?? null,
              ...(Array.isArray(metrics.maskRects) && metrics.maskRects.length > 0
                ? { maskRects: metrics.maskRects }
                : {}),
              ...(snapshotIndex
                ? { snapshotHits: activeSnapshotHits, snapshotMisses: activeSnapshotMisses }
                : {}),
              failedRequests: failedRequests.slice(),
              consoleErrors,
              pageErrors,
            });
          } finally {
            offConsole();
            offExc();
            offReq();
            offResp();
            offFail();
          }
        }
      }
    }

    const manifest = {
      capturedAt: new Date().toISOString(),
      baseUrl,
      freezeAnimations,
      viewportOnly,
      ...(snapshot ? { snapshot: typeof snapshot === 'string' ? path.resolve(snapshot) : '<inline>' } : {}),
      ...(normalizedMaskSelectors.length > 0 ? { maskSelectors: normalizedMaskSelectors } : {}),
      shots,
    };
    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    return manifest;
  } finally {
    if (offFetchPaused) {
      try { offFetchPaused(); } catch {}
    }
    if (targetId) {
      try { await client.send('Target.closeTarget', { targetId }); } catch {}
    }
    client.close();
    browser.cleanup();
  }
}
