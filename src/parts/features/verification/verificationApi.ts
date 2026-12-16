/** The device-code formatters and the panel address the verification pieces show (the host keeps the calls). */
export const DEFAULT_PANEL_URL = 'https://panel.imperal.io';

export function normalizeDeviceUserCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Support pasting a full verification URL (e.g. from QR or terminal)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const fromQuery =
        parsed.searchParams.get('user_code') ||
        parsed.searchParams.get('code') ||
        '';
      if (fromQuery) {
        return normalizeDeviceUserCode(fromQuery);
      }
    } catch {
      // Fall through to raw cleanup
    }
  }

  // Strip whitespace/dashes/punctuation to pure uppercase alphanumerics
  const alnum = trimmed.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!alnum) return '';

  // Format standard 8-character RFC 8628 device codes as XXXX-XXXX
  if (alnum.length === 8) {
    return `${alnum.slice(0, 4)}-${alnum.slice(4)}`;
  }

  return alnum;
}

export const normalizeDeviceCode = normalizeDeviceUserCode;

export function formatDeviceCodeInput(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[\u2010-\u2015\u2212\s_]+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-/, "");
  if (!cleaned.includes("-") && cleaned.length > 4 && cleaned.length <= 8) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  }
  return cleaned.slice(0, 17);
}

