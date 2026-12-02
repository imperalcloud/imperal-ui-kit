import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const ALL_RULES = [
  'G1-NO-RAW-COLOR',
  'G2-NO-PALETTE-TAILWIND',
  'G3-NO-IMP-OVERRIDE',
  'G4-NO-DUPLICATE-COMPONENT',
  'G5-NO-LOCAL-KIT-DEP',
];

export const DEFAULT_IGNORE_DIRS = [
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  'out',
  'coverage',
  'target',
  '.turbo',
  '.cache',
  'vendor',
  'public',
  '__tests__',
];

export const DEFAULT_IGNORE_FILE_PATTERNS = [
  /\.test\.[jt]sx?$/i,
  /\.spec\.[jt]sx?$/i,
  /\.stories\.[jt]sx?$/i,
  /\.d\.ts$/i,
];

/**
 * Normalize a project-relative POSIX path for exact allowlist matching.
 */
export function normalizeRelPath(p) {
  return String(p)
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
}

export const RULE_ALIASES = {
  G1: 'G1-NO-RAW-COLOR',
  'G1-NO-RAW-COLOR': 'G1-NO-RAW-COLOR',
  G2: 'G2-NO-PALETTE-TAILWIND',
  'G2-NO-PALETTE-TAILWIND': 'G2-NO-PALETTE-TAILWIND',
  G3: 'G3-NO-IMP-OVERRIDE',
  'G3-NO-IMP-OVERRIDE': 'G3-NO-IMP-OVERRIDE',
  G4: 'G4-NO-DUPLICATE-COMPONENT',
  'G4-NO-DUPLICATE-COMPONENT': 'G4-NO-DUPLICATE-COMPONENT',
  G5: 'G5-NO-LOCAL-KIT-DEP',
  'G5-NO-LOCAL-KIT-DEP': 'G5-NO-LOCAL-KIT-DEP',
};

export function resolveRuleId(key, context = 'config') {
  const ruleId = RULE_ALIASES[key];
  if (!ruleId) {
    throw new Error(`Unknown rule in ${context}: "${key}"`);
  }
  return ruleId;
}

export function isExplicitRelPath(norm) {
  if (!norm || /[*?{}]/.test(norm)) return false;
  const segments = norm.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') return false;
    if (seg.includes('[') || seg.includes(']')) {
      // Allow Next.js dynamic route directory segments like [slug], [...slug], [[...slug]]
      // while still rejecting glob character classes like [a-z] or inline foo[ab].tsx.
      if (!/^(\[\[\.\.\.[A-Za-z0-9_]+\]\]|\[(\.\.\.)?[A-Za-z0-9_]+\])$/.test(seg)) {
        return false;
      }
    }
  }
  return true;
}

export function normalizeKnownDuplicates(rawList) {
  if (rawList == null) return [];
  if (!Array.isArray(rawList)) {
    throw new Error('config.knownDuplicates must be an array of file paths or { path, replacement, note? } objects');
  }
  const byPath = new Map();
  for (const item of rawList) {
    let rawPath;
    let replacement = '@imperal/ui-kit';
    let note = '';
    if (typeof item === 'string') {
      rawPath = item;
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      rawPath = item.path;
      if (item.replacement != null) replacement = String(item.replacement).trim() || '@imperal/ui-kit';
      if (item.note != null) note = String(item.note).trim();
    } else {
      throw new Error('knownDuplicates entries must be a relative file path string or an object with a "path" field');
    }
    const norm = normalizeRelPath(rawPath);
    if (!isExplicitRelPath(norm)) {
      throw new Error(
        `knownDuplicates entry "${rawPath}" must be an explicit relative file path, not a wildcard pattern`,
      );
    }
    byPath.set(norm, { path: norm, replacement, note });
  }
  return [...byPath.values()];
}

export function applyAllowPaths(targetAllowPaths, rawAllow) {
  if (rawAllow == null) return targetAllowPaths;
  if (typeof rawAllow !== 'object' || Array.isArray(rawAllow)) {
    throw new Error('config.allowPaths must be an object keyed by rule id');
  }
  for (const [key, list] of Object.entries(rawAllow)) {
    const ruleId = resolveRuleId(key, 'allowPaths');
    const items = list instanceof Set ? [...list] : list;
    if (!Array.isArray(items)) {
      throw new Error(`allowPaths.${key} must be an array of exact relative file paths`);
    }
    if (ruleId === 'G2-NO-PALETTE-TAILWIND' && items.length > 0) {
      throw new Error('G2-NO-PALETTE-TAILWIND does not permit allowPaths exemptions');
    }
    if (!targetAllowPaths[ruleId]) {
      targetAllowPaths[ruleId] = new Set();
    }
    for (const item of items) {
      const norm = normalizeRelPath(item);
      if (!isExplicitRelPath(norm)) {
        throw new Error(
          `allowPaths.${key} entry "${item}" must be an explicit file path, not a wildcard pattern`,
        );
      }
      targetAllowPaths[ruleId].add(norm);
    }
  }
  return targetAllowPaths;
}

/**
 * Validate and resolve kit-guard configuration.
 *
 * Security & policy invariants:
 * - G1/G3/G4 exemptions MUST be explicit relative file paths (no glob/name
 *   wildcards like `*logo*`), preventing accidental broad opt-outs.
 * - G2-NO-PALETTE-TAILWIND has NO path exemptions (policy: zero exceptions).
 */
export function loadConfig(rootDir, configPath) {
  const absRoot = resolve(rootDir);
  const resolvedConfigPath = configPath
    ? resolve(configPath)
    : resolve(absRoot, 'kit-guard.config.json');

  let raw = {};
  let loadedFrom = null;

  if (configPath && !existsSync(resolvedConfigPath)) {
    throw new Error(`kit-guard config not found: ${resolvedConfigPath}`);
  }
  if (existsSync(resolvedConfigPath)) {
    raw = JSON.parse(readFileSync(resolvedConfigPath, 'utf8'));
    loadedFrom = resolvedConfigPath;
  }

  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('kit-guard config must be a JSON object');
  }

  const scanDirs = Array.isArray(raw.scanDirs) && raw.scanDirs.length > 0
    ? raw.scanDirs.map(normalizeRelPath)
    : ['src'];

  const ignoreDirs = new Set([
    ...DEFAULT_IGNORE_DIRS,
    ...(Array.isArray(raw.ignoreDirs) ? raw.ignoreDirs.map(normalizeRelPath) : []),
  ]);

  const includeTests = Boolean(raw.includeTests);

  /** @type {Record<string, Set<string>>} */
  const allowPaths = {
    'G1-NO-RAW-COLOR': new Set(),
    'G2-NO-PALETTE-TAILWIND': new Set(),
    'G3-NO-IMP-OVERRIDE': new Set(),
    'G4-NO-DUPLICATE-COMPONENT': new Set(),
    'G5-NO-LOCAL-KIT-DEP': new Set(),
  };

  applyAllowPaths(allowPaths, raw.allowPaths || {});

  const knownDuplicates = normalizeKnownDuplicates(raw.knownDuplicates || []);

  const enabledRules = Array.isArray(raw.rules) && raw.rules.length > 0
    ? raw.rules.map((r) => resolveRuleId(r, 'config.rules'))
    : [...ALL_RULES];

  return {
    rootDir: absRoot,
    loadedFrom,
    scanDirs,
    ignoreDirs,
    includeTests,
    allowPaths,
    knownDuplicates,
    enabledRules: new Set(enabledRules),
    baselineFile: raw.baselineFile
      ? resolve(absRoot, raw.baselineFile)
      : resolve(absRoot, 'kit-guard.baseline.json'),
  };
}
