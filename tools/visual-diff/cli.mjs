#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { captureShots, PROJECT_PROFILES } from './capture.mjs';
import { compareDirectories, formatMarkdownReport } from './compare.mjs';
import { GATEWAY_PROFILES, recordSnapshot, startSnapshotServer } from './snapshot.mjs';

function printHelp() {
  console.log(`Usage:
  visual-diff snapshot --out <file> [options]
  visual-diff serve-snapshot --snapshot <file> [options]
  visual-diff capture --out <dir> [options]
  visual-diff compare --before <dir> --after <dir> [options]
  visual-diff noise --out <dir> [options]

Snapshot options:
  --profile <site>                 Preset gateway endpoints (${Object.keys(GATEWAY_PROFILES).join(', ')})
  --base-url <url>                 Override snapshot base URL
  --urls <u1,u2>                   Additional explicit URLs or paths to record
  --no-icons                       Do not auto-record /v1/marketplace/apps/<id>/icon SVGs
  --out <file>                     Output snapshot JSON path

Serve-snapshot options:
  --snapshot <file>                Snapshot JSON file to replay over HTTP
  --host <host>                    Bind host (default 127.0.0.1)
  --port <port>                    Bind port (default 0 = ephemeral)

Capture / Noise options:
  --project <site|panel|desktop>   Use preset routes/widths/themes
  --url <baseUrl>                  Base URL (overrides project default)
  --routes </a,/b>                 Comma-separated routes
  --widths <375,768,1440>          Comma-separated viewport widths
  --themes <dark,light>            Comma-separated themes
  --cdp-port <port>                Attach to existing Chrome/Brave CDP port
  --snapshot <file>                Replay frozen gateway responses in browser via CDP Fetch
  --mask-selector <css>            Repeatable CSS selector to record as dynamic maskRects
  --mask-selectors <s1,s2>         Comma-separated CSS selectors to record as dynamic maskRects
  --viewport-only                  Capture viewport only (not full page)
  --no-freeze                      Do not inject animation-freeze CSS
  --settle-ms <ms>                 Settle wait after load/theme switch (default 450)
  --out <dir>                      Output directory

Compare options:
  --before <dir>                   Baseline PNG directory
  --after <dir>                    Candidate PNG directory
  --diff <dir>                     Directory to write diff PNGs
  --report <file>                  Write Markdown report file
  --threshold <0..1>               pixelmatch threshold (default 0)
  --max-diff-percent <pct>         Allowed diff % per shot (default 0)
  --no-manifest-masks              Ignore maskRects stored in manifest.json
  --json                           Emit full JSON result to stdout
`);
}

function parseArgs(argv) {
  const args = { _: [], 'mask-selector': [] };
  const boolFlags = new Set([
    'viewport-only',
    'no-freeze',
    'no-icons',
    'no-manifest-masks',
    'json',
    'help',
  ]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      args._.push(a);
      continue;
    }
    const key = a.slice(2);
    if (boolFlags.has(key)) {
      args[key] = true;
    } else if (key === 'mask-selector') {
      args['mask-selector'].push(argv[++i]);
    } else {
      args[key] = argv[++i];
    }
  }
  return args;
}

function parseCsv(val) {
  if (!val) return undefined;
  return String(val).split(',').map((s) => s.trim()).filter(Boolean);
}

async function runCapture(args, outDir) {
  const profile = args.project ? PROJECT_PROFILES[args.project] : null;
  if (args.project && !profile) {
    throw new Error(`Unknown --project "${args.project}". Expected: ${Object.keys(PROJECT_PROFILES).join(', ')}`);
  }
  const baseUrl = args.url || profile?.defaultUrl;
  if (!baseUrl) throw new Error('Missing --url (or --project with defaultUrl).');

  const routes = parseCsv(args.routes) || profile?.routes || ['/'];
  const widths = (parseCsv(args.widths) || profile?.widths || [375, 768, 1440]).map(Number);
  const themes = parseCsv(args.themes) || profile?.themes || ['dark', 'light'];
  const cdpPort = args['cdp-port'] ? Number(args['cdp-port']) : null;
  const settleMs = args['settle-ms'] ? Number(args['settle-ms']) : 450;
  const maskSelectors = [
    ...(Array.isArray(args['mask-selector']) ? args['mask-selector'] : []),
    ...(parseCsv(args['mask-selectors']) || []),
  ];

  return captureShots({
    baseUrl,
    routes,
    widths,
    themes,
    outDir,
    cdpPort,
    freezeAnimations: !args['no-freeze'],
    viewportOnly: Boolean(args['viewport-only']),
    settleMs,
    snapshot: args.snapshot ? path.resolve(args.snapshot) : null,
    maskSelectors,
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (!cmd || args.help || cmd === 'help' || cmd === '-h') {
    printHelp();
    process.exit(0);
  }

  if (cmd === 'snapshot') {
    if (!args.out) throw new Error('snapshot requires --out <file>');
    const snap = await recordSnapshot({
      profile: args.profile || (args.urls ? null : 'site'),
      baseUrl: args['base-url'] || null,
      urls: parseCsv(args.urls) || [],
      outFile: path.resolve(args.out),
      includeMarketplaceIcons: args['no-icons'] ? false : null,
    });
    if (args.json) {
      console.log(JSON.stringify({
        outFile: path.resolve(args.out),
        profile: snap.profile,
        baseUrl: snap.baseUrl,
        recordedAt: snap.recordedAt,
        entryCount: snap.entryCount,
      }, null, 2));
    } else {
      console.log(`Recorded ${snap.entryCount} snapshot entry(ies) to ${path.resolve(args.out)} (profile=${snap.profile ?? 'custom'})`);
    }
    return;
  }

  if (cmd === 'serve-snapshot') {
    if (!args.snapshot) throw new Error('serve-snapshot requires --snapshot <file>');
    const srv = await startSnapshotServer(path.resolve(args.snapshot), {
      host: args.host || '127.0.0.1',
      port: args.port != null ? Number(args.port) : 0,
    });
    if (args.json) {
      console.log(JSON.stringify({ url: srv.url, entryCount: srv.entryCount, env: srv.envForSite() }));
    } else {
      console.log(`Serving ${srv.entryCount} snapshot entry(ies) at ${srv.url}`);
    }
    const stop = async () => {
      await srv.close();
      process.exit(0);
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    return;
  }

  if (cmd === 'capture') {
    if (!args.out) throw new Error('capture requires --out <dir>');
    const manifest = await runCapture(args, path.resolve(args.out));
    if (args.json) {
      console.log(JSON.stringify(manifest, null, 2));
    } else {
      const overflow = manifest.shots.filter((s) => s.hasOverflowX).length;
      const errors = manifest.shots.reduce((a, s) => a + s.consoleErrors.length + s.pageErrors.length, 0);
      const masked = manifest.shots.reduce((a, s) => a + (s.maskRects?.length || 0), 0);
      console.log(`Captured ${manifest.shots.length} shot(s) into ${path.resolve(args.out)} (overflowX=${overflow}, errors=${errors}, maskedRects=${masked})`);
    }
    return;
  }

  if (cmd === 'compare') {
    if (!args.before || !args.after) throw new Error('compare requires --before <dir> --after <dir>');
    const result = compareDirectories(path.resolve(args.before), path.resolve(args.after), {
      diffDir: args.diff ? path.resolve(args.diff) : null,
      threshold: args.threshold != null ? Number(args.threshold) : 0,
      maxDiffPercent: args['max-diff-percent'] != null ? Number(args['max-diff-percent']) : 0,
      useManifestMasks: !args['no-manifest-masks'],
    });

    if (args.report) {
      const md = formatMarkdownReport(result);
      fs.mkdirSync(path.dirname(path.resolve(args.report)), { recursive: true });
      fs.writeFileSync(path.resolve(args.report), md);
    }

    if (args.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      const s = result.summary;
      console.log(
        `Visual diff ${result.ok ? 'PASS' : 'FAIL'}: total=${s.total} passed=${s.passed} changed=${s.changed} broken=${s.broken} totalDiffPixels=${s.totalDiffPixels} maxDiffPercent=${s.maxDiffPercentObserved}%`,
      );
      for (const item of result.items) {
        if (item.status !== 'pass') {
          console.log(`  [${item.status}] ${item.file} diffPx=${item.diffPixels ?? '-'} diffPct=${item.diffPercent ?? '-'}% maxDelta=${item.maxChannelDelta ?? '-'}`);
        }
      }
    }
    process.exit(result.ok ? 0 : 1);
  }

  if (cmd === 'noise') {
    if (!args.out) throw new Error('noise requires --out <dir>');
    const baseOut = path.resolve(args.out);
    const run1 = path.join(baseOut, 'run1');
    const run2 = path.join(baseOut, 'run2');
    const diffDir = path.join(baseOut, 'diff');
    await runCapture(args, run1);
    await runCapture(args, run2);
    const result = compareDirectories(run1, run2, {
      diffDir,
      threshold: args.threshold != null ? Number(args.threshold) : 0,
      maxDiffPercent: args['max-diff-percent'] != null ? Number(args['max-diff-percent']) : 0,
      useManifestMasks: !args['no-manifest-masks'],
    });
    const md = formatMarkdownReport(result, 'Visual Diff Noise Measurement (run1 vs run2)');
    fs.writeFileSync(path.join(baseOut, 'noise-report.md'), md);
    if (args.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      const s = result.summary;
      console.log(
        `Noise check ${result.ok ? 'ZERO-NOISE PASS' : 'NON-ZERO NOISE'}: total=${s.total} passed=${s.passed} changed=${s.changed} totalDiffPixels=${s.totalDiffPixels} maxDiffPercent=${s.maxDiffPercentObserved}%`,
      );
    }
    process.exit(result.ok ? 0 : 1);
  }

  throw new Error(`Unknown command "${cmd}". Run with --help.`);
}

main().catch((err) => {
  console.error(`[visual-diff] ${err?.stack || err}`);
  process.exit(2);
});
