import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useExclusivePopover } from '../parts/lib/popover';
import { useWorkspaceLocale, wsPick } from './i18n';
import { WorkspaceCloseIcon } from './icons';
import type { WorkspaceRailPopoverPosition, WorkspaceRailPopoverSize } from './types';

export type WorkspaceRailPopoverVariant = 'default' | 'island';

export interface WorkspaceRailPopoverProps {
  /** Controls visibility (default: true so it can also wrap content inside an external portal). */
  open?: boolean;
  /** Called on outside click, Escape, close button, or when another exclusive popover opens. */
  onClose?: () => void;
  /** Vertical anchor alignment relative to the left rail (`top` or `bottom`). */
  position?: WorkspaceRailPopoverPosition;
  /** Canonical width preset (`sm`: 280px / 256px island, `md`: 360px, `lg`: 440px). */
  size?: WorkspaceRailPopoverSize;
  /** Visual density preset: `default` (standard panel) or `island` (compact 256px hover island). */
  variant?: WorkspaceRailPopoverVariant;
  /** Positions the popover beside the left rail automatically; set false when positioned by an external portal. */
  floating?: boolean;
  /** Render into `document.body` via React portal when floating in browser environments. */
  portal?: boolean;
  /** Optional trigger element ref excluded from outside-click detection (and used when `alignToAnchor` is true). */
  anchorRef?: React.RefObject<HTMLElement | null>;
  /** Direct trigger element (alternative to `anchorRef`) for precise anchor-relative positioning. */
  anchorEl?: HTMLElement | null;
  /** Align beside `anchorEl` / `anchorRef` (right + 10px, bottom-aligned, viewport-clamped — 4173 parity). */
  alignToAnchor?: boolean;
  /** Join the global one-popover-at-a-time bus (default: true when `onClose` is provided). */
  exclusive?: boolean;
  /** Diagnostic name passed to `useExclusivePopover`. */
  exclusiveName?: string;
  /** Optional custom header node; overrides `title` / `headerActions`. */
  header?: React.ReactNode;
  /** Standard header title. */
  title?: React.ReactNode;
  /** Actions rendered on the right side of the standard header. */
  headerActions?: React.ReactNode;
  /** Shows a canonical close button in the standard header when `onClose` is provided. */
  showCloseButton?: boolean;
  closeLabel?: string;
  /** Optional footer slot. */
  footer?: React.ReactNode;
  ariaLabel?: string;
  role?: 'dialog' | 'menu' | 'region';
  onPointerEnter?: React.PointerEventHandler<HTMLDivElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  'data-testid'?: string;
}

/**
 * Canonical Rail Popover Container (`WorkspaceRailPopover`).
 *
 * Renders the floating elevated popover shell anchored beside the left rail,
 * while accepting arbitrary inner content (`children`) or structured island slots
 * (`WorkspacePopoverHeader`, `WorkspacePopoverMeta`, `WorkspacePopoverActions`, etc.).
 */
export const WorkspaceRailPopover: React.FC<WorkspaceRailPopoverProps> = ({
  open = true,
  onClose,
  position = 'top',
  size = 'md',
  variant = 'default',
  floating = true,
  portal = false,
  anchorRef,
  anchorEl,
  alignToAnchor = false,
  exclusive = true,
  exclusiveName = 'workspace-rail-popover',
  header,
  title,
  headerActions,
  showCloseButton = false,
  closeLabel,
  footer,
  ariaLabel,
  role = 'dialog',
  onPointerEnter,
  onPointerLeave,
  children,
  className,
  style,
  'data-testid': testId = 'workspace-rail-popover',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close', 'Закрыть');
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);

  useExclusivePopover(
    exclusiveName,
    Boolean(open && exclusive && onClose),
    () => {
      onClose?.();
    },
    anchorRef ? [panelRef, anchorRef] : panelRef,
    { outside: false },
  );

  useEffect(() => {
    if (!open || !onClose) return;
    const onOutsideDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', onOutsideDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onOutsideDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, onClose, anchorRef, anchorEl]);

  useLayoutEffect(() => {
    if (!open || !floating || !alignToAnchor) {
      setCoords(null);
      return;
    }
    const anchor = anchorEl ?? anchorRef?.current ?? null;
    const panel = panelRef.current;
    if (!anchor || !panel || typeof window === 'undefined') return;

    const update = () => {
      if (!anchor.isConnected || !panel.isConnected) return;
      const r = anchor.getBoundingClientRect();
      const iw = panel.offsetWidth || (variant === 'island' ? 256 : 280);
      const ih = panel.offsetHeight || 160;
      const left = Math.max(8, Math.min(window.innerWidth - iw - 8, Math.round(r.right + 10)));
      const top =
        position === 'bottom'
          ? Math.max(8, Math.min(window.innerHeight - ih - 10, Math.round(r.bottom - ih)))
          : Math.max(8, Math.min(window.innerHeight - ih - 10, Math.round(r.top)));
      setCoords((prev) => (prev && prev.left === left && prev.top === top ? prev : { left, top }));
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, floating, alignToAnchor, anchorEl, anchorRef, position, variant, children]);

  if (!open) return null;

  const hasStandardHeader = !header && (title || headerActions || (showCloseButton && onClose));
  const titleId = !ariaLabel && hasStandardHeader && title ? `${testId}-title` : undefined;
  const headerLabelId = !ariaLabel && header ? `${testId}-header` : undefined;
  const resolvedAriaLabel =
    ariaLabel ??
    (typeof title === 'string'
      ? title
      : !titleId && !headerLabelId
        ? 'Popover'
        : undefined);
  const resolvedStyle: React.CSSProperties | undefined =
    coords
      ? { ...style, left: `${coords.left}px`, top: `${coords.top}px`, bottom: 'auto' }
      : style;

  const panelNode = (
    <div
      ref={panelRef}
      role={role}
      aria-label={resolvedAriaLabel}
      aria-labelledby={resolvedAriaLabel ? undefined : (titleId ?? headerLabelId)}
      data-position={position}
      data-size={size}
      data-variant={variant}
      data-testid={testId}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      style={resolvedStyle}
      className={[
        'imp-ws-rail-popover',
        `imp-ws-rail-popover--${size}`,
        `imp-ws-rail-popover--${position}`,
        variant === 'island' ? 'imp-ws-rail-popover--island' : '',
        floating ? 'is-floating' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {header ? (
        <div
          id={headerLabelId}
          className="imp-ws-rail-popover-header"
          data-testid={`${testId}-header`}
        >
          {header}
        </div>
      ) : hasStandardHeader ? (
        <div className="imp-ws-rail-popover-header" data-testid={`${testId}-header`}>
          {title ? (
            <div id={titleId} className="imp-ws-rail-popover-title">
              {title}
            </div>
          ) : (
            <span />
          )}
          <div className="imp-ws-rail-popover-actions">
            {headerActions}
            {showCloseButton && onClose ? (
              <button
                type="button"
                className="imp-ws-icon-btn"
                aria-label={resolvedCloseLabel}
                title={resolvedCloseLabel}
                onClick={onClose}
                data-testid={`${testId}-close`}
              >
                <WorkspaceCloseIcon size={15} />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="imp-ws-rail-popover-body" data-testid={`${testId}-body`}>
        {children}
      </div>

      {footer ? (
        <div className="imp-ws-rail-popover-footer" data-testid={`${testId}-footer`}>
          {footer}
        </div>
      ) : null}
    </div>
  );

  if (portal && floating && typeof document !== 'undefined' && document.body) {
    return createPortal(panelNode, document.body);
  }
  return panelNode;
};

/* ─── Composable Popover Content Primitives (for island / menu popovers) ── */

export interface WorkspacePopoverHeaderProps {
  title: React.ReactNode;
  value?: React.ReactNode;
  valueTone?: 'default' | 'gold' | 'accent';
  className?: string;
}

export const WorkspacePopoverHeader: React.FC<WorkspacePopoverHeaderProps> = ({
  title,
  value,
  valueTone = 'default',
  className,
}) => (
  <div className={['imp-ws-popover-head', className].filter(Boolean).join(' ')}>
    <span className="imp-ws-popover-head-title">{title}</span>
    {value !== undefined && value !== null ? (
      <span
        className={[
          'imp-ws-popover-head-val',
          valueTone !== 'default' ? `is-${valueTone}` : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {value}
      </span>
    ) : null}
  </div>
);

export const WorkspacePopoverMeta: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div className={['imp-ws-popover-meta', className].filter(Boolean).join(' ')}>{children}</div>
);

export const WorkspacePopoverMetaRow: React.FC<{
  label: React.ReactNode;
  value: React.ReactNode;
  className?: string;
}> = ({ label, value, className }) => (
  <div className={['imp-ws-popover-meta-row', className].filter(Boolean).join(' ')}>
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

export const WorkspacePopoverDivider: React.FC<{ className?: string }> = ({ className }) => (
  <div className={['imp-ws-popover-divider', className].filter(Boolean).join(' ')} role="separator" />
);

export const WorkspacePopoverActions: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div className={['imp-ws-popover-actions', className].filter(Boolean).join(' ')}>{children}</div>
);

export interface WorkspacePopoverActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  danger?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const WorkspacePopoverAction: React.FC<WorkspacePopoverActionProps> = ({
  selected = false,
  danger = false,
  leading,
  trailing,
  type = 'button',
  className,
  children,
  ...rest
}) => (
  <button
    {...rest}
    type={type}
    className={[
      'imp-ws-popover-action',
      selected ? 'is-selected' : '',
      danger ? 'is-danger' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ')}
  >
    <span className="imp-ws-popover-action-main">
      {leading ? (
        <span className="imp-ws-popover-action-icon" aria-hidden="true">
          {leading}
        </span>
      ) : null}
      <span className="imp-ws-popover-action-label">{children}</span>
    </span>
    {trailing !== undefined && trailing !== null ? (
      <span className="imp-ws-popover-action-trailing">{trailing}</span>
    ) : null}
  </button>
);

/* ─── Hover + Pin Popover Hook (exact 4173 90ms open / 160ms close parity) ─ */

export interface UseWorkspaceHoverPopoverOptions<K extends string> {
  /** Delay before opening on mouse hover (default: 90ms — 4173 parity). */
  openDelayMs?: number;
  /** Delay before closing after pointer leaves trigger/popover (default: 160ms — 4173 parity). */
  closeDelayMs?: number;
  /** Optional callback invoked whenever a popover opens (via hover or click). */
  onOpen?: (kind: K) => void;
}

export interface WorkspaceHoverPopoverController<K extends string> {
  openKind: K | null;
  pinnedKind: K | null;
  anchorEl: HTMLElement | null;
  open: (kind: K, anchor?: HTMLElement | null, pin?: boolean) => void;
  togglePin: (kind: K, anchor?: HTMLElement | null) => void;
  close: () => void;
  getTriggerProps: (kind: K) => {
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerLeave: (e: React.PointerEvent<HTMLElement>) => void;
  };
  getPopoverProps: (kind: K) => {
    onPointerEnter: () => void;
    onPointerLeave: () => void;
  };
}

export function useWorkspaceHoverPopover<K extends string>(
  options: UseWorkspaceHoverPopoverOptions<K> = {},
): WorkspaceHoverPopoverController<K> {
  const { openDelayMs = 90, closeDelayMs = 160, onOpen } = options;
  const [openKind, setOpenKind] = useState<K | null>(null);
  const [pinnedKind, setPinnedKind] = useState<K | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const close = useCallback(() => {
    clearTimers();
    setOpenKind(null);
    setPinnedKind(null);
    setAnchorEl(null);
  }, [clearTimers]);

  const open = useCallback(
    (kind: K, anchor?: HTMLElement | null, pin = false) => {
      clearTimers();
      setOpenKind(kind);
      setPinnedKind(pin ? kind : null);
      if (anchor !== undefined) setAnchorEl(anchor);
      onOpenRef.current?.(kind);
    },
    [clearTimers],
  );

  const togglePin = useCallback(
    (kind: K, anchor?: HTMLElement | null) => {
      clearTimers();
      if (openKind === kind && pinnedKind === kind) {
        setOpenKind(null);
        setPinnedKind(null);
        setAnchorEl(null);
        return;
      }
      setOpenKind(kind);
      setPinnedKind(kind);
      if (anchor !== undefined) setAnchorEl(anchor);
      onOpenRef.current?.(kind);
    },
    [clearTimers, openKind, pinnedKind],
  );

  const scheduleClose = useCallback(
    (kind: K) => {
      if (pinnedKind === kind) return;
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        setOpenKind((cur) => {
          if (cur === kind) {
            setAnchorEl(null);
            return null;
          }
          return cur;
        });
      }, closeDelayMs);
    },
    [pinnedKind, closeDelayMs],
  );

  const getTriggerProps = useCallback(
    (kind: K) => ({
      onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
        if (e.pointerType !== 'mouse') return;
        clearTimers();
        if (pinnedKind && pinnedKind !== kind) return;
        const target = e.currentTarget;
        openTimerRef.current = window.setTimeout(() => {
          setOpenKind(kind);
          setAnchorEl(target);
          onOpenRef.current?.(kind);
        }, openDelayMs);
      },
      onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
        if (e.pointerType !== 'mouse') return;
        if (openTimerRef.current !== null) {
          window.clearTimeout(openTimerRef.current);
          openTimerRef.current = null;
        }
        scheduleClose(kind);
      },
    }),
    [clearTimers, pinnedKind, openDelayMs, scheduleClose],
  );

  const getPopoverProps = useCallback(
    (kind: K) => ({
      onPointerEnter: () => {
        if (closeTimerRef.current !== null) {
          window.clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      },
      onPointerLeave: () => {
        scheduleClose(kind);
      },
    }),
    [scheduleClose],
  );

  return {
    openKind,
    pinnedKind,
    anchorEl,
    open,
    togglePin,
    close,
    getTriggerProps,
    getPopoverProps,
  };
}
