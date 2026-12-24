import React, { useCallback, useMemo, useRef } from 'react';
import { useExclusivePopover } from '../parts/lib/popover';
import { WorkspaceCloseIcon } from './icons';
import type { WorkspaceRailPopoverPosition, WorkspaceRailPopoverSize } from './types';

export interface WorkspaceRailPopoverProps {
  /** Controls visibility (default: true so it can also wrap content inside an external portal). */
  open?: boolean;
  /** Called on outside click, Escape, close button, or when another exclusive popover opens. */
  onClose?: () => void;
  /** Vertical anchor alignment relative to the left rail (`top` or `bottom`). */
  position?: WorkspaceRailPopoverPosition;
  /** Canonical width preset (`sm`: 280px, `md`: 360px, `lg`: 440px). */
  size?: WorkspaceRailPopoverSize;
  /** Positions the popover beside the left rail automatically; set false when positioned by an external portal. */
  floating?: boolean;
  /** Optional trigger element ref excluded from outside-click detection. */
  anchorRef?: React.RefObject<HTMLElement | null>;
  /** Join the global one-popover-at-a-time bus (default: true when `onClose` is provided). */
  exclusive?: boolean;
  /** Diagnostic name passed to `useExclusivePopover`. */
  exclusiveName?: string;
  /** Optional custom header node; overrides `title` / `headerActions`. */
  header?: React.ReactNode;
  /** Standard header title rendered when `header` is not provided. */
  title?: React.ReactNode;
  /** Optional right-aligned actions in the standard header. */
  headerActions?: React.ReactNode;
  /** Renders a close button in the standard header when `onClose` is provided (default: false). */
  showCloseButton?: boolean;
  closeLabel?: string;
  /** Optional footer slot pinned below the scrollable body. */
  footer?: React.ReactNode;
  /** ARIA role (default: 'dialog'). */
  role?: React.AriaRole;
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  style?: React.CSSProperties;
  'data-testid'?: string;
}

/**
 * Canonical rich popover container for left-rail panels (Activity, Notifications,
 * Security Center, BYOLLM, Account) shared 1-to-1 across Webbee Desktop and Web Panel.
 * Enforces canonical 12px inner padding, radius, elevated surface, border, and dialog shadow.
 */
export const WorkspaceRailPopover: React.FC<WorkspaceRailPopoverProps> = ({
  open = true,
  onClose,
  position = 'top',
  size = 'md',
  floating = false,
  anchorRef,
  exclusive = true,
  exclusiveName = 'ws-rail-popover',
  header,
  title,
  headerActions,
  showCloseButton = false,
  closeLabel = 'Close popover',
  footer,
  role = 'dialog',
  ariaLabel,
  children,
  className,
  bodyClassName,
  style,
  'data-testid': testId = 'workspace-rail-popover',
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const handleClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  const roots = useMemo(
    () => (anchorRef ? [popoverRef, anchorRef] : popoverRef),
    [anchorRef],
  );

  useExclusivePopover(
    exclusiveName,
    Boolean(open && exclusive && onClose),
    handleClose,
    roots,
  );

  if (!open) return null;

  const titleId = !header && title ? `${testId}-title` : undefined;
  const hasStandardHeader = !header && (title || headerActions || (showCloseButton && onClose));

  return (
    <div
      ref={popoverRef}
      role={role}
      aria-label={ariaLabel ?? (!titleId ? 'Rail panel' : undefined)}
      aria-labelledby={titleId}
      className={[
        'imp-ws-rail-popover',
        `imp-ws-rail-popover--${position}`,
        `imp-ws-rail-popover--${size}`,
        floating ? 'is-floating' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      data-position={position}
      data-size={size}
      data-testid={testId}
    >
      {header ? (
        <div className="imp-ws-rail-popover-header" data-testid={`${testId}-header`}>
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
          {headerActions || (showCloseButton && onClose) ? (
            <div className="imp-ws-rail-popover-actions">
              {headerActions}
              {showCloseButton && onClose ? (
                <button
                  type="button"
                  className="imp-ws-icon-btn"
                  aria-label={closeLabel}
                  title={closeLabel}
                  onClick={onClose}
                  data-testid={`${testId}-close`}
                >
                  <WorkspaceCloseIcon size={16} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        className={['imp-ws-rail-popover-body', bodyClassName].filter(Boolean).join(' ')}
        data-testid={`${testId}-body`}
      >
        {children}
      </div>

      {footer ? (
        <div className="imp-ws-rail-popover-footer" data-testid={`${testId}-footer`}>
          {footer}
        </div>
      ) : null}
    </div>
  );
};
