import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const BASELINE_SCHEMA_VERSION = 1;

/**
 * Stable, line-number-independent key for a finding so moving lines inside a
 * file does not churn the baseline. Multiple identical occurrences in the same
 * file are tracked via multiset counts.
 */
export function findingFingerprint(finding) {
  const normalizedToken = String(finding.match || finding.snippet || '')
    .trim()
    .replace(/\s+/g, ' ');
  const hash = createHash('sha256')
    .update(`${finding.rule}\0${finding.file}\0${normalizedToken}`)
    .digest('hex')
    .slice(0, 12);
  return `${finding.rule}::${finding.file}::${normalizedToken}::${hash}`;
}

/**
 * Build a deterministic, sorted baseline payload from current findings.
 */
export function buildBaseline(findings) {
  /** @type {Map<string, { rule: string, file: string, match: string, count: number }>} */
  const buckets = new Map();

  for (const f of findings) {
    const fp = findingFingerprint(f);
    const existing = buckets.get(fp);
    if (existing) {
      existing.count += 1;
    } else {
      buckets.set(fp, {
        rule: f.rule,
        file: f.file,
        match: String(f.match || f.snippet || '').trim().replace(/\s+/g, ' '),
        count: 1,
      });
    }
  }

  /** @type {Record<string, number>} */
  const summary = {};
  for (const f of findings) {
    summary[f.rule] = (summary[f.rule] || 0) + 1;
  }

  const entries = [...buckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([fingerprint, meta]) => ({
      fingerprint,
      rule: meta.rule,
      file: meta.file,
      match: meta.match,
      count: meta.count,
    }));

  return {
    schemaVersion: BASELINE_SCHEMA_VERSION,
    totalFindings: findings.length,
    summary,
    entries,
  };
}

export function writeBaseline(baselinePath, findings) {
  const payload = buildBaseline(findings);
  mkdirSync(dirname(baselinePath), { recursive: true });
  writeFileSync(baselinePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

export function readBaseline(baselinePath) {
  if (!existsSync(baselinePath)) return null;
  const raw = JSON.parse(readFileSync(baselinePath, 'utf8'));
  if (!raw || raw.schemaVersion !== BASELINE_SCHEMA_VERSION || !Array.isArray(raw.entries)) {
    throw new Error(`Invalid kit-guard baseline format in ${baselinePath}`);
  }
  return raw;
}

/**
 * Compare current findings against a ratchet baseline.
 *
 * - An occurrence within the baseline budget for its fingerprint is `baselined`.
 * - Any occurrence above the baseline budget (or unknown fingerprint) is `added`
 *   (fails the guard).
 * - Unused baseline budget counts are reported as `resolved` (ratchet can be
 *   tightened).
 */
export function compareWithBaseline(findings, baseline) {
  if (!baseline) {
    return {
      added: [...findings],
      baselined: [],
      resolvedCount: 0,
      staleEntries: [],
    };
  }

  /** @type {Map<string, { remaining: number, entry: any }>} */
  const budget = new Map();
  for (const entry of baseline.entries) {
    budget.set(entry.fingerprint, {
      remaining: Number(entry.count) || 1,
      entry,
    });
  }

  const added = [];
  const baselined = [];

  for (const f of findings) {
    const fp = findingFingerprint(f);
    const slot = budget.get(fp);
    if (slot && slot.remaining > 0) {
      slot.remaining -= 1;
      baselined.push(f);
    } else {
      added.push(f);
    }
  }

  let resolvedCount = 0;
  const staleEntries = [];
  for (const { remaining, entry } of budget.values()) {
    if (remaining > 0) {
      resolvedCount += remaining;
      staleEntries.push({
        fingerprint: entry.fingerprint,
        rule: entry.rule,
        file: entry.file,
        match: entry.match,
        resolvedCount: remaining,
      });
    }
  }

  return {
    added,
    baselined,
    resolvedCount,
    staleEntries,
  };
}
