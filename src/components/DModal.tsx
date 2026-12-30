'use client';

import React, { useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { UIAction, UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';
import { nodeIdentity, useModalFocus, useSyncedState } from '../hooks';
import { DeclarativePortal } from './portal';

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

const SIZE_CLASSES: Record<ModalSize, string> = {
  xs: 'max-w-[min(100vw,20rem)]',
  sm: 'max-w-[min(100vw,24rem)]',
  md: 'max-w-[min(100vw,32rem)]',
  lg: 'max-w-[min(100vw,42rem)]',
  xl: 'max-w-[min(100vw,56rem)]',
  '2xl': 'max-w-[min(100vw,72rem)]',
  full: 'max-w-[min(100vw,calc(100vw-2rem))] sm:h-[90dvh]',
};

const SAFE_CSS_LENGTH = /^\d+(?:\.\d+)?(?:px|rem|em|%|vw|dvw|ch)$/;

function resolveCustomWidth(maxWidth?: string, size?: string): string | undefined {
  if (typeof maxWidth === 'string' && SAFE_CSS_LENGTH.test(maxWidth.trim())) {
    return maxWidth.trim();
  }
  if (typeof size === 'string' && !(size in SIZE_CLASSES) && SAFE_CSS_LENGTH.test(size.trim())) {
    return size.trim();
  }
  return undefined;
}

export interface ModalProps {
  title?: string;
  subtitle?: string;
  content?: UINode | UINode[] | string;
  children?: UINode[];
  confirm_label?: string;
  cancel_label?: string;
  on_confirm?: UIAction;
  on_close?: UIAction;
  size?: ModalSize | string;
  max_width?: string;
  /**
   * When false, Escape / backdrop click / close button are disabled.
   * Note: `destructive: true` always overrides this to non-dismissible per SDK `ui.Modal` contract.
   */
  dismissible?: boolean;
  /**
   * Strict one-way confirmation (delete/purge/revoke): switches role to `alertdialog`,
   * forces non-dismissible behavior (overrides `dismissible`), and tints confirm with danger fill.
   */
  destructive?: boolean;
  open?: boolean;
}

export const DModal: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const {
    title = '',
    subtitle = '',
    content,
    children,
    confirm_label,
    cancel_label,
    on_confirm,
    on_close,
    size = 'md',
    max_width,
    dismissible = true,
    destructive = false,
    open: initialOpen = true,
  } = (node.props || {}) as ModalProps;

  const [isOpen, setIsOpen] = useSyncedState(Boolean(initialOpen), nodeIdentity(node));
  const titleId = useId();
  const subtitleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  const canDismiss = Boolean(dismissible) && !destructive;
  const close = () => {
    setIsOpen(false);
    if (on_close) void (onAction ?? ui.onAction)?.(on_close);
  };
  const dismiss = canDismiss ? close : () => {};
  useModalFocus(isOpen, panelRef, dismiss, !ui.contained);

  if (!isOpen) return null;

  const confirmText = confirm_label !== undefined ? confirm_label : ui.messages.confirm;
  const cancelText = cancel_label !== undefined ? cancel_label : ui.messages.cancel;
  const showConfirm = confirmText.length > 0;
  const showCancel = cancelText.length > 0;
  const showHeader = Boolean(title || subtitle || canDismiss);
  const showFooter = showConfirm || showCancel;

  const customWidth = resolveCustomWidth(max_width, size);
  const sizeClass = customWidth
    ? 'w-full'
    : `w-full ${SIZE_CLASSES[(size as ModalSize)] ?? SIZE_CLASSES.md}`;

  const renderBody = () => {
    if (content !== undefined && content !== null && content !== '') {
      if (Array.isArray(content)) {
        return renderChildren(content, onAction);
      }
      if (typeof content === 'object' && 'type' in content && content.type) {
        return renderChildren([content], onAction);
      }
      return <p className="text-sm text-body whitespace-pre-wrap">{String(content)}</p>;
    }
    if (Array.isArray(children) && children.length > 0) {
      return renderChildren(children, onAction);
    }
    return null;
  };

  const body = renderBody();

  return (
    <DeclarativePortal>
    <div
      data-testid="modal-backdrop"
      className="imp-d-scrim fixed inset-0 z-[var(--imp-z-modal)] flex items-end justify-center p-0 pt-[max(var(--imp-safe-top,env(safe-area-inset-top,0px)),var(--ws4173-macos-bar-h,0px))] pl-[var(--imp-safe-left,env(safe-area-inset-left,0px))] pr-[var(--imp-safe-right,env(safe-area-inset-right,0px))] sm:items-center sm:p-4 sm:pt-[max(1rem,var(--imp-safe-top,env(safe-area-inset-top,0px)),var(--ws4173-macos-bar-h,0px))]"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role={destructive ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={subtitle ? subtitleId : undefined}
        aria-label={title || ui.messages.dialog}
        data-size={typeof size === 'string' ? size : 'md'}
        style={customWidth ? { maxWidth: `min(100vw, ${customWidth})` } : undefined}
        className={`imp-d-dialog surface-overlay flex max-h-[min(calc(100dvh-max(var(--imp-safe-top,env(safe-area-inset-top,0px)),var(--ws4173-macos-bar-h,0px))-1rem),52rem)] ${sizeClass} flex-col overflow-hidden rounded-b-none sm:rounded-b-xl`}
      >
        {showHeader && (
          <div className="flex min-h-12 items-start justify-between gap-3 border-b imp-d-bd px-4 py-3">
            <div className="min-w-0 flex-1">
              {title && (
                <h3 id={titleId} className="line-clamp-2 text-sm font-semibold text-body">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p id={subtitleId} className="mt-0.5 text-xs text-muted">
                  {subtitle}
                </p>
              )}
            </div>
            {canDismiss && (
              <button
                type="button"
                aria-label={ui.messages.close}
                onClick={close}
                className="icon-btn button-ghost grid min-h-11 min-w-11 shrink-0 place-items-center rounded-md text-muted focus-ring"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {body && (
          <div
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pb-4 px-4 py-3 ${
              showFooter ? '' : 'pb-[max(0.75rem,var(--imp-safe-bottom,env(safe-area-inset-bottom,0px)))] sm:pb-3'
            }`}
          >
            {body}
          </div>
        )}

        {showFooter && (
          <div className="flex flex-col-reverse gap-2 border-t imp-d-bd px-4 pt-3 pb-[max(0.75rem,var(--imp-safe-bottom,env(safe-area-inset-bottom,0px)))] sm:flex-row sm:justify-end sm:pb-3">
            {showCancel && (
              <button
                type="button"
                onClick={close}
                className="button-base button-secondary px-4 text-sm"
              >
                {cancelText}
              </button>
            )}
            {showConfirm && (
              <button
                type="button"
                onClick={() => {
                  if (on_confirm) void (onAction ?? ui.onAction)?.(on_confirm);
                  setIsOpen(false);
                }}
                className={`button-base px-4 text-sm ${
                  destructive
                    ? 'button-danger-solid'
                    : 'button-primary'
                }`}
              >
                {confirmText}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
    </DeclarativePortal>
  );
};
