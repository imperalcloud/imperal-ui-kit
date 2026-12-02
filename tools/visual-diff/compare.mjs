import fs from 'node:fs';
import path from 'node:path';
import pngjs from 'pngjs';
import pixelmatch from 'pixelmatch';

const { PNG } = pngjs;

/**
 * Decode a PNG Buffer and compute strict pixel diff against another PNG Buffer.
 * Uses pngjs + pixelmatch (no hand-rolled PNG decoders).
 */
export function comparePngBuffers(beforeBuf, afterBuf, options = {}) {
  const {
    threshold = 0,
    includeAA = true,
    alpha = 0.1,
    diffColor = [255, 0, 110],
  } = options;

  const imgA = PNG.sync.read(beforeBuf);
  const imgB = PNG.sync.read(afterBuf);

  if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
    const outW = Math.max(imgA.width, imgB.width);
    const outH = Math.max(imgA.height, imgB.height);
    const diffPng = new PNG({ width: outW, height: outH });
    for (let i = 0; i < diffPng.data.length; i += 4) {
      diffPng.data[i] = diffColor[0];
      diffPng.data[i + 1] = diffColor[1];
      diffPng.data[i + 2] = diffColor[2];
      diffPng.data[i + 3] = 255;
    }
    return {
      ok: false,
      status: 'dimension_mismatch',
      width: imgA.width,
      height: imgA.height,
      afterWidth: imgB.width,
      afterHeight: imgB.height,
      totalPixels: outW * outH,
      diffPixels: outW * outH,
      diffPercent: 100,
      maxChannelDelta: 255,
      diffBuffer: PNG.sync.write(diffPng),
    };
  }

  const { width, height } = imgA;
  const totalPixels = width * height;
  const diffPng = new PNG({ width, height });

  const diffPixels = pixelmatch(
    imgA.data,
    imgB.data,
    diffPng.data,
    width,
    height,
    { threshold, includeAA, alpha, diffColor },
  );

  let maxChannelDelta = 0;
  if (diffPixels > 0) {
    const a = imgA.data;
    const b = imgB.data;
    for (let i = 0; i < a.length; i++) {
      const d = Math.abs(a[i] - b[i]);
      if (d > maxChannelDelta) {
        maxChannelDelta = d;
        if (maxChannelDelta === 255) break;
      }
    }
  }

  const diffPercent = totalPixels === 0 ? 0 : (diffPixels / totalPixels) * 100;

  return {
    ok: diffPixels === 0,
    status: diffPixels === 0 ? 'pass' : 'changed',
    width,
    height,
    afterWidth: width,
    afterHeight: height,
    totalPixels,
    diffPixels,
    diffPercent: Number(diffPercent.toFixed(6)),
    maxChannelDelta,
    diffBuffer: diffPixels > 0 ? PNG.sync.write(diffPng) : null,
  };
}

/**
 * Compare two PNG files on disk. Writes diffOutPath when pixels differ
 * (or when alwaysWriteDiff is true).
 */
export function comparePngFiles(beforePath, afterPath, diffOutPath = null, options = {}) {
  const beforeBuf = fs.readFileSync(beforePath);
  const afterBuf = fs.readFileSync(afterPath);
  const res = comparePngBuffers(beforeBuf, afterBuf, options);

  let writtenDiffPath = null;
  if (diffOutPath && res.diffBuffer) {
    fs.mkdirSync(path.dirname(diffOutPath), { recursive: true });
    fs.writeFileSync(diffOutPath, res.diffBuffer);
    writtenDiffPath = diffOutPath;
  }

  const { diffBuffer: _omit, ...metrics } = res;
  return {
    ...metrics,
    beforePath,
    afterPath,
    diffPath: writtenDiffPath,
  };
}

function listPngs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.png'))
    .sort();
}

/**
 * Compare two directories of PNG screenshots shot-for-shot.
 */
export function compareDirectories(beforeDir, afterDir, options = {}) {
  const {
    diffDir = null,
    threshold = 0,
    maxDiffPercent = 0,
    includeAA = true,
  } = options;

  const beforeFiles = listPngs(beforeDir);
  const afterFiles = listPngs(afterDir);
  const beforeSet = new Set(beforeFiles);
  const afterSet = new Set(afterFiles);
  const allFiles = Array.from(new Set([...beforeFiles, ...afterFiles])).sort();

  const items = [];
  let passed = 0;
  let changed = 0;
  let missing = 0;
  let extra = 0;
  let dimensionMismatch = 0;
  let maxDiffPercentObserved = 0;
  let totalDiffPixels = 0;

  for (const file of allFiles) {
    const inBefore = beforeSet.has(file);
    const inAfter = afterSet.has(file);

    if (inBefore && !inAfter) {
      missing++;
      items.push({ file, status: 'missing_after', diffPixels: null, diffPercent: null, diffPath: null });
      continue;
    }
    if (!inBefore && inAfter) {
      extra++;
      items.push({ file, status: 'extra_after', diffPixels: null, diffPercent: null, diffPath: null });
      continue;
    }

    const beforePath = path.join(beforeDir, file);
    const afterPath = path.join(afterDir, file);
    const diffOutPath = diffDir ? path.join(diffDir, file.replace(/\.png$/i, '.diff.png')) : null;
    const res = comparePngFiles(beforePath, afterPath, diffOutPath, { threshold, includeAA });

    totalDiffPixels += res.diffPixels;
    if (res.diffPercent > maxDiffPercentObserved) {
      maxDiffPercentObserved = res.diffPercent;
    }

    if (res.status === 'dimension_mismatch') {
      dimensionMismatch++;
      items.push({ file, ...res, withinBudget: false });
    } else if (res.diffPercent <= maxDiffPercent) {
      passed++;
      items.push({ file, ...res, status: res.diffPixels === 0 ? 'pass' : 'within_budget', withinBudget: true });
    } else {
      changed++;
      items.push({ file, ...res, status: 'changed', withinBudget: false });
    }
  }

  const broken = missing + extra + dimensionMismatch;
  const ok = broken === 0 && changed === 0 && allFiles.length > 0;

  return {
    ok,
    beforeDir,
    afterDir,
    diffDir,
    threshold,
    maxDiffPercent,
    summary: {
      total: allFiles.length,
      passed,
      changed,
      missing,
      extra,
      dimensionMismatch,
      broken,
      totalDiffPixels,
      maxDiffPercentObserved: Number(maxDiffPercentObserved.toFixed(6)),
    },
    items,
  };
}

/**
 * Format a compact Markdown report for review gates & Claude/owner handoffs.
 */
export function formatMarkdownReport(result, title = 'Visual Diff Report') {
  const s = result.summary;
  const lines = [
    `# ${title}`,
    '',
    `- **Verdict:** ${result.ok ? 'PASS (0 visual regressions)' : 'FAIL'}`,
    `- **Summary:** total=${s.total}, passed=${s.passed}, changed=${s.changed} (>${result.maxDiffPercent}%), broken=${s.broken} (missing=${s.missing}, extra=${s.extra}, dim_mismatch=${s.dimensionMismatch})`,
    `- **Max diff observed:** ${s.maxDiffPercentObserved}% (total diff pixels: ${s.totalDiffPixels})`,
    `- **Before:** \`${result.beforeDir}\``,
    `- **After:** \`${result.afterDir}\``,
    '',
    '| Shot | Status | Dimensions | Diff px | Diff % | Max Δ | Diff file |',
    '|---|---|---|---:|---:|---:|---|',
  ];

  for (const item of result.items) {
    const dims = item.width != null
      ? (item.status === 'dimension_mismatch'
          ? `${item.width}x${item.height} -> ${item.afterWidth}x${item.afterHeight}`
          : `${item.width}x${item.height}`)
      : '-';
    const dpx = item.diffPixels == null ? '-' : String(item.diffPixels);
    const dpct = item.diffPercent == null ? '-' : `${item.diffPercent}%`;
    const mdelta = item.maxChannelDelta == null ? '-' : String(item.maxChannelDelta);
    const dfile = item.diffPath ? `\`${path.basename(item.diffPath)}\`` : '-';
    lines.push(`| \`${item.file}\` | ${item.status} | ${dims} | ${dpx} | ${dpct} | ${mdelta} | ${dfile} |`);
  }

  lines.push('');
  return lines.join('\n');
}
