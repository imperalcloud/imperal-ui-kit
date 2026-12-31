'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, Loader2 } from 'lucide-react';
import { isEffectsDisabledInDom } from '../effects';
import { createDataPlanePauseController, useElasticScroll } from './performance';

export interface VirtualizedChatItemMeta {
  isPinned: boolean;
  isHighlighted: boolean;
  isUnreadBoundary: boolean;
}

export interface VirtualizedChatVisibleRange {
  startIndex: number;
  endIndex: number;
}

export interface VirtualizedChatFeedProps<T> {
  /** Ordered list of messages / feed items (oldest -> newest). */
  items: readonly T[];
  /** Stable item key (`client_msg_id || id`). */
  getItemKey: (item: T, index: number) => string | number;
  /** Item renderer receiving item, index, and pinned/highlighted/unread metadata. */
  renderItem: (item: T, index: number, meta: VirtualizedChatItemMeta) => React.ReactNode;
  /** Optional height estimator per item (e.g. code blocks, inline images, short turns). Default: 92px. */
  estimateItemSize?: (item: T, index: number) => number;
  /** Alias for `estimateItemSize` (Desktop/Mobile convenience). */
  estimateSize?: (item: T, index: number) => number;
  /** Called when the user scrolls near the top to prepend older history. */
  loadOlder?: () => void | Promise<void>;
  /** Alias for `loadOlder`. */
  onLoadOlder?: () => void | Promise<void>;
  /** Whether older messages exist above the current window. */
  hasOlder?: boolean;
  /** True while older history is loading. */
  loadingOlder?: boolean;
  /** Alias for `loadingOlder`. */
  isLoadingOlder?: boolean;
  /** Auto-stick to bottom when new items arrive while already near the bottom (default: true). */
  stickToBottom?: boolean;
  /** Alias for `stickToBottom`. */
  followBottom?: boolean;
  /** Target item key to jump to (Outline / Pinned / FTS5 search hit). */
  scrollToKey?: string | null;
  /** Incrementing trigger to re-run scrollToKey even if the key did not change. */
  scrollToTrigger?: number;
  /** Alias for `scrollToTrigger`. */
  scrollToNonce?: number;
  /** Set of pinned item keys. */
  pinnedIds?: ReadonlySet<string>;
  /** First unread item key; renders an accessible unread divider immediately before this item. */
  unreadSeparatorId?: string | null;
  /** Label for the unread separator line (default: 'New messages'). */
  unreadSeparatorLabel?: string;
  /** Currently highlighted item key (e.g. search hit / outline jump target). */
  highlightedId?: string | null;
  /** Fires whenever the user enters or leaves the bottom stick zone. */
  onAtBottomChange?: (atBottom: boolean) => void;
  /** Alias for `onAtBottomChange`. */
  onFollowBottomChange?: (following: boolean) => void;
  /** Fires with the currently visible item index range (for File Bus priority prefetching). */
  onVisibleRangeChange?: (range: VirtualizedChatVisibleRange) => void;
  /** Fires true during active scrolling and false once scrolling settles (tdesktop Data Plane pause). */
  onPauseDataPlane?: (paused: boolean) => void;
  /** Virtualizer overscan count (default: 6). */
  overscan?: number;
  /** Threshold in px from top to trigger `loadOlder` (default: 160). */
  loadOlderThresholdPx?: number;
  /** Threshold in px from bottom considered "at bottom" (default: 64). */
  atBottomThresholdPx?: number;
  /** Optional content pinned at the top of the scroll flow (e.g. conversation header). */
  header?: React.ReactNode;
  /** Alias for `header`. */
  headerSlot?: React.ReactNode;
  /** Optional content rendered below virtualized rows (e.g. live thinking card / streaming bubble). */
  footer?: React.ReactNode;
  /** Alias for `footer`. */
  footerSlot?: React.ReactNode;
  /** Rendered when `items.length === 0` and no footer is active. */
  emptyState?: React.ReactNode;
  /** Show floating "Jump to latest" pill when scrolled away from bottom (default: true). */
  showJumpToLatest?: boolean;
  /** Label for the "Jump to latest" pill. */
  jumpToLatestLabel?: string;
  /** Enable elastic overscroll physics (auto-disabled under data-effects="off"). Default: true. */
  elasticScroll?: boolean;
  /** Explicitly disable visual animations/effects (mirrors `data-effects="off"`). */
  disableEffects?: boolean;
  /** Optional external ref to the scroll container element. */
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
  'data-testid'?: string;
}

/**
 * tdesktop-grade virtualized chat feed powered by `@tanstack/react-virtual`:
 * - Dynamic height measurement cache (ResizeObserver via `measureElement`)
 * - Strict scroll-anchoring on prepend (`loadOlder`) using scrollHeight delta
 * - `onVisibleRangeChange` for prioritized File Bus media loading
 * - `onPauseDataPlane` debounce coordinator to pause background fetches during active scroll
 * - `scrollToKey` + `scrollToTrigger`/`scrollToNonce` jump-to-message with highlight & unread separator
 * - Zero-layout-shift compatibility with `MediaAspectBox` and `data-effects="off"`
 */
export function VirtualizedChatFeed<T>({
  items,
  getItemKey,
  renderItem,
  estimateItemSize,
  estimateSize: estimateSizeAlias,
  loadOlder,
  onLoadOlder,
  hasOlder = false,
  loadingOlder = false,
  isLoadingOlder = false,
  stickToBottom,
  followBottom,
  scrollToKey = null,
  scrollToTrigger,
  scrollToNonce,
  pinnedIds,
  unreadSeparatorId = null,
  unreadSeparatorLabel = 'New messages',
  highlightedId = null,
  onAtBottomChange,
  onFollowBottomChange,
  onVisibleRangeChange,
  onPauseDataPlane,
  overscan = 6,
  loadOlderThresholdPx = 160,
  atBottomThresholdPx = 64,
  header,
  headerSlot,
  footer,
  footerSlot,
  emptyState,
  showJumpToLatest = true,
  jumpToLatestLabel = 'Jump to latest',
  elasticScroll = true,
  disableEffects,
  scrollContainerRef,
  className,
  'data-testid': testId = 'virtualized-chat-feed',
}: VirtualizedChatFeedProps<T>): React.ReactElement {
  const effectiveEstimate = estimateItemSize ?? estimateSizeAlias;
  const effectiveLoadOlder = loadOlder ?? onLoadOlder;
  const effectiveLoadingOlder = Boolean(loadingOlder || isLoadingOlder);
  const effectiveStickToBottom = stickToBottom ?? followBottom ?? true;
  const effectiveScrollTrigger = scrollToTrigger ?? scrollToNonce ?? 0;
  const effectiveHeader = header ?? headerSlot;
  const effectiveFooter = footer ?? footerSlot;

  const internalScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = scrollContainerRef ?? internalScrollRef;

  const [atBottom, setAtBottom] = useState(true);
  const atBottomRef = useRef(true);
  const loadOlderInFlightRef = useRef(false);

  // Dynamic height cache across key identity so prepend shifts keep exact heights.
  const sizeCacheRef = useRef<Map<string, number>>(new Map());

  // Scroll-anchoring snapshot before prepend updates
  const prevFirstKeyRef = useRef<string | null>(null);
  const prevCountRef = useRef<number>(items.length);
  const prevScrollHeightRef = useRef<number>(0);
  const prevScrollTopRef = useRef<number>(0);

  // Visible range dedup
  const lastRangeRef = useRef<{ startIndex: number; endIndex: number } | null>(null);

  // Data plane pause coordinator
  const pauseCtrlRef = useRef<ReturnType<typeof createDataPlanePauseController> | null>(null);
  const onPauseRef = useRef(onPauseDataPlane);
  onPauseRef.current = onPauseDataPlane;

  useEffect(() => {
    const ctrl = createDataPlanePauseController((paused) => {
      onPauseRef.current?.(paused);
    }, 180);
    pauseCtrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      pauseCtrlRef.current = null;
    };
  }, []);

  const { pullOffset } = useElasticScroll(scrollRef, {
    disabled: !elasticScroll || Boolean(disableEffects || isEffectsDisabledInDom()),
  });

  const itemKeys = useMemo(
    () => items.map((item, idx) => String(getItemKey(item, idx))),
    [items, getItemKey],
  );

  const keyToIndex = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 0; i < itemKeys.length; i += 1) {
      map.set(itemKeys[i], i);
    }
    return map;
  }, [itemKeys]);

  const estimateSize = useCallback(
    (index: number) => {
      const key = itemKeys[index];
      if (key !== undefined) {
        const cached = sizeCacheRef.current.get(key);
        if (cached && cached > 0) return cached;
      }
      const item = items[index];
      if (item !== undefined && effectiveEstimate) {
        return Math.max(24, effectiveEstimate(item, index));
      }
      return 92;
    },
    [items, itemKeys, effectiveEstimate],
  );

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize,
    getItemKey: (index) => itemKeys[index] ?? String(index),
    overscan,
    measureElement: (el) => {
      const height = el.getBoundingClientRect().height;
      const key = el.getAttribute('data-item-key');
      if (key && height > 0) {
        sizeCacheRef.current.set(key, height);
      }
      return height;
    },
  });

  const virtualItems = virtualizer.getVirtualItems();

  // JSDOM / headless environments report 0 clientHeight so virtualizer may return 0 rows;
  // fall back to rendering a bounded slice so SSR, tests and zero-height mounts still work cleanly.
  const renderedRows = useMemo(() => {
    if (virtualItems.length > 0) {
      return virtualItems.map((vi) => ({
        index: vi.index,
        key: String(vi.key),
        start: vi.start,
        virtual: true,
      }));
    }
    if (items.length === 0) return [];
    const fallbackCount = Math.min(items.length, Math.max(1, overscan * 4));
    const startIdx = Math.max(0, items.length - fallbackCount);
    const rows: Array<{ index: number; key: string; start: number; virtual: boolean }> = [];
    for (let i = startIdx; i < items.length; i += 1) {
      rows.push({
        index: i,
        key: itemKeys[i] ?? String(i),
        start: 0,
        virtual: false,
      });
    }
    return rows;
  }, [virtualItems, items.length, overscan, itemKeys]);

  // Report visible range changes for prioritized File Bus media prefetching
  useEffect(() => {
    if (!onVisibleRangeChange || renderedRows.length === 0) return;
    const startIndex = renderedRows[0].index;
    const endIndex = renderedRows[renderedRows.length - 1].index;
    const prev = lastRangeRef.current;
    if (!prev || prev.startIndex !== startIndex || prev.endIndex !== endIndex) {
      lastRangeRef.current = { startIndex, endIndex };
      onVisibleRangeChange({ startIndex, endIndex });
    }
  }, [renderedRows, onVisibleRangeChange]);

  const updateAtBottom = useCallback(
    (next: boolean) => {
      if (atBottomRef.current !== next) {
        atBottomRef.current = next;
        setAtBottom(next);
        onAtBottomChange?.(next);
        onFollowBottomChange?.(next);
      }
    },
    [onAtBottomChange, onFollowBottomChange],
  );

  const scrollToBottom = useCallback(
    (behavior: 'auto' | 'smooth' = 'auto') => {
      const el = scrollRef.current;
      if (!el) return;
      const effectiveBehavior = isEffectsDisabledInDom() ? 'auto' : behavior;
      if (items.length > 0) {
        try {
          virtualizer.scrollToIndex(items.length - 1, { align: 'end' });
        } catch {
          // fallback to direct scrollTop below
        }
      }
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({ top: el.scrollHeight, behavior: effectiveBehavior });
      } else {
        el.scrollTop = el.scrollHeight;
      }
      updateAtBottom(true);
    },
    [items.length, scrollRef, updateAtBottom, virtualizer],
  );

  // Strict scroll-anchoring on prepend (`loadOlder`) + stick-to-bottom on append
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const firstKey = itemKeys[0] ?? null;
    const prevFirstKey = prevFirstKeyRef.current;
    const prevCount = prevCountRef.current;

    if (el) {
      const isPrepend =
        prevFirstKey !== null &&
        firstKey !== null &&
        firstKey !== prevFirstKey &&
        items.length > prevCount &&
        keyToIndex.has(prevFirstKey);

      if (isPrepend) {
        const delta = el.scrollHeight - prevScrollHeightRef.current;
        if (delta > 0) {
          el.scrollTop = prevScrollTopRef.current + delta;
        }
      } else if (effectiveStickToBottom && items.length > prevCount && atBottomRef.current) {
        el.scrollTop = el.scrollHeight;
      }
      prevScrollHeightRef.current = el.scrollHeight;
      prevScrollTopRef.current = el.scrollTop;
    }

    prevFirstKeyRef.current = firstKey;
    prevCountRef.current = items.length;
  }, [items.length, itemKeys, keyToIndex, scrollRef, effectiveStickToBottom]);

  // Jump to specific item key (Outline / Pinned / FTS5 search hit)
  useEffect(() => {
    if (!scrollToKey) return;
    const idx = keyToIndex.get(scrollToKey);
    if (idx === undefined) return;
    try {
      virtualizer.scrollToIndex(idx, { align: 'center' });
    } catch {
      const el = scrollRef.current;
      const node = el?.querySelector<HTMLElement>(`[data-item-key="${CSS.escape(scrollToKey)}"]`);
      node?.scrollIntoView?.({ block: 'center' });
    }
  }, [scrollToKey, effectiveScrollTrigger, keyToIndex, scrollRef, virtualizer]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    prevScrollHeightRef.current = el.scrollHeight;
    prevScrollTopRef.current = el.scrollTop;

    pauseCtrlRef.current?.notifyActivity();

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    updateAtBottom(distanceFromBottom <= atBottomThresholdPx);

    if (
      hasOlder &&
      !effectiveLoadingOlder &&
      !loadOlderInFlightRef.current &&
      effectiveLoadOlder &&
      el.scrollTop <= loadOlderThresholdPx
    ) {
      loadOlderInFlightRef.current = true;
      Promise.resolve(effectiveLoadOlder()).finally(() => {
        loadOlderInFlightRef.current = false;
      });
    }
  }, [
    atBottomThresholdPx,
    hasOlder,
    effectiveLoadOlder,
    loadOlderThresholdPx,
    effectiveLoadingOlder,
    scrollRef,
    updateAtBottom,
  ]);

  const totalSize = virtualizer.getTotalSize();
  const isEmpty = items.length === 0 && !effectiveFooter;

  return (
    <div
      data-testid={testId}
      data-at-bottom={atBottom ? 'true' : 'false'}
      className={className ? `imp-vfeed-shell ${className}` : 'imp-vfeed-shell'}
    >
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        onScroll={handleScroll}
        data-testid={`${testId}-scroller`}
        className="imp-vfeed-scroll"
      >
        <div
          className="imp-vfeed-inner"
          style={
            pullOffset !== 0
              ? { transform: `translate3d(0, ${pullOffset.toFixed(1)}px, 0)` }
              : undefined
          }
        >
          {effectiveHeader ? <div className="imp-vfeed-header">{effectiveHeader}</div> : null}

          {effectiveLoadingOlder ? (
            <div
              role="status"
              data-testid={`${testId}-loading-older`}
              className="imp-vfeed-older-status"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Loading earlier messages…</span>
            </div>
          ) : null}

          {isEmpty ? (
            <div className="imp-vfeed-empty">{emptyState ?? null}</div>
          ) : (
            <div
              data-testid={`${testId}-list`}
              className="imp-vfeed-list"
              style={
                virtualItems.length > 0
                  ? { height: `${totalSize}px`, position: 'relative', width: '100%' }
                  : undefined
              }
            >
              {renderedRows.map((row) => {
                const item = items[row.index];
                if (item === undefined) return null;
                const isPinned = Boolean(pinnedIds?.has(row.key));
                const isHighlighted = highlightedId === row.key;
                const isUnreadBoundary = unreadSeparatorId === row.key;

                return (
                  <div
                    key={row.key}
                    data-index={row.index}
                    data-item-key={row.key}
                    data-pinned={isPinned ? 'true' : undefined}
                    data-highlighted={isHighlighted ? 'true' : undefined}
                    ref={row.virtual ? virtualizer.measureElement : undefined}
                    className={`imp-vfeed-row${isHighlighted ? ' is-highlighted' : ''}`}
                    style={
                      row.virtual
                        ? {
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            transform: `translate3d(0, ${row.start}px, 0)`,
                          }
                        : undefined
                    }
                  >
                    {isUnreadBoundary ? (
                      <div
                        role="separator"
                        aria-label={unreadSeparatorLabel}
                        data-testid={`${testId}-unread-separator`}
                        className="imp-vfeed-unread"
                      >
                        <span>{unreadSeparatorLabel}</span>
                      </div>
                    ) : null}
                    {renderItem(item, row.index, {
                      isPinned,
                      isHighlighted,
                      isUnreadBoundary,
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {effectiveFooter ? (
            <div data-testid={`${testId}-footer`} className="imp-vfeed-footer">
              {effectiveFooter}
            </div>
          ) : null}
        </div>
      </div>

      {showJumpToLatest && !atBottom && items.length > 0 ? (
        <button
          type="button"
          onClick={() => scrollToBottom('smooth')}
          data-testid={`${testId}-jump-latest`}
          aria-label={jumpToLatestLabel}
          className="imp-vfeed-jump-btn focus-ring"
        >
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{jumpToLatestLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
