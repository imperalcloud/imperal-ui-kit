'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { UIAction, UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';
import { useModalFocus } from '../hooks';
import { DeclarativePortal } from './portal';

const WIDTHS: Record<string, string> = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl' };
const DOCK_WIDTHS: Record<string, string> = { sm: 'w-80', md: 'w-96', lg: 'w-[26rem]', xl: 'w-[30rem]' };

function useIsCompactViewport(): boolean {
  const [compact, setCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setCompact(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    return undefined;
  }, []);
  return compact;
}

export const DSlideOver: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const {
    title,
    subtitle,
    children,
    open = true,
    width = 'md',
    mode = 'modal',
    on_close,
  } = node.props as {
    title?: string;
    subtitle?: string;
    children?: UINode[];
    open?: boolean;
    width?: string;
    mode?: 'modal' | 'docked' | 'dock';
    on_close?: UIAction;
  };
  const [visible, setVisible] = useState(open);
  const panelRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const isCompact = useIsCompactViewport();

  useEffect(() => setVisible(open), [open, mode, node.id, node.key, node.revision]);

  const isDockedDesktop = (mode === 'docked' || mode === 'dock') && !isCompact;
  const close = () => {
    setVisible(false);
    if (on_close) void (onAction ?? ui.onAction)?.(on_close);
  };
  useModalFocus(visible && !isDockedDesktop, panelRef, close, !ui.contained);

  if (!visible) return null;

  if (isDockedDesktop) {
    return (
      <aside
        ref={panelRef}
        aria-labelledby={title ? titleId : undefined}
        aria-label={title || ui.messages.togglePanel}
        data-slideover-mode="docked"
        className={`flex h-full min-h-0 shrink-0 flex-col border-l imp-d-bd-p imp-d-bg-sb ${DOCK_WIDTHS[width] || DOCK_WIDTHS.md} max-w-full`}
      >
        {(title || subtitle || on_close) && (
          <div className="flex min-h-12 shrink-0 items-center justify-between gap-3 border-b imp-d-bd px-4 py-3">
            <div className="min-w-0">
              {title && <h2 id={titleId} className="truncate text-sm font-semibold text-body">{title}</h2>}
              {subtitle && <p className="mt-0.5 truncate font-mono text-xs text-muted">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={ui.messages.close}
              className="icon-btn button-ghost imp-touch-icon shrink-0"
              data-size="sm"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pb-6 p-4 flex flex-col gap-3">
          {renderChildren(children, onAction)}
        </div>
      </aside>
    );
  }

  return (
    <DeclarativePortal>
      <div className="fixed inset-0 z-[var(--imp-z-modal)] flex items-stretch justify-end sm:items-start pt-[var(--ws4173-macos-bar-h,0px)]" role="presentation" data-slideover-mode="modal">
        <button type="button" aria-label={ui.messages.close} className="imp-d-scrim absolute inset-0" onClick={close} />
        <aside
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-label={title || 'Panel'}
          className={`imp-d-drawer relative w-full max-w-[100vw] sm:${WIDTHS[width] || WIDTHS.md} sm:w-[min(100vw,42rem)] flex h-[calc(100dvh-var(--ws4173-macos-bar-h,0px))] sm:h-auto sm:max-h-[calc(100dvh-var(--ws4173-macos-bar-h,0px)-1rem)] flex-col sm:rounded-bl-xl pr-[var(--imp-safe-right,env(safe-area-inset-right,0px))]`}
        >
          <div className="flex min-h-12 shrink-0 items-center justify-between gap-3 border-b imp-d-bd px-4 pt-[max(0.75rem,var(--imp-safe-top,env(safe-area-inset-top,0px)))] pb-3">
            <div className="min-w-0"><h2 id={titleId} className="truncate text-sm font-semibold text-body">{title}</h2>{subtitle && <p className="mt-0.5 truncate font-mono text-xs text-muted">{subtitle}</p>}</div>
            <button type="button" onClick={close} aria-label={ui.messages.close} className="icon-btn button-ghost imp-touch-icon shrink-0" data-size="sm"><X aria-hidden="true" className="h-4 w-4" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pb-6 px-4 pt-4 pb-[max(1rem,var(--imp-safe-bottom,env(safe-area-inset-bottom,0px)))] flex flex-col gap-3">{renderChildren(children, onAction)}</div>
        </aside>
      </div>
    </DeclarativePortal>
  );
};
