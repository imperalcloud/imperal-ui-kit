import React from 'react';
import { useWorkspaceLocale, wsPick } from './i18n';
import { WorkspaceRailPopover, type WorkspaceRailPopoverProps } from './WorkspaceRailPopover';
import { WorkspaceShieldIcon } from './icons';
import type { WorkspaceSecurityAlert } from './types';

export interface WorkspaceSecurityCenterProps
  extends Omit<WorkspaceRailPopoverProps, 'children' | 'title'> {
  title?: React.ReactNode;
  alerts: readonly WorkspaceSecurityAlert[];
  onApprove?: (alert: WorkspaceSecurityAlert) => void;
  onReject?: (alert: WorkspaceSecurityAlert) => void;
  onInspect?: (alert: WorkspaceSecurityAlert) => void;
  approveLabel?: string;
  rejectLabel?: string;
  emptyLabel?: string;
}

/**
 * Canonical Security Center Rail Popover (Webbee Desktop UX `index.html`).
 * Built on `WorkspaceRailPopover`, showing critical/warning/info approvals and alerts
 * paired with the pulsing red Security rail badge and `shieldWave` motion.
 */
export const WorkspaceSecurityCenter: React.FC<WorkspaceSecurityCenterProps> = ({
  title,
  alerts,
  onApprove,
  onReject,
  onInspect,
  approveLabel,
  rejectLabel,
  emptyLabel,
  exclusiveName = 'ws-rail-security',
  size = 'md',
  position = 'top',
  'data-testid': testId = 'workspace-security-center',
  ...popoverProps
}) => {
  const locale = useWorkspaceLocale();
  const resolvedTitle = title ?? wsPick(locale, 'Security Center', 'Центр безопасности');
  const resolvedApproveLabel = approveLabel ?? wsPick(locale, 'Approve', 'Одобрить');
  const resolvedRejectLabel = rejectLabel ?? wsPick(locale, 'Reject', 'Отклонить');
  const resolvedEmptyLabel =
    emptyLabel ?? wsPick(locale, 'No pending security approvals.', 'Нет ожидающих подтверждений безопасности.');

  return (
  <WorkspaceRailPopover
    {...popoverProps}
    title={
      <span className="imp-ws-sec-title">
        <WorkspaceShieldIcon size={15} />
        <span>{resolvedTitle}</span>
        {alerts.length > 0 ? (
          <span className="imp-ws-sec-count" data-testid={`${testId}-count`}>
            {alerts.length}
          </span>
        ) : null}
      </span>
    }
    exclusiveName={exclusiveName}
    size={size}
    position={position}
    data-testid={testId}
  >
    {alerts.length === 0 ? (
      <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
        {resolvedEmptyLabel}
      </div>
    ) : (
      <div className="imp-ws-sec-list" role="list" data-testid={`${testId}-list`}>
        {alerts.map((alert) => {
          const severity = alert.severity ?? 'critical';
          return (
            <div
              key={alert.id}
              role="listitem"
              className={['imp-ws-sec-item', `imp-ws-sec-item--${severity}`].join(' ')}
              data-testid={`${testId}-item-${alert.id}`}
            >
              <div className="imp-ws-sec-item-head">
                <button
                  type="button"
                  className="imp-ws-sec-item-title"
                  onClick={() => onInspect?.(alert)}
                  disabled={!onInspect}
                >
                  <span className="imp-ws-sec-dot" aria-hidden="true" />
                  <span>{alert.title}</span>
                </button>
                {alert.timestamp ? (
                  <span className="imp-ws-sec-time">{alert.timestamp}</span>
                ) : null}
              </div>
              {alert.description ? (
                <p className="imp-ws-sec-desc">{alert.description}</p>
              ) : null}
              {alert.source ? (
                <div className="imp-ws-sec-meta">{alert.source}</div>
              ) : null}
              {onApprove || onReject ? (
                <div className="imp-ws-sec-actions">
                  {onReject ? (
                    <button
                      type="button"
                      className="imp-ws-btn imp-ws-sec-btn"
                      onClick={() => onReject(alert)}
                      data-testid={`${testId}-reject-${alert.id}`}
                    >
                      {resolvedRejectLabel}
                    </button>
                  ) : null}
                  {onApprove ? (
                    <button
                      type="button"
                      className="imp-ws-btn imp-ws-btn--primary imp-ws-sec-btn"
                      onClick={() => onApprove(alert)}
                      data-testid={`${testId}-approve-${alert.id}`}
                    >
                      {resolvedApproveLabel}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    )}
  </WorkspaceRailPopover>
  );
};
