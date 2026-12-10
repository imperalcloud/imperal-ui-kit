#!/usr/bin/env node
/**
 * Token-usage guard for src/: components colour themselves through semantic tokens
 * (--imp-color-*, --imp-chart-series-*, --imp-board-*, ...) so every theme, preset
 * and agency override reaches them. Two things are refused:
 *
 *   1. primitive scale tokens  --imp-<hue>-<step>  (e.g. --imp-blue-500)
 *   2. raw hex colours          #rgb / #rrggbb / #rrggbbaa
 *
 * A file that genuinely cannot read CSS custom properties is listed in ALLOWED
 * with its reason and the exact count it may hold, so a new literal added there
 * still fails. Exit 1 on any violation.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(root, 'src');

const RULES = {
  primitive: /--imp-(?:gray|zinc|slate|neutral|stone|blue|sky|indigo|cyan|teal|green|emerald|lime|yellow|amber|orange|red|rose|pink|fuchsia|purple|violet)-\d+\b/g,
  hex: /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g,
};

const ALLOWED = {
  'src/components/DGraphView.tsx': {
    hex: 23,
    why: 'cytoscape paints on a <canvas> from a JS stylesheet; CSS custom properties never reach it',
  },
  'src/components/DHtml.tsx': {
    hex: 9,
    why: 'the light/dark body CSS of a sandboxed srcdoc iframe; the page tokens do not cascade into it',
  },
  'src/components/surface-system.test.tsx': {
    primitive: 2,
    why: 'asserts that the vendored token file builds its dark ramp on --imp-gray-800',
  },
};

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = resolve(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(tsx?|css|mjs|js)$/.test(name)) out.push(p);
  }
  return out;
}

const problems = [];
let scanned = 0;
for (const file of walk(SRC)) {
  scanned++;
  const rel = relative(root, file);
  const lines = readFileSync(file, 'utf8').split('\n');
  for (const [rule, re] of Object.entries(RULES)) {
    const hits = [];
    lines.forEach((line, i) => {
      for (const m of line.matchAll(re)) hits.push(`${rel}:${i + 1}: ${m[0]}`);
    });
    const allowed = ALLOWED[rel]?.[rule] ?? 0;
    if (hits.length > allowed) {
      if (allowed) problems.push(`${rel}: ${hits.length} ${rule} literal(s), allowed ${allowed} (${ALLOWED[rel].why})`);
      problems.push(...hits);
    } else if (allowed && hits.length < allowed) {
      problems.push(`${rel}: allowance for ${rule} is ${allowed} but only ${hits.length} remain — lower it in scripts/check-token-usage.mjs`);
    }
  }
}

if (problems.length) {
  console.error(`token usage FAILED (${problems.length}): use semantic tokens (--imp-color-*, --imp-chart-series-*, ...) instead of primitive scales or hex`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`token usage OK: ${scanned} files in src/, 0 primitive tokens and 0 hex outside ${Object.keys(ALLOWED).length} listed exception(s)`);
