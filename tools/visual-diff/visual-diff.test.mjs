import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import pngjs from 'pngjs';
import {
  compareDirectories,
  comparePngBuffers,
  comparePngFiles,
  formatMarkdownReport,
} from './compare.mjs';
import { PROJECT_PROFILES } from './capture.mjs';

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
});
