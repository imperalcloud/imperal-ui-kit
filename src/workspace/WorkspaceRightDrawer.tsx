import React from 'react';
import { WorkspaceCloseIcon } from './icons';

export interface WorkspaceRightDrawerProps {
  title?: React.ReactNode;
  headerActions?: React.ReactNode;
  onClose?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  closeLabel?: string;
  children: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

/**
 * Zone 4: Collapsible Right Summary / Inspector Drawer (312px).
 * Collapsed by default in WorkspaceShell; slides smoothly in 180ms/150ms ease.
 */
export const WorkspaceRightDrawer: React.FC<WorkspaceRightDrawerProps> = ({
  title,
  headerActions,
  onClose,
  closeLabel = 'Close summary panel',
  children,
  className,
  'data-testid': testId = 'workspace-right-drawer',
}) => (
  <div className={['imp-ws-right-content', className].filter(Boolean).join(' ')} data-testid={testId}>
    {title || headerActions || onClose ? (
      <div className="imp-ws-right-header">
        <div className="imp-ws-right-title">{title}</div>
        <div className="imp-ws-topbar-right">
          {headerActions}
          {onClose ? (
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
      </div>
    ) : null}
    <div className="imp-ws-right-scroll" data-testid={`${testId}-scroll`}>
      {children}
    </div>
  </div>
);

export interface WorkspaceSummarySectionProps {
  heading: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSummarySection: React.FC<WorkspaceSummarySectionProps> = ({
  heading,
  children,
  className,
  'data-testid': testId,
}) => (
  <section
    className={['imp-ws-summary-section', className].filter(Boolean).join(' ')}
    data-testid={testId}
  >
    <h3 className="imp-ws-summary-heading">{heading}</h3>
    {children}
  </section>
);

export interface WorkspaceSummaryCardProps {
  children: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSummaryCard: React.FC<WorkspaceSummaryCardProps> = ({
  children,
  className,
  'data-testid': testId,
}) => (
  <div className={['imp-ws-summary-card', className].filter(Boolean).join(' ')} data-testid={testId}>
    {children}
  </div>
);
