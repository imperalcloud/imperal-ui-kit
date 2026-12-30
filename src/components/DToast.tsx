'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { UIAction, UIComponent } from '../types';
import { useImperalUI } from '../ImperalUIProvider';
import { nodeIdentity, useSyncedState } from '../hooks';

export type ToastVariant = 'info' | 'success' | 'warn' | 'error';

const VARIANT_SYNONYMS: Record<string, ToastVariant> = {
  warning: 'warn',
  danger: 'error',
  err: 'error',
  ok: 'success',
};

const VARIANT_META: Record<
  ToastVariant,
  {
    toneClass: string;
    iconClass: string;
    role: 'status' | 'alert';
    live: 'polite' | 'assertive';
    Icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  info: {
    toneClass: 'toast-info',
    iconClass: 'text-primary',
    role: 'status',
    live: 'polite',
    Icon: Info,
  },
  success: {
    toneClass: 'toast-success',
    iconClass: 'text-success',
    role: 'status',
    live: 'polite',
    Icon: CheckCircle2,
  },
  warn: {
    toneClass: 'toast-warning',
    iconClass: 'text-warning',
    role: 'status',
    live: 'polite',
    Icon: AlertTriangle,
  },
  error: {
    toneClass: 'toast-danger',
    iconClass: 'text-danger',
    role: 'alert',
    live: 'assertive',
    Icon: XCircle,
  },
};

function resolveToastVariant(raw: unknown): ToastVariant {
  if (typeof raw !== 'string') return 'info';
  const key = raw.trim().toLowerCase();
  if (key in VARIANT_META) return key as ToastVariant;
  return VARIANT_SYNONYMS[key] ?? 'info';
}

export interface ToastProps {
  message?: string;
  variant?: ToastVariant | string;
  type?: ToastVariant | string;
  duration?: number;
  title?: string;
  action?: UIAction;
  action_label?: string;
  on_dismiss?: UIAction;
}

export const DToast: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const {
    message = '',
    variant,
    type,
    duration,
    title = '',
    action,
    action_label = '',
    on_dismiss,
  } = (node.props || {}) as ToastProps;

  const hasAction = Boolean(action && action_label);
  const identity = nodeIdentity(node);
  const [dismissed, setDismissed] = useSyncedState(false, identity);
  const [paused, setPaused] = useState(false);

  // Keep latest callbacks in refs so parent inline arrow rerenders never reset the auto-dismiss timer.
  const actionHandlerRef = useRef(onAction ?? ui.onAction);
  actionHandlerRef.current = onAction ?? ui.onAction;
  const onDismissRef = useRef(on_dismiss);
  onDismissRef.current = on_dismiss;

  const handleDismiss = useCallback(() => {
    setDismissed(true);
    if (onDismissRef.current) void actionHandlerRef.current?.(onDismissRef.current);
  }, [setDismissed]);

  // WCAG 2.2.1 (Timing Adjustable): interactive toasts with an action button default to persistent
  // (duration = 0) unless an explicit duration is supplied; all auto-dismissing toasts pause on hover/focus.
  const defaultDuration = hasAction ? 0 : 5000;
  const rawDuration = duration === undefined ? defaultDuration : duration;
  const safeDuration = Number.isFinite(rawDuration) && rawDuration >= 0 ? rawDuration : defaultDuration;

  const remainingRef = useRef<number>(safeDuration);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    remainingRef.current = safeDuration;
    startedAtRef.current = null;
    setPaused(false);
  }, [identity, safeDuration]);

  useEffect(() => {
    if (dismissed || safeDuration === 0 || ui.contained || paused) return;
    const waitMs = Math.max(0, remainingRef.current);
    startedAtRef.current = Date.now();
    const timer = globalThis.setTimeout(() => {
      startedAtRef.current = null;
      remainingRef.current = 0;
      handleDismiss();
    }, waitMs);
    return () => {
      globalThis.clearTimeout(timer);
      if (startedAtRef.current !== null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        startedAtRef.current = null;
      }
    };
  }, [dismissed, safeDuration, ui.contained, paused, handleDismiss, identity]);

  if (dismissed) return null;

  const resolved = resolveToastVariant(variant ?? type);
  const { toneClass, iconClass, role, live, Icon } = VARIANT_META[resolved];

  return (
    <div
      data-testid="declarative-toast"
      data-variant={resolved}
      data-paused={paused ? 'true' : undefined}
      role={role}
      aria-live={live}
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      className={`imp-d-overlay surface-overlay z-[var(--imp-z-toast)] flex w-full max-w-[min(calc(100vw-2rem),28rem)] items-start gap-3 rounded-xl px-4 py-3 text-sm text-body mt-[var(--imp-safe-top,0px)] mb-[var(--imp-safe-bottom,0px)] sm:mt-0 sm:mb-0 ${toneClass}`}
    >
      <Icon aria-hidden={true} className={`mt-0.5 size-4 shrink-0 ${iconClass}`} />

      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold leading-snug text-body">{title}</p>}
        {message && (
          <p className={`${title ? 'mt-0.5' : ''} leading-relaxed text-body opacity-90`}>
            {message}
          </p>
        )}
        {action && action_label && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => void (onAction ?? ui.onAction)?.(action)}
              className="button-base button-secondary px-3 text-xs"
            >
              {action_label}
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        aria-label={ui.messages.close}
        onClick={handleDismiss}
        className="icon-btn button-ghost grid min-h-11 min-w-11 shrink-0 place-items-center rounded-md text-muted focus-ring"
      >
        <X aria-hidden={true} className="size-4" />
      </button>
    </div>
  );
};
