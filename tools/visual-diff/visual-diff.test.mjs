import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import pngjs from 'pngjs';
import {
  compareDirectories,
  comparePngBuffers,
  comparePngFiles,
  formatMarkdownReport,
} from './compare.mjs';
import { PROJECT_PROFILES } from './capture.mjs';
import {
  buildSnapshotIndex,
  matchSnapshotEntry,
  recordSnapshot,
  siteReplayEnv,
  startSnapshotServer,
} from './snapshot.mjs';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));

const { PNG } = pngjs;

function makeSolidPng(width, height, rgba = [10, 20, 30, 255], mutatePixel = null) {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) << 2;
      png.data[idx] = rgba[0];
      png.data[idx + 1] = rgba[1];
      png.data[idx + 2] = rgba[2];
      png.data[idx + 3] = rgba[3];
    }
  }
  if (mutatePixel) mutatePixel(png);
  return PNG.sync.write(png);
}

describe('tools/visual-diff', () => {
  it('reports 0 diff pixels and PASS for identical PNG buffers', () => {
    const a = makeSolidPng(16, 16, [9, 9, 11, 255]);
    const b = makeSolidPng(16, 16, [9, 9, 11, 255]);
    const res = comparePngBuffers(a, b);
    expect(res.ok).toBe(true);
    expect(res.status).toBe('pass');
    expect(res.diffPixels).toBe(0);
    expect(res.diffPercent).toBe(0);
    expect(res.maxChannelDelta).toBe(0);
    expect(res.diffBuffer).toBeNull();
  });

  it('detects a single changed pixel at threshold=0 and produces a diff image', () => {
    const a = makeSolidPng(10, 10, [9, 9, 11, 255]);
    const b = makeSolidPng(10, 10, [9, 9, 11, 255], (png) => {
      png.data[0] = 200;
    });
    const res = comparePngBuffers(a, b, { threshold: 0 });
    expect(res.ok).toBe(false);
    expect(res.status).toBe('changed');
    expect(res.diffPixels).toBe(1);
    expect(res.diffPercent).toBe(1);
    expect(res.maxChannelDelta).toBe(191);
    expect(res.diffBuffer).toBeInstanceOf(Buffer);
  });

  it('flags dimension mismatch cleanly without crashing', () => {
    const a = makeSolidPng(10, 10);
    const b = makeSolidPng(12, 10);
    const res = comparePngBuffers(a, b);
    expect(res.ok).toBe(false);
    expect(res.status).toBe('dimension_mismatch');
    expect(res.width).toBe(10);
    expect(res.afterWidth).toBe(12);
    expect(res.diffPercent).toBe(100);
  });

  it('compares directories shot-for-shot, writes diffs, and formats Markdown report', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'visual-diff-test-'));
    try {
      const beforeDir = path.join(tmp, 'before');
      const afterDir = path.join(tmp, 'after');
      const diffDir = path.join(tmp, 'diff');
      fs.mkdirSync(beforeDir);
      fs.mkdirSync(afterDir);

      fs.writeFileSync(path.join(beforeDir, 'home-1440-dark.png'), makeSolidPng(8, 8, [12, 12, 16, 255]));
      fs.writeFileSync(path.join(afterDir, 'home-1440-dark.png'), makeSolidPng(8, 8, [12, 12, 16, 255]));

      fs.writeFileSync(path.join(beforeDir, 'pricing-375-dark.png'), makeSolidPng(8, 8, [12, 12, 16, 255]));
      fs.writeFileSync(
        path.join(afterDir, 'pricing-375-dark.png'),
        makeSolidPng(8, 8, [12, 12, 16, 255], (png) => {
          png.data[4] = 250;
        }),
      );

      fs.writeFileSync(path.join(beforeDir, 'only-before.png'), makeSolidPng(4, 4));

      const dirRes = compareDirectories(beforeDir, afterDir, { diffDir, threshold: 0, maxDiffPercent: 0 });
      expect(dirRes.ok).toBe(false);
      expect(dirRes.summary.total).toBe(3);
      expect(dirRes.summary.passed).toBe(1);
      expect(dirRes.summary.changed).toBe(1);
      expect(dirRes.summary.missing).toBe(1);
      expect(fs.existsSync(path.join(diffDir, 'pricing-375-dark.diff.png'))).toBe(true);

      const md = formatMarkdownReport(dirRes, 'Unit Test Diff');
      expect(md).toContain('# Unit Test Diff');
      expect(md).toContain('`home-1440-dark.png` | pass');
      expect(md).toContain('`pricing-375-dark.png` | changed');
      expect(md).toContain('`only-before.png` | missing_after');

      const single = comparePngFiles(
        path.join(beforeDir, 'home-1440-dark.png'),
        path.join(afterDir, 'home-1440-dark.png'),
      );
      expect(single.ok).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('defines canonical project profiles for site, panel, and desktop', () => {
    expect(PROJECT_PROFILES.site.widths).toEqual([375, 768, 1440]);
    expect(PROJECT_PROFILES.panel.themes).toEqual(['dark', 'light']);
    expect(PROJECT_PROFILES.desktop.routes).toContain('/');
  });

  it('ignores diffs inside maskRects while still catching changes outside them', () => {
    const a = makeSolidPng(20, 20, [10, 15, 20, 255]);
    const bMaskedOnly = makeSolidPng(20, 20, [10, 15, 20, 255], (png) => {
      // Pixel at (5, 5) is inside the masked rectangle {x: 4, y: 4, width: 4, height: 4}
      const idx = (20 * 5 + 5) << 2;
      png.data[idx] = 240;
    });

    const maskedRes = comparePngBuffers(a, bMaskedOnly, {
      threshold: 0,
      maskRects: [{ x: 4, y: 4, width: 4, height: 4 }],
    });
    expect(maskedRes.ok).toBe(true);
    expect(maskedRes.status).toBe('pass');
    expect(maskedRes.diffPixels).toBe(0);
    expect(maskedRes.maskedRects).toBe(1);
    expect(maskedRes.maskedPixels).toBe(16);

    const bOutside = makeSolidPng(20, 20, [10, 15, 20, 255], (png) => {
      // Pixel at (5, 5) inside mask AND (15, 15) outside mask
      const idxIn = (20 * 5 + 5) << 2;
      png.data[idxIn] = 240;
      const idxOut = (20 * 15 + 15) << 2;
      png.data[idxOut] = 240;
    });

    const outsideRes = comparePngBuffers(a, bOutside, {
      threshold: 0,
      maskRects: [{ x: 4, y: 4, width: 4, height: 4 }],
    });
    expect(outsideRes.ok).toBe(false);
    expect(outsideRes.status).toBe('changed');
    expect(outsideRes.diffPixels).toBe(1);
  });

  it('reads manifest.json maskRects in compareDirectories and honors useManifestMasks=false', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'visual-diff-mask-'));
    try {
      const beforeDir = path.join(tmp, 'before');
      const afterDir = path.join(tmp, 'after');
      fs.mkdirSync(beforeDir);
      fs.mkdirSync(afterDir);

      fs.writeFileSync(path.join(beforeDir, 'marketplace-1440-dark.png'), makeSolidPng(16, 16, [12, 12, 16, 255]));
      fs.writeFileSync(
        path.join(afterDir, 'marketplace-1440-dark.png'),
        makeSolidPng(16, 16, [12, 12, 16, 255], (png) => {
          const idx = (16 * 2 + 2) << 2;
          png.data[idx] = 250;
        }),
      );
      fs.writeFileSync(
        path.join(beforeDir, 'manifest.json'),
        JSON.stringify({
          shots: [{ file: 'marketplace-1440-dark.png', maskRects: [{ x: 1, y: 1, width: 4, height: 4 }] }],
        }),
      );

      const withMasks = compareDirectories(beforeDir, afterDir, { threshold: 0, maxDiffPercent: 0 });
      expect(withMasks.ok).toBe(true);
      expect(withMasks.summary.totalMaskedRects).toBe(1);
      expect(formatMarkdownReport(withMasks)).toContain('maskedRects=1');

      const withoutMasks = compareDirectories(beforeDir, afterDir, {
        threshold: 0,
        maxDiffPercent: 0,
        useManifestMasks: false,
      });
      expect(withoutMasks.ok).toBe(false);
      expect(withoutMasks.summary.changed).toBe(1);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('records gateway snapshot (including icons), serves replay HTTP, and intercepts Node fetch via preload', async () => {
    let counter = 100;
    const mockGateway = http.createServer((req, res) => {
      if (req.url === '/v1/marketplace/apps?per_page=500') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ apps: [{ app_id: 'demo-app', display_name: 'Demo', total_actions: counter++ }] }));
        return;
      }
      if (req.url === '/v1/marketplace/stats') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ total_apps: 1, total_installs: 10, total_actions: counter++ }));
        return;
      }
      if (req.url === '/v1/marketplace/categories') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify([{ category: 'tools', count: 1 }]));
        return;
      }
      if (req.url === '/v1/marketplace/pricing-meta') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ platform_fees: { economy: 1, standard: 2, premium: 3 }, category_defaults: { read: 1, write: 5, destructive: 10 } }));
        return;
      }
      if (req.url === '/v1/billing/plans') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify([{ id: 'pro', name: 'pro', price: 29 }]));
        return;
      }
      if (req.url === '/v1/marketplace/apps/demo-app/icon') {
        res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
        res.end('<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>');
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'not_found' }));
    });

    await new Promise((resolve) => mockGateway.listen(0, '127.0.0.1', resolve));
    const port = mockGateway.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'visual-diff-snap-'));
    const snapFile = path.join(tmp, 'gateway-snapshot.json');

    let replayServer = null;
    try {
      const snap = await recordSnapshot({ profile: 'site', baseUrl, outFile: snapFile });
      expect(snap.entryCount).toBe(6); // 5 site endpoints + 1 icon SVG
      expect(fs.existsSync(snapFile)).toBe(true);

      const index = buildSnapshotIndex(snap);
      expect(matchSnapshotEntry(index, `${baseUrl}/v1/marketplace/stats`)?.status).toBe(200);
      expect(matchSnapshotEntry(index, '/v1/marketplace/apps/demo-app/icon')?.contentType).toContain('image/svg+xml');

      // Mutate counter on live gateway; replay server must still return frozen snapshot value
      counter = 999999;
      replayServer = await startSnapshotServer(snapFile);
      const envMap = siteReplayEnv(replayServer.url);
      expect(envMap.NEXT_PUBLIC_MARKETPLACE_BASE).toBe(`${replayServer.url}/v1/marketplace`);

      const r1 = await fetch(`${replayServer.url}/v1/marketplace/stats`);
      const r2 = await fetch(`${replayServer.url}/v1/marketplace/stats`);
      expect(r1.headers.get('x-visual-diff-snapshot')).toBe('hit');
      expect(await r1.text()).toBe(await r2.text());

      // Verify fetch-replay-preload.mjs intercepts globalThis.fetch even when live mockGateway is closed
      await new Promise((resolve) => mockGateway.close(resolve));
      const preloadPath = path.join(THIS_DIR, 'fetch-replay-preload.mjs');
      const probeOut = execFileSync(
        process.execPath,
        [
          '--import',
          preloadPath,
          '-e',
          `const r = await fetch(${JSON.stringify(`${baseUrl}/v1/marketplace/stats`)});
           const m = await fetch(${JSON.stringify(`${baseUrl}/v1/unrecorded`)});
           console.log(JSON.stringify({
             hitStatus: r.status,
             hitHeader: r.headers.get('x-visual-diff-snapshot'),
             body: await r.json(),
             missStatus: m.status,
           }));`,
        ],
        {
          env: {
            ...process.env,
            VISUAL_DIFF_SNAPSHOT: snapFile,
            VISUAL_DIFF_SNAPSHOT_STRICT: '1',
          },
          encoding: 'utf8',
        },
      );
      const parsed = JSON.parse(probeOut.trim());
      expect(parsed.hitStatus).toBe(200);
      expect(parsed.hitHeader).toBe('hit');
      expect(parsed.body.total_actions).toBeLessThan(200);
      expect(parsed.missStatus).toBe(503);
    } finally {
      if (replayServer) await replayServer.close();
      if (mockGateway.listening) await new Promise((resolve) => mockGateway.close(resolve));
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
