import React from 'react';
import {
  WorkspaceChevronRightIcon,
  WorkspaceRightDrawerToggleIcon,
  WorkspaceSidebarToggleIcon,
} from './icons';
import type { WorkspaceBreadcrumbItem } from './types';

/* ─── Floating Topbar (54px + 2x gradient fade ::before) ─────────────────── */

export interface WorkspaceTopbarProps {
  /** Breadcrumb trail in the left slot. */
  breadcrumbs?: readonly WorkspaceBreadcrumbItem[];
  /** Optional custom left content rendered after the sidebar toggle & breadcrumbs. */
  leftSlot?: React.ReactNode;
  /** Optional right contextual actions rendered before the right drawer toggle. */
  rightSlot?: React.ReactNode;
  /** Controls the left sidebar toggle button. */
  sidebarCollapsed?: boolean;
  onToggleSidebar?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  toggleSidebarLabel?: string;
  /** Controls the right Summary/Inspector toggle button. */
  rightCollapsed?: boolean;
  onToggleRight?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  toggleRightLabel?: string;
  /** Accessible label for the breadcrumb navigation landmark. */
  breadcrumbsAriaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceTopbar: React.FC<WorkspaceTopbarProps> = ({
  breadcrumbs,
  leftSlot,
  rightSlot,
  sidebarCollapsed = false,
  onToggleSidebar,
  toggleSidebarLabel,
  rightCollapsed = true,
  onToggleRight,
  toggleRightLabel,
  breadcrumbsAriaLabel = 'Breadcrumb',
  className,
  'data-testid': testId = 'workspace-topbar',
}) => {
  const sidebarBtnLabel =
    toggleSidebarLabel ?? (sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
  const rightBtnLabel =
    toggleRightLabel ?? (rightCollapsed ? 'Open summary panel' : 'Close summary panel');

  return (
    <header className={['imp-ws-topbar', className].filter(Boolean).join(' ')} data-testid={testId}>
      <div className="imp-ws-topbar-left">
        {onToggleSidebar ? (
          <button
            type="button"
            className={['imp-ws-topbar-btn', !sidebarCollapsed ? 'is-active' : '']
              .filter(Boolean)
              .join(' ')}
            aria-label={sidebarBtnLabel}
            aria-pressed={!sidebarCollapsed}
            title={sidebarBtnLabel}
            onClick={onToggleSidebar}
            data-testid={`${testId}-toggle-sidebar`}
          >
            <WorkspaceSidebarToggleIcon size={16} />
          </button>
        ) : null}

        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav
            className="imp-ws-breadcrumbs"
            aria-label={breadcrumbsAriaLabel}
            data-testid={`${testId}-breadcrumbs`}
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              const crumbKey = crumb.id ?? String(idx);
              return (
                <React.Fragment key={crumbKey}>
                  {idx > 0 ? (
                    <span className="imp-ws-crumb-sep" aria-hidden="true">
                      <WorkspaceChevronRightIcon size={13} />
                    </span>
                  ) : null}
                  {crumb.onClick && (!isLast || (!crumb.current && Boolean(leftSlot))) ? (
                    <button
                      type="button"
                      className="imp-ws-crumb-btn"
                      onClick={crumb.onClick}
                      data-testid={resolvedCrumbId(testId, crumbKey)}
                    >
                      {crumb.icon ? <span className="imp-ws-crumb-icon">{crumb.icon}</span> : null}
                      <span className="imp-ws-crumb-label">{crumb.label}</span>
                    </button>
                  ) : (
                    <span
                      className={['imp-ws-crumb-current', isLast && !leftSlot ? 'is-last' : '']
                        .filter(Boolean)
                        .join(' ')}
                      aria-current={isLast && !leftSlot ? 'page' : undefined}
                      data-testid={resolvedCrumbId(testId, crumbKey)}
                    >
                      {crumb.icon ? <span className="imp-ws-crumb-icon">{crumb.icon}</span> : null}
                      <span className="imp-ws-crumb-label">{crumb.label}</span>
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        ) : null}

        {leftSlot}
      </div>

      <div className="imp-ws-topbar-right">
        {rightSlot}
        {onToggleRight ? (
          <button
            type="button"
            className={['imp-ws-topbar-btn', !rightCollapsed ? 'is-active' : '']
              .filter(Boolean)
              .join(' ')}
            aria-label={rightBtnLabel}
            aria-pressed={!rightCollapsed}
            title={rightBtnLabel}
            onClick={onToggleRight}
            data-testid={`${testId}-toggle-right`}
          >
            <WorkspaceRightDrawerToggleIcon size={16} />
          </button>
        ) : null}
      </div>
    </header>
  );
};

function resolvedCrumbId(testId: string, crumbId: string): string {
  return `${testId}-crumb-${crumbId}`;
}

/* ─── Stage Body & Centered 780px Chat Thread ────────────────────────────── */

export interface WorkspaceStageBodyProps {
  children: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceStageBody: React.FC<WorkspaceStageBodyProps> = ({
  children,
  className,
  'data-testid': testId = 'workspace-stage-body',
}) => (
  <div className={['imp-ws-stage-body', className].filter(Boolean).join(' ')} data-testid={testId}>
    {children}
  </div>
);

export interface WorkspaceChatThreadProps {
  children: React.ReactNode;
  scrollRef?: React.Ref<HTMLDivElement>;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  ariaLabel?: string;
  className?: string;
  threadClassName?: string;
  'data-testid'?: string;
}

export const WorkspaceChatThread: React.FC<WorkspaceChatThreadProps> = ({
  children,
  scrollRef,
  onScroll,
  ariaLabel = 'Conversation',
  className,
  threadClassName,
  'data-testid': testId = 'workspace-chat-thread',
}) => (
  <div
    ref={scrollRef}
    className={['imp-ws-chat-scroll', className].filter(Boolean).join(' ')}
    onScroll={onScroll}
    role="region"
    aria-label={ariaLabel}
    data-testid={`${testId}-scroll`}
  >
    <div
      className={['imp-ws-chat-thread', threadClassName].filter(Boolean).join(' ')}
      data-testid={testId}
    >
      {children}
    </div>
  </div>
);

/* ─── Editorial Message Asymmetry (User blue bubble / Assistant bare) ────── */

export interface WorkspaceMessageProps {
  /** Message author (`sender` avoids jsx-a11y/aria-role lint conflicts on custom components). */
  sender?: 'user' | 'assistant';
  /** Alias for `sender` (kept for compatibility with message-role models). */
  role?: 'user' | 'assistant';
  children: React.ReactNode;
  /** Quiet footer slot (timestamp, copy, usage) shown on hover / focus-within. */
  footer?: React.ReactNode;
  /** Always keep footer visible (e.g. during active confirmation or pinned metadata). */
  alwaysShowFooter?: boolean;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceMessage: React.FC<WorkspaceMessageProps> = ({
  sender,
  role,
  children,
  footer,
  alwaysShowFooter = false,
  className,
  'data-testid': testId,
}) => {
  const resolvedRole = sender ?? role ?? 'assistant';
  const isUser = resolvedRole === 'user';
  return (
    <article
      className={[
        'imp-ws-msg',
        isUser ? 'is-user' : 'is-assistant',
        alwaysShowFooter ? 'show-footer' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-role={resolvedRole}
      data-testid={testId ?? `workspace-msg-${resolvedRole}`}
    >
      <div className={isUser ? 'imp-ws-msg-user' : 'imp-ws-msg-assistant'}>{children}</div>
      {footer ? <div className="imp-ws-msg-footer">{footer}</div> : null}
    </article>
  );
};
