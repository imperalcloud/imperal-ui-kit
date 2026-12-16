import { createContext, useContext, useMemo } from 'react';
import DOMPurify from 'isomorphic-dompurify';

/** An app's icon as the host loads it: the SVG markup (drawn in currentColor), loading, or none. */
export type IconState = { status: 'loading' } | { status: 'svg'; svg: string } | { status: 'missing' };
const MISSING: IconState = { status: 'missing' };

/** The host's icon loader (it fetches the store's SVG, once per app); without one every app shows its initials. */
export const AppIconSourceContext = createContext<(appId: string) => IconState>(() => MISSING);

// the Panel's sanitizeSvg settings 1:1: icons come from third-party extensions and are put into the page
const PURIFY_CONFIG = {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ['script', 'foreignObject', 'style', 'a', 'use', 'image', 'animate', 'set', 'iframe'],
  FORBID_ATTR: ['href', 'xlink:href'],
};

/**
 * The cleaned SVG markup, its root coloured by the text around it; null when nothing usable is left. The kit cleans
 * every icon itself before it is inlined, whatever the host did: no host can put a script into the page through it.
 */
export function sanitizeAppIconSvg(text: string): string | null {
  if (!text || !text.includes('<svg')) return null;
  const clean = String(DOMPurify.sanitize(text, PURIFY_CONFIG));
  if (!clean || !/<svg[\s>]/i.test(clean)) return null;
  return /<svg\b[^>]*\scolor=/i.test(clean) ? clean : clean.replace(/<svg\b/i, '<svg color="currentColor"');
}

export function useAppIconSvg(appId: string): IconState {
  const state = useContext(AppIconSourceContext)(appId);
  const raw = state.status === 'svg' ? state.svg : null;
  const clean = useMemo(() => (raw ? sanitizeAppIconSvg(raw) : null), [raw]);
  if (state.status !== 'svg') return state;
  return clean ? { status: 'svg', svg: clean } : MISSING;
}
