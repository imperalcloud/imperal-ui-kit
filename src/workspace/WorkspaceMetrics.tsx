import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExclusivePopover } from '../parts/lib/popover';
import { WorkspaceCoinIcon, renderMetricIcon } from './icons';
import type {
  WorkspaceMetricIconKind,
  WorkspaceMetricRow,
  WorkspaceUsageMetricLabels,
  WorkspaceUsageMetrics,
} from './types';

const DEFAULT_METRIC_LABELS: Required<WorkspaceUsageMetricLabels> = {
  worked: 'Worked',
  steps: 'Steps',
  tokensIn: 'Tokens in',
  cache: 'Cache',
  tokensOut: 'Tokens out',
  credits: 'Credits',
};

/**
 * Converts structured session usage metrics into the canonical 6-row order
 * from Variant A (`Worked`, `Steps`, `Tokens in`, `Cache`, `Tokens out`, `Credits`).
 */
export function buildWorkspaceMetricRows(
  metrics: WorkspaceUsageMetrics,
  labels?: WorkspaceUsageMetricLabels,
): WorkspaceMetricRow[] {
  const l = { ...DEFAULT_METRIC_LABELS, ...labels };
  const rows: WorkspaceMetricRow[] = [];
  if (metrics.worked !== undefined) {
    rows.push({ key: 'worked', label: l.worked, value: metrics.worked, icon: 'clock' });
  }
  if (metrics.steps !== undefined) {
    rows.push({ key: 'steps', label: l.steps, value: String(metrics.steps), icon: 'steps' });
  }
  if (metrics.tokensIn !== undefined) {
    rows.push({ key: 'in', label: l.tokensIn, value: metrics.tokensIn, icon: 'tokens-in' });
  }
  if (metrics.cache !== undefined) {
    rows.push({ key: 'cache', label: l.cache, value: metrics.cache, icon: 'cache' });
  }
  if (metrics.tokensOut !== undefined) {
    rows.push({ key: 'out', label: l.tokensOut, value: metrics.tokensOut, icon: 'tokens-out' });
  }
  if (metrics.credits !== undefined) {
    rows.push({
      key: 'credits',
      label: l.credits,
      value: metrics.credits,
      icon: 'credits',
      isCredits: true,
    });
  }
  return rows;
}

function resolveMetricIcon(
  icon: WorkspaceMetricIconKind | React.ReactNode | undefined,
  size: number,
): React.ReactNode {
  if (!icon) return null;
  if (typeof icon === 'string') {
    switch (icon) {
      case 'clock':
      case 'steps':
      case 'tokens-in':
      case 'cache':
      case 'tokens-out':
      case 'credits':
        return renderMetricIcon(icon, size);
      default:
        return icon;
    }
  }
  return icon;
}

/* ─── Topbar Spent Control (gold coin + creditsShort + hover/click-pin popover) ─ */

export interface WorkspaceSpentControlProps {
  /** Short formatted credits spent value shown on the topbar trigger (e.g. "12.4"). */
  creditsShort: string;
  /** Optional suffix word next to the value (default: "spent"; pass "" to show number only). */
  label?: string;
  /** Explicit metric rows to display inside the popover. Takes precedence over `metrics`. */
  rows?: readonly WorkspaceMetricRow[];
  /** Convenience structured metrics converted via `buildWorkspaceMetricRows`. */
  metrics?: WorkspaceUsageMetrics;
  /** i18n labels when using `metrics`. */
  metricLabels?: WorkspaceUsageMetricLabels;
  /** Optional footer slot inside the popover (e.g. Share button), separated by a subtle divider. */
  footer?: React.ReactNode;
  /** Hover open delay in ms (default: 160). Set 0 to open immediately on hover. */
  hoverOpenDelay?: number;
  /** Hover close delay in ms (default: 180). */
  hoverCloseDelay?: number;
  /** Optional controlled open state. */
  open?: boolean;
  /** Initial open state for uncontrolled mode (handy for previews/tests). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  ariaLabel?: string;
  popoverAriaLabel?: string;
  className?: string;
  popoverClassName?: string;
  'data-testid'?: string;
}

/**
 * Canonical Topbar Spent control (Variant A):
 * Gold coin icon (--imp-ws-gold) + short credits counter + hover / click-pin usage popover
 * synchronized via `useExclusivePopover` so strictly one popover stays open across the app.
 */
export const WorkspaceSpentControl: React.FC<WorkspaceSpentControlProps> = ({
  creditsShort,
  label = 'spent',
  rows,
  metrics,
  metricLabels,
  footer,
  hoverOpenDelay = 160,
  hoverCloseDelay = 180,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ariaLabel,
  popoverAriaLabel = 'Session usage details',
  className,
  popoverClassName,
  'data-testid': testId = 'workspace-spent',
}) => {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const openTimerRef = useRef<number | undefined>(undefined);
  const closeTimerRef = useRef<number | undefined>(undefined);

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [pinned, setPinned] = useState(defaultOpen);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimerRef.current);
    window.clearTimeout(closeTimerRef.current);
    openTimerRef.current = undefined;
    closeTimerRef.current = undefined;
  }, []);

  const setOpenState = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const closeAll = useCallback(() => {
    clearTimers();
    setPinned(false);
    setOpenState(false);
  }, [clearTimers, setOpenState]);

  useEffect(() => clearTimers, [clearTimers]);

  useExclusivePopover('ws-topbar-spent', isOpen, closeAll, anchorRef);

  const resolvedRows = useMemo(() => {
    if (rows) return rows;
    if (metrics) return buildWorkspaceMetricRows(metrics, metricLabels);
    return [];
  }, [rows, metrics, metricLabels]);

  const handleMouseEnter = () => {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = undefined;
    if (isOpen) return;
    if (hoverOpenDelay <= 0) {
      setOpenState(true);
    } else {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = window.setTimeout(() => {
        setOpenState(true);
      }, hoverOpenDelay);
    }
  };

  const handleMouseLeave = () => {
    window.clearTimeout(openTimerRef.current);
    openTimerRef.current = undefined;
    if (pinned) return;
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setOpenState(false);
    }, hoverCloseDelay);
  };

  const handleClick = () => {
    clearTimers();
    if (isOpen && pinned) {
      setPinned(false);
      setOpenState(false);
    } else {
      setPinned(true);
      setOpenState(true);
    }
  };

  const resolvedAriaLabel =
    ariaLabel ?? [creditsShort, label || 'credits spent'].filter(Boolean).join(' ');

  return (
    <div
      ref={anchorRef}
      className={['imp-ws-spent-anchor', className].filter(Boolean).join(' ')}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-testid={testId}
    >
      <button
        ref={btnRef}
        type="button"
        className={['imp-ws-spent-btn', isOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
        aria-label={resolvedAriaLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={handleClick}
        data-testid={`${testId}-btn`}
      >
        <span className="imp-ws-spent-coins" aria-hidden="true">
          <WorkspaceCoinIcon size={15} />
        </span>
        <span className="imp-ws-spent-val">{creditsShort}</span>
        {label ? <span className="imp-ws-spent-word">{label}</span> : null}
      </button>

      {isOpen ? (
        <div
          className={['imp-ws-spent-popover', popoverClassName].filter(Boolean).join(' ')}
          role="dialog"
          aria-label={popoverAriaLabel}
          data-pinned={pinned ? 'true' : 'false'}
          data-testid={`${testId}-popover`}
        >
          {resolvedRows.length > 0 ? (
            <div className="imp-ws-spent-list" data-testid={`${testId}-list`}>
              {resolvedRows.map((row) => (
                <div
                  key={row.key}
                  className={['imp-ws-spent-row', row.isCredits ? 'is-credits' : '']
                    .filter(Boolean)
                    .join(' ')}
                  data-testid={`${testId}-row-${row.key}`}
                >
                  <span className="imp-ws-spent-label">
                    {row.icon ? (
                      <span className="imp-ws-spent-icon" aria-hidden="true">
                        {resolveMetricIcon(row.icon, 14)}
                      </span>
                    ) : null}
                    <span>{row.label}</span>
                  </span>
                  <span className="imp-ws-spent-row-val">{row.value}</span>
                </div>
              ))}
            </div>
          ) : null}

          {footer ? (
            <>
              {resolvedRows.length > 0 ? (
                <div className="imp-ws-spent-divider" role="separator" />
              ) : null}
              <div className="imp-ws-spent-footer" data-testid={`${testId}-footer`}>
                {footer}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export type WorkspaceTopbarSpentProps = WorkspaceSpentControlProps;
/** Canonical alias for `WorkspaceSpentControl`. */
export const WorkspaceTopbarSpent = WorkspaceSpentControl;

/* ─── Summary Drawer 2-Column Metrics Grid ───────────────────────────────── */

export interface WorkspaceSummaryMetricsProps {
  /** Explicit metric rows to render as cards. Takes precedence over `metrics`. */
  rows?: readonly WorkspaceMetricRow[];
  /** Convenience structured metrics converted via `buildWorkspaceMetricRows`. */
  metrics?: WorkspaceUsageMetrics;
  /** i18n labels when using `metrics`. */
  metricLabels?: WorkspaceUsageMetricLabels;
  /** Grid column count (default: 2). */
  columns?: 1 | 2;
  className?: string;
  'data-testid'?: string;
}

/**
 * Canonical 2-column metric cards grid for the top of WorkspaceRightDrawer (Summary).
 * Renders the exact same canonical usage metrics (`Worked`, `Steps`, `Tokens in`, `Cache`,
 * `Tokens out`, `Credits`) with gold coin semantic highlight on `Credits`.
 */
export const WorkspaceSummaryMetrics: React.FC<WorkspaceSummaryMetricsProps> = ({
  rows,
  metrics,
  metricLabels,
  columns = 2,
  className,
  'data-testid': testId = 'workspace-summary-metrics',
}) => {
  const resolvedRows = useMemo(() => {
    if (rows) return rows;
    if (metrics) return buildWorkspaceMetricRows(metrics, metricLabels);
    return [];
  }, [rows, metrics, metricLabels]);

  if (resolvedRows.length === 0) return null;

  return (
    <div
      className={[
        'imp-ws-summary-metrics',
        columns === 1 ? 'imp-ws-summary-metrics--single' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-testid={testId}
    >
      {resolvedRows.map((row) => (
        <div
          key={row.key}
          className={['imp-ws-summary-metric', row.isCredits ? 'is-credits' : '']
            .filter(Boolean)
            .join(' ')}
          data-testid={`${testId}-card-${row.key}`}
        >
          <span className="imp-ws-summary-metric-label">
            {row.icon ? (
              <span className="imp-ws-summary-metric-icon" aria-hidden="true">
                {resolveMetricIcon(row.icon, 13)}
              </span>
            ) : null}
            <span>{row.label}</span>
          </span>
          <b className="imp-ws-summary-metric-val">{row.value}</b>
        </div>
      ))}
    </div>
  );
};
