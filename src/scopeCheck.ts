import { useEffect, type RefObject } from 'react';

/**
 * The kit's CSS is scoped under a `.imperal-ui` ancestor (scripts/scope-css.mjs). A host that mounts kit pieces
 * with no such ancestor gets unstyled pieces and no error, so in development the first kit root that renders
 * outside the scope says so in the console, once per page. Never on the server (effects do not run there) and
 * never in a production build.
 */
let warned = false;

function isDevelopment(): boolean {
  try {
    const mode = process.env.NODE_ENV;
    return mode !== 'production' && mode !== 'test';
  } catch {
    // no `process` and no bundler define: treat as production
    return false;
  }
}

export const SCOPE_WARNING =
  '[@imperal/ui-kit] A kit component rendered with no ".imperal-ui" ancestor, so kit styles do not apply. ' +
  'Put class "imperal-ui" on an ancestor, for example <body class="imperal-ui">, or wrap the piece in <ImperalUIRoot>.';

/** true when `element` (or, with no element, the page) sits inside a `.imperal-ui` scope */
export function hasImperalScope(element: Element | null | undefined): boolean {
  if (element) return element.closest('.imperal-ui') !== null;
  if (typeof document === 'undefined') return true;
  return document.querySelector('.imperal-ui') !== null;
}

/**
 * Development-only: warn once per page when the kit root at `ref` has no `.imperal-ui` ancestor. With no ref
 * (a root that renders no element of its own) it checks that the page has a scope at all.
 */
export function useImperalScopeWarning(ref?: RefObject<Element | null>): void {
  useEffect(() => {
    if (warned || !isDevelopment() || typeof document === 'undefined') return;
    if (hasImperalScope(ref?.current)) return;
    warned = true;
    console.warn(SCOPE_WARNING);
  }, [ref]);
}

/** tests only: forget that the warning was given */
export function resetImperalScopeWarning(): void {
  warned = false;
}
