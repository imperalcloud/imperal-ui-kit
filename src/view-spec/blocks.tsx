'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DMarkdown } from '../components/DMarkdown';
import { useImperalUI } from '../ImperalUIProvider';
import { sanitizeSafeNavigationUrl } from './url-safety';
import type {
  OnViewFileOpenFn,
  OnViewNavigateFn,
  OnViewUploadFilesFn,
  ViewAction,
  ViewBlock,
  ViewColumn,
  ViewField,
  ViewTableResponsiveMode,
} from './types';

export interface ViewBlocksCallbacks {
  viewId: string;
  blockId?: string;
  busyActionId?: string | null;
  onTriggerAction: (
    action: ViewAction,
    context?: {
      blockId?: string;
      row?: Record<string, unknown>;
      selection?: Record<string, unknown>[];
      formValues?: Record<string, unknown>;
    },
  ) => void;
  onNavigate?: OnViewNavigateFn;
  onUnsafeUrl?: (rawUrl: string) => void;
  onUploadFiles?: OnViewUploadFilesFn;
  onFileOpen?: OnViewFileOpenFn;
  responsiveTables?: ViewTableResponsiveMode;
}

const COMPACT_TABLE_BREAKPOINT_PX = 640;

function readIsCompactViewport(breakpointPx = COMPACT_TABLE_BREAKPOINT_PX): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia(`(max-width: ${breakpointPx}px)`);
    if (mq && typeof mq.matches === 'boolean') {
      if (mq.matches) return true;
    }
  }
  return typeof window.innerWidth === 'number' && window.innerWidth > 0 && window.innerWidth <= breakpointPx;
}

function useIsCompactTable(mode: ViewTableResponsiveMode = 'auto'): boolean {
  const [compact, setCompact] = useState<boolean>(() => {
    if (mode === 'cards') return true;
    if (mode === 'table') return false;
    return readIsCompactViewport();
  });

  useEffect(() => {
    if (mode === 'cards') {
      setCompact(true);
      return;
    }
    if (mode === 'table') {
      setCompact(false);
      return;
    }
    if (typeof window === 'undefined') return;
    const sync = () => setCompact(readIsCompactViewport());
    sync();
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(`(max-width: ${COMPACT_TABLE_BREAKPOINT_PX}px)`)
        : null;
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
    }
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', sync);
      }
      window.removeEventListener('resize', sync);
    };
  }, [mode]);

  return compact;
}

const ACTION_VARIANT_CLASS: Record<string, string> = {
  primary: 'button-base button-primary',
  secondary: 'button-base button-secondary',
  ghost: 'button-base button-ghost',
  danger: 'button-base button-danger',
};

export function actionButtonClass(action: ViewAction): string {
  if (action.destructive) return ACTION_VARIANT_CLASS.danger;
  return ACTION_VARIANT_CLASS[action.variant ?? 'secondary'] ?? ACTION_VARIANT_CLASS.secondary;
}

export function extractRows(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) {
    return data.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const list = obj.rows ?? obj.items ?? obj.data ?? obj.entries ?? obj.events;
    if (Array.isArray(list)) {
      return list.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
    }
  }
  return [];
}

function formatDateValue(raw: unknown): string {
  if (raw == null || raw === '') return '-';
  if (typeof raw === 'number' || typeof raw === 'string') {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }
  return String(raw);
}

function formatCurrencyValue(raw: unknown): string {
  if (raw == null || raw === '') return '-';
  if (typeof raw === 'object') {
    const obj = raw as { amount?: number; value?: number; currency?: string };
    const amount = obj.amount ?? obj.value;
    const currency = obj.currency ?? 'USD';
    if (typeof amount === 'number' && Number.isFinite(amount)) {
      try {
        return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
      } catch {
        return `${amount.toFixed(2)} ${currency}`;
      }
    }
  }
  const n = Number(raw);
  if (Number.isFinite(n)) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n);
    } catch {
      return `$${n.toFixed(2)}`;
    }
  }
  return String(raw);
}

export function renderColumnCell(
  col: ViewColumn,
  row: Record<string, unknown>,
  cb: ViewBlocksCallbacks,
): React.ReactNode {
  const raw = row[col.key];
  const kind = col.kind ?? 'text';
  if (raw == null || raw === '') {
    return <span className="imp-d-tx-s">-</span>;
  }

  switch (kind) {
    case 'number': {
      const n = Number(raw);
      return <span className="font-mono tabular-nums">{Number.isFinite(n) ? n.toLocaleString() : String(raw)}</span>;
    }
    case 'badge':
      return (
        <span className="inline-flex items-center rounded-full border imp-d-bd bg-card px-2 py-0.5 text-xs font-medium text-body">
          {String(raw)}
        </span>
      );
    case 'date':
      return <span className="font-mono text-xs imp-d-tx-m tabular-nums">{formatDateValue(raw)}</span>;
    case 'code':
      return (
        <code className="rounded border imp-d-bd bg-card px-1.5 py-0.5 font-mono text-xs text-body">
          {String(raw)}
        </code>
      );
    case 'boolean': {
      const truthy = raw === true || raw === 'true' || raw === 1;
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
            truthy ? 'bg-success/15 text-success' : 'bg-card imp-d-tx-m'
          }`}
        >
          {truthy ? 'Yes' : 'No'}
        </span>
      );
    }
    case 'currency':
      return <span className="font-mono tabular-nums font-medium">{formatCurrencyValue(raw)}</span>;
    case 'link': {
      const hrefRaw = typeof raw === 'object' ? (raw as { href?: unknown; url?: unknown }).href ?? (raw as { url?: unknown }).url : raw;
      const label =
        typeof raw === 'object'
          ? String((raw as { label?: unknown; text?: unknown }).label ?? (raw as { text?: unknown }).text ?? hrefRaw ?? '')
          : String(raw);
      const safe = sanitizeSafeNavigationUrl(hrefRaw);
      if (!safe) {
        return <span className="imp-d-tx-m">{label}</span>;
      }
      return (
        <a
          href={safe}
          rel={safe.startsWith('http') ? 'noopener noreferrer' : undefined}
          target={safe.startsWith('http') ? '_blank' : undefined}
          onClick={(e) => {
            if (cb.onNavigate) {
              e.preventDefault();
              cb.onNavigate(safe, { viewId: cb.viewId, source: 'link' });
            }
          }}
          className="text-primary underline-offset-2 hover:underline"
        >
          {label}
        </a>
      );
    }
    case 'text':
    default: {
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const fileObj = raw as { file_id?: unknown; file_ref?: unknown; name?: unknown; mime_type?: unknown };
        const fileId =
          typeof fileObj.file_id === 'string' && fileObj.file_id
            ? fileObj.file_id
            : typeof fileObj.file_ref === 'string' && fileObj.file_ref
              ? fileObj.file_ref
              : null;
        if (fileId) {
          const fileName = typeof fileObj.name === 'string' && fileObj.name ? fileObj.name : fileId;
          const mimeType = typeof fileObj.mime_type === 'string' ? fileObj.mime_type : undefined;
          if (cb.onFileOpen) {
            return (
              <button
                type="button"
                data-testid={`view-file-${fileId}`}
                onClick={() =>
                  cb.onFileOpen?.(fileId, {
                    viewId: cb.viewId,
                    blockId: cb.blockId,
                    name: fileName,
                    mimeType,
                  })
                }
                className="inline-flex items-center gap-1 rounded border imp-d-bd bg-card px-2 py-0.5 text-xs font-medium text-primary hover:underline"
              >
                <span>{fileName}</span>
              </button>
            );
          }
          return (
            <span className="inline-flex items-center rounded border imp-d-bd bg-card px-2 py-0.5 text-xs text-body">
              {fileName}
            </span>
          );
        }
      }
      return <span>{String(raw)}</span>;
    }
  }
}

export const ViewActionBar: React.FC<{
  actions: ViewAction[];
  cb: ViewBlocksCallbacks;
  row?: Record<string, unknown>;
  selection?: Record<string, unknown>[];
  compact?: boolean;
}> = ({ actions, cb, row, selection, compact = false }) => {
  if (!actions.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {actions.map((action) => {
        const disabled =
          Boolean(cb.busyActionId) ||
          (action.scope === 'selection' && (!selection || selection.length === 0));
        return (
          <button
            key={action.id}
            type="button"
            disabled={disabled}
            data-testid={`view-action-${action.id}`}
            data-size={compact ? 'xs' : 'sm'}
            onClick={() => cb.onTriggerAction(action, { blockId: cb.blockId, row, selection })}
            className={`${actionButtonClass(action)} inline-flex items-center gap-1.5`}
          >
            <span>{action.label}</span>
            {action.shortcut && (
              <kbd className="rounded border imp-d-bd px-1 py-0.5 font-mono text-[10px] opacity-75">
                {action.shortcut}
              </kbd>
            )}
          </button>
        );
      })}
    </div>
  );
};

/** Lightweight native SVG sparkline driven purely by `--imp-*` tokens (Zero-Heavy-Assets). */
const MetricSparkline: React.FC<{ points: number[] }> = ({ points }) => {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const w = 96;
  const h = 24;
  const d = points
    .map((val, idx) => {
      const x = (idx / (points.length - 1)) * w;
      const y = h - 2 - ((val - min) / span) * (h - 4);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      className="mt-1.5 overflow-visible text-primary"
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const ViewMetricsView: React.FC<{ data: unknown; emptyText?: string }> = ({ data, emptyText }) => {
  const items = useMemo<Record<string, unknown>[]>(() => {
    const rows = extractRows(data);
    if (rows.length > 0) return rows;
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return Object.entries(data as Record<string, unknown>).map(([k, v]) => ({ label: k, value: v }));
    }
    return [];
  }, [data]);

  if (!items.length) {
    return <div className="text-sm imp-d-tx-m py-4 text-center">{emptyText || 'No metrics available.'}</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, idx) => {
        const label = String(item.label ?? item.title ?? item.name ?? `Metric ${idx + 1}`);
        const value = item.value ?? item.count ?? '-';
        const delta = item.delta ?? item.change;
        const progress = typeof item.progress === 'number' ? Math.max(0, Math.min(100, item.progress)) : null;
        const sparkline = Array.isArray(item.sparkline)
          ? item.sparkline.filter((p): p is number => typeof p === 'number' && Number.isFinite(p))
          : [];
        return (
          <div key={`${label}-${idx}`} className="surface imp-d-panel p-3.5 min-w-0">
            <div className="text-xs font-medium imp-d-tx-m truncate">{label}</div>
            <div className="mt-1 text-xl font-semibold text-body font-mono tabular-nums truncate">
              {String(value)}
            </div>
            {delta != null && (
              <div className="mt-1 text-xs imp-d-tx-s font-mono tabular-nums">{String(delta)}</div>
            )}
            {progress !== null && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-card">
                <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
              </div>
            )}
            {sparkline.length >= 2 && <MetricSparkline points={sparkline} />}
          </div>
        );
      })}
    </div>
  );
};

export const ViewKvView: React.FC<{ data: unknown; emptyText?: string }> = ({ data, emptyText }) => {
  const entries = useMemo<[string, unknown][]>(() => {
    if (Array.isArray(data)) {
      return data
        .filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object')
        .map((r, i) => [String(r.key ?? r.label ?? r.name ?? i), r.value ?? r.val ?? '']);
    }
    if (data && typeof data === 'object') {
      return Object.entries(data as Record<string, unknown>);
    }
    return [];
  }, [data]);

  if (!entries.length) {
    return <div className="text-sm imp-d-tx-m py-4 text-center">{emptyText || 'No details available.'}</div>;
  }

  return (
    <dl className="divide-y divide-hairline rounded-lg border imp-d-bd bg-card">
      {entries.map(([k, v]) => (
        <div key={k} className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-3 sm:gap-3">
          <dt className="text-xs font-medium imp-d-tx-m break-words">{k}</dt>
          <dd className="text-sm text-body sm:col-span-2 break-words font-mono">
            {v == null ? '-' : typeof v === 'object' ? JSON.stringify(v) : String(v)}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export const ViewTableView: React.FC<{
  columns: ViewColumn[];
  data: unknown;
  actions?: ViewAction[];
  cb: ViewBlocksCallbacks;
  emptyText?: string;
}> = ({ columns, data, actions = [], cb, emptyText }) => {
  const rows = useMemo(() => extractRows(data), [data]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const isCompactCards = useIsCompactTable(cb.responsiveTables ?? 'auto');

  const effectiveCols = useMemo<ViewColumn[]>(() => {
    if (columns.length > 0) return columns;
    if (!rows.length) return [];
    return Object.keys(rows[0]).map((key) => ({ key, label: key, kind: 'text' }));
  }, [columns, rows]);

  const rowActions = actions.filter((a) => a.scope === 'row');
  const selectionActions = actions.filter((a) => a.scope === 'selection');
  const selectable = selectionActions.length > 0;
  const selectedRows = selectedIndices.map((idx) => rows[idx]).filter(Boolean);

  if (!rows.length) {
    return <div className="surface imp-d-panel py-8 px-4 text-center text-sm imp-d-tx-m">{emptyText || 'No rows to display.'}</div>;
  }

  return (
    <div className="flex flex-col gap-2 min-w-0" data-table-layout={isCompactCards ? 'cards' : 'table'}>
      {selectable && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border imp-d-bd bg-card px-3 py-2 text-xs">
          <span className="font-medium text-body">{selectedRows.length} selected</span>
          <ViewActionBar actions={selectionActions} cb={cb} selection={selectedRows} compact />
        </div>
      )}
      {isCompactCards ? (
        <div
          data-testid="view-table-cards"
          className="flex flex-col gap-2.5 min-w-0"
          role="list"
          aria-label="Table rows"
        >
          {selectable && (
            <label className="inline-flex items-center gap-2 text-xs imp-d-tx-m px-1">
              <input
                type="checkbox"
                aria-label="Select all rows"
                checked={selectedIndices.length === rows.length && rows.length > 0}
                onChange={(e) =>
                  setSelectedIndices(e.target.checked ? rows.map((_, i) => i) : [])
                }
              />
              <span>Select all ({rows.length})</span>
            </label>
          )}
          {rows.map((row, idx) => {
            const checked = selectedIndices.includes(idx);
            const primaryCol = effectiveCols[0];
            const restCols = effectiveCols.slice(1);
            return (
              <article
                key={String(row.id ?? idx)}
                role="listitem"
                data-testid={`view-table-card-${idx}`}
                className="rounded-lg border imp-d-bd bg-card p-3 flex flex-col gap-2 min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    {selectable && (
                      <input
                        type="checkbox"
                        className="mt-0.5 shrink-0"
                        aria-label={`Select row ${idx + 1}`}
                        checked={checked}
                        onChange={(e) =>
                          setSelectedIndices((prev) =>
                            e.target.checked ? [...prev, idx] : prev.filter((i) => i !== idx),
                          )
                        }
                      />
                    )}
                    {primaryCol && (
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-medium uppercase tracking-wide imp-d-tx-m">
                          {primaryCol.label}
                        </div>
                        <div className="text-sm font-semibold text-body break-words mt-0.5">
                          {renderColumnCell(primaryCol, row, cb)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                {restCols.length > 0 && (
                  <dl className="grid grid-cols-1 gap-1.5 border-t divide-hairline pt-2 text-xs">
                    {restCols.map((col) => (
                      <div key={col.key} className="flex items-baseline justify-between gap-3 min-w-0">
                        <dt className="imp-d-tx-m shrink-0">{col.label}</dt>
                        <dd className="text-body text-right break-words min-w-0">
                          {renderColumnCell(col, row, cb)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {rowActions.length > 0 && (
                  <div className="border-t divide-hairline pt-2 flex flex-wrap justify-end">
                    <ViewActionBar actions={rowActions} cb={cb} row={row} compact />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border imp-d-bd bg-card" data-testid="view-table-desktop">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b divide-hairline">
                {selectable && (
                  <th scope="col" className="w-9 px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label="Select all rows"
                      checked={selectedIndices.length === rows.length && rows.length > 0}
                      onChange={(e) =>
                        setSelectedIndices(e.target.checked ? rows.map((_, i) => i) : [])
                      }
                    />
                  </th>
                )}
                {effectiveCols.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    style={col.width ? { width: col.width } : undefined}
                    className={`px-3 py-2 text-xs font-semibold imp-d-tx-m ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
                {rowActions.length > 0 && (
                  <th scope="col" className="px-3 py-2 text-right text-xs font-semibold imp-d-tx-m">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((row, idx) => {
                const checked = selectedIndices.includes(idx);
                return (
                  <tr key={String(row.id ?? idx)} className="hover:bg-app/50">
                    {selectable && (
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Select row ${idx + 1}`}
                          checked={checked}
                          onChange={(e) =>
                            setSelectedIndices((prev) =>
                              e.target.checked ? [...prev, idx] : prev.filter((i) => i !== idx),
                            )
                          }
                        />
                      </td>
                    )}
                    {effectiveCols.map((col) => (
                      <td
                        key={col.key}
                        className={`px-3 py-2 text-body ${
                          col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                        }`}
                      >
                        {renderColumnCell(col, row, cb)}
                      </td>
                    ))}
                    {rowActions.length > 0 && (
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex justify-end">
                          <ViewActionBar actions={rowActions} cb={cb} row={row} compact />
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const ViewListView: React.FC<{
  columns: ViewColumn[];
  data: unknown;
  actions?: ViewAction[];
  cb: ViewBlocksCallbacks;
  emptyText?: string;
}> = ({ columns, data, actions = [], cb, emptyText }) => {
  const rows = useMemo(() => extractRows(data), [data]);
  const rowActions = actions.filter((a) => a.scope === 'row');

  if (!rows.length) {
    return <div className="surface imp-d-panel py-8 px-4 text-center text-sm imp-d-tx-m">{emptyText || 'No items found.'}</div>;
  }

  return (
    <ul className="divide-y divide-hairline rounded-lg border imp-d-bd bg-card">
      {rows.map((row, idx) => {
        const primary =
          columns[0] != null
            ? renderColumnCell(columns[0], row, cb)
            : String(row.title ?? row.name ?? row.label ?? row.id ?? `Item ${idx + 1}`);
        const subtitle =
          columns[1] != null
            ? renderColumnCell(columns[1], row, cb)
            : row.subtitle ?? row.description ?? null;
        return (
          <li key={String(row.id ?? idx)} className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-body break-words">{primary}</div>
              {subtitle != null && (
                <div className="mt-0.5 text-xs imp-d-tx-m break-words">
                  {React.isValidElement(subtitle) ? subtitle : String(subtitle)}
                </div>
              )}
              {columns.length > 2 && (
                <div className="mt-1.5 flex flex-wrap gap-2 text-xs imp-d-tx-m">
                  {columns.slice(2).map((col) => (
                    <span key={col.key} className="inline-flex items-center gap-1">
                      <span className="imp-d-tx-s">{col.label}:</span>
                      {renderColumnCell(col, row, cb)}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {rowActions.length > 0 && <ViewActionBar actions={rowActions} cb={cb} row={row} compact />}
          </li>
        );
      })}
    </ul>
  );
};

export const ViewTimelineView: React.FC<{ data: unknown; emptyText?: string }> = ({ data, emptyText }) => {
  const rows = useMemo(() => extractRows(data), [data]);
  if (!rows.length) {
    return <div className="surface imp-d-panel py-8 px-4 text-center text-sm imp-d-tx-m">{emptyText || 'No timeline events.'}</div>;
  }
  return (
    <ol className="relative list-none m-0 flex flex-col gap-3 border-l-2 imp-d-bd pl-4 ml-1.5">
      {rows.map((row, idx) => (
        <li key={String(row.id ?? idx)} className="relative min-w-0">
          <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-body break-words">
              {String(row.title ?? row.label ?? row.event ?? `Event ${idx + 1}`)}
            </span>
            {(row.timestamp ?? row.time ?? row.date) != null && (
              <span className="font-mono text-xs imp-d-tx-s tabular-nums">
                {formatDateValue(row.timestamp ?? row.time ?? row.date)}
              </span>
            )}
          </div>
          {(row.description ?? row.detail ?? row.message) != null && (
            <p className="mt-0.5 text-xs imp-d-tx-m break-words">
              {String(row.description ?? row.detail ?? row.message)}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
};

export const ViewFormView: React.FC<{
  fields: ViewField[];
  actions: ViewAction[];
  initialData?: unknown;
  cb: ViewBlocksCallbacks;
}> = ({ fields, actions, initialData, cb }) => {
  const ui = useImperalUI();
  const uploadHandler = cb.onUploadFiles ?? ui.onUploadFiles;
  const fileRefsByField = useRef<Record<string, HTMLInputElement | null>>({});

  const defaults = useMemo(() => {
    const base: Record<string, unknown> = {};
    const initObj =
      initialData && typeof initialData === 'object' && !Array.isArray(initialData)
        ? (initialData as Record<string, unknown>)
        : {};
    for (const f of fields) {
      if (initObj[f.name] !== undefined) {
        base[f.name] = initObj[f.name];
      } else if (f.default !== undefined && f.default !== null) {
        base[f.name] = f.default;
      } else if (f.kind === 'checkbox' || f.kind === 'toggle') {
        base[f.name] = false;
      } else if (f.kind === 'file_ref') {
        base[f.name] = [];
      } else {
        base[f.name] = '';
      }
    }
    return base;
  }, [fields, initialData]);

  const [values, setValues] = useState<Record<string, unknown>>(defaults);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const primarySubmitAction = actions.find((a) => Boolean(a.command)) ?? actions[0];

  const handleFilePick = async (field: ViewField, files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!uploadHandler) {
      setUploadErrors((prev) => ({
        ...prev,
        [field.name]: 'File upload requires host onUploadFiles hook (no base64 in JSON).',
      }));
      return;
    }
    setUploadingField(field.name);
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[field.name];
      return next;
    });
    try {
      const batch = Array.from(files).map((file, idx) => ({
        client_id: `${field.name}-${idx}-${file.name}`,
        file,
      }));
      const uploaded = await uploadHandler(batch, {
        paramName: field.name,
        uploadMode: 'file_ref',
      });
      const refs = uploaded.map((u) => u.file_ref).filter(Boolean);
      setValues((prev) => ({ ...prev, [field.name]: refs.length === 1 ? refs[0] : refs }));
    } catch (err) {
      setUploadErrors((prev) => ({
        ...prev,
        [field.name]: err instanceof Error ? err.message : 'Upload failed',
      }));
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!primarySubmitAction) return;
    cb.onTriggerAction(primarySubmitAction, { blockId: cb.blockId, formValues: values });
  };

  return (
    <form onSubmit={handleSubmit} className="surface imp-d-panel flex flex-col gap-3.5 p-4">
      {fields.map((field) => {
        const id = `vs-field-${cb.viewId}-${cb.blockId ?? 'root'}-${field.name}`;
        const val = values[field.name];
        const kind = field.kind ?? 'text';

        if (kind === 'checkbox' || kind === 'toggle') {
          return (
            <label key={field.name} htmlFor={id} className="flex items-start gap-2.5 cursor-pointer">
              <input
                id={id}
                name={field.name}
                type="checkbox"
                checked={Boolean(val)}
                required={Boolean(field.required)}
                onChange={(e) => setValues((p) => ({ ...p, [field.name]: e.target.checked }))}
                className="mt-0.5 h-4 w-4"
              />
              <span className="flex flex-col">
                <span className="text-sm font-medium text-body">{field.label}</span>
                {field.description && <span className="text-xs imp-d-tx-m">{field.description}</span>}
              </span>
            </label>
          );
        }

        return (
          <div key={field.name} className="flex flex-col gap-1">
            <label htmlFor={id} className="text-xs font-medium text-body">
              {field.label}
              {field.required && <span className="ml-0.5 text-danger">*</span>}
            </label>

            {kind === 'textarea' ? (
              <textarea
                id={id}
                name={field.name}
                required={Boolean(field.required)}
                placeholder={field.placeholder ?? undefined}
                value={String(val ?? '')}
                rows={4}
                onChange={(e) => setValues((p) => ({ ...p, [field.name]: e.target.value }))}
                className="w-full rounded-lg border imp-d-bd bg-app px-3 py-2 text-sm text-body focus:outline-none"
              />
            ) : kind === 'select' ? (
              <select
                id={id}
                name={field.name}
                required={Boolean(field.required)}
                value={String(val ?? '')}
                onChange={(e) => setValues((p) => ({ ...p, [field.name]: e.target.value }))}
                className="w-full rounded-lg border imp-d-bd bg-app px-3 py-2 text-sm text-body focus:outline-none"
              >
                <option value="">{field.placeholder || 'Select...'}</option>
                {(field.options ?? []).map((opt, optIdx) => {
                  const optVal = opt.value != null ? String(opt.value) : '';
                  return (
                    <option key={`${optVal}-${optIdx}`} value={optVal}>
                      {opt.label ?? optVal}
                    </option>
                  );
                })}
              </select>
            ) : kind === 'file_ref' ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={(el) => {
                      fileRefsByField.current[field.name] = el;
                    }}
                    id={id}
                    name={field.name}
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      void handleFilePick(field, e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    data-testid={`view-file-ref-${field.name}`}
                    disabled={uploadingField === field.name}
                    onClick={() => fileRefsByField.current[field.name]?.click()}
                    className="button-base button-secondary"
                    data-size="sm"
                  >
                    {uploadingField === field.name ? 'Uploading...' : 'Choose file'}
                  </button>
                  {Boolean(val) && (Array.isArray(val) ? val.length > 0 : String(val).length > 0) && (
                    <code className="rounded border imp-d-bd bg-app px-2 py-1 font-mono text-xs text-body">
                      {Array.isArray(val) ? val.join(', ') : String(val)}
                    </code>
                  )}
                </div>
                {uploadErrors[field.name] && (
                  <p role="alert" className="text-xs text-danger">
                    {uploadErrors[field.name]}
                  </p>
                )}
              </div>
            ) : (
              <input
                id={id}
                name={field.name}
                type={
                  kind === 'secret'
                    ? 'password'
                    : kind === 'number'
                      ? 'number'
                      : kind === 'date'
                        ? 'date'
                        : kind === 'email'
                          ? 'email'
                          : kind === 'url'
                            ? 'url'
                            : 'text'
                }
                required={Boolean(field.required)}
                placeholder={field.placeholder ?? undefined}
                value={String(val ?? '')}
                onChange={(e) =>
                  setValues((p) => ({
                    ...p,
                    [field.name]: kind === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value,
                  }))
                }
                className="w-full rounded-lg border imp-d-bd bg-app px-3 py-2 text-sm text-body focus:outline-none"
              />
            )}

            {field.description && <span className="text-xs imp-d-tx-m">{field.description}</span>}
          </div>
        );
      })}

      {actions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {actions.map((action, idx) => (
            <button
              key={action.id}
              type={idx === 0 && action === primarySubmitAction ? 'submit' : 'button'}
              disabled={Boolean(cb.busyActionId)}
              data-testid={`view-action-${action.id}`}
              onClick={
                idx === 0 && action === primarySubmitAction
                  ? undefined
                  : () => cb.onTriggerAction(action, { blockId: cb.blockId, formValues: values })
              }
              className={actionButtonClass(action)}
              data-size="sm"
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </form>
  );
};

export const ViewBlockContent: React.FC<{
  kind: ViewBlock['kind'];
  data: unknown;
  columns?: ViewColumn[];
  fields?: ViewField[];
  actions?: ViewAction[];
  emptyState?: string | null;
  cb: ViewBlocksCallbacks;
}> = ({ kind, data, columns = [], fields = [], actions = [], emptyState, cb }) => {
  switch (kind) {
    case 'markdown': {
      const content =
        typeof data === 'string'
          ? data
          : data && typeof data === 'object'
            ? String((data as Record<string, unknown>).markdown ?? (data as Record<string, unknown>).content ?? (data as Record<string, unknown>).text ?? '')
            : '';
      if (!content.trim()) {
        return <div className="surface imp-d-panel py-6 px-4 text-center text-sm imp-d-tx-m">{emptyState || 'No content.'}</div>;
      }
      return (
        <div className="surface imp-d-panel p-4">
          <DMarkdown node={{ type: 'Markdown', props: { content } }} />
        </div>
      );
    }
    case 'table':
      return <ViewTableView columns={columns} data={data} actions={actions} cb={cb} emptyText={emptyState ?? undefined} />;
    case 'list':
      return <ViewListView columns={columns} data={data} actions={actions} cb={cb} emptyText={emptyState ?? undefined} />;
    case 'form':
      return <ViewFormView fields={fields} actions={actions} initialData={data} cb={cb} />;
    case 'metrics':
      return <ViewMetricsView data={data} emptyText={emptyState ?? undefined} />;
    case 'kv':
      return <ViewKvView data={data} emptyText={emptyState ?? undefined} />;
    case 'timeline':
      return <ViewTimelineView data={data} emptyText={emptyState ?? undefined} />;
    case 'empty':
    default:
      return (
        <div className="surface imp-d-panel py-10 px-4 text-center text-sm imp-d-tx-m">
          {emptyState || (typeof data === 'string' && data) || 'Nothing here yet.'}
        </div>
      );
  }
};
