'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { useImperalUI } from '../ImperalUIProvider';

/**
 * Portals declarative overlays (DModal, DSlideOver, DWorkspaceShell command
 * palette) to document.body so they escape ancestor overflow:hidden and
 * opacity/transform stacking contexts (such as ExtAppView in Desktop).
 *
 * Keeps the .imperal-ui scope class and active theme/locale/dir attributes on
 * the portal root for hosts that do not place .imperal-ui on <body>.
 * When `ui.contained` is true (embedded previews) or during SSR, renders
 * inline without touching document.body.
 */
export const DeclarativePortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ui = useImperalUI();
  if (ui.contained || typeof document === 'undefined' || !document.body) {
    return <>{children}</>;
  }
  return createPortal(
    <div
      className="imperal-ui contents"
      data-theme={ui.theme && ui.theme !== 'system' ? ui.theme : undefined}
      lang={ui.locale}
      dir={ui.direction}
    >
      {children}
    </div>,
    document.body,
  );
};
