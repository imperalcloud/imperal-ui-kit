import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { compareWithBaseline, readBaseline, writeBaseline } from './baseline.mjs';
import { loadCanonicalTokens, loadKitCatalog } from './catalog.mjs';
import {
  applyAllowPaths,
  DEFAULT_IGNORE_FILE_PATTERNS,
  loadConfig,
  normalizeKnownDuplicates,
  normalizeRelPath,
  resolveRuleId,
} from './config.mjs';
import {
  scanG1RawColors,
  scanG2PaletteTailwind,
  scanG3ImpTokenOverride,
  scanG4DuplicateComponents,
  scanG5LocalKitDeps,
} from './rules.mjs';

const SCANNABLE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css']);

function walkSourceFiles(rootDir, scanDirs, ignoreDirs, includeTests) {
  /** @type {Array<{ absPath: string, relPath: string }>} */
  const files = [];
  const seen = new Set();

  function visit(dir) {
    if (!existsSync(dir)) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const absPath = join(dir, entry.name);
      const relPath = normalizeRelPath(relative(rootDir, absPath));
      if (entry.isDirectory()) {
        if (ignoreDirs.has(entry.name) || ignoreDirs.has(relPath)) continue;
        visit(absPath);
        continue;
      }
      if (!entry.isFile()) continue;
      if (seen.has(relPath)) continue;

      const ext = extname(entry.name).toLowerCase();
      if (!SCANNABLE_EXTS.has(ext)) continue;
      if (!includeTests && DEFAULT_IGNORE_FILE_PATTERNS.some((re) => re.test(entry.name))) {
        continue;
      }
      seen.add(relPath);
      files.push({ absPath, relPath });
    }
  }

  for (const sub of scanDirs) {
    const absSub = resolve(rootDir, sub);
    if (!existsSync(absSub)) continue;
    const st = statSync(absSub);
    if (st.isDirectory()) {
      visit(absSub);
    } else if (st.isFile()) {
      const relPath = normalizeRelPath(relative(rootDir, absSub));
      if (!seen.has(relPath)) {
        seen.add(relPath);
        files.push({ absPath: absSub, relPath });
      }
    }
  }

  return files;
}

function summarizeByRule(findings) {
  const counts = {
    'G1-NO-RAW-COLOR': 0,
    'G2-NO-PALETTE-TAILWIND': 0,
    'G3-NO-IMP-OVERRIDE': 0,
    'G4-NO-DUPLICATE-COMPONENT': 0,
    'G5-NO-LOCAL-KIT-DEP': 0,
  };
  for (const f of findings) {
    counts[f.rule] = (counts[f.rule] || 0) + 1;
  }
  return counts;
}

/**
 * Run @imperal/ui-kit guard against a project directory.
 *
 * @param {{
 *   rootDir: string,
 *   configPath?: string,
 *   baselinePath?: string,
 *   updateBaseline?: boolean,
 *   ignoreBaseline?: boolean,
 *   catalogPath?: string,
 *   tokensPath?: string,
 *   configOverrides?: Partial<ReturnType<typeof loadConfig>>,
 * }} options
 */
function mergeConfig(baseConfig, overrides) {
  if (!overrides) return baseConfig;
  const merged = { ...baseConfig, ...overrides };
  if (overrides.scanDirs && Array.isArray(overrides.scanDirs)) {
    merged.scanDirs = overrides.scanDirs.map(normalizeRelPath);
  }
  if (overrides.enabledRules) {
    const list = overrides.enabledRules instanceof Set
      ? [...overrides.enabledRules]
      : overrides.enabledRules;
    merged.enabledRules = new Set(list.map((r) => resolveRuleId(r, 'configOverrides.enabledRules')));
  }
  if (overrides.ignoreDirs) {
    const list = overrides.ignoreDirs instanceof Set
      ? [...overrides.ignoreDirs]
      : overrides.ignoreDirs;
    merged.ignoreDirs = new Set(list.map(normalizeRelPath));
  }
  if (overrides.allowPaths) {
    const nextAllow = Object.fromEntries(
      Object.entries(baseConfig.allowPaths).map(([k, v]) => [k, new Set(v)]),
    );
    applyAllowPaths(nextAllow, overrides.allowPaths);
    merged.allowPaths = nextAllow;
  }
  if (overrides.knownDuplicates) {
    const byPath = new Map((baseConfig.knownDuplicates || []).map((entry) => [entry.path, entry]));
    for (const entry of normalizeKnownDuplicates(overrides.knownDuplicates)) {
      byPath.set(entry.path, entry);
    }
    merged.knownDuplicates = [...byPath.values()];
  }
  return merged;
}

export function runKitGuard(options) {
  const startedAt = Date.now();
  const rootDir = resolve(options.rootDir || process.cwd());
  const baseConfig = loadConfig(rootDir, options.configPath);
  const config = mergeConfig(baseConfig, options.configOverrides);

  const kitCatalog = loadKitCatalog(options.catalogPath);
  const tokensCatalog = loadCanonicalTokens(options.tokensPath, rootDir);
  const files = walkSourceFiles(rootDir, config.scanDirs, config.ignoreDirs, config.includeTests);

  /** @type {Array<any>} */
  const allFindings = [];
  const exemptedByRule = {
    'G1-NO-RAW-COLOR': 0,
    'G2-NO-PALETTE-TAILWIND': 0,
    'G3-NO-IMP-OVERRIDE': 0,
    'G4-NO-DUPLICATE-COMPONENT': 0,
    'G5-NO-LOCAL-KIT-DEP': 0,
  };

  /** @type {Set<string>} */
  const g4ReportedFiles = new Set();

  for (const { absPath, relPath } of files) {
    const content = readFileSync(absPath, 'utf8');

    if (config.enabledRules.has('G1-NO-RAW-COLOR')) {
      if (config.allowPaths['G1-NO-RAW-COLOR'].has(relPath)) {
        exemptedByRule['G1-NO-RAW-COLOR'] += 1;
      } else {
        allFindings.push(...scanG1RawColors(relPath, content, tokensCatalog));
      }
    }

    if (config.enabledRules.has('G2-NO-PALETTE-TAILWIND')) {
      // Policy: G2 has zero path exemptions
      allFindings.push(...scanG2PaletteTailwind(relPath, content));
    }

    if (config.enabledRules.has('G3-NO-IMP-OVERRIDE')) {
      if (config.allowPaths['G3-NO-IMP-OVERRIDE'].has(relPath)) {
        exemptedByRule['G3-NO-IMP-OVERRIDE'] += 1;
      } else {
        allFindings.push(...scanG3ImpTokenOverride(relPath, content, tokensCatalog));
      }
    }

    if (config.enabledRules.has('G4-NO-DUPLICATE-COMPONENT')) {
      if (config.allowPaths['G4-NO-DUPLICATE-COMPONENT'].has(relPath)) {
        exemptedByRule['G4-NO-DUPLICATE-COMPONENT'] += 1;
      } else {
        const g4Hits = scanG4DuplicateComponents(relPath, content, kitCatalog);
        if (g4Hits.length > 0) {
          g4ReportedFiles.add(relPath);
          allFindings.push(...g4Hits);
        }
      }
    }
  }

  if (config.enabledRules.has('G4-NO-DUPLICATE-COMPONENT') && config.knownDuplicates.length > 0) {
    for (const entry of config.knownDuplicates) {
      if (config.allowPaths['G4-NO-DUPLICATE-COMPONENT'].has(entry.path)) {
        exemptedByRule['G4-NO-DUPLICATE-COMPONENT'] += 1;
        continue;
      }
      if (g4ReportedFiles.has(entry.path)) continue;
      const absPath = resolve(rootDir, entry.path);
      if (!existsSync(absPath)) continue;
      allFindings.push({
        rule: 'G4-NO-DUPLICATE-COMPONENT',
        file: entry.path,
        line: 1,
        column: 1,
        match: `knownDuplicate -> ${entry.replacement}`,
        message: `Known duplicate component "${entry.path}" duplicates @imperal/ui-kit (${entry.replacement}).${entry.note ? ` ${entry.note}` : ''}`,
        suggestion: `Migrate "${entry.path}" to ${entry.replacement} from "@imperal/ui-kit" and remove the local duplicate.`,
        snippet: '',
      });
    }
  }

  if (config.enabledRules.has('G5-NO-LOCAL-KIT-DEP')) {
    const pkgPath = resolve(rootDir, 'package.json');
    if (existsSync(pkgPath) && !config.allowPaths['G5-NO-LOCAL-KIT-DEP'].has('package.json')) {
      allFindings.push(...scanG5LocalKitDeps(pkgPath, 'package.json'));
    }
  }

  // Deterministic ordering by file -> line -> column -> rule
  allFindings.sort(
    (a, b) =>
      a.file.localeCompare(b.file) ||
      a.line - b.line ||
      a.column - b.column ||
      a.rule.localeCompare(b.rule),
  );

  const baselineFile = options.baselinePath
    ? resolve(options.baselinePath)
    : config.baselineFile;

  let baselineWritten = null;
  let comparison;

  if (options.updateBaseline) {
    baselineWritten = writeBaseline(baselineFile, allFindings);
    comparison = {
      added: [],
      baselined: [...allFindings],
      resolvedCount: 0,
      staleEntries: [],
    };
  } else {
    const baseline = options.ignoreBaseline ? null : readBaseline(baselineFile);
    comparison = compareWithBaseline(allFindings, baseline);
  }

  const durationMs = Date.now() - startedAt;

  return {
    ok: comparison.added.length === 0,
    rootDir,
    filesScanned: files.length,
    durationMs,
    catalogVersion: kitCatalog.version,
    catalogComponents: kitCatalog.count,
    tokensCount: tokensCatalog.tokens.size,
    baselineFile,
    baselineUsed: !options.ignoreBaseline && existsSync(baselineFile),
    baselineWritten: Boolean(baselineWritten),
    exemptedByRule,
    totalFindings: allFindings.length,
    summaryByRule: summarizeByRule(allFindings),
    addedByRule: summarizeByRule(comparison.added),
    findings: allFindings,
    added: comparison.added,
    baselined: comparison.baselined,
    resolvedCount: comparison.resolvedCount,
    staleEntries: comparison.staleEntries,
  };
}
