'use client';
import type { UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';
import { DIcon } from './DIcon';

export interface HeaderStatusSummary {
  work: number;
  wait: number;
  idle: number;
  fail: number;
}

export interface HeaderBadge {
  label: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}

const BADGE_TONES: Record<NonNullable<HeaderBadge['tone']>, string> = {
  neutral: 'bg-raised text-muted border-hair',
  info: 'bg-[color-mix(in_srgb,var(--imp-color-info)_14%,transparent)] text-info border-[color-mix(in_srgb,var(--imp-color-info)_32%,transparent)]',
  success: 'bg-[color-mix(in_srgb,var(--imp-color-success)_14%,transparent)] text-success border-[color-mix(in_srgb,var(--imp-color-success)_32%,transparent)]',
  warning: 'bg-[color-mix(in_srgb,var(--imp-color-warning)_16%,transparent)] text-warning border-[color-mix(in_srgb,var(--imp-color-warning)_36%,transparent)]',
  danger: 'bg-[color-mix(in_srgb,var(--imp-color-danger)_14%,transparent)] text-danger border-[color-mix(in_srgb,var(--imp-color-danger)_32%,transparent)]',
};

export const DHeader: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const {
    text,
    level = 2,
    subtitle,
    icon,
    status_summary,
    badges = [],
    actions = [],
  } = node.props as {
    text?: string;
    level?: 1 | 2 | 3 | 4;
    subtitle?: string;
    icon?: string;
    status_summary?: HeaderStatusSummary;
    badges?: HeaderBadge[];
    actions?: UINode[];
  };

  const sizes: Record<number, string> = {
    1: 'text-2xl',
    2: 'text-xl',
    3: 'text-lg',
    4: 'text-base',
  };
  const cls = `${sizes[level] || 'text-xl'} font-semibold text-body leading-tight break-words`;

  const heading =
    level === 1 ? <h1 className={cls}>{text}</h1> :
    level === 3 ? <h3 className={cls}>{text}</h3> :
    level === 4 ? <h4 className={cls}>{text}</h4> :
    <h2 className={cls}>{text}</h2>;

  const hasExtended = Boolean(icon || status_summary || badges.length > 0 || actions.length > 0);

  if (!subtitle && !hasExtended) return heading;

  if (!hasExtended) {
    return (
      <div>
        {heading}
        <p className="text-sm text-muted mt-1">{subtitle}</p>
      </div>
    );
  }

  const summaryItems = status_summary
    ? [
        { key: 'work', count: status_summary.work, label: ui.messages.statusWork, dot: 'var(--imp-status-work-dot)' },
        { key: 'wait', count: status_summary.wait, label: ui.messages.statusWait, dot: 'var(--imp-status-wait-dot)' },
        { key: 'fail', count: status_summary.fail, label: ui.messages.statusFail, dot: 'var(--imp-status-fail-dot)' },
        { key: 'idle', count: status_summary.idle, label: ui.messages.statusIdle, dot: 'var(--imp-status-idle-dot)' },
      ].filter((item) => item.count > 0)
    : [];

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 min-w-0">
      <div className="flex items-start gap-2.5 min-w-[min(100%,14rem)] flex-1">
        {icon && (
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-raised border border-hair text-body">
            <DIcon node={{ type: 'icon', props: { name: icon, size: 'md' } }} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {heading}
            {badges.map((badge, index) => (
              <span
                key={`${badge.label}-${index}`}
                className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${BADGE_TONES[badge.tone ?? 'neutral']}`}
              >
                {badge.label}
              </span>
            ))}
          </div>
          {subtitle && <p className="text-sm text-muted mt-0.5 leading-snug break-words">{subtitle}</p>}
          {summaryItems.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5" data-testid="header-status-summary">
              {summaryItems.map((item) => (
                <span
                  key={item.key}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-hair bg-card px-2 py-0.5 text-xs text-muted"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.dot }}
                  />
                  <span>{item.label}</span>
                  <span className="font-mono font-semibold text-body">{item.count}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {actions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 shrink-0" data-testid="header-actions">
          {renderChildren(actions, onAction)}
        </div>
      )}
    </div>
  );
};
