#!/usr/bin/env node
import { resolve } from 'node:path';
import { runKitGuard } from './index.mjs';

function parseArgs(argv) {
  const opts = {
    rootDir: process.cwd(),
    configPath: undefined,
    baselinePath: undefined,
    updateBaseline: false,
    ignoreBaseline: false,
    json: false,
    verbose: false,
    maxPrint: 50,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--root' && argv[i + 1]) {
      opts.rootDir = resolve(argv[++i]);
    } else if (arg === '--config' && argv[i + 1]) {
      opts.configPath = resolve(argv[++i]);
    } else if (arg === '--baseline' && argv[i + 1]) {
      opts.baselinePath = resolve(argv[++i]);
    } else if (arg === '--update-baseline') {
      opts.updateBaseline = true;
    } else if (arg === '--no-baseline') {
      opts.ignoreBaseline = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--verbose' || arg === '-v') {
      opts.verbose = true;
    } else if (arg === '--max' && argv[i + 1]) {
      opts.maxPrint = Math.max(1, Number.parseInt(argv[++i], 10) || 50);
    } else if (!arg.startsWith('-')) {
      opts.rootDir = resolve(arg);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`imp-guard — @imperal/ui-kit adoption & design-token build guard

Usage:
  imp-guard [rootDir] [options]

Options:
  --root <dir>        Project root directory to scan (default: cwd)
  --config <file>     Path to kit-guard.config.json (default: <root>/kit-guard.config.json)
  --baseline <file>   Path to ratchet baseline JSON (default: <root>/kit-guard.baseline.json)
  --update-baseline   Write current findings to the baseline file and exit 0
  --no-baseline       Ignore any existing baseline file (strict mode)
  --json              Output machine-readable JSON report
  --max <n>           Maximum new findings printed to stdout (default: 50)
  -v, --verbose       Also print baselined/resolved details
  -h, --help          Show this help message
`);
}

function formatHuman(result, opts) {
  const lines = [];
  lines.push(
    `imp-guard: scanned ${result.filesScanned} file(s) in ${result.durationMs}ms ` +
      `(catalog: ${result.catalogComponents} components, tokens: ${result.tokensCount})`,
  );

  const rules = Object.entries(result.summaryByRule);
  lines.push('Summary by rule:');
  for (const [rule, total] of rules) {
    const added = result.addedByRule[rule] || 0;
    const tag = added > 0 ? `${total} total (${added} NEW)` : `${total} total`;
    lines.push(`  ${rule}: ${tag}`);
  }

  if (result.baselineWritten) {
    lines.push(`Baseline updated: ${result.baselineFile} (${result.totalFindings} finding(s) recorded).`);
    return lines.join('\n');
  }

  if (result.resolvedCount > 0) {
    lines.push(
      `Ratchet notice: ${result.resolvedCount} baselined finding(s) were resolved. ` +
        'Run with --update-baseline to tighten the baseline.',
    );
  }

  if (result.added.length === 0) {
    lines.push(
      result.baselineUsed
        ? `PASS: 0 new violations (${result.baselined.length} baselined).`
        : 'PASS: 0 violations.',
    );
    return lines.join('\n');
  }

  lines.push(`\nFAIL: ${result.added.length} new violation(s):`);
  const toShow = result.added.slice(0, opts.maxPrint);
  for (const f of toShow) {
    lines.push(`  [${f.rule}] ${f.file}:${f.line}:${f.column} — ${f.match}`);
    lines.push(`    Why: ${f.message}`);
    lines.push(`    Fix: ${f.suggestion}`);
    if (f.snippet) {
      lines.push(`    Line: ${f.snippet}`);
    }
  }
  if (result.added.length > toShow.length) {
    lines.push(`  ... and ${result.added.length - toShow.length} more (use --max or --json to view all).`);
  }
  return lines.join('\n');
}

try {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exitCode = 0;
  } else {
    const result = runKitGuard(opts);
    if (opts.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(formatHuman(result, opts));
    }
    process.exitCode = result.ok ? 0 : 1;
  }
} catch (err) {
  console.error(`imp-guard error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 2;
}
