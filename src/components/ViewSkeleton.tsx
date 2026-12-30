'use client';

import React from 'react';
import { useImperalUI } from '../ImperalUIProvider';
import type { ViewSkeletonHint, ViewSkeletonVariant } from '../types';

const VALID_VARIANTS: ReadonlySet<ViewSkeletonVariant> = new Set([
  'auto',
  'list',
  'table',
  'form',
  'metrics',
  'kv',
  'markdown',
  'timeline',
  'card',
]);

const SAFE_CSS_HEIGHT_RE = /^(?:\d+(?:\.\d+)?(?:px|rem|em|vh|dvh|%)|auto)$/;

export interface ViewSkeletonProps {
  /** Structured ViewSkeletonHint from imperal-sdk v6.21.0 or shorthand variant string. */
  hint?: ViewSkeletonHint | ViewSkeletonVariant | null;
  /** Explicit variant override (defaults to hint.variant ?? 'auto'). */
  variant?: ViewSkeletonVariant;
  /** Optional row count (clamped to 1..20). */
  rows?: number;
  /** Optional column count (clamped to 1..8). */
  columns?: number;
  /** Optional safe CSS height (px/rem/em/vh/dvh/%/auto). */
  height?: string;
  /** Optional plain-text heading displayed above the skeleton. */
  title?: string;
  /** Accessible status label (defaults to title or locale loading text). */
  label?: string;
  className?: string;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function resolveSafeHeight(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return SAFE_CSS_HEIGHT_RE.test(trimmed) ? trimmed : undefined;
}

function resolveVariant(
  hint: ViewSkeletonProps['hint'],
  explicit?: ViewSkeletonVariant,
): ViewSkeletonVariant {
  const candidate = explicit ?? (typeof hint === 'string' ? hint : hint?.variant);
  return candidate && VALID_VARIANTS.has(candidate) ? candidate : 'auto';
}

function Bar({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-md imp-d-bg-c animate-pulse motion-reduce:animate-none ${className}`.trim()}
    />
  );
}

export function ViewSkeleton({
  hint,
  variant: explicitVariant,
  rows: explicitRows,
  columns: explicitColumns,
  height: explicitHeight,
  title,
  label,
  className = '',
}: ViewSkeletonProps) {
  const { messages } = useImperalUI();
  const objHint = hint && typeof hint === 'object' ? hint : undefined;
  const variant = resolveVariant(hint, explicitVariant);
  const safeHeight = resolveSafeHeight(explicitHeight ?? objHint?.height);

  const defaultRows: Record<ViewSkeletonVariant, number> = {
    auto: 3,
    list: 4,
    table: 5,
    form: 4,
    metrics: 3,
    kv: 4,
    markdown: 5,
    timeline: 3,
    card: 3,
  };
  const defaultCols: Record<ViewSkeletonVariant, number> = {
    auto: 2,
    list: 1,
    table: 4,
    form: 1,
    metrics: 3,
    kv: 2,
    markdown: 1,
    timeline: 1,
    card: 1,
  };

  const rows = clampInt(explicitRows ?? objHint?.rows, 1, 20, defaultRows[variant]);
  const cols = clampInt(explicitColumns ?? objHint?.columns, 1, 8, defaultCols[variant]);
  const statusLabel = label || title || messages.loading;

  const renderBody = () => {
    switch (variant) {
      case 'metrics': {
        const count = Math.max(1, Math.min(8, explicitRows ?? objHint?.rows ?? cols));
        return (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="rounded-xl border imp-d-bd imp-d-bg-s p-4 space-y-2.5">
                <Bar className="h-3 w-20" />
                <Bar className="h-7 w-28" />
                <Bar className="h-2.5 w-16" />
              </div>
            ))}
          </div>
        );
      }

      case 'table':
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s overflow-hidden">
            <div
              className="grid gap-3 border-b imp-d-bd px-4 py-3"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }).map((_, c) => (
                <Bar key={c} className="h-3 w-3/4" />
              ))}
            </div>
            <div className="divide-y imp-d-div">
              {Array.from({ length: rows }).map((_, r) => (
                <div
                  key={r}
                  className="grid gap-3 px-4 py-3"
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: cols }).map((_, c) => (
                    <Bar key={c} className={`h-3.5 ${c === 0 ? 'w-5/6' : c === cols - 1 ? 'w-1/2' : 'w-2/3'}`} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        );

      case 'list':
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s divide-y imp-d-div">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <Bar className="size-8 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Bar className="h-3.5 w-2/5" />
                  <Bar className="h-2.5 w-3/5" />
                </div>
                <Bar className="h-5 w-14 shrink-0 rounded-full" />
              </div>
            ))}
          </div>
        );

      case 'form':
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s p-4 space-y-4">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Bar className="h-3 w-28" />
                <Bar className="h-9 w-full rounded-lg" />
              </div>
            ))}
            <div className="flex justify-end pt-1">
              <Bar className="h-9 w-28 rounded-lg" />
            </div>
          </div>
        );

      case 'kv':
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s divide-y imp-d-div">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 px-4 py-2.5">
                <Bar className="h-3 w-28 shrink-0" />
                <Bar className="h-3.5 w-2/5" />
              </div>
            ))}
          </div>
        );

      case 'markdown': {
        const widths = ['w-3/5', 'w-full', 'w-11/12', 'w-4/5', 'w-2/3'];
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s p-4 space-y-2.5">
            <Bar className="h-5 w-2/5 mb-3" />
            {Array.from({ length: rows }).map((_, i) => (
              <Bar key={i} className={`h-3.5 ${widths[i % widths.length]}`} />
            ))}
          </div>
        );
      }

      case 'timeline':
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s p-4 space-y-4">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <Bar className="mt-0.5 size-3 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Bar className="h-3.5 w-1/3" />
                  <Bar className="h-2.5 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        );

      case 'card':
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Bar className="h-4 w-1/3" />
              <Bar className="h-5 w-16 rounded-full" />
            </div>
            <div className="space-y-2">
              {Array.from({ length: rows }).map((_, i) => (
                <Bar key={i} className={`h-3 ${i === rows - 1 ? 'w-2/3' : 'w-full'}`} />
              ))}
            </div>
          </div>
        );

      case 'auto':
      default:
        return (
          <div className="rounded-xl border imp-d-bd imp-d-bg-s p-4 space-y-3">
            <Bar className="h-4 w-1/3" />
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              {Array.from({ length: Math.max(1, cols) }).map((_, i) => (
                <div key={i} className="rounded-lg border imp-d-bd p-3 space-y-2">
                  <Bar className="h-3 w-1/2" />
                  <Bar className="h-5 w-2/3" />
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-1">
              {Array.from({ length: rows }).map((_, i) => (
                <Bar key={i} className={`h-3 ${i % 2 === 0 ? 'w-full' : 'w-4/5'}`} />
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={statusLabel}
      data-testid="view-skeleton"
      data-skeleton-variant={variant}
      className={`space-y-2 ${className}`.trim()}
      style={safeHeight ? { minHeight: safeHeight } : undefined}
    >
      {title ? (
        <div className="text-xs font-medium imp-d-tx-m truncate">{title}</div>
      ) : null}
      {renderBody()}
      <span className="sr-only">{statusLabel}</span>
    </div>
  );
}
