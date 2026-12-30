'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { DeclarativeRenderer } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';
import type { UIAction, UIComponent, UINode, ViewPriority, ViewSkeletonHint, ViewSkeletonVariant } from '../types';
import { ViewSkeleton } from './ViewSkeleton';

export interface DeferredNodeProps {
  id?: string;
  load?: UIAction;
  skeleton?: ViewSkeletonHint | ViewSkeletonVariant | null;
  priority?: ViewPriority;
  title?: string;
  fallback?: UINode;
}

type DeferredState =
  | { status: 'skeleton' }
  | { status: 'resolved'; node: UINode | null }
  | { status: 'error'; message: string };

function isRenderableNode(value: unknown): value is UINode {
  return Boolean(value && typeof value === 'object' && typeof (value as UINode).type === 'string');
}

function normalizePriority(raw: unknown): ViewPriority {
  if (raw === 'critical' || raw === 'normal' || raw === 'deferred') return raw;
  return 'deferred';
}

function scheduleDeferred(priority: ViewPriority, task: () => void): () => void {
  if (priority === 'critical') {
    task();
    return () => {};
  }
  if (priority === 'normal') {
    const timer = globalThis.setTimeout(task, 0);
    return () => globalThis.clearTimeout(timer);
  }
  const win = typeof window !== 'undefined' ? (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  }) : undefined;
  if (win?.requestIdleCallback && win?.cancelIdleCallback) {
    const idleId = win.requestIdleCallback(task, { timeout: 120 });
    return () => win.cancelIdleCallback?.(idleId);
  }
  const timer = globalThis.setTimeout(task, 16);
  return () => globalThis.clearTimeout(timer);
}

export const DDeferred: UIComponent = ({ node, onAction }) => {
  const { onLoadDeferred, onError, messages } = useImperalUI();
  const props = (node.props || {}) as DeferredNodeProps;
  const deferredId = props.id || node.id || node.key || 'deferred';
  const priority = normalizePriority(props.priority);
  const loadAction = props.load;
  const skeleton = props.skeleton;
  const title = typeof props.title === 'string' ? props.title : undefined;
  const fallbackNode = isRenderableNode(props.fallback) ? props.fallback : undefined;

  const loadKey = useMemo(() => {
    try {
      return `${deferredId}:${node.revision ?? ''}:${JSON.stringify(loadAction ?? null)}`;
    } catch {
      return `${deferredId}:${node.revision ?? ''}`;
    }
  }, [deferredId, node.revision, loadAction]);

  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DeferredState>({ status: 'skeleton' });

  useEffect(() => {
    if (!onLoadDeferred || !loadAction) {
      setState({ status: 'skeleton' });
      return;
    }

    const controller = new AbortController();
    let active = true;
    setState({ status: 'skeleton' });

    const cancelSchedule = scheduleDeferred(priority, () => {
      if (!active || controller.signal.aborted) return;
      Promise.resolve(
        onLoadDeferred(loadAction, {
          id: deferredId,
          priority,
          signal: controller.signal,
        }),
      )
        .then((resolved) => {
          if (!active || controller.signal.aborted) return;
          setState({
            status: 'resolved',
            node: isRenderableNode(resolved) ? resolved : null,
          });
        })
        .catch((err: unknown) => {
          if (!active || controller.signal.aborted) return;
          onError?.(err, { nodeType: 'Deferred', action: loadAction });
          const message = err instanceof Error && err.message
            ? err.message
            : messages.sectionFailed;
          setState({ status: 'error', message });
        });
    });

    return () => {
      active = false;
      cancelSchedule();
      controller.abort();
    };
  }, [loadKey, attempt, onLoadDeferred, loadAction, deferredId, priority, onError, messages.sectionFailed]);

  if (state.status === 'resolved') {
    if (!state.node) return null;
    return (
      <div
        data-deferred-id={deferredId}
        data-deferred-priority={priority}
        data-deferred-state="resolved"
      >
        <DeclarativeRenderer node={state.node} onAction={onAction} root={false} />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div
        role="alert"
        data-deferred-id={deferredId}
        data-deferred-priority={priority}
        data-deferred-state="error"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border imp-d-bd imp-d-bg-s px-4 py-3 text-sm"
      >
        <div className="flex min-w-0 items-center gap-2 text-danger">
          <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{state.message}</span>
        </div>
        <button
          type="button"
          onClick={() => setAttempt((prev) => prev + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border imp-d-bd imp-d-bg-c px-3 py-1.5 text-xs font-medium imp-d-tx imp-d-hv-bg imp-touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/70"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          {messages.retry}
        </button>
      </div>
    );
  }

  return (
    <div
      data-deferred-id={deferredId}
      data-deferred-priority={priority}
      data-deferred-state="skeleton"
    >
      {fallbackNode ? (
        <DeclarativeRenderer node={fallbackNode} onAction={onAction} root={false} />
      ) : (
        <ViewSkeleton hint={skeleton} title={title} />
      )}
    </div>
  );
};
