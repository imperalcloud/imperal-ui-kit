import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const KIT_ROOT = resolve(__dirname, '../..');
const DEFAULT_CATALOG_PATH = resolve(KIT_ROOT, 'catalog/components.json');
const DEFAULT_TOKENS_PATHS = [
  resolve(KIT_ROOT, 'vendor/design-tokens/tokens.css'),
  resolve(KIT_ROOT, '../imperal-design-tokens/tokens.css'),
];

/**
 * Known design-token prefixes whose direct overrides are owned by
 * @imperal/design-tokens / presets / ThemeRoot (not arbitrary feature CSS).
 */
export const CANONICAL_TOKEN_PREFIXES = [
  '--imp-color-',
  '--imp-surface-',
  '--imp-radius-',
  '--imp-density-',
  '--imp-font-',
  '--imp-space-',
  '--imp-shadow-',
  '--imp-border-',
  '--imp-text-',
  '--imp-leading-',
  '--imp-weight-',
  '--imp-btn-',
  '--imp-card-',
  '--imp-input-',
  '--imp-modal-',
  '--imp-pill-',
  '--imp-status-',
  '--imp-chart-',
  '--imp-shell-',
  '--imp-sidebar-',
  '--imp-focus-',
  '--imp-elevation-',
  '--imp-blur-',
  '--imp-duration-',
  '--imp-ease-',
  '--imp-z-',
];

/**
 * Loads the canonical component names and aliases from @imperal/ui-kit's
 * catalog/components.json so G4 always matches the real kit surface.
 */
export function loadKitCatalog(catalogPath = DEFAULT_CATALOG_PATH) {
  const raw = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const components = Array.isArray(raw.components) ? raw.components : [];

  /** @type {Map<string, { type: string, sdkName: string, category: string }>} */
  const byLowerName = new Map();
  /** @type {Set<string>} */
  const canonicalPascalNames = new Set();

  for (const comp of components) {
    const entry = {
      type: comp.type,
      sdkName: comp.sdkName,
      category: comp.category || 'ui',
    };
    if (comp.sdkName) {
      canonicalPascalNames.add(comp.sdkName);
      byLowerName.set(comp.sdkName.toLowerCase(), entry);
      byLowerName.set(`d${comp.sdkName.toLowerCase()}`, entry);
    }
    if (comp.type) {
      byLowerName.set(comp.type.toLowerCase(), entry);
    }
    if (Array.isArray(comp.aliases)) {
      for (const alias of comp.aliases) {
        const clean = String(alias).replace(/[_-]/g, '').toLowerCase();
        byLowerName.set(clean, entry);
        byLowerName.set(`d${clean}`, entry);
      }
    }
  }

  // Common UI synonyms mapped to their canonical kit component
  const synonyms = [
    ['dialog', 'modal'],
    ['ddialog', 'modal'],
    ['slideover', 'drawer'],
    ['sheet', 'drawer'],
    ['spinner', 'loading'],
    ['callout', 'alert'],
  ];
  for (const [syn, target] of synonyms) {
    const hit = byLowerName.get(target);
    if (hit && !byLowerName.has(syn)) {
      byLowerName.set(syn, hit);
    }
  }

  return {
    version: raw.version || 'unknown',
    count: components.length,
    canonicalPascalNames,
    byLowerName,
  };
}

/**
 * Loads the exact set of --imp-* CSS custom properties defined in
 * @imperal/design-tokens so G3 distinguishes real design tokens from
 * app-local layout CSS variables (e.g. --imp-composer-h).
 */
export function loadCanonicalTokens(tokensPath, rootDir) {
  const candidates = tokensPath
    ? [tokensPath]
    : [
        ...(rootDir ? [resolve(rootDir, 'node_modules/@imperal/design-tokens/tokens.css')] : []),
        ...DEFAULT_TOKENS_PATHS,
      ];
  let css = null;
  let resolvedPath = null;
  for (const p of candidates) {
    if (existsSync(p)) {
      css = readFileSync(p, 'utf8');
      resolvedPath = p;
      break;
    }
  }

  /** @type {Set<string>} */
  const tokens = new Set();
  if (css) {
    for (const match of css.matchAll(/(--imp-[a-z0-9-]+)\s*:/g)) {
      tokens.add(match[1]);
    }
  }

  return {
    path: resolvedPath,
    tokens,
    isDesignToken(varName) {
      if (tokens.has(varName)) return true;
      return CANONICAL_TOKEN_PREFIXES.some((prefix) => varName.startsWith(prefix));
    },
  };
}
