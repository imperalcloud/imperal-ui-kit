'use client';

import React, { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  XCircle,
} from 'lucide-react';
import type { UIAction, UIComponent } from '../types';
import { useImperalUI, useUIAction } from '../ImperalUIProvider';

export interface TimelineItem {
  title: string;
  description?: string;
  time?: string;
  icon?: string;
  color?: 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'gray' | string;
}

export interface TimelineStep {
  step_id: string;
  app_id?: string;
  tool?: string;
  intent?: 'read' | 'write' | 'destructive' | string;
  ok?: boolean;
  duration_ms?: number;
  price?: number;
  ts_ms?: number;
}

export interface TimelineTurn {
  ref: string;
  finished_at_ms?: number;
  failed_count?: number;
  duration_ms?: number;
  steps: TimelineStep[];
}

export interface TaskData {
  task_id: string;
  app_id: string;
  message_preview: string;
  status: 'running' | 'promoted' | 'completed' | 'failed' | 'cancelled' | string;
  progress: number;
  progress_message: string;
  created_at: number;
  completed_at: number | null;
  duration_ms: number | null;
  visible: boolean;
  automation_rule_id?: string;
}

export interface ProcessData {
  name: string;
  app_id?: string;
  status: 'running' | 'idle' | 'error' | string;
  last_run: string | null;
  interval: string | null;
  interval_s?: number;
  started_at?: string | null;
  description?: string;
}

export interface TimelineProps {
  items?: TimelineItem[];
  turns?: TimelineTurn[];
  active_tasks?: TaskData[];
  processes?: ProcessData[];
  on_cancel_task?: UIAction;
}

const COLOR_CLASSES: Record<string, string> = {
  blue: 'bg-primary',
  green: 'bg-success',
  red: 'bg-danger',
  amber: 'bg-warning',
  purple: 'bg-accent',
  gray: 'bg-raised',
};

function formatDuration(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`;
}

function formatTimeMs(tsMs: number | undefined, locale: string): string {
  if (typeof tsMs !== 'number' || !Number.isFinite(tsMs) || tsMs <= 0) return '';
  const d = new Date(tsMs);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return d.toISOString().slice(11, 19);
  }
}

function intentBadgeClass(intent: string | undefined): string {
  const k = (intent ?? 'read').toLowerCase();
  if (k === 'destructive') {
    return 'border-[var(--imp-status-fail-border)] bg-[var(--imp-status-fail-bg)] text-[var(--imp-status-fail-ink)]';
  }
  if (k === 'write') {
    return 'border-[var(--imp-status-wait-border)] bg-[var(--imp-status-wait-bg)] text-[var(--imp-status-wait-ink)]';
  }
  return 'border-[var(--imp-status-idle-border)] bg-[var(--imp-status-idle-bg)] text-[var(--imp-status-idle-ink)]';
}

function processToneClass(status: string): string {
  const s = status.toLowerCase();
  if (s === 'running') {
    return 'border-[var(--imp-status-work-border)] bg-[var(--imp-status-work-bg)] text-[var(--imp-status-work-ink)]';
  }
  if (s === 'error') {
    return 'border-[var(--imp-status-fail-border)] bg-[var(--imp-status-fail-bg)] text-[var(--imp-status-fail-ink)]';
  }
  return 'border-[var(--imp-status-idle-border)] bg-[var(--imp-status-idle-bg)] text-[var(--imp-status-idle-ink)]';
}

export const DTimeline: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const isRu = ui.locale.toLowerCase().startsWith('ru');
  const cancelRunner = useUIAction(onAction);

  const {
    items: rawItems,
    turns: rawTurns,
    active_tasks: rawTasks,
    processes: rawProcesses,
    on_cancel_task,
  } = (node.props || {}) as TimelineProps;

  const items = Array.isArray(rawItems) ? rawItems : [];
  const turns = Array.isArray(rawTurns) ? rawTurns : [];
  const activeTasks = Array.isArray(rawTasks) ? rawTasks.filter((t) => t.visible !== false) : [];
  const processes = Array.isArray(rawProcesses) ? rawProcesses : [];

  const [expandedTurns, setExpandedTurns] = useState<Record<string, boolean>>({});
  const [cancellingTaskId, setCancellingTaskId] = useState<string | null>(null);

  const hasOpsData = turns.length > 0 || activeTasks.length > 0 || processes.length > 0;

  const toggleTurn = (ref: string) => {
    setExpandedTurns((prev) => ({ ...prev, [ref]: !prev[ref] }));
  };

  const handleCancelTask = async (taskId: string) => {
    if (!on_cancel_task) return;
    setCancellingTaskId(taskId);
    try {
      await cancelRunner.run({
        ...on_cancel_task,
        params: {
          ...(on_cancel_task.params ?? {}),
          task_id: taskId,
        },
      });
    } finally {
      setCancellingTaskId(null);
    }
  };

  // Legacy 0.2.6 mode when only items are passed
  if (!hasOpsData) {
    return (
      <div className="space-y-0" data-testid="timeline" data-timeline-mode="items">
        {items.map((item, i) => {
          const IconComp = item.icon ? (LucideIcons as unknown as Record<string, React.FC<{ className?: string }>>)[item.icon] : null;
          const isLast = i === items.length - 1;
          return (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`mt-1.5 h-3 w-3 rounded-full ${COLOR_CLASSES[item.color ?? ''] || 'bg-primary'}`}>
                  {IconComp && <IconComp className="h-3 w-3 text-body" />}
                </div>
                {!isLast && <div className="my-1 w-px flex-1 bg-raised" />}
              </div>
              <div className="pb-4">
                <p className="text-sm font-medium text-body">{item.title}</p>
                {item.description && <p className="mt-0.5 text-xs text-muted">{item.description}</p>}
                {item.time && <p className="mt-0.5 text-xs text-muted">{item.time}</p>}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" data-testid="timeline" data-timeline-mode="ops">
      {/* Active tasks */}
      {activeTasks.length > 0 && (
        <section
          data-testid="timeline-active-tasks"
          className="rounded-2xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] p-3.5"
        >
          <header className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--imp-color-text-muted)]">
            <Activity className="h-3.5 w-3.5 text-[var(--imp-color-primary)]" aria-hidden="true" />
            <span>{isRu ? 'Активные задачи' : 'Active tasks'}</span>
            <span className="ml-auto font-mono text-[11px] tabular-nums">{activeTasks.length}</span>
          </header>
          <div className="flex flex-col gap-2">
            {activeTasks.map((task) => {
              const canCancel =
                Boolean(on_cancel_task) &&
                (task.status === 'running' || task.status === 'promoted');
              const pct = Math.max(0, Math.min(100, Math.round(task.progress ?? 0)));
              return (
                <div
                  key={task.task_id}
                  data-testid={`timeline-task-${task.task_id}`}
                  className="rounded-xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-2)] px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-[var(--imp-color-text)]">
                          {task.message_preview}
                        </span>
                        <span className="rounded border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--imp-color-text-muted)]">
                          {task.app_id}
                        </span>
                      </div>
                      {task.progress_message && (
                        <p className="mt-0.5 text-xs text-[var(--imp-color-text-muted)]">{task.progress_message}</p>
                      )}
                    </div>
                    {canCancel && (
                      <button
                        type="button"
                        data-testid={`timeline-cancel-task-${task.task_id}`}
                        disabled={cancelRunner.pending && cancellingTaskId === task.task_id}
                        onClick={() => void handleCancelTask(task.task_id)}
                        className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-lg border border-[var(--imp-status-fail-border)] bg-[var(--imp-status-fail-bg)] px-2.5 py-1 text-xs font-medium text-[var(--imp-status-fail-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isRu ? 'Отменить' : 'Cancel'}</span>
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--imp-color-surface-card)]">
                      <div
                        className="h-full rounded-full bg-[var(--imp-color-primary)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--imp-color-text-muted)]">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Background processes */}
      {processes.length > 0 && (
        <section
          data-testid="timeline-processes"
          className="rounded-2xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] p-3.5"
        >
          <header className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--imp-color-text-muted)]">
            <Cpu className="h-3.5 w-3.5 text-[var(--imp-color-text-muted)]" aria-hidden="true" />
            <span>{isRu ? 'Фоновые процессы' : 'Background processes'}</span>
            <span className="ml-auto font-mono text-[11px] tabular-nums">{processes.length}</span>
          </header>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {processes.map((proc) => (
              <div
                key={`${proc.app_id ?? 'sys'}-${proc.name}`}
                data-testid={`timeline-process-${proc.name}`}
                className="flex flex-col gap-1 rounded-xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-2)] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-xs font-semibold text-[var(--imp-color-text)]">
                    {proc.name}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${processToneClass(proc.status)}`}
                  >
                    {proc.status}
                  </span>
                </div>
                {proc.description && (
                  <p className="text-xs text-[var(--imp-color-text-muted)]">{proc.description}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--imp-color-text-muted)]">
                  {proc.interval && <span>{proc.interval}</span>}
                  {proc.last_run && (
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {proc.last_run}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Activity turns */}
      {turns.length > 0 && (
        <section
          data-testid="timeline-turns"
          className="rounded-2xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] p-3.5"
        >
          <header className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--imp-color-text-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--imp-color-text-muted)]" aria-hidden="true" />
            <span>{isRu ? 'Ходы и шаги' : 'Activity turns'}</span>
            <span className="ml-auto font-mono text-[11px] tabular-nums">{turns.length}</span>
          </header>
          <div className="flex flex-col gap-2">
            {turns.map((turn) => {
              const steps = Array.isArray(turn.steps) ? turn.steps : [];
              const failedCount =
                typeof turn.failed_count === 'number'
                  ? turn.failed_count
                  : steps.filter((s) => s.ok === false).length;
              const totalDur =
                typeof turn.duration_ms === 'number'
                  ? turn.duration_ms
                  : steps.reduce((acc, s) => acc + (s.duration_ms ?? 0), 0);
              const lastTs =
                typeof turn.finished_at_ms === 'number'
                  ? turn.finished_at_ms
                  : steps.reduce((acc, s) => Math.max(acc, s.ts_ms ?? 0), 0);
              const open = Boolean(expandedTurns[turn.ref]);

              return (
                <div
                  key={turn.ref}
                  data-testid={`timeline-turn-${turn.ref}`}
                  className="overflow-hidden rounded-xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-2)]"
                >
                  <button
                    type="button"
                    data-testid={`timeline-turn-toggle-${turn.ref}`}
                    aria-expanded={open}
                    onClick={() => toggleTurn(turn.ref)}
                    className="flex w-full flex-wrap items-center gap-2 px-3 py-2 text-left text-xs text-[var(--imp-color-text)] hover:bg-[var(--imp-color-surface-3)]"
                  >
                    {open ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--imp-color-text-muted)]" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--imp-color-text-muted)]" aria-hidden="true" />
                    )}
                    <span className="font-mono font-semibold">{turn.ref}</span>
                    <span className="rounded border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--imp-color-text-muted)]">
                      {steps.length} {isRu ? 'шаг.' : 'steps'}
                    </span>
                    {failedCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--imp-status-fail-border)] bg-[var(--imp-status-fail-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--imp-status-fail-ink)]">
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        {failedCount} {isRu ? 'ошиб.' : 'failed'}
                      </span>
                    )}
                    <span className="ml-auto flex items-center gap-2 font-mono text-[11px] tabular-nums text-[var(--imp-color-text-muted)]">
                      {totalDur > 0 && <span>{formatDuration(totalDur)}</span>}
                      {lastTs > 0 && <span>{formatTimeMs(lastTs, isRu ? 'ru' : 'en')}</span>}
                    </span>
                  </button>

                  {open && steps.length > 0 && (
                    <div
                      data-testid={`timeline-turn-steps-${turn.ref}`}
                      className="divide-y divide-[var(--imp-color-border-subtle)] border-t border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)]"
                    >
                      {steps.map((step) => (
                        <div
                          key={step.step_id}
                          className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs"
                        >
                          {step.ok === false ? (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--imp-status-fail-ink)]" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--imp-status-work-ink)]" aria-hidden="true" />
                          )}
                          <span className="font-mono font-medium text-[var(--imp-color-text)]">
                            {step.app_id ? `${step.app_id}.` : ''}
                            {step.tool ?? step.step_id}
                          </span>
                          {step.intent && (
                            <span
                              className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] ${intentBadgeClass(step.intent)}`}
                            >
                              {step.intent}
                            </span>
                          )}
                          <span className="ml-auto flex items-center gap-2 font-mono text-[11px] tabular-nums text-[var(--imp-color-text-muted)]">
                            {typeof step.duration_ms === 'number' && (
                              <span>{formatDuration(step.duration_ms)}</span>
                            )}
                            {typeof step.price === 'number' && step.price > 0 && (
                              <span>${step.price.toFixed(4)}</span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Optional legacy items alongside Ops */}
      {items.length > 0 && (
        <div className="space-y-0" data-testid="timeline-legacy-items">
          {items.map((item, i) => {
            const IconComp = item.icon
              ? (LucideIcons as unknown as Record<string, React.FC<{ className?: string }>>)[item.icon]
              : null;
            const isLast = i === items.length - 1;
            return (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`mt-1.5 h-3 w-3 rounded-full ${COLOR_CLASSES[item.color ?? ''] || 'bg-primary'}`}>
                    {IconComp && <IconComp className="h-3 w-3 text-body" />}
                  </div>
                  {!isLast && <div className="my-1 w-px flex-1 bg-raised" />}
                </div>
                <div className="pb-4">
                  <p className="text-sm font-medium text-body">{item.title}</p>
                  {item.description && <p className="mt-0.5 text-xs text-muted">{item.description}</p>}
                  {item.time && <p className="mt-0.5 text-xs text-muted">{item.time}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
