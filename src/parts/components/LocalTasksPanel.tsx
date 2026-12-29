import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cloud,
  FileText,
  Laptop,
  Layers,
  Loader2,
  RefreshCw,
  Square,
  Trash2,
} from 'lucide-react';
import { Button, IconButton, SegmentedControl } from '../../controls';
import { tx } from '../lib/i18n';

export type LocalTaskPhase = 'running' | 'done' | 'failed' | 'stopped';

export type LocalTaskSource = 'local' | 'cloud';

export type LocalTaskActionResult =
  | boolean
  | void
  | {
      ok?: boolean;
      error?: string | null;
      message?: string | null;
    };

export interface LocalTaskItem {
  id: string;
  title: string;
  /** Raw status (`running`, `pending`, `queued`, `done`, `completed`, `failed`, `error`, `stopped`, `cancelled`, etc.). */
  status: string;
  /** Optional explicit status text override. */
  statusLabel?: string | null;
  /** Optional current stage / step label. */
  stage?: string | null;
  /** Optional secondary detail or command text. */
  detail?: string | null;
  /** Optional 0..100 numeric progress value. */
  progress?: number | null;
  /** Origin of work (`local` / `here` vs `cloud`). */
  source?: LocalTaskSource | 'here' | string;
  /** Optional task kind (`command`, `tool`, `job`, `agent`, `cloud`, etc.). */
  kind?: string;
  /** Optional owning session id and label. */
  sessionId?: string;
  sessionLabel?: string | null;
  /** Optional start timestamp (unix seconds, unix ms, or ISO string). */
  startedAt?: string | number | null;
  /** Optional process exit code when failed. */
  exitCode?: number | null;
  /** Allow stopping this task (defaults to true for running tasks when `onStop` is given). */
  canStop?: boolean;
  /** Allow inspecting logs (defaults to true when `onLoadLog` is given). */
  canViewLog?: boolean;
  /** Allow removing ended task (defaults to true for ended tasks when `onRemove` is given). */
  canRemove?: boolean;
  /** External busy indicator while stop is in flight. */
  stopping?: boolean;
}

export interface LocalTasksPanelProps {
  /** Tasks provided by the host (local jobs, agent tools, cloud background tasks). */
  items: readonly LocalTaskItem[];
  loading?: boolean;
  error?: string | null;
  onStop?: (item: LocalTaskItem) => Promise<LocalTaskActionResult> | LocalTaskActionResult;
  onRemove?: (item: LocalTaskItem) => Promise<LocalTaskActionResult> | LocalTaskActionResult;
  onClearEnded?: (endedItems: LocalTaskItem[]) => Promise<LocalTaskActionResult> | LocalTaskActionResult;
  onLoadLog?: (item: LocalTaskItem) => Promise<string> | string;
  onSelectSession?: (sessionId: string, item: LocalTaskItem) => void;
  onRefresh?: () => Promise<void> | void;
  showFilters?: boolean;
  defaultPhaseFilter?: 'all' | 'running' | 'ended';
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
  testId?: string;
}

export function normalizeTaskPhase(status: string | null | undefined): LocalTaskPhase {
  const s = (status || '').trim().toLowerCase();
  if (
    s === 'running' ||
    s === 'work' ||
    s === 'working' ||
    s === 'active' ||
    s === 'in_progress' ||
    s === 'pending' ||
    s === 'queued' ||
    s === 'waiting' ||
    s === 'started'
  ) {
    return 'running';
  }
  if (s === 'done' || s === 'completed' || s === 'complete' || s === 'ok' || s === 'success' || s === 'succeeded') {
    return 'done';
  }
  if (s === 'failed' || s === 'fail' || s === 'error' || s === 'crashed' || s === 'lost') {
    return 'failed';
  }
  return 'stopped';
}

function normalizeSource(source: string | undefined): LocalTaskSource {
  const s = (source || '').trim().toLowerCase();
  return s === 'cloud' ? 'cloud' : 'local';
}

function formatStartedRelative(value: string | number | null | undefined): string {
  if (value == null || value === '') return '';
  let tsSec: number;
  if (typeof value === 'number') {
    tsSec = value > 1e12 ? value / 1000 : value;
  } else {
    const parsed = Date.parse(value);
    if (Number.isNaN(parsed)) return '';
    tsSec = parsed / 1000;
  }
  const sec = Math.max(0, Math.floor(Date.now() / 1000 - tsSec));
  if (sec < 60) return tx('localTasksPanel.just_now');
  if (sec < 3600) return tx('localTasksPanel.min_ago', { n: Math.floor(sec / 60) });
  if (sec < 86400) return tx('localTasksPanel.h_ago', { n: Math.floor(sec / 3600) });
  return tx('localTasksPanel.d_ago', { n: Math.floor(sec / 86400) });
}

function phaseDotClass(phase: LocalTaskPhase): string {
  if (phase === 'running') return 'status-dot-work';
  if (phase === 'failed') return 'status-dot-fail';
  return 'status-dot-idle';
}

function phasePillClass(phase: LocalTaskPhase): string {
  if (phase === 'running') return 'bg-primary/14 text-primary';
  if (phase === 'done') return 'bg-success/12 text-success';
  if (phase === 'failed') return 'bg-danger/14 text-danger';
  return 'bg-card text-muted';
}

function phaseText(phase: LocalTaskPhase, exitCode?: number | null): string {
  if (phase === 'running') return tx('localTasksPanel.status_running');
  if (phase === 'done') return tx('localTasksPanel.status_done');
  if (phase === 'failed') {
    return exitCode != null
      ? tx('localTasksPanel.status_failed_exit', { code: exitCode })
      : tx('localTasksPanel.status_failed');
  }
  return tx('localTasksPanel.status_stopped');
}

function parseActionFeedback(
  result: LocalTaskActionResult,
  fallbackError: string
): { ok: boolean; note: string | null } {
  if (result === false) return { ok: false, note: fallbackError };
  if (result && typeof result === 'object') {
    if (result.ok === false) return { ok: false, note: result.error || result.message || fallbackError };
    return { ok: true, note: result.message || null };
  }
  return { ok: true, note: null };
}

/**
 * Purely presentational active & background tasks panel for `UnifiedSessionsHub` (`tasksPanel` slot).
 * Renders status, stage, progress bar, optional log inspection, and stop/cancel callbacks with zero network calls.
 */
export const LocalTasksPanel: React.FC<LocalTasksPanelProps> = ({
  items,
  loading = false,
  error,
  onStop,
  onRemove,
  onClearEnded,
  onLoadLog,
  onSelectSession,
  onRefresh,
  showFilters = true,
  defaultPhaseFilter = 'all',
  emptyTitle,
  emptyDescription,
  className = '',
  testId = 'local-tasks-panel',
}) => {
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'running' | 'ended'>(defaultPhaseFilter);
  const [sourceFilter, setSourceFilter] = useState<'all' | LocalTaskSource>('all');
  const [stoppingIds, setStoppingIds] = useState<Record<string, boolean>>({});
  const [removingIds, setRemovingIds] = useState<Record<string, boolean>>({});
  const [clearingEnded, setClearingEnded] = useState(false);
  const [openLogId, setOpenLogId] = useState<string | null>(null);
  const [logLoadingId, setLogLoadingId] = useState<string | null>(null);
  const [logById, setLogById] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'danger'; text: string } | null>(null);

  const normalized = useMemo(
    () =>
      items.map((item) => ({
        item,
        phase: normalizeTaskPhase(item.status),
        source: normalizeSource(item.source),
      })),
    [items]
  );

  const hasLocal = useMemo(() => normalized.some((r) => r.source === 'local'), [normalized]);
  const hasCloud = useMemo(() => normalized.some((r) => r.source === 'cloud'), [normalized]);
  const showSourceFilter = showFilters && hasLocal && hasCloud;

  const inSourceScope = useMemo(
    () => normalized.filter((r) => sourceFilter === 'all' || r.source === sourceFilter),
    [normalized, sourceFilter]
  );

  const runningCount = useMemo(
    () => inSourceScope.filter((r) => r.phase === 'running').length,
    [inSourceScope]
  );
  const endedItems = useMemo(
    () => inSourceScope.filter((r) => r.phase !== 'running').map((r) => r.item),
    [inSourceScope]
  );

  const visible = useMemo(
    () =>
      inSourceScope.filter((r) => {
        if (phaseFilter === 'running') return r.phase === 'running';
        if (phaseFilter === 'ended') return r.phase !== 'running';
        return true;
      }),
    [inSourceScope, phaseFilter]
  );

  const handleStop = async (item: LocalTaskItem) => {
    if (!onStop || stoppingIds[item.id] || item.stopping) return;
    setStoppingIds((prev) => ({ ...prev, [item.id]: true }));
    setFeedback(null);
    try {
      const res = await onStop(item);
      const parsed = parseActionFeedback(res, tx('localTasksPanel.stop_failed'));
      if (!parsed.ok) {
        setFeedback({ tone: 'danger', text: parsed.note || tx('localTasksPanel.stop_failed') });
      } else if (parsed.note) {
        setFeedback({ tone: 'info', text: parsed.note });
      }
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof Error && err.message ? err.message : tx('localTasksPanel.stop_failed'),
      });
    } finally {
      setStoppingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const handleRemove = async (item: LocalTaskItem) => {
    if (!onRemove || removingIds[item.id]) return;
    setRemovingIds((prev) => ({ ...prev, [item.id]: true }));
    setFeedback(null);
    try {
      const res = await onRemove(item);
      const parsed = parseActionFeedback(res, tx('localTasksPanel.remove_failed'));
      if (!parsed.ok) {
        setFeedback({ tone: 'danger', text: parsed.note || tx('localTasksPanel.remove_failed') });
      }
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof Error && err.message ? err.message : tx('localTasksPanel.remove_failed'),
      });
    } finally {
      setRemovingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const handleClearEnded = async () => {
    if (!onClearEnded || clearingEnded || endedItems.length === 0) return;
    setClearingEnded(true);
    setFeedback(null);
    try {
      const res = await onClearEnded(endedItems);
      const parsed = parseActionFeedback(res, tx('localTasksPanel.remove_failed'));
      if (!parsed.ok) {
        setFeedback({ tone: 'danger', text: parsed.note || tx('localTasksPanel.remove_failed') });
      }
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof Error && err.message ? err.message : tx('localTasksPanel.remove_failed'),
      });
    } finally {
      setClearingEnded(false);
    }
  };

  const handleToggleLog = async (item: LocalTaskItem) => {
    if (!onLoadLog) return;
    if (openLogId === item.id) {
      setOpenLogId(null);
      return;
    }
    setOpenLogId(item.id);
    setLogLoadingId(item.id);
    try {
      const text = await onLoadLog(item);
      setLogById((prev) => ({
        ...prev,
        [item.id]: text && text.trim() ? text : tx('localTasksPanel.log_empty'),
      }));
    } catch {
      setLogById((prev) => ({
        ...prev,
        [item.id]: tx('localTasksPanel.log_error'),
      }));
    } finally {
      setLogLoadingId((cur) => (cur === item.id ? null : cur));
    }
  };

  if (loading && items.length === 0) {
    return (
      <div
        data-testid={testId}
        data-state="loading"
        role="status"
        aria-live="polite"
        className={`flex items-center gap-2 text-xs text-muted px-1 py-3 ${className}`}
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
        <span>{tx('localTasksPanel.loading_tasks')}</span>
      </div>
    );
  }

  return (
    <div data-testid={testId} className={`flex flex-col gap-2 min-w-0 ${className}`}>
      {error && (
        <div
          role="alert"
          data-testid={`${testId}-error`}
          className="notice notice-danger px-3 py-2 text-xs text-danger flex items-center justify-between gap-2"
        >
          <span className="min-w-0 break-words">{error}</span>
          {onRefresh && (
            <Button
              size="xs"
              variant="secondary"
              onClick={() => void onRefresh()}
              leading={<RefreshCw className="h-3 w-3" aria-hidden="true" />}
              className="shrink-0"
            >
              {tx('localTasksPanel.retry')}
            </Button>
          )}
        </div>
      )}

      {showFilters && items.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <SegmentedControl<'all' | 'running' | 'ended'>
            size="xs"
            aria-label={tx('localTasksPanel.filter_by_status')}
            value={phaseFilter}
            onValueChange={setPhaseFilter}
            options={[
              { value: 'all', label: tx('localTasksPanel.filter_all', { count: inSourceScope.length }) },
              { value: 'running', label: tx('localTasksPanel.filter_running', { count: runningCount }) },
              { value: 'ended', label: tx('localTasksPanel.filter_ended', { count: endedItems.length }) },
            ]}
          />
          {showSourceFilter && (
            <SegmentedControl<'all' | LocalTaskSource>
              size="xs"
              aria-label={tx('localTasksPanel.filter_by_source')}
              value={sourceFilter}
              onValueChange={setSourceFilter}
              options={[
                { value: 'all', label: tx('localTasksPanel.source_all') },
                { value: 'local', label: tx('localTasksPanel.source_local') },
                { value: 'cloud', label: tx('localTasksPanel.source_cloud') },
              ]}
            />
          )}
        </div>
      )}

      {feedback && (
        <div
          role={feedback.tone === 'danger' ? 'alert' : 'status'}
          data-testid={`${testId}-feedback`}
          className={`text-2xs px-0.5 ${feedback.tone === 'danger' ? 'text-danger' : 'text-muted'}`}
        >
          {feedback.text}
        </div>
      )}

      {visible.length === 0 ? (
        <div
          data-testid={`${testId}-empty`}
          className="rounded-[var(--imp-radius-md)] bg-app/60 px-3 py-5 text-center flex flex-col items-center gap-1.5"
        >
          <Layers className="h-5 w-5 text-primary/80" aria-hidden="true" />
          <div className="font-medium text-xs text-body">
            {emptyTitle ??
              (items.length === 0
                ? tx('localTasksPanel.empty_title')
                : tx('localTasksPanel.empty_filtered_title'))}
          </div>
          <div className="text-2xs text-muted max-w-[260px]">
            {emptyDescription ??
              (items.length === 0
                ? tx('localTasksPanel.empty_description')
                : tx('localTasksPanel.empty_filtered_description'))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 max-h-[300px] overflow-y-auto overflow-x-hidden pr-0.5 min-w-0">
          {visible.map(({ item, phase, source }) => {
            const isStopping = Boolean(item.stopping || stoppingIds[item.id]);
            const isRemoving = Boolean(removingIds[item.id]);
            const canStop = Boolean(onStop && phase === 'running' && item.canStop !== false);
            const canViewLog = Boolean(onLoadLog && item.canViewLog !== false);
            const canRemove = Boolean(onRemove && phase !== 'running' && item.canRemove !== false);
            const progressPct =
              typeof item.progress === 'number' && !Number.isNaN(item.progress)
                ? Math.min(100, Math.max(0, Math.round(item.progress)))
                : null;
            const startedText = formatStartedRelative(item.startedAt);
            const badgeText = item.statusLabel || phaseText(phase, item.exitCode);
            const logOpen = openLogId === item.id;

            return (
              <div
                key={item.id}
                data-testid={`${testId}-row-${item.id}`}
                data-task-phase={phase}
                className="w-full min-w-0 shrink-0 surface border border-hair px-3 py-2 flex flex-col gap-1.5"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`status-dot shrink-0 ${phaseDotClass(phase)}`} />
                      <span className="text-xs font-medium text-body truncate">{item.title}</span>
                    </div>
                    {item.stage && (
                      <div className="text-2xs text-muted mt-0.5 break-words leading-snug">
                        {item.stage}
                      </div>
                    )}
                    {item.detail && (
                      <div className="text-2xs font-mono text-subtle mt-0.5 truncate" title={item.detail}>
                        {item.detail}
                      </div>
                    )}
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-2xs font-medium ${phasePillClass(phase)}`}
                  >
                    {badgeText}
                  </span>
                </div>

                {progressPct !== null && (
                  <div className="flex items-center gap-2">
                    <div
                      role="progressbar"
                      aria-valuenow={progressPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={item.title}
                      className="flex-1 h-1.5 rounded-full bg-card overflow-hidden"
                    >
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <span className="text-2xs font-mono tabular-nums text-subtle shrink-0">
                      {progressPct}%
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-2xs text-muted min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1 surface px-1.5 py-0.5 text-muted">
                      {source === 'cloud' ? (
                        <Cloud className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                      ) : (
                        <Laptop className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                      )}
                      <span>
                        {source === 'cloud'
                          ? tx('localTasksPanel.source_cloud')
                          : tx('localTasksPanel.source_local')}
                      </span>
                    </span>

                    {item.sessionLabel &&
                      (onSelectSession && item.sessionId ? (
                        <button
                          type="button"
                          onClick={() => onSelectSession(item.sessionId!, item)}
                          className="text-2xs text-primary hover:underline truncate max-w-[140px]"
                        >
                          {item.sessionLabel}
                        </button>
                      ) : (
                        <span className="truncate max-w-[140px] text-subtle">{item.sessionLabel}</span>
                      ))}

                    {startedText && <span className="text-subtle">{startedText}</span>}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {canViewLog && (
                      <Button
                        size="xs"
                        variant="ghost"
                        data-testid={`${testId}-log-btn-${item.id}`}
                        aria-expanded={logOpen}
                        onClick={() => void handleToggleLog(item)}
                        leading={<FileText className="h-3 w-3" aria-hidden="true" />}
                        trailing={
                          logOpen ? (
                            <ChevronUp className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3 w-3" aria-hidden="true" />
                          )
                        }
                      >
                        {tx('localTasksPanel.output')}
                      </Button>
                    )}

                    {canStop && (
                      <Button
                        size="xs"
                        variant="danger"
                        loading={isStopping}
                        data-testid={`${testId}-stop-btn-${item.id}`}
                        title={tx('localTasksPanel.stop_task_title')}
                        onClick={() => void handleStop(item)}
                        leading={<Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />}
                      >
                        {tx('localTasksPanel.stop')}
                      </Button>
                    )}

                    {canRemove && (
                      <IconButton
                        size="xs"
                        variant="ghost-danger"
                        loading={isRemoving}
                        data-testid={`${testId}-remove-btn-${item.id}`}
                        label={tx('localTasksPanel.remove_task')}
                        icon={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                        onClick={() => void handleRemove(item)}
                      />
                    )}
                  </div>
                </div>

                {logOpen && (
                  <pre
                    data-testid={`${testId}-log-${item.id}`}
                    className="rounded-[var(--imp-radius-sm)] bg-app border border-hair px-2.5 py-2 text-2xs font-mono text-body max-h-[140px] overflow-auto whitespace-pre-wrap break-words"
                  >
                    {logLoadingId === item.id
                      ? tx('localTasksPanel.loading_log')
                      : (logById[item.id] ?? tx('localTasksPanel.log_empty'))}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      )}

      {onClearEnded && endedItems.length > 1 && (
        <div className="flex justify-end pt-0.5">
          <Button
            size="xs"
            variant="ghost-danger"
            loading={clearingEnded}
            data-testid={`${testId}-clear-ended`}
            onClick={() => void handleClearEnded()}
            leading={<Trash2 className="h-3 w-3" aria-hidden="true" />}
          >
            {tx('localTasksPanel.clear_ended', { count: endedItems.length })}
          </Button>
        </div>
      )}
    </div>
  );
};
