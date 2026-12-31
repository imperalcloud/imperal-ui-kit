'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ViewSkeleton } from '../components/ViewSkeleton';
import { useImperalUI } from '../ImperalUIProvider';
import { ViewBlockContent, actionButtonClass } from './blocks';
import { sanitizeSafeNavigationUrl } from './url-safety';
import type {
  CommandEffect,
  CommandResult,
  OnExecuteViewCommandFn,
  OnFetchViewSourceFn,
  OnViewActionFn,
  OnViewEmitSignalsFn,
  OnViewFileOpenFn,
  OnViewFileRefsFn,
  OnViewNavigateFn,
  OnViewRefreshFn,
  OnViewUploadFilesFn,
  ViewAction,
  ViewBlock,
  ViewLayout,
  ViewSource,
  ViewSpec,
  ViewTableResponsiveMode,
} from './types';
import type { ViewPriority, ViewSkeletonVariant } from '../types';

export interface ViewSpecRendererProps {
  spec: ViewSpec;
  /** Optional preloaded/static data for the root view (skips root source fetch when provided). */
  initialData?: unknown;
  /** Optional preloaded/static data keyed by block id (skips that block's source fetch). */
  initialBlockData?: Record<string, unknown>;
  /** Host callback to hydrate ViewSource (`store | query | command | static | signal | secret_status`). */
  onFetchSource?: OnFetchViewSourceFn;
  /** Alias for `onFetchSource` (Desktop / Mobile convenience). */
  fetcher?: OnFetchViewSourceFn;
  /** Host callback to execute `@ext.command` actions and return structured `CommandResult`. */
  onExecuteCommand?: OnExecuteViewCommandFn;
  /**
   * Unified client-side action callback (supports `__topup__`, `__checkout__`, or custom host actions).
   * Runs before `onExecuteCommand`; if it returns `CommandResult` or `true`, command dispatch is considered handled.
   */
  onAction?: OnViewActionFn;
  /** Host navigation handler (called ONLY after strict URL validation). */
  onNavigate?: OnViewNavigateFn;
  /** Host callback to open a File Bus artifact (`file_id` / `file_ref`). */
  onFileOpen?: OnViewFileOpenFn;
  /** Host callback invoked when `CommandResult.refresh_views` requests refreshing view IDs. */
  onRefreshViews?: OnViewRefreshFn;
  /** Host callback invoked when `CommandResult.emit_signals` carries signal updates. */
  onEmitSignals?: OnViewEmitSignalsFn;
  /** Host callback invoked when `CommandResult.file_refs` returns generated/updated FileRefs. */
  onFileRefs?: OnViewFileRefsFn;
  /** Host upload handler for `kind: "file_ref"` fields (no base64 in JSON). */
  onUploadFiles?: OnViewUploadFilesFn;
  /** Optional host confirmation dialog for actions with `confirm` or `destructive: true`. */
  onConfirm?: (message: string, action: ViewAction) => Promise<boolean> | boolean;
  /** External signal epoch or map; changing a subscribed signal in `spec.refresh_signals` triggers re-hydration. */
  signalValues?: Record<string, unknown>;
  /** Table responsive rendering mode (`auto` switches to cards at <= 640px). */
  responsiveTables?: ViewTableResponsiveMode;
  className?: string;
}

interface SlotState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  data: unknown;
  error: string | null;
}

interface NoticeBanner {
  id: string;
  variant: 'info' | 'success' | 'warn' | 'error';
  title?: string;
  message: string;
}

const PRIORITY_TIERS: readonly ViewPriority[] = ['critical', 'normal', 'deferred'];

function layoutToBlockKind(layout: ViewLayout): ViewBlock['kind'] {
  switch (layout) {
    case 'table':
      return 'table';
    case 'list':
      return 'list';
    case 'form':
      return 'form';
    case 'markdown':
      return 'markdown';
    case 'timeline':
      return 'timeline';
    case 'detail':
      return 'kv';
    case 'dashboard':
      return 'metrics';
    case 'empty':
    default:
      return 'empty';
  }
}

function layoutToSkeletonVariant(layout: ViewLayout | ViewBlock['kind']): ViewSkeletonVariant {
  switch (layout) {
    case 'table':
      return 'table';
    case 'list':
      return 'list';
    case 'form':
      return 'form';
    case 'markdown':
      return 'markdown';
    case 'timeline':
      return 'timeline';
    case 'metrics':
    case 'dashboard':
      return 'metrics';
    case 'kv':
    case 'detail':
      return 'kv';
    default:
      return 'card';
  }
}

function normalizeVariant(raw?: string): NoticeBanner['variant'] {
  if (raw === 'success') return 'success';
  if (raw === 'warn' || raw === 'warning') return 'warn';
  if (raw === 'error' || raw === 'danger') return 'error';
  return 'info';
}

function resolveStaticSource(source: ViewSource): unknown {
  if (source.kind !== 'static') return undefined;
  return source.data;
}

function noticeToneClass(variant: NoticeBanner['variant']): string {
  switch (variant) {
    case 'success':
      return 'border-success/35 bg-success/10 text-body';
    case 'warn':
      return 'border-warn/35 bg-warn/10 text-body';
    case 'error':
      return 'border-danger/35 bg-danger/10 text-body';
    case 'info':
    default:
      return 'border-primary/35 bg-primary/10 text-body';
  }
}

/**
 * Canonical Zero-Worker ViewSpecRenderer (strictly aligned with `imperal-sdk v6.21.0`).
 *
 * Shared by Web Panel, Webbee Desktop, and Mobile without forks:
 * - Instant 0ms structural skeletons (`ViewSkeleton`) per view & per block
 * - Priority-ordered hydration (`critical -> normal -> deferred`) with AbortSignal cancellation
 * - Structured `CommandResult` execution (`refresh_views`, `navigate_to`, `emit_signals`, `file_refs`, `effects`)
 * - Fail-closed URL validation (`https://`, `http://`, `/...`, `mailto:`, `tel:` only)
 * - File uploads strictly via `onUploadFiles` host hook (zero base64 in JSON)
 */
export const ViewSpecRenderer: React.FC<ViewSpecRendererProps> = ({
  spec,
  initialData,
  initialBlockData,
  onFetchSource,
  fetcher,
  onExecuteCommand,
  onAction,
  onNavigate,
  onFileOpen,
  onRefreshViews,
  onEmitSignals,
  onFileRefs,
  onUploadFiles,
  onConfirm,
  signalValues,
  responsiveTables = 'auto',
  className = '',
}) => {
  const ui = useImperalUI();
  const effectiveFetchSource = onFetchSource ?? fetcher;
  const effectiveUpload = onUploadFiles ?? ui.onUploadFiles;
  const effectiveConfirm = onConfirm ?? ui.onConfirm;

  const layout: ViewLayout = spec.layout ?? 'list';
  const blocks = useMemo(() => spec.blocks ?? [], [spec.blocks]);
  const actions = useMemo(() => spec.actions ?? [], [spec.actions]);
  const globalActions = useMemo(
    () =>
      blocks.length === 0 && layout === 'form'
        ? []
        : actions.filter((a) => (a.scope ?? 'global') === 'global'),
    [actions, blocks.length, layout],
  );

  const [refreshEpoch, setRefreshEpoch] = useState(0);
  const [rootState, setRootState] = useState<SlotState>(() => {
    if (initialData !== undefined) return { status: 'ready', data: initialData, error: null };
    if (spec.source?.kind === 'static') return { status: 'ready', data: resolveStaticSource(spec.source), error: null };
    if (spec.source) return { status: 'loading', data: undefined, error: null };
    return { status: 'ready', data: undefined, error: null };
  });

  const [blockStates, setBlockStates] = useState<Record<string, SlotState>>(() => {
    const init: Record<string, SlotState> = {};
    for (const block of blocks) {
      if (initialBlockData && block.id in initialBlockData) {
        init[block.id] = { status: 'ready', data: initialBlockData[block.id], error: null };
      } else if (block.source?.kind === 'static') {
        init[block.id] = { status: 'ready', data: resolveStaticSource(block.source), error: null };
      } else if (block.source) {
        init[block.id] = { status: 'loading', data: undefined, error: null };
      } else {
        init[block.id] = { status: 'ready', data: undefined, error: null };
      }
    }
    return init;
  });

  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [notices, setNotices] = useState<NoticeBanner[]>([]);
  const noticeSeq = useRef(0);

  const pushNotice = useCallback((variant: NoticeBanner['variant'], message: string, title?: string) => {
    if (!message.trim()) return;
    noticeSeq.current += 1;
    const id = `vs-notice-${noticeSeq.current}`;
    setNotices((prev) => [...prev.slice(-3), { id, variant, title, message }]);
  }, []);

  const dismissNotice = useCallback((id: string) => {
    setNotices((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Re-hydrate when subscribed signals change (refresh: 'on_signal')
  const signalKey = useMemo(() => {
    if (!signalValues || !spec.refresh_signals?.length) return '';
    return spec.refresh_signals.map((sig) => `${sig}:${JSON.stringify(signalValues[sig])}`).join('|');
  }, [signalValues, spec.refresh_signals]);

  const prevSignalKey = useRef(signalKey);
  useEffect(() => {
    if (prevSignalKey.current !== signalKey) {
      prevSignalKey.current = signalKey;
      if (spec.refresh === 'on_signal' || spec.refresh_signals?.length) {
        setRefreshEpoch((e) => e + 1);
      }
    }
  }, [signalKey, spec.refresh, spec.refresh_signals]);

  // Optional interval refresh when spec.refresh === 'interval'
  useEffect(() => {
    if (spec.refresh !== 'interval' || !spec.refresh_interval_sec || spec.refresh_interval_sec <= 0) return;
    const timer = window.setInterval(() => {
      setRefreshEpoch((e) => e + 1);
    }, Math.max(5, spec.refresh_interval_sec) * 1000);
    return () => window.clearInterval(timer);
  }, [spec.refresh, spec.refresh_interval_sec]);

  // Priority-ordered hydration: critical -> normal -> deferred
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    interface FetchTask {
      slot: 'root' | string;
      source: ViewSource;
      priority: ViewPriority;
    }

    const tasks: FetchTask[] = [];
    if (spec.source && initialData === undefined && spec.source.kind !== 'static') {
      tasks.push({ slot: 'root', source: spec.source, priority: spec.priority ?? 'normal' });
    } else if (initialData !== undefined) {
      setRootState({ status: 'ready', data: initialData, error: null });
    } else if (spec.source?.kind === 'static') {
      setRootState({ status: 'ready', data: resolveStaticSource(spec.source), error: null });
    } else {
      setRootState({ status: 'ready', data: undefined, error: null });
    }

    const nextBlockInit: Record<string, SlotState> = {};
    for (const block of blocks) {
      if (initialBlockData && block.id in initialBlockData) {
        nextBlockInit[block.id] = { status: 'ready', data: initialBlockData[block.id], error: null };
      } else if (block.source?.kind === 'static') {
        nextBlockInit[block.id] = { status: 'ready', data: resolveStaticSource(block.source), error: null };
      } else if (block.source) {
        nextBlockInit[block.id] = { status: 'loading', data: undefined, error: null };
        tasks.push({
          slot: block.id,
          source: block.source,
          priority: block.priority ?? spec.priority ?? 'normal',
        });
      } else {
        nextBlockInit[block.id] = { status: 'ready', data: undefined, error: null };
      }
    }
    setBlockStates(nextBlockInit);

    if (tasks.some((t) => t.slot === 'root')) {
      setRootState({ status: 'loading', data: undefined, error: null });
    }

    if (tasks.length === 0) {
      return () => controller.abort();
    }

    if (!effectiveFetchSource) {
      const msg = 'No onFetchSource handler configured for this ViewSpec.';
      if (tasks.some((t) => t.slot === 'root')) {
        setRootState({ status: 'error', data: undefined, error: msg });
      }
      setBlockStates((prev) => {
        const next = { ...prev };
        for (const t of tasks) {
          if (t.slot !== 'root') next[t.slot] = { status: 'error', data: undefined, error: msg };
        }
        return next;
      });
      return () => controller.abort();
    }

    const runOrdered = async () => {
      for (const tier of PRIORITY_TIERS) {
        if (cancelled || controller.signal.aborted) return;
        const tierTasks = tasks.filter((t) => t.priority === tier);
        if (tierTasks.length === 0) continue;

        await Promise.all(
          tierTasks.map(async (task) => {
            try {
              const result = await effectiveFetchSource(task.source, {
                viewId: spec.view_id,
                blockId: task.slot === 'root' ? undefined : task.slot,
                priority: task.priority,
                signal: controller.signal,
              });
              if (cancelled || controller.signal.aborted) return;
              if (task.slot === 'root') {
                setRootState({ status: 'ready', data: result, error: null });
              } else {
                setBlockStates((prev) => ({
                  ...prev,
                  [task.slot]: { status: 'ready', data: result, error: null },
                }));
              }
            } catch (err) {
              if (cancelled || controller.signal.aborted) return;
              const message = err instanceof Error ? err.message : String(err || 'Failed to load view data');
              if (task.slot === 'root') {
                setRootState({ status: 'error', data: undefined, error: message });
              } else {
                setBlockStates((prev) => ({
                  ...prev,
                  [task.slot]: { status: 'error', data: undefined, error: message },
                }));
              }
            }
          }),
        );
      }
    };

    void runOrdered();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [spec, initialData, initialBlockData, blocks, effectiveFetchSource, refreshEpoch]);

  const handleSafeNavigate = useCallback(
    (rawUrl: string, source: 'action' | 'command_result' | 'link') => {
      const safe = sanitizeSafeNavigationUrl(rawUrl);
      if (!safe) {
        pushNotice('error', `Blocked unsafe navigation URL: ${rawUrl}`);
        return;
      }
      if (onNavigate) {
        onNavigate(safe, { viewId: spec.view_id, source });
      }
    },
    [onNavigate, pushNotice, spec.view_id],
  );

  const applyCommandResult = useCallback(
    (result: CommandResult | void) => {
      if (!result) return;

      if (result.ok === false || result.error) {
        pushNotice('error', result.error || result.message || 'Command failed.');
      } else if (result.message) {
        pushNotice('success', result.message);
      }

      if (Array.isArray(result.effects) && result.effects.length > 0) {
        for (const eff of result.effects as CommandEffect[]) {
          const msg = typeof eff.message === 'string' ? eff.message : '';
          if (msg) {
            pushNotice(normalizeVariant(eff.variant ?? eff.kind ?? eff.type), msg, typeof eff.title === 'string' ? eff.title : undefined);
          }
        }
      }

      if (result.emit_signals && Object.keys(result.emit_signals).length > 0) {
        onEmitSignals?.(result.emit_signals);
      }

      if (Array.isArray(result.file_refs) && result.file_refs.length > 0) {
        onFileRefs?.(result.file_refs);
      }

      if (Array.isArray(result.refresh_views) && result.refresh_views.length > 0) {
        onRefreshViews?.(result.refresh_views);
        if (result.refresh_views.includes(spec.view_id) || result.refresh_views.includes('*')) {
          setRefreshEpoch((e) => e + 1);
        }
      } else if (result.ok !== false && spec.refresh === 'on_command') {
        setRefreshEpoch((e) => e + 1);
      }

      if (result.navigate_to) {
        handleSafeNavigate(result.navigate_to, 'command_result');
      }
    },
    [handleSafeNavigate, onEmitSignals, onFileRefs, onRefreshViews, pushNotice, spec.refresh, spec.view_id],
  );

  const handleTriggerAction = useCallback(
    async (
      action: ViewAction,
      context?: {
        blockId?: string;
        row?: Record<string, unknown>;
        selection?: Record<string, unknown>[];
        formValues?: Record<string, unknown>;
      },
    ) => {
      if (action.confirm || action.destructive) {
        const confirmMessage = action.confirm || `Confirm "${action.label}"?`;
        if (effectiveConfirm) {
          const ok = await effectiveConfirm(confirmMessage, action as never);
          if (!ok) return;
        }
      }

      const mergedParams: Record<string, unknown> = {
        ...(action.params ?? {}),
        ...(context?.formValues ?? {}),
        ...(context?.row ? { row: context.row } : {}),
        ...(context?.selection?.length ? { selection: context.selection } : {}),
      };

      if (onAction) {
        setBusyActionId(action.id);
        try {
          const actionOutcome = await onAction(action, {
            viewId: spec.view_id,
            blockId: context?.blockId,
            actionId: action.id,
            row: context?.row,
            selection: context?.selection,
            params: mergedParams,
            formValues: context?.formValues,
          });
          if (actionOutcome && typeof actionOutcome === 'object') {
            applyCommandResult(actionOutcome as CommandResult);
            return;
          }
          if (actionOutcome === true) {
            return;
          }
          const isClientAction =
            typeof action.command === 'string' && action.command.startsWith('__');
          if (isClientAction || (!action.command && !action.navigate) || !onExecuteCommand) {
            return;
          }
        } catch (err) {
          pushNotice('error', err instanceof Error ? err.message : String(err || 'Action failed'));
          return;
        } finally {
          setBusyActionId(null);
        }
      }

      if (action.navigate) {
        handleSafeNavigate(action.navigate, 'action');
        return;
      }

      if (action.command) {
        if (!onExecuteCommand) {
          pushNotice('error', `No command handler configured for "${action.command}".`);
          return;
        }
        setBusyActionId(action.id);
        try {
          const res = await onExecuteCommand(action.command, mergedParams, {
            viewId: spec.view_id,
            blockId: context?.blockId,
            actionId: action.id,
            row: context?.row,
            selection: context?.selection,
          });
          applyCommandResult(res);
        } catch (err) {
          pushNotice('error', err instanceof Error ? err.message : String(err || 'Command failed'));
        } finally {
          setBusyActionId(null);
        }
      }
    },
    [applyCommandResult, effectiveConfirm, handleSafeNavigate, onAction, onExecuteCommand, pushNotice, spec.view_id],
  );

  const renderSkeletonFor = (
    hint: ViewSpec['skeleton'] | ViewBlock['skeleton'],
    fallbackVariant: ViewSkeletonVariant,
    title?: string,
  ) => (
    <ViewSkeleton
      variant={hint?.variant && hint.variant !== 'auto' ? hint.variant : fallbackVariant}
      rows={hint?.rows ?? undefined}
      columns={hint?.columns ?? undefined}
      height={hint?.height ?? undefined}
      title={title}
    />
  );

  const blocksCallbacks = useMemo(
    () => ({
      viewId: spec.view_id,
      busyActionId,
      onTriggerAction: (
        action: ViewAction,
        context?: {
          blockId?: string;
          row?: Record<string, unknown>;
          selection?: Record<string, unknown>[];
          formValues?: Record<string, unknown>;
        },
      ) => {
        void handleTriggerAction(action, context);
      },
      onNavigate: onNavigate,
      onUnsafeUrl: (rawUrl: string) => pushNotice('error', `Blocked unsafe link URL: ${rawUrl}`),
      onUploadFiles: effectiveUpload,
      onFileOpen,
      responsiveTables,
    }),
    [spec.view_id, busyActionId, handleTriggerAction, onNavigate, pushNotice, effectiveUpload, onFileOpen, responsiveTables],
  );

  const hasBlocks = blocks.length > 0;
  const containerStyle: React.CSSProperties = {};
  if (spec.min_width) containerStyle.minWidth = `${spec.min_width}px`;
  if (spec.max_width) containerStyle.maxWidth = `${spec.max_width}px`;

  return (
    <section
      data-testid="view-spec-renderer"
      data-view-id={spec.view_id}
      data-view-layout={layout}
      data-view-priority={spec.priority ?? 'normal'}
      aria-label={spec.title}
      style={containerStyle}
      className={`min-w-0 w-full flex flex-col gap-4 ${className}`}
    >
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-body leading-snug truncate">{spec.title}</h2>
          {spec.description && (
            <p className="text-xs text-muted mt-0.5 leading-relaxed">{spec.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {globalActions.map((action) => (
            <button
              key={action.id}
              type="button"
              data-testid={`view-action-${action.id}`}
              disabled={busyActionId === action.id}
              onClick={() => void handleTriggerAction(action)}
              className={actionButtonClass(action)}
            >
              <span>{busyActionId === action.id ? `${action.label}…` : action.label}</span>
              {action.shortcut && (
                <kbd className="ml-1.5 text-2xs font-mono opacity-75">{action.shortcut}</kbd>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* CommandResult notices & effects */}
      {notices.length > 0 && (
        <div className="flex flex-col gap-2" role="status" aria-live="polite">
          {notices.map((n) => (
            <div
              key={n.id}
              data-testid="view-spec-notice"
              data-variant={n.variant}
              className={`rounded-lg border px-3 py-2 text-xs flex items-start justify-between gap-3 ${noticeToneClass(n.variant)}`}
            >
              <div className="min-w-0">
                {n.title && <div className="font-semibold mb-0.5">{n.title}</div>}
                <div className="break-words">{n.message}</div>
              </div>
              <button
                type="button"
                onClick={() => dismissNotice(n.id)}
                aria-label="Dismiss notification"
                className="text-muted hover:text-body shrink-0 text-xs px-1"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Body: either multi-block dashboard/composite view or single-layout view */}
      {hasBlocks ? (
        <div className={layout === 'dashboard' ? 'grid gap-4 grid-cols-1 md:grid-cols-2' : 'flex flex-col gap-4'}>
          {blocks.map((block) => {
            const state = blockStates[block.id] ?? { status: 'ready', data: undefined, error: null };
            const resolvedData = block.source ? state.data : rootState.data;
            const isLoading = block.source ? state.status === 'loading' : rootState.status === 'loading';
            const errMsg = block.source ? state.error : rootState.error;
            const spanFull = block.kind === 'table' || block.kind === 'form' || block.kind === 'markdown';

            return (
              <div
                key={block.id}
                data-testid={`view-block-${block.id}`}
                data-block-kind={block.kind}
                data-block-priority={block.priority ?? spec.priority ?? 'normal'}
                className={`min-w-0 flex flex-col gap-2 ${layout === 'dashboard' && spanFull ? 'md:col-span-2' : ''}`}
              >
                {block.title && (
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {block.title}
                  </h3>
                )}
                {isLoading ? (
                  renderSkeletonFor(block.skeleton, layoutToSkeletonVariant(block.kind), block.title ?? undefined)
                ) : errMsg ? (
                  <div className="surface imp-d-panel p-4 flex items-center justify-between gap-3 text-xs text-danger">
                    <span className="min-w-0 break-words">{errMsg}</span>
                    <button
                      type="button"
                      onClick={() => setRefreshEpoch((e) => e + 1)}
                      className="button-base button-secondary shrink-0"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <ViewBlockContent
                    kind={block.kind}
                    data={resolvedData}
                    columns={block.columns ?? spec.columns}
                    fields={block.fields ?? spec.fields}
                    actions={block.actions ?? actions}
                    emptyState={spec.empty_state}
                    cb={{ ...blocksCallbacks, blockId: block.id }}
                  />
                )}
              </div>
            );
          })}
        </div>
      ) : rootState.status === 'loading' ? (
        renderSkeletonFor(spec.skeleton, layoutToSkeletonVariant(layout))
      ) : rootState.status === 'error' ? (
        <div
          data-testid="view-spec-error"
          className="surface imp-d-panel p-4 flex items-center justify-between gap-3 text-xs text-danger"
        >
          <span className="min-w-0 break-words">{rootState.error}</span>
          <button
            type="button"
            onClick={() => setRefreshEpoch((e) => e + 1)}
            className="button-base button-secondary shrink-0"
          >
            Retry
          </button>
        </div>
      ) : (
        <ViewBlockContent
          kind={layoutToBlockKind(layout)}
          data={rootState.data}
          columns={spec.columns}
          fields={spec.fields}
          actions={actions}
          emptyState={spec.empty_state}
          cb={blocksCallbacks}
        />
      )}
    </section>
  );
};
