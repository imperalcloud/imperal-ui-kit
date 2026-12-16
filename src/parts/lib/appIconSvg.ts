import { createContext, useContext } from 'react';

/** An app's icon as the host loads it: the cleaned SVG markup (drawn in currentColor), loading, or none. */
export type IconState = { status: 'loading' } | { status: 'svg'; svg: string } | { status: 'missing' };
const MISSING: IconState = { status: 'missing' };

/** The host's icon loader (it fetches and cleans the store's SVG, once per app); without one every app shows its initials. */
export const AppIconSourceContext = createContext<(appId: string) => IconState>(() => MISSING);

export function useAppIconSvg(appId: string): IconState {
  return useContext(AppIconSourceContext)(appId);
}
