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
  tailwindPalette: /\b(?:bg|text|border(?:-[trblxyse])?|ring|fill|stroke|from|to|via|divide(?:-[xy])?|decoration|outline|shadow|accent|caret|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}(?:\/\d{1,3})?\b/g,
  rawColorFn: /\b(?:rgba?|hsla?)\([^)]*\)/g,
  rawWhiteBlackText: /\btext-(?:white|black)(?:\/\d{1,3})?\b/g,
  textRoleAsFill: /\bbackground(?:-color|Color)?\s*:\s*[^;,\n]*var\(--imp-color-(?:danger|success|warning|info|accent)\)/g,
};

/**
 * Raw neutral white/black utilities (bg-white, bg-black, bg-black/60,
 * border-white, etc.) are strictly forbidden in declarative D*.tsx components:
 * use semantic Workspace v4 / surface / scrim / thumb tokens instead.
 */
const DECLARATIVE_RAW_NEUTRAL = /\b(?:bg|text|border(?:-[trblxyse])?|ring|fill|stroke|from|to|via|divide(?:-[xy])?|decoration|outline|shadow|accent|caret|placeholder)-(?:white|black)(?:\/\d{1,3})?\b/g;

const SEMANTIC_SOLID_BG = /\bbg-(danger|success|warning|info|accent)\b(?![-/])/g;
const SEMANTIC_FILL_BG = /\bbg-(danger|success|warning|info|accent)-fill\b/g;
const PRIMARY_SOLID_BG = /\bbg-primary\b(?![-/])/;
const TEXT_OR_BUTTON_MARKER = /\b(?:text-(?:xs|sm|base|lg|body|muted|subtle|white|black|on-)|button-base|btn-shape|font-(?:medium|semibold|bold))\b/;
const BAD_ON_SEMANTIC_INK = /\btext-(?:body|muted|subtle|white|black|on-primary)\b/;
const BAD_ON_PRIMARY_INK = /\btext-(?:body|muted|subtle|white|black)\b/;

const ALLOWED = {
  'src/parts/lib/__tests__/messageMetaRender.test.tsx': {
    hex: 1,
    why: 'a message id shown as "#1ad1f3" (its short form), not a colour',
  },
  'src/parts/features/byollm/byollmMeta.ts': {
    hex: 14,
    why: 'the AI providers\' own brand colours (Anthropic, OpenAI, Google...) on their logos: a brand mark keeps its colour in every theme',
  },
  'src/parts/components/HiveResidents.tsx': {
    rawColorFn: 1,
    rawWhiteBlackText: 1,
    why: 'a person\'s identity colour: a hue from the name at fixed 38% lightness, so white initials read on it in both themes',
  },
  'src/hive-atmosphere.css': {
    rawColorFn: 35,
    why: 'the Imperal hive backdrop is a fixed brand scene identical on imperal.io, the panel and Webbee Desktop (obsidian, hive blue, honey, ultra, mint); it must not follow a theme',
  },
  'src/portal.css': {
    rawColorFn: 27,
    why: 'the Lit Hive portal stage (Loading / Welcome / Login) is a fixed dark obsidian brand scene paired with HiveAtmosphere across imperal.io, Web Panel, Desktop and Mobile; its lighting, beams and glass rim must stay constant across host themes',
  },
  'src/components/DGraphView.tsx': {
    hex: 23,
    rawColorFn: 1,
    why: 'cytoscape paints on a <canvas> from a JS stylesheet; CSS custom properties never reach it',
  },
  'src/components/DHtml.tsx': {
    hex: 9,
    why: 'the light/dark body CSS of a sandboxed srcdoc iframe; the page tokens do not cascade into it',
  },
  'src/components/surface-system.test.tsx': {
    primitive: 2,
    tailwindPalette: 4,
    why: 'regression tests asserting vendored dark ramp (--imp-gray-800) and legacy gray-* utility bridges map to semantic ink tokens',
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
  const rel = relative(root, file).replace(/\\/g, '/');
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
  const isDeclarativeComponent = /^src\/components\/D[^/]*\.tsx$/.test(rel) && !rel.endsWith('.test.tsx');
  if (isDeclarativeComponent) {
    lines.forEach((line, i) => {
      for (const m of line.matchAll(DECLARATIVE_RAW_NEUTRAL)) {
        problems.push(`${rel}:${i + 1}: raw neutral utility "${m[0]}" in declarative component — use semantic Workspace v4 / surface / scrim / thumb tokens instead`);
      }
    });
  }
  if (!rel.endsWith('.test.ts') && !rel.endsWith('.test.tsx')) {
    lines.forEach((line, i) => {
      for (const m of line.matchAll(SEMANTIC_SOLID_BG)) {
        if (TEXT_OR_BUTTON_MARKER.test(line)) {
          problems.push(`${rel}:${i + 1}: text/button uses bare "${m[0]}" — use "bg-${m[1]}-fill text-on-${m[1]}-fill" so ink stays WCAG AA in both themes`);
        }
      }
      for (const m of line.matchAll(SEMANTIC_FILL_BG)) {
        const badInk = line.match(BAD_ON_SEMANTIC_INK);
        if (badInk) {
          problems.push(`${rel}:${i + 1}: "${m[0]}" paired with incompatible ink "${badInk[0]}" — use "text-on-${m[1]}-fill"`);
        }
        for (const ink of line.matchAll(/\btext-on-(danger|success|warning|info|accent)-fill\b/g)) {
          if (ink[1] !== m[1]) {
            problems.push(`${rel}:${i + 1}: "${m[0]}" paired with mismatched "${ink[0]}" — use "text-on-${m[1]}-fill"`);
          }
        }
      }
      if (PRIMARY_SOLID_BG.test(line)) {
        const badInk = line.match(BAD_ON_PRIMARY_INK);
        if (badInk) {
          problems.push(`${rel}:${i + 1}: "bg-primary" paired with incompatible ink "${badInk[0]}" — use "text-on-primary"`);
        }
      }
    });
  }
}

if (problems.length) {
  console.error(
    `token usage FAILED (${problems.length}): use semantic tokens (--imp-color-*, bg-*-fill + text-on-*-fill) instead of primitive scales, raw hex, Tailwind palette utilities, rgb()/hsl(), raw text-white/black, or mismatched fill/ink pairs`,
  );
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `token usage OK: ${scanned} files in src/, 0 primitive tokens, 0 hex, 0 Tailwind palette classes, 0 raw rgb/hsl(), 0 raw text-white/black, 0 raw neutral classes in D*.tsx, and 0 text-on-text-role fill mismatches outside ${Object.keys(ALLOWED).length} listed exception(s)`,
);
