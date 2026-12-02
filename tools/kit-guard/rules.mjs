import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';

const TAILWIND_PALETTES = [
  'slate', 'gray', 'zinc', 'neutral', 'stone',
  'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal',
  'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose',
];

const COLOR_UTILITY_PREFIXES = [
  'bg', 'text', 'border', 'border-t', 'border-r', 'border-b', 'border-l',
  'border-x', 'border-y', 'ring', 'ring-offset', 'outline', 'fill', 'stroke',
  'from', 'via', 'to', 'decoration', 'accent', 'caret', 'divide', 'placeholder',
  'shadow',
];

const NEXT_ROUTE_FILES = new Set([
  'page', 'layout', 'loading', 'error', 'global-error', 'not-found',
  'template', 'default', 'route', 'middleware', 'proxy',
  'opengraph-image', 'twitter-image', 'icon', 'apple-icon', 'sitemap', 'robots',
]);

const COMPONENT_CONTAINER_RE = /(?:^|\/)(?:components|ui|primitives|widgets|common|shared|kit|declarative)\//i;

const TAILWIND_PALETTE_CLASS_RE = new RegExp(
  `(?<![A-Za-z0-9_\\-/])((?:[a-z0-9\\-\\[\\]_&>*:]+:)*(?:${COLOR_UTILITY_PREFIXES.join('|')})-(?:(?:${TAILWIND_PALETTES.join('|')})-(?:50|100|200|300|400|500|600|700|800|900|950)|white|black)(?:/(?:[0-9]{1,3}|\\[[^\\]]+\\]))?)(?![A-Za-z0-9_\\-/])`,
  'g',
);

const TAILWIND_ARBITRARY_COLOR_RE = new RegExp(
  `(?<![A-Za-z0-9_\\-/])((?:[a-z0-9\\-\\[\\]_&>*:]+:)*(?:${COLOR_UTILITY_PREFIXES.join('|')})-\\[(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|lch|lab)\\([^\\]]+\\))\\](?:/(?:[0-9]{1,3}|\\[[^\\]]+\\]))?)(?![A-Za-z0-9_\\-/])`,
  'g',
);

const RAW_COLOR_FUNC_RE = /(?<![A-Za-z0-9_-])((?:rgba?|hsla?|oklch|oklab|lch|lab)\(\s*[^)]*\))/gi;
const RAW_HEX_RE = /(?<![A-Za-z0-9_/?=&])(#[0-9a-fA-F]{3,8})(?![A-Za-z0-9_-])/g;

const HEX_WORD_FALSE_POSITIVES = new Set([
  '#add', '#ace', '#bad', '#bed', '#bee', '#cab', '#cad', '#dab', '#dad',
  '#ebb', '#fab', '#fad', '#fed', '#fee',
  '#bead', '#beef', '#cafe', '#cede', '#daff', '#dead', '#deaf', '#deed',
  '#face', '#fade', '#feed',
  '#accede', '#beaded', '#bedded', '#decade', '#deface', '#efface', '#facade',
]);

/**
 * Strip comments while preserving line breaks and character indices so
 * line/column numbers stay exact.
 */
export function stripCommentsPreserveLayout(source, isCss) {
  let out = '';
  let i = 0;
  const n = source.length;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;

  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';

    if (inSingle) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }
    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }
    if (inTemplate) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '`') inTemplate = false;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      if (i + 1 < n) {
        out += '  ';
        i += 2;
      }
      continue;
    }

    if (!isCss && ch === '/' && next === '/') {
      while (i < n && source[i] !== '\n') {
        out += ' ';
        i += 1;
      }
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (!isCss && ch === '`') inTemplate = true;

    out += ch;
    i += 1;
  }
  return out;
}

function buildLineOffsets(text) {
  const offsets = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') offsets.push(i + 1);
  }
  return offsets;
}

function indexToLineCol(offsets, index) {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offsets[mid] <= index) lo = mid + 1;
    else hi = mid - 1;
  }
  const lineIdx = Math.max(0, hi);
  return {
    line: lineIdx + 1,
    column: index - offsets[lineIdx] + 1,
  };
}

function lineSnippet(rawLines, lineNum) {
  const text = rawLines[lineNum - 1] || '';
  return text.trim().slice(0, 140);
}

function isValidHexLength(hex) {
  const len = hex.length - 1;
  return len === 3 || len === 4 || len === 6 || len === 8;
}

function suggestForTailwindClass(cls) {
  const base = cls.split(':').pop() || cls;
  const [utility] = base.split('-');
  if (/(red|rose)/.test(base)) {
    return `Use semantic danger token (e.g. ${utility}-[var(--imp-color-danger)] or kit StatusBadge/Alert).`;
  }
  if (/(green|emerald|teal)/.test(base)) {
    return `Use semantic success token (e.g. ${utility}-[var(--imp-color-success)]).`;
  }
  if (/(amber|yellow|orange)/.test(base)) {
    return `Use semantic warning token (e.g. ${utility}-[var(--imp-color-warning)]).`;
  }
  if (/(blue|sky|indigo|cyan|violet)/.test(base)) {
    return `Use semantic primary/info token (e.g. ${utility}-[var(--imp-color-primary)] or --imp-color-info).`;
  }
  if (utility === 'bg' || utility === 'from' || utility === 'via' || utility === 'to') {
    return 'Use surface token (e.g. bg-[var(--imp-color-surface-1)] / --imp-color-surface-2).';
  }
  if (utility === 'text') {
    return 'Use text token (e.g. text-[var(--imp-color-text)] / text-[var(--imp-color-text-muted)]).';
  }
  if (utility === 'border' || utility === 'divide' || utility === 'ring' || utility === 'outline') {
    return 'Use border/focus token (e.g. border-[var(--imp-color-border)] or --imp-focus-ring).';
  }
  return 'Replace raw Tailwind palette utility with an @imperal/design-tokens semantic var(--imp-...) token.';
}

/**
 * Extract ranges of CSS property values (between `:` and `;`/`}`) so G1 does
 * not flag `#id` CSS selectors or `@import` URLs.
 */
function findCssValueRanges(cleanCss) {
  /** @type {Array<{ start: number, end: number }>} */
  const ranges = [];
  let braceDepth = 0;
  let i = 0;
  const n = cleanCss.length;

  while (i < n) {
    const ch = cleanCss[i];
    if (ch === '{') {
      braceDepth += 1;
      i += 1;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      i += 1;
      continue;
    }
    if (braceDepth > 0 && ch === ':') {
      // Skip pseudo-classes like `&:hover {` or `:focus {` inside nested CSS
      const valStart = i + 1;
      let j = valStart;
      let parenDepth = 0;
      let foundOpenBrace = false;
      while (j < n) {
        const c = cleanCss[j];
        if (c === '(') parenDepth += 1;
        else if (c === ')') parenDepth = Math.max(0, parenDepth - 1);
        else if (parenDepth === 0 && c === '{') {
          foundOpenBrace = true;
          break;
        } else if (parenDepth === 0 && (c === ';' || c === '}')) {
          break;
        }
        j += 1;
      }
      if (!foundOpenBrace && j > valStart) {
        ranges.push({ start: valStart, end: j });
      }
      i = foundOpenBrace ? j : j;
      continue;
    }
    i += 1;
  }
  return ranges;
}

function isInsideRanges(index, ranges) {
  for (const r of ranges) {
    if (index >= r.start && index < r.end) return true;
    if (r.start > index) return false;
  }
  return false;
}

function isUrlOrAnchorHex(cleanText, matchIndex, hexValue) {
  const lower = hexValue.toLowerCase();
  if (HEX_WORD_FALSE_POSITIVES.has(lower)) return true;

  const before = cleanText.slice(Math.max(0, matchIndex - 48), matchIndex);
  if (/(?:href|to|src|url|xlink:href|action|hash)\s*[:=(]\s*['"`]?[^'"`\s]*$/i.test(before)) {
    return true;
  }
  if (/https?:\/\/[^\s'"`]*$/i.test(before)) return true;
  if (/&#x?$/i.test(before)) return true;
  if (/(?:querySelector|querySelectorAll|getElementById|closest|matches)\s*\(\s*['"`][^'"`]*$/i.test(before)) {
    return true;
  }
  // Tailwind arbitrary value like bg-[#fff] is owned by G2, avoid double-counting in G1
  if (/(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|accent|caret|divide|placeholder|shadow)-\[$/.test(before)) {
    return true;
  }
  return false;
}

function isTokenBackedColorFunc(cleanText, matchIndex, fullMatch) {
  // Allow rgb(var(--imp-...) / 0.5) and similar token-based alpha wrappers
  if (/var\(\s*--imp-/i.test(fullMatch)) return true;
  // Tailwind arbitrary value like bg-[rgba(...)] is owned by G2
  const before = cleanText.slice(Math.max(0, matchIndex - 24), matchIndex);
  if (/(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|accent|caret|divide|placeholder|shadow)-\[$/.test(before)) {
    return true;
  }
  return false;
}

/**
 * Find character ranges of fallback values inside canonical `var(--imp-..., <fallback>)`
 * expressions so G1 does not flag defensive fallback literals on real design tokens.
 */
function findCanonicalVarFallbackRanges(cleanText, tokensCatalog) {
  /** @type {Array<{ start: number, end: number }>} */
  const rawRanges = [];
  const varStartRe = /var\(\s*(--imp-[a-z0-9-]+)\s*,/gi;
  const n = cleanText.length;

  for (const m of cleanText.matchAll(varStartRe)) {
    const varName = m[1];
    if (tokensCatalog && !tokensCatalog.isDesignToken(varName)) continue;
    const matchStart = m.index ?? 0;
    const fallbackStart = matchStart + m[0].length;
    let depth = 1;
    let j = fallbackStart;
    while (j < n && depth > 0) {
      const ch = cleanText[j];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      if (depth === 0) break;
      j += 1;
    }
    if (depth === 0 && j > fallbackStart) {
      rawRanges.push({ start: fallbackStart, end: j });
    }
  }

  if (rawRanges.length <= 1) return rawRanges;
  rawRanges.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged = [rawRanges[0]];
  for (let i = 1; i < rawRanges.length; i += 1) {
    const cur = rawRanges[i];
    const prev = merged[merged.length - 1];
    if (cur.start <= prev.end) {
      if (cur.end > prev.end) prev.end = cur.end;
    } else {
      merged.push(cur);
    }
  }
  return merged;
}

/**
 * G1: No raw color literals (#hex, rgb/rgba/hsl/hsla/oklch/lab/lch).
 * Defensive fallback literals inside canonical `var(--imp-*, <fallback>)` are allowed.
 */
export function scanG1RawColors(relPath, content, tokensCatalog = null) {
  const isCss = extname(relPath).toLowerCase() === '.css';
  const clean = stripCommentsPreserveLayout(content, isCss);
  const offsets = buildLineOffsets(content);
  const rawLines = content.split('\n');
  const cssRanges = isCss ? findCssValueRanges(clean) : null;
  const varFallbackRanges = findCanonicalVarFallbackRanges(clean, tokensCatalog);
  const findings = [];

  for (const m of clean.matchAll(RAW_HEX_RE)) {
    const hex = m[1];
    const idx = m.index ?? 0;
    if (!isValidHexLength(hex)) continue;
    if (isCss && cssRanges && !isInsideRanges(idx, cssRanges)) continue;
    if (isInsideRanges(idx, varFallbackRanges)) continue;
    if (!isCss && isUrlOrAnchorHex(clean, idx, hex)) continue;
    // Skip url(#clip0) in SVG/CSS
    const before = clean.slice(Math.max(0, idx - 8), idx);
    if (/url\(\s*['"]?$/i.test(before)) continue;

    const { line, column } = indexToLineCol(offsets, idx);
    findings.push({
      rule: 'G1-NO-RAW-COLOR',
      file: relPath,
      line,
      column,
      match: hex,
      message: `Raw hex color "${hex}" is forbidden outside design tokens or explicit allowPaths.`,
      suggestion: 'Replace with a semantic CSS variable from @imperal/design-tokens (e.g. var(--imp-color-text), var(--imp-color-surface-1), var(--imp-color-primary)).',
      snippet: lineSnippet(rawLines, line),
    });
  }

  for (const m of clean.matchAll(RAW_COLOR_FUNC_RE)) {
    const token = m[1];
    const idx = m.index ?? 0;
    if (isCss && cssRanges && !isInsideRanges(idx, cssRanges)) continue;
    if (isInsideRanges(idx, varFallbackRanges)) continue;
    if (isTokenBackedColorFunc(clean, idx, token)) continue;
    // Ensure it looks like a color call (contains at least one digit or %)
    if (!/[0-9%]/.test(token)) continue;

    const { line, column } = indexToLineCol(offsets, idx);
    findings.push({
      rule: 'G1-NO-RAW-COLOR',
      file: relPath,
      line,
      column,
      match: token.replace(/\s+/g, ' '),
      message: `Raw color function "${token.replace(/\s+/g, ' ')}" is forbidden outside design tokens or explicit allowPaths.`,
      suggestion: 'Use a semantic token (var(--imp-color-*)) or color-mix(in srgb, var(--imp-color-*) <pct>%, transparent).',
      snippet: lineSnippet(rawLines, line),
    });
  }

  return findings;
}

/**
 * G2: No Tailwind palette color classes (bg-slate-900, text-white/60, bg-[#...]).
 * Zero allowPaths exceptions.
 */
export function scanG2PaletteTailwind(relPath, content) {
  const isCss = extname(relPath).toLowerCase() === '.css';
  const clean = stripCommentsPreserveLayout(content, isCss);
  const offsets = buildLineOffsets(content);
  const rawLines = content.split('\n');
  const findings = [];
  const seenAtOffset = new Set();

  const patterns = [TAILWIND_PALETTE_CLASS_RE, TAILWIND_ARBITRARY_COLOR_RE];
  for (const regex of patterns) {
    for (const m of clean.matchAll(regex)) {
      const cls = m[1];
      const idx = m.index ?? 0;
      if (seenAtOffset.has(idx)) continue;

      // In CSS, only scan inside @apply directives
      if (isCss) {
        const lineStart = clean.lastIndexOf('\n', idx) + 1;
        const linePrefix = clean.slice(lineStart, idx);
        if (!/@apply\b/.test(linePrefix)) continue;
      }

      // Skip matches inside obvious URLs or file paths
      const before = clean.slice(Math.max(0, idx - 24), idx);
      if (/https?:\/\/[^\s'"`]*$/i.test(before)) continue;

      seenAtOffset.add(idx);
      const { line, column } = indexToLineCol(offsets, idx);
      findings.push({
        rule: 'G2-NO-PALETTE-TAILWIND',
        file: relPath,
        line,
        column,
        match: cls,
        message: `Raw Tailwind palette utility "${cls}" bypasses @imperal/design-tokens themes.`,
        suggestion: suggestForTailwindClass(cls),
        snippet: lineSnippet(rawLines, line),
      });
    }
  }

  return findings;
}

/**
 * G3: No direct overrides of canonical --imp-* design tokens outside
 * ThemeRoot / approved preset files (allowPaths.G3).
 */
export function scanG3ImpTokenOverride(relPath, content, tokensCatalog) {
  const isCss = extname(relPath).toLowerCase() === '.css';
  const clean = stripCommentsPreserveLayout(content, isCss);
  const offsets = buildLineOffsets(content);
  const rawLines = content.split('\n');
  const findings = [];
  const seen = new Set();

  if (isCss) {
    // Match CSS custom property declarations: `--imp-foo: value;`
    const cssDeclRe = /(^|[{;\n])\s*(--imp-[a-z0-9-]+)\s*:/gm;
    for (const m of clean.matchAll(cssDeclRe)) {
      const varName = m[2];
      if (!tokensCatalog.isDesignToken(varName)) continue;
      const idx = (m.index ?? 0) + m[0].indexOf(varName);
      if (seen.has(idx)) continue;
      seen.add(idx);
      const { line, column } = indexToLineCol(offsets, idx);
      findings.push({
        rule: 'G3-NO-IMP-OVERRIDE',
        file: relPath,
        line,
        column,
        match: varName,
        message: `Direct CSS override of design token "${varName}" is forbidden outside ThemeRoot / presets.`,
        suggestion: 'Configure appearance via an @imperal/design-tokens preset (5 levers) or ThemeRoot, not manual CSS overrides.',
        snippet: lineSnippet(rawLines, line),
      });
    }
    return findings;
  }

  // JS/TS/TSX: setProperty('--imp-...', ...)
  const setPropRe = /\.setProperty\(\s*['"`](--imp-[a-z0-9-]+)['"`]/g;
  for (const m of clean.matchAll(setPropRe)) {
    const varName = m[1];
    if (!tokensCatalog.isDesignToken(varName)) continue;
    const idx = m.index ?? 0;
    if (seen.has(idx)) continue;
    seen.add(idx);
    const { line, column } = indexToLineCol(offsets, idx);
    findings.push({
      rule: 'G3-NO-IMP-OVERRIDE',
      file: relPath,
      line,
      column,
      match: varName,
      message: `Runtime override of design token "${varName}" via setProperty() is forbidden outside ThemeRoot.`,
      suggestion: 'Route dynamic theme token writes exclusively through ThemeRoot / allowlisted theme applier.',
      snippet: lineSnippet(rawLines, line),
    });
  }

  // JS/TS/TSX: object literal key `'--imp-...':` or `"--imp-...":`
  const objKeyRe = /['"`](--imp-[a-z0-9-]+)['"`]\s*:/g;
  for (const m of clean.matchAll(objKeyRe)) {
    const varName = m[1];
    if (!tokensCatalog.isDesignToken(varName)) continue;
    const idx = m.index ?? 0;
    if (seen.has(idx)) continue;
    seen.add(idx);
    const { line, column } = indexToLineCol(offsets, idx);
    findings.push({
      rule: 'G3-NO-IMP-OVERRIDE',
      file: relPath,
      line,
      column,
      match: varName,
      message: `Inline style/object override of design token "${varName}" is forbidden outside ThemeRoot / presets.`,
      suggestion: 'Use a design-token preset or ThemeRoot instead of overriding --imp-* variables in component styles.',
      snippet: lineSnippet(rawLines, line),
    });
  }

  return findings;
}

function isPureUiKitReexport(clean, exportedName) {
  const fromKitRe = /from\s+['"]@imperal\/ui-kit(?:\/[^'"]*)?['"]/;
  if (!fromKitRe.test(clean)) return false;

  // Check if the file directly re-exports this symbol or imports it from @imperal/ui-kit
  const namedImportOrReexport = new RegExp(
    `(?:import|export)\\s*\\{[^}]*\\b(?:${exportedName}|D${exportedName})\\b[^}]*\\}\\s*from\\s*['"]@imperal\\/ui-kit`,
  );
  if (namedImportOrReexport.test(clean)) return true;

  if (/export\s*\*\s*from\s*['"]@imperal\/ui-kit/.test(clean)) return true;
  return false;
}

/**
 * G4: No local re-implementation of components already shipped by @imperal/ui-kit.
 */
export function scanG4DuplicateComponents(relPath, content, kitCatalog) {
  const ext = extname(relPath).toLowerCase();
  if (ext !== '.tsx' && ext !== '.jsx') return [];

  const fileStem = basename(relPath, ext);
  const stemLower = fileStem.toLowerCase();
  if (NEXT_ROUTE_FILES.has(stemLower)) return [];

  // Only inspect files inside component/UI folders OR whose filename directly matches a kit component
  const stemKey = stemLower.replace(/[_-]/g, '');
  const stemMatchesCatalog = kitCatalog.byLowerName.has(stemKey);
  if (!COMPONENT_CONTAINER_RE.test(relPath) && !stemMatchesCatalog) {
    return [];
  }

  const clean = stripCommentsPreserveLayout(content, false);
  const offsets = buildLineOffsets(content);
  const rawLines = content.split('\n');
  const findings = [];
  const reportedNames = new Set();

  // Exported React components:
  // 1. export function Name(...) / export default function Name(...)
  // 2. export const Name = ... / export const Name: FC = ...
  // 3. export class Name extends ...
  const exportDeclRe = /\bexport\s+(?:default\s+)?(?:(?:async\s+)?function|const|let|class)\s+([A-Z][A-Za-z0-9_]*)\b/g;

  for (const m of clean.matchAll(exportDeclRe)) {
    const name = m[1];
    const lookupKey = name.toLowerCase();
    const kitMatch = kitCatalog.byLowerName.get(lookupKey);
    if (!kitMatch) continue;
    if (reportedNames.has(name)) continue;
    if (isPureUiKitReexport(clean, name)) continue;

    // Ignore non-component constants (ALL_CAPS) or type-like helpers without JSX/createElement
    if (/^[A-Z0-9_]+$/.test(name)) continue;
    if (!/(?:<[A-Za-z]|createElement\(|forwardRef\(|memo\()/.test(clean)) continue;

    reportedNames.add(name);
    const idx = m.index ?? 0;
    const { line, column } = indexToLineCol(offsets, idx);
    findings.push({
      rule: 'G4-NO-DUPLICATE-COMPONENT',
      file: relPath,
      line,
      column,
      match: `${name} (kit: ${kitMatch.sdkName})`,
      message: `Local component "${name}" duplicates @imperal/ui-kit component "${kitMatch.sdkName}" (type: "${kitMatch.type}").`,
      suggestion: `Import ${kitMatch.sdkName} (or D${kitMatch.sdkName}) from "@imperal/ui-kit" instead of maintaining a local duplicate.`,
      snippet: lineSnippet(rawLines, line),
    });
  }

  // Anonymous default export in a file named after a kit component (e.g. Modal.tsx -> export default function(...) {})
  if (reportedNames.size === 0 && stemMatchesCatalog) {
    const anonDefault = clean.match(/\bexport\s+default\s+(?:function\s*\(|memo\(|forwardRef\(|\()/);
    if (anonDefault && /(?:<[A-Za-z]|createElement\()/.test(clean)) {
      const kitMatch = kitCatalog.byLowerName.get(stemKey);
      if (kitMatch && !isPureUiKitReexport(clean, kitMatch.sdkName)) {
        const idx = anonDefault.index ?? 0;
        const { line, column } = indexToLineCol(offsets, idx);
        findings.push({
          rule: 'G4-NO-DUPLICATE-COMPONENT',
          file: relPath,
          line,
          column,
          match: `${fileStem} (kit: ${kitMatch.sdkName})`,
          message: `Default-exported component in "${fileStem}${ext}" duplicates @imperal/ui-kit component "${kitMatch.sdkName}" (type: "${kitMatch.type}").`,
          suggestion: `Import ${kitMatch.sdkName} from "@imperal/ui-kit" instead of maintaining a local duplicate.`,
          snippet: lineSnippet(rawLines, line),
        });
      }
    }
  }

  return findings;
}

const GUARDED_KIT_PACKAGES = new Set([
  '@imperal/ui-kit',
  '@imperal/design-tokens',
]);

const DEP_SECTIONS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

function isValidKitSpec(spec) {
  const s = String(spec || '').trim();
  if (!s) return false;
  if (/^(?:file:|link:|portal:|workspace:|\.\.?\/|\/)/i.test(s)) return false;
  if (/^(?:git\+|github:|https?:\/\/)/i.test(s)) {
    // Must pin to a semver tag (#vX.Y.Z...) or a full/short commit SHA (#<7-40 hex>)
    return /#(?:v\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?|[0-9a-f]{7,40})$/i.test(s);
  }
  // Semver range or exact version
  return /^[~^]?\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(s);
}

/**
 * G5: @imperal/ui-kit and @imperal/design-tokens must not use local file:/link:
 * paths or unpinned git branches in package.json.
 */
export function scanG5LocalKitDeps(packageJsonPath, relPath = 'package.json') {
  const rawText = readFileSync(packageJsonPath, 'utf8');
  const pkg = JSON.parse(rawText);
  const rawLines = rawText.split('\n');
  const findings = [];

  for (const section of DEP_SECTIONS) {
    const deps = pkg[section];
    if (!deps || typeof deps !== 'object') continue;
    for (const [name, spec] of Object.entries(deps)) {
      if (!GUARDED_KIT_PACKAGES.has(name)) continue;
      if (isValidKitSpec(spec)) continue;

      const lineIdx = rawLines.findIndex(
        (l) => l.includes(`"${name}"`) && l.includes(String(spec)),
      );
      const line = lineIdx >= 0 ? lineIdx + 1 : 1;
      const repoName = name === '@imperal/ui-kit' ? 'imperal-ui-kit' : 'imperal-design-tokens';

      findings.push({
        rule: 'G5-NO-LOCAL-KIT-DEP',
        file: relPath,
        line,
        column: 1,
        match: `${section}.${name}=${spec}`,
        message: `Dependency "${name}" in ${section} uses forbidden/unpinned specifier "${spec}".`,
        suggestion: `Pin "${name}" to a release tag (e.g. "git+https://github.com/imperalcloud/${repoName}.git#v0.3.1") or a published semver version.`,
        snippet: lineSnippet(rawLines, line),
      });
    }
  }

  return findings;
}
