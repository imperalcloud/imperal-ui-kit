import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import DOMPurify from 'isomorphic-dompurify';

/** An app's icon as the host loads it: the SVG markup (drawn in currentColor), loading, or none. */
export type IconState = { status: 'loading' } | { status: 'svg'; svg: string } | { status: 'missing' };
const MISSING: IconState = { status: 'missing' };

/**
 * The host's icon store (it fetches the store's SVG, once per app): `get` returns the icon's state now - the same
 * object while nothing changed - and `subscribe` calls back when it changes. The kit reads it with
 * useSyncExternalStore, so the host calls no hooks of its own inside it. Without one every app shows its initials.
 */
export interface AppIconSource {
  get: (appId: string) => IconState;
  subscribe: (appId: string, onChange: () => void) => () => void;
}

const NO_ICONS: AppIconSource = { get: () => MISSING, subscribe: () => () => {} };

export const AppIconSourceContext = createContext<AppIconSource>(NO_ICONS);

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
  const source = useContext(AppIconSourceContext);
  const subscribe = useCallback((onChange: () => void) => source.subscribe(appId, onChange), [source, appId]);
  const read = useCallback(() => source.get(appId), [source, appId]);
  const state = useSyncExternalStore(subscribe, read, read);
  const raw = state.status === 'svg' ? state.svg : null;
  const clean = useMemo(() => (raw ? sanitizeAppIconSvg(raw) : null), [raw]);
  if (state.status !== 'svg') return state;
  return clean ? { status: 'svg', svg: clean } : MISSING;
}
