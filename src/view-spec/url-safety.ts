/**
 * Strict URL validation for Zero-Worker ViewSpec (`ViewAction.navigate`,
 * `CommandResult.navigate_to`, and `ViewColumn` `kind: "link"`).
 *
 * Allows ONLY:
 * - `https://...`
 * - `http://...`
 * - Relative single-slash paths `/...` (rejects protocol-relative `//...`)
 * - `mailto:...`
 * - `tel:...`
 *
 * Explicitly blocks `javascript:`, `data:`, `vbscript:`, `file:`, `blob:`,
 * protocol-relative `//`, and control characters / whitespace obfuscation.
 */
export function sanitizeSafeNavigationUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;

  // Reject ASCII control characters (including CR/LF/TAB obfuscation like "java\tscript:")
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return null;
  }

  // Relative single-slash path (explicitly reject protocol-relative "//..." and "/\...")
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('mailto:') || lower.startsWith('tel:')) {
    return trimmed.length > (lower.startsWith('mailto:') ? 7 : 4) ? trimmed : null;
  }

  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return trimmed;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function isSafeNavigationUrl(raw: unknown): boolean {
  return sanitizeSafeNavigationUrl(raw) !== null;
}
