import fs from 'node:fs';
import path from 'node:path';
import pngjs from 'pngjs';
import pixelmatch from 'pixelmatch';

const { PNG } = pngjs;

/**
 * Normalize and clamp mask rectangles to image bounds.
 */
export function normalizeMaskRects(maskRects, width, height) {
  if (!Array.isArray(maskRects) || maskRects.length === 0) return [];
  const out = [];
  for (const r of maskRects) {
    if (!r || typeof r !== 'object') continue;
    const x1 = Math.max(0, Math.min(width, Math.floor(Number(r.x) || 0)));
    const y1 = Math.max(0, Math.min(height, Math.floor(Number(r.y) || 0)));
    const x2 = Math.max(x1, Math.min(width, Math.ceil((Number(r.x) || 0) + (Number(r.width) || 0))));
    const y2 = Math.max(y1, Math.min(height, Math.ceil((Number(r.y) || 0) + (Number(r.height) || 0))));
    if (x2 > x1 && y2 > y1) {
      out.push({ x: x1, y: y1, width: x2 - x1, height: y2 - y1 });
    }
  }
  return out;
}

function applyMaskRectsToBuffers(dataA, dataB, width, height, maskRects) {
  const rects = normalizeMaskRects(maskRects, width, height);
  if (rects.length === 0) return { maskedRects: 0, maskedPixels: 0 };

  const seen = new Uint8Array(width * height);
  let maskedPixels = 0;

  for (const r of rects) {
    for (let y = r.y; y < r.y + r.height; y++) {
      const rowOffset = y * width;
      for (let x = r.x; x < r.x + r.width; x++) {
        const pIdx = rowOffset + x;
        if (seen[pIdx] === 0) {
          seen[pIdx] = 1;
          maskedPixels++;
        }
        const i = pIdx << 2;
        dataA[i] = 0;
        dataA[i + 1] = 0;
        dataA[i + 2] = 0;
        dataA[i + 3] = 255;
        dataB[i] = 0;
        dataB[i + 1] = 0;
        dataB[i + 2] = 0;
        dataB[i + 3] = 255;
      }
    }
  }

  return { maskedRects: rects.length, maskedPixels };
}

/**
 * Decode a PNG Buffer and compute strict pixel diff against another PNG Buffer.
 * Uses pngjs + pixelmatch (no hand-rolled PNG decoders).
 * Optional `maskRects` (array of `{ x, y, width, height }`) excludes dynamic
 * regions from comparison without mutating the source PNGs on disk.
 */
export function comparePngBuffers(beforeBuf, afterBuf, options = {}) {
  const {
    threshold = 0,
    includeAA = true,
    alpha = 0.1,
    diffColor = [255, 0, 110],
    maskRects = [],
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
      maskedRects: 0,
      maskedPixels: 0,
      diffBuffer: PNG.sync.write(diffPng),
    };
  }

  const { width, height } = imgA;
  const totalPixels = width * height;
  const { maskedRects, maskedPixels } = applyMaskRectsToBuffers(
    imgA.data,
    imgB.data,
    width,
    height,
    maskRects,
  );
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
    maskedRects,
    maskedPixels,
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

function loadManifestMaskMap(dir) {
  const map = new Map();
  if (!dir) return map;
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return map;
  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const shot of raw?.shots || []) {
      if (shot?.file && Array.isArray(shot.maskRects) && shot.maskRects.length > 0) {
        map.set(shot.file, shot.maskRects);
      }
    }
  } catch {
    // Ignore unreadable manifest and proceed without manifest masks.
  }
  return map;
}

/**
 * Compare two directories of PNG screenshots shot-for-shot.
 * Automatically applies `maskRects` recorded in `beforeDir/manifest.json` and
 * `afterDir/manifest.json` unless `useManifestMasks: false`.
 */
export function compareDirectories(beforeDir, afterDir, options = {}) {
  const {
    diffDir = null,
    threshold = 0,
    maxDiffPercent = 0,
    includeAA = true,
    useManifestMasks = true,
    maskRects = [],
    maskRectsByFile = null,
  } = options;

  const beforeFiles = listPngs(beforeDir);
  const afterFiles = listPngs(afterDir);
  const beforeSet = new Set(beforeFiles);
  const afterSet = new Set(afterFiles);
  const allFiles = Array.from(new Set([...beforeFiles, ...afterFiles])).sort();
  const beforeMasks = useManifestMasks ? loadManifestMaskMap(beforeDir) : new Map();
  const afterMasks = useManifestMasks ? loadManifestMaskMap(afterDir) : new Map();

  const items = [];
  let passed = 0;
  let changed = 0;
  let missing = 0;
  let extra = 0;
  let dimensionMismatch = 0;
  let maxDiffPercentObserved = 0;
  let totalDiffPixels = 0;
  let totalMaskedRects = 0;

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
    const perFileOverride =
      maskRectsByFile instanceof Map
        ? maskRectsByFile.get(file) || []
        : (maskRectsByFile && Array.isArray(maskRectsByFile[file]) ? maskRectsByFile[file] : []);
    const combinedMasks = [
      ...(beforeMasks.get(file) || []),
      ...(afterMasks.get(file) || []),
      ...(Array.isArray(maskRects) ? maskRects : []),
      ...perFileOverride,
    ];
    const res = comparePngFiles(beforePath, afterPath, diffOutPath, {
      threshold,
      includeAA,
      maskRects: combinedMasks,
    });

    totalDiffPixels += res.diffPixels;
    totalMaskedRects += res.maskedRects || 0;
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
      totalMaskedRects,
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
    `- **Summary:** total=${s.total}, passed=${s.passed}, changed=${s.changed} (>${result.maxDiffPercent}%), broken=${s.broken} (missing=${s.missing}, extra=${s.extra}, dim_mismatch=${s.dimensionMismatch})${s.totalMaskedRects ? `, maskedRects=${s.totalMaskedRects}` : ''}`,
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
