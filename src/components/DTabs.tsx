'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { UIAction, UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';

export interface TabDef {
  content?: UINode;
  id: string;
  label: string;
  badge?: number;
  dot_tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  children?: UINode[];
}

const DOT_TONES: Record<NonNullable<TabDef['dot_tone']>, string> = {
  neutral: 'var(--imp-status-idle-dot)',
  info: 'var(--imp-color-info)',
  success: 'var(--imp-color-success)',
  warning: 'var(--imp-color-warning)',
  danger: 'var(--imp-color-danger)',
};

export const DTabs: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const {
    tabs = [],
    default_tab,
    active_tab,
    overflow = 'collapse',
    trailing_action,
    on_change,
  } = node.props as {
    tabs?: TabDef[];
    default_tab?: string | number;
    active_tab?: string;
    overflow?: 'collapse' | 'scroll';
    trailing_action?: UINode;
    on_change?: UIAction;
  };
  const baseId = useId();
  const normalizedTabs = useMemo(
    () => tabs.map((tab, index) => ({ ...tab, id: tab.id || `tab-${index}` })),
    [tabs],
  );
  const [internalActive, setInternalActive] = useState<string>(
    active_tab
      ?? (typeof default_tab === 'number'
        ? (normalizedTabs[default_tab]?.id ?? normalizedTabs[0]?.id ?? '')
        : (default_tab ?? normalizedTabs[0]?.id ?? '')),
  );
  const isControlled = active_tab !== undefined;
  const active = isControlled ? active_tab : internalActive;
  const activeTab = normalizedTabs.find(tab => tab.id === active);

  const [visibleCount, setVisibleCount] = useState<number>(normalizedTabs.length);
  const [moreOpen, setMoreOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const measureRefs = useRef<Record<string, number>>({});

  useEffect(() => {
    if (isControlled || activeTab || !normalizedTabs.length) return;
    const fallback = typeof default_tab === 'number'
      ? normalizedTabs[default_tab]?.id
      : normalizedTabs.find(tab => tab.id === default_tab)?.id;
    setInternalActive(fallback ?? normalizedTabs[0].id);
  }, [activeTab, default_tab, isControlled, normalizedTabs]);

  const recalcOverflow = useCallback(() => {
    if (overflow !== 'collapse') {
      setVisibleCount(normalizedTabs.length);
      return;
    }
    const bar = barRef.current;
    if (!bar) {
      setVisibleCount(normalizedTabs.length);
      return;
    }
    const barWidth = bar.clientWidth;
    if (barWidth <= 0) {
      setVisibleCount(normalizedTabs.length);
      return;
    }
    const trailingW = trailingRef.current?.offsetWidth ?? 0;
    const available = Math.max(0, barWidth - (trailingW > 0 ? trailingW + 8 : 0));
    const moreBtnReserve = moreRef.current?.offsetWidth ? moreRef.current.offsetWidth + 4 : 74;
    const widths = normalizedTabs.map((tab) => {
      const el = document.getElementById(`${baseId}-tab-${tab.id}`);
      if (el && el.offsetWidth > 0) {
        measureRefs.current[tab.id] = el.offsetWidth;
      }
      const badgeExtra = typeof tab.badge === 'number' && tab.badge > 0 ? 24 : 0;
      const dotExtra = tab.dot_tone ? 12 : 0;
      return measureRefs.current[tab.id] || Math.max(56, tab.label.length * 7.2 + 24 + badgeExtra + dotExtra);
    });
    const total = widths.reduce((sum, w) => sum + w, 0);
    if (total <= available) {
      setVisibleCount(normalizedTabs.length);
      return;
    }
    let used = 0;
    let count = 0;
    const limit = Math.max(0, available - moreBtnReserve);
    for (let i = 0; i < widths.length; i++) {
      if (used + widths[i] <= limit) {
        used += widths[i];
        count++;
      } else {
        break;
      }
    }
    setVisibleCount(Math.max(1, count));
  }, [baseId, normalizedTabs, overflow]);

  useEffect(() => {
    recalcOverflow();
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => recalcOverflow()) : null;
    if (overflow !== 'collapse' || typeof ResizeObserver === 'undefined' || !barRef.current) {
      return () => { if (raf !== null) cancelAnimationFrame(raf); };
    }
    const ro = new ResizeObserver(() => recalcOverflow());
    ro.observe(barRef.current);
    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [overflow, recalcOverflow]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDocClick = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const selectTab = (tabId: string) => {
    if (!isControlled) setInternalActive(tabId);
    setMoreOpen(false);
    if (on_change) {
      void (onAction ?? ui.onAction)?.({
        ...on_change,
        params: { ...(on_change.params ?? {}), tab_id: tabId },
      });
    }
  };

  const moveFocus = (current: number, delta: number) => {
    if (!normalizedTabs.length) return;
    const next = normalizedTabs[(current + delta + normalizedTabs.length) % normalizedTabs.length];
    selectTab(next.id);
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
  };

  const visibleTabs = overflow === 'collapse' ? normalizedTabs.slice(0, visibleCount) : normalizedTabs;
  const hiddenTabs = overflow === 'collapse' ? normalizedTabs.slice(visibleCount) : [];
  const activeInHidden = hiddenTabs.some((t) => t.id === active);

  const renderTabMeta = (tab: TabDef) => (
    <>
      {tab.dot_tone && (
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: DOT_TONES[tab.dot_tone] }}
        />
      )}
      <span>{tab.label}</span>
      {typeof tab.badge === 'number' && tab.badge > 0 && (
        <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-raised px-1.5 py-0.5 text-[11px] font-mono text-muted">
          {tab.badge}
        </span>
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-0 flex-1 min-h-0 min-w-0" data-overflow-mode={overflow}>
      <div
        ref={barRef}
        className="flex flex-nowrap items-center gap-1 border-b imp-d-bd flex-shrink-0 min-w-0"
      >
        <div
          role="tablist"
          className={`flex flex-nowrap items-center gap-0 min-w-0 ${overflow === 'scroll' ? 'overflow-x-auto overscroll-x-contain' : 'overflow-visible'}`}
        >
          {visibleTabs.map((tab, index) => {
            const isActive = tab.id === active;
            return (
              <button
                type="button"
                role="tab"
                id={`${baseId}-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`${baseId}-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                key={tab.id}
                onClick={() => selectTab(tab.id)}
                onKeyDown={event => {
                  if (event.key === 'ArrowRight') { event.preventDefault(); moveFocus(index, 1); }
                  if (event.key === 'ArrowLeft') { event.preventDefault(); moveFocus(index, -1); }
                  if (event.key === 'Home') { event.preventDefault(); moveFocus(0, -index); }
                  if (event.key === 'End') { event.preventDefault(); moveFocus(0, normalizedTabs.length - 1 - index); }
                }}
                className={[
                  'imp-touch-target inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-px focus-ring',
                  isActive
                    ? 'imp-d-bd-a imp-d-tx'
                    : 'border-transparent imp-d-tx-m imp-d-hv-tx imp-d-hv-bd',
                ].join(' ')}
              >
                {renderTabMeta(tab)}
              </button>
            );
          })}
        </div>

        {hiddenTabs.length > 0 && (
          <div ref={moreRef} className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
              data-testid="tabs-more-button"
              className={[
                'imp-touch-target inline-flex items-center gap-1 px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px focus-ring',
                activeInHidden
                  ? 'imp-d-bd-a imp-d-tx'
                  : 'border-transparent imp-d-tx-m imp-d-hv-tx',
              ].join(' ')}
            >
              <span>{ui.messages.more}</span>
              <span className="font-mono text-xs text-subtle">({hiddenTabs.length})</span>
              <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
            {moreOpen && (
              <div
                role="menu"
                className="surface-overlay imp-d-overlay absolute right-0 top-full z-[var(--imp-z-popover)] mt-1 min-w-48 w-max max-w-[min(16rem,calc(100vw-2rem))] p-1"
              >
                {hiddenTabs.map((tab) => {
                  const isActive = tab.id === active;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      onClick={() => selectTab(tab.id)}
                      className={[
                        'imp-touch-target flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-left text-sm whitespace-nowrap transition-colors focus-ring',
                        isActive
                          ? 'imp-d-bg-sel imp-d-tx font-medium'
                          : 'imp-d-tx-m imp-d-hv-bg imp-d-hv-tx',
                      ].join(' ')}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {tab.dot_tone && (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: DOT_TONES[tab.dot_tone] }}
                          />
                        )}
                        <span className="truncate">{tab.label}</span>
                      </span>
                      {typeof tab.badge === 'number' && tab.badge > 0 && (
                        <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-raised px-1.5 py-0.5 text-[11px] font-mono text-muted">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {trailing_action && (
          <div ref={trailingRef} className="ml-auto flex items-center shrink-0 pl-2" data-testid="tabs-trailing-action">
            {renderChildren([trailing_action], onAction)}
          </div>
        )}
      </div>

      {activeTab && (
        <div
          role="tabpanel"
          id={`${baseId}-panel-${activeTab.id}`}
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
          className="flex-1 min-h-0 overflow-hidden flex flex-col pt-2"
        >
          {renderChildren(activeTab.children || (activeTab.content ? [activeTab.content] : []), onAction)}
        </div>
      )}
    </div>
  );
};
