'use client';

import React, { useEffect, useRef, useState } from 'react';
import { isEffectsDisabledInDom } from '../effects';

/* ─── StreamFrameV1 (Canonical 4-Lane Real-Time Envelope) ────────────────── */

export type StreamLane = 0 | 1 | 2 | 3;

export type StreamScope =
  | 'conversation'
  | 'agent'
  | 'billing'
  | 'tray'
  | 'room'
  | 'consent'
  | 'file'
  | 'sync';

export interface StreamFrameV1<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  v: 1;
  event_id: string;
  lane: StreamLane;
  scope: StreamScope;
  type: string;
  seq: number;
  client_msg_id?: string;
  entity_id?: string;
  ts: string;
  payload: TPayload;
}

export function isStreamFrameV1(raw: unknown): raw is StreamFrameV1 {
  if (!raw || typeof raw !== 'object') return false;
  const f = raw as Record<string, unknown>;
  return (
    f.v === 1 &&
    typeof f.event_id === 'string' &&
    (f.lane === 0 || f.lane === 1 || f.lane === 2 || f.lane === 3) &&
    typeof f.scope === 'string' &&
    typeof f.type === 'string' &&
    typeof f.seq === 'number' &&
    typeof f.ts === 'string' &&
    Boolean(f.payload) &&
    typeof f.payload === 'object'
  );
}

/* ─── Data::Changes Bitflag Subscription Bus (tdesktop-grade) ────────────── */

export const DataChangeFlags = {
  NONE: 0,
  MESSAGES: 1 << 0,
  CONVERSATIONS: 1 << 1,
  UNREAD: 1 << 2,
  BILLING: 1 << 3,
  PRESENCE: 1 << 4,
  FILES: 1 << 5,
  OUTLINE: 1 << 6,
  TRAY: 1 << 7,
  CONSENT: 1 << 8,
  ROOM: 1 << 9,
  ALL: 0xffff,
} as const;

export type DataChangeMask = number;

export interface DataChangeBatch {
  mask: DataChangeMask;
  entityIds: ReadonlySet<string>;
  seq: number;
}

export type DataChangeListener = (batch: DataChangeBatch) => void;

const SCOPE_TO_FLAG: Record<StreamScope, number> = {
  conversation: DataChangeFlags.CONVERSATIONS | DataChangeFlags.MESSAGES | DataChangeFlags.UNREAD,
  agent: DataChangeFlags.MESSAGES | DataChangeFlags.PRESENCE,
  billing: DataChangeFlags.BILLING,
  tray: DataChangeFlags.TRAY,
  room: DataChangeFlags.ROOM | DataChangeFlags.CONVERSATIONS,
  consent: DataChangeFlags.CONSENT,
  file: DataChangeFlags.FILES,
  sync: DataChangeFlags.CONVERSATIONS | DataChangeFlags.UNREAD,
};

export function streamScopeToChangeFlag(scope: StreamScope): number {
  return SCOPE_TO_FLAG[scope] ?? DataChangeFlags.ALL;
}

/**
 * Coalescing bitflag change bus modeled after tdesktop's `Data::Changes`.
 * Collapses bursts of SSE/WebSocket events within one microtask/frame into a
 * single bitmask dispatch so only subscribers matching `(emitted & mask) !== 0`
 * re-render.
 */
export class DataChangesBus {
  private listeners = new Map<DataChangeListener, DataChangeMask>();
  private pendingMask = 0;
  private pendingEntities = new Set<string>();
  private flushScheduled = false;
  private seq = 0;

  subscribe(mask: DataChangeMask, listener: DataChangeListener): () => void {
    this.listeners.set(listener, mask);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(mask: DataChangeMask, entityId?: string): void {
    if (!mask) return;
    this.pendingMask |= mask;
    if (entityId) this.pendingEntities.add(entityId);
    if (!this.flushScheduled) {
      this.flushScheduled = true;
      queueMicrotask(() => this.flush());
    }
  }

  emitStreamFrame(frame: StreamFrameV1): void {
    const flag = streamScopeToChangeFlag(frame.scope);
    this.emit(flag, frame.entity_id ?? frame.client_msg_id);
  }

  flush(): void {
    this.flushScheduled = false;
    const mask = this.pendingMask;
    if (!mask) return;
    const entityIds = new Set(this.pendingEntities);
    this.pendingMask = 0;
    this.pendingEntities.clear();
    this.seq += 1;
    const batch: DataChangeBatch = { mask, entityIds, seq: this.seq };
    for (const [listener, listenerMask] of this.listeners.entries()) {
      if ((mask & listenerMask) !== 0) {
        listener(batch);
      }
    }
  }

  get subscriberCount(): number {
    return this.listeners.size;
  }
}

export function useDataChanges(
  bus: DataChangesBus | null | undefined,
  mask: DataChangeMask,
  onChange: DataChangeListener,
): void {
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    if (!bus || !mask) return;
    return bus.subscribe(mask, (batch) => cbRef.current(batch));
  }, [bus, mask]);
}

/* ─── Vsync Scheduler with skipBusyTime (tdesktop-grade) ─────────────────── */

export interface VsyncSchedulerOptions {
  /** Frame delta (ms) above which a frame is treated as busy and non-critical work is skipped to the next vsync. Default: 22ms. */
  busyThresholdMs?: number;
}

export interface VsyncScheduler {
  /** Schedule a non-critical callback on the next idle vsync frame. Returns cancel function. */
  schedule: (cb: (now: number) => void) => () => void;
  /** Cancel all pending callbacks. */
  dispose: () => void;
}

export function createVsyncScheduler(options: VsyncSchedulerOptions = {}): VsyncScheduler {
  const busyThresholdMs = options.busyThresholdMs ?? 22;
  const queue = new Set<(now: number) => void>();
  let rafId: number | null = null;
  let lastFrameTs = 0;

  const tick = (now: number) => {
    rafId = null;
    const delta = lastFrameTs > 0 ? now - lastFrameTs : 16;
    lastFrameTs = now;

    // skipBusyTime: if the previous frame was saturated, defer background work to the next vsync
    if (delta > busyThresholdMs && queue.size > 0 && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const batch = [...queue];
    queue.clear();
    for (const cb of batch) {
      cb(now);
    }
  };

  return {
    schedule(cb) {
      queue.add(cb);
      if (rafId === null) {
        if (typeof requestAnimationFrame === 'function') {
          rafId = requestAnimationFrame(tick);
        } else {
          const id = setTimeout(() => tick(Date.now()), 16);
          rafId = id as unknown as number;
        }
      }
      return () => {
        queue.delete(cb);
      };
    },
    dispose() {
      queue.clear();
      if (rafId !== null) {
        if (typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        } else {
          clearTimeout(rafId);
        }
        rafId = null;
      }
    },
  };
}

/* ─── Data Plane Pause Coordinator (Pause prefetches during active scroll) ── */

export interface DataPlanePauseHandle {
  /** Signal active user gesture (scroll / drag / resize). Immediately marks paused=true and releases after settleMs. */
  notifyActivity: () => void;
  /** Force immediate pause or resume. */
  setPaused: (paused: boolean) => void;
  /** Current paused state. */
  isPaused: () => boolean;
  /** Cleanup pending timer. */
  dispose: () => void;
}

export function createDataPlanePauseController(
  onPauseChange?: (paused: boolean) => void,
  settleMs = 180,
): DataPlanePauseHandle {
  let paused = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const setPaused = (next: boolean) => {
    if (paused === next) return;
    paused = next;
    onPauseChange?.(next);
  };

  return {
    notifyActivity() {
      setPaused(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        setPaused(false);
      }, settleMs);
    },
    setPaused(next) {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      setPaused(next);
    },
    isPaused: () => paused,
    dispose() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (paused) {
        paused = false;
        onPauseChange?.(false);
      }
    },
  };
}

/* ─── ElasticScroll Hook (Physics Overscroll, auto-off when effects=off) ─── */

export interface UseElasticScrollOptions {
  /** Max visual rubber-band displacement in px (default: 42). */
  maxPullPx?: number;
  /** Disable elastic overscroll explicitly. */
  disabled?: boolean;
}

/**
 * Lightweight elastic overscroll physics for chat containers.
 * Automatically disables itself when `data-effects="off"` or reduced motion is active
 * (zero GPU transforms on low-power hardware).
 */
export function useElasticScroll(
  containerRef: React.RefObject<HTMLElement | null>,
  options: UseElasticScrollOptions = {},
): { pullOffset: number } {
  const { maxPullPx = 42, disabled = false } = options;
  const [pullOffset, setPullOffset] = useState(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || disabled) return;

    const handleWheel = (e: WheelEvent) => {
      if (isEffectsDisabledInDom()) {
        setPullOffset(0);
        return;
      }
      const atTop = el.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0;
      if (!atTop && !atBottom) {
        setPullOffset((prev) => (prev !== 0 ? 0 : prev));
        return;
      }
      const damped = Math.max(-maxPullPx, Math.min(maxPullPx, -e.deltaY * 0.16));
      setPullOffset(damped);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setPullOffset(0);
      }, 140);
    };

    el.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, [containerRef, disabled, maxPullPx]);

  return { pullOffset };
}

/* ─── Adaptive 3-Column Breakpoints (<=640 / 641-1100 / >1100) ───────────── */

export type WorkspaceBreakpoint = 'mobile' | 'tablet' | 'desktop';

export const WORKSPACE_BREAKPOINTS = {
  mobileMax: 640,
  tabletMax: 1100,
} as const;

export function resolveWorkspaceBreakpoint(width: number): WorkspaceBreakpoint {
  if (!Number.isFinite(width) || width <= WORKSPACE_BREAKPOINTS.mobileMax) return 'mobile';
  if (width <= WORKSPACE_BREAKPOINTS.tabletMax) return 'tablet';
  return 'desktop';
}

export function useWorkspaceBreakpoint(initialWidth?: number): WorkspaceBreakpoint {
  const [bp, setBp] = useState<WorkspaceBreakpoint>(() => {
    if (typeof initialWidth === 'number') return resolveWorkspaceBreakpoint(initialWidth);
    if (typeof window !== 'undefined') return resolveWorkspaceBreakpoint(window.innerWidth);
    return 'desktop';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => {
      const next = resolveWorkspaceBreakpoint(window.innerWidth);
      setBp((prev) => (prev === next ? prev : next));
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  return bp;
}

/* ─── MediaAspectBox (Zero Layout Shift / CLS = 0 Media Reservation) ─────── */

export interface MediaAspectBoxProps {
  /** Intrinsic media width in px (used to compute exact CSS aspect-ratio). */
  width?: number;
  /** Intrinsic media height in px (used to compute exact CSS aspect-ratio). */
  height?: number;
  /** Fallback aspect ratio string when width/height are unknown (default: '16 / 9'). */
  fallbackRatio?: string;
  /** Optional max width (CSS length, e.g. '420px' or '100%'). */
  maxWidth?: string;
  className?: string;
  children: React.ReactNode;
  'data-testid'?: string;
}

/**
 * Reserves exact aspect-ratio geometry for inline images, video and thumbnails
 * before the asset loads so VirtualizedChatFeed height measurements never jump (CLS = 0).
 */
export const MediaAspectBox: React.FC<MediaAspectBoxProps> = ({
  width,
  height,
  fallbackRatio = '16 / 9',
  maxWidth = '100%',
  className,
  children,
  'data-testid': testId,
}) => {
  const ratio =
    typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0
      ? `${width} / ${height}`
      : fallbackRatio;

  return React.createElement(
    'div',
    {
      'data-testid': testId,
      'data-aspect-reserved': 'true',
      className: className ? `imp-media-aspect-box ${className}` : 'imp-media-aspect-box',
      style: {
        aspectRatio: ratio,
        maxWidth,
        width: '100%',
      },
    },
    children,
  );
};
