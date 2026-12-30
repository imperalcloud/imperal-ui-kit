'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, ChevronsUpDown, Search, X } from 'lucide-react';
import type { UIComponent, UIAction, Column } from '../types';
import { useImperalUI } from '../ImperalUIProvider';

type SortDir = 'asc' | 'desc' | null;

interface SortState {
  key: string;
  dir: SortDir;
}

interface EditState {
  rowIdx: number;
  colKey: string;
}

export interface DataTableBulkAction {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  action?: UIAction;
  on_click?: UIAction;
}

export interface DataTableProps {
  columns?: Column[];
  rows?: Record<string, unknown>[];
  on_row_click?: UIAction;
  on_cell_edit?: UIAction;
  empty_text?: string;
  sticky_header?: boolean;
  max_height?: string | number;
  selectable?: boolean;
  /** Row property providing a stable identity for row selection (defaults to `id`). When omitted and rows lack `id`, selection clears whenever `rows` changes. */
  selection_key?: string;
  bulk_actions?: DataTableBulkAction[];
  searchable?: boolean;
  search_placeholder?: string;
  page_size?: number;
}

function getStableRowKey(row: Record<string, unknown>, selectionKey?: string): string | null {
  const field = selectionKey && selectionKey.trim() ? selectionKey.trim() : 'id';
  const raw = row[field];
  if (raw === undefined || raw === null || raw === '') return null;
  return String(raw);
}

export const DDataTable: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const {
    columns = [],
    rows = [],
    on_row_click,
    on_cell_edit,
    empty_text,
    sticky_header = false,
    max_height,
    selectable = false,
    selection_key,
    bulk_actions = [],
    searchable = false,
    search_placeholder,
    page_size = 0,
  } = node.props as DataTableProps;

  const resolvedEmptyText = empty_text ?? ui.messages.noData;
  const resolvedSearchPlaceholder = search_placeholder ?? ui.messages.searchPlaceholder;

  const [sort, setSort] = useState<SortState>({ key: '', dir: null });
  const [editing, setEditing] = useState<EditState | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [query, setQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const hasStableKeys = useMemo(
    () => rows.every((row) => getStableRowKey(row, selection_key) !== null),
    [rows, selection_key],
  );

  const rowKeyOf = (row: Record<string, unknown>, sourceIndex: number): string => {
    const stable = getStableRowKey(row, selection_key);
    return stable !== null ? stable : String(sourceIndex);
  };

  const filtered = useMemo(() => {
    const indexed = rows.map((row, sourceIndex) => ({
      row,
      sourceIndex,
      rowKey: getStableRowKey(row, selection_key) ?? String(sourceIndex),
    }));
    const trimmed = query.trim().toLowerCase();
    if (!searchable || !trimmed) return indexed;
    return indexed.filter(({ row }) =>
      columns.some((col) => String(row[col.key] ?? '').toLowerCase().includes(trimmed)),
    );
  }, [rows, columns, searchable, query, selection_key]);

  const sorted = useMemo(() => {
    if (!sort.key || !sort.dir) return filtered;
    return [...filtered].sort((aEntry, bEntry) => {
      const a = aEntry.row;
      const b = bEntry.row;
      const av = a[sort.key];
      const bv = b[sort.key];
      const aStr = String(av ?? '');
      const bStr = String(bv ?? '');
      const cmp = isNaN(Number(aStr)) || isNaN(Number(bStr))
        ? aStr.localeCompare(bStr)
        : Number(aStr) - Number(bStr);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sort]);

  const safePageSize = Number.isFinite(page_size) && page_size > 0 ? Math.floor(page_size) : 0;
  const totalPages = safePageSize > 0 ? Math.max(1, Math.ceil(sorted.length / safePageSize)) : 1;
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [query, safePageSize, rows.length]);

  useEffect(() => {
    if (!selectable) return;
    if (!hasStableKeys) {
      // Rows lack a stable selection_key/id: clear selection on any rows update so
      // positional indices can never silently shift onto different records.
      setSelectedIds((prev) => (prev.size > 0 ? new Set() : prev));
      return;
    }
    const validKeys = new Set(rows.map((row, idx) => getStableRowKey(row, selection_key) ?? String(idx)));
    setSelectedIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (validKeys.has(id)) next.add(id);
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [rows, selectable, selection_key, hasStableKeys]);

  const visibleRows = useMemo(() => {
    if (safePageSize <= 0) return sorted;
    const start = (currentPage - 1) * safePageSize;
    return sorted.slice(start, start + safePageSize);
  }, [sorted, safePageSize, currentPage]);

  const allVisibleSelected =
    selectable &&
    visibleRows.length > 0 &&
    visibleRows.every((entry) => selectedIds.has(entry.rowKey));

  const someVisibleSelected =
    selectable &&
    !allVisibleSelected &&
    visibleRows.some((entry) => selectedIds.has(entry.rowKey));

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const entry of visibleRows) next.delete(entry.rowKey);
      } else {
        for (const entry of visibleRows) next.add(entry.rowKey);
      }
      return next;
    });
  };

  const toggleRowSelection = (key: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleBulkAction = (bulk: DataTableBulkAction) => {
    const spec = bulk.action ?? bulk.on_click;
    if (!spec || !onAction) return;
    const ids = [...selectedIds];
    const selectedRows = rows.filter((row, idx) => selectedIds.has(rowKeyOf(row, idx)));
    onAction({
      ...spec,
      params: {
        ...spec.params,
        selected_ids: ids,
        selected_rows: selectedRows,
      },
    });
  };

  const handleSort = (col: Column) => {
    if (!col.sortable) return;
    setSort((prev) => {
      if (prev.key !== col.key) return { key: col.key, dir: 'asc' };
      if (prev.dir === 'asc') return { key: col.key, dir: 'desc' };
      return { key: '', dir: null };
    });
  };

  const handleRowClick = (row: Record<string, unknown>) => {
    if (on_row_click && onAction) {
      onAction({ ...on_row_click, params: { ...on_row_click.params, row } });
    }
  };

  const startEdit = (rowIdx: number, col: Column, row: Record<string, unknown>) => {
    if (!col.editable || !on_cell_edit) return;
    setEditing({ rowIdx, colKey: col.key });
    setEditValue(String(row[col.key] ?? ''));
  };

  const commitEdit = (row: Record<string, unknown>, col: Column, value: string) => {
    if (!on_cell_edit || !onAction) return;
    setEditing(null);
    onAction({
      ...on_cell_edit,
      params: {
        ...on_cell_edit.params,
        row_id: row.id,
        column_key: col.key,
        value,
      },
    });
  };

  const handleToggle = (row: Record<string, unknown>, col: Column) => {
    if (!on_cell_edit || !onAction) return;
    const current = row[col.key];
    const newValue = !current;
    onAction({
      ...on_cell_edit,
      params: {
        ...on_cell_edit.params,
        row_id: row.id,
        column_key: col.key,
        value: newValue,
      },
    });
  };

  const isClickable = !!on_row_click;
  const totalColSpan = columns.length + (selectable ? 1 : 0);
  const showToolbar = searchable || (selectable && selectedIds.size > 0);
  const resolvedMaxHeight =
    typeof max_height === 'number' && max_height > 0
      ? `${max_height}px`
      : typeof max_height === 'string' && max_height
        ? max_height
        : undefined;

  return (
    <div className="surface imp-d-panel overflow-hidden [container-type:inline-size]">
      {showToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b imp-d-bd imp-d-bg-s px-3 py-2">
          {searchable && (
            <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[12rem] max-w-sm">
              <Search aria-hidden={true} className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                aria-label={resolvedSearchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={resolvedSearchPlaceholder}
                className="control-base pl-8 pr-9"
                data-size="sm"
              />
              {query && (
                <button
                  type="button"
                  aria-label={ui.messages.clearSearch}
                  onClick={() => setQuery('')}
                  className="icon-btn button-ghost imp-touch-icon absolute right-1 top-1/2 -translate-y-1/2"
                  data-size="xs"
                >
                  <X aria-hidden={true} className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {selectable && selectedIds.size > 0 && (
            <div
              data-testid="datatable-bulk-bar"
              className="flex flex-wrap items-center gap-2 ml-auto"
            >
              <span className="text-xs font-medium text-muted">
                {selectedIds.size} {ui.messages.selectedCount}
              </span>
              {bulk_actions.map((bulk, idx) => (
                <button
                  key={`${bulk.label}-${idx}`}
                  type="button"
                  onClick={() => handleBulkAction(bulk)}
                  data-size="sm"
                  className={`button-base ${
                    bulk.variant === 'danger'
                      ? 'button-danger-solid'
                      : bulk.variant === 'primary'
                        ? 'button-primary'
                        : bulk.variant === 'ghost'
                          ? 'button-ghost'
                          : 'button-secondary'
                  }`}
                >
                  {bulk.label}
                </button>
              ))}
              <button
                type="button"
                data-size="xs"
                onClick={() => setSelectedIds(new Set())}
                className="button-base button-ghost"
              >
                {ui.messages.clear}
              </button>
            </div>
          )}
        </div>
      )}

      <div
        className="overflow-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]"
        style={resolvedMaxHeight ? { maxHeight: resolvedMaxHeight } : undefined}
      >
        <table className="w-full text-sm border-collapse">
          <thead className={sticky_header ? 'sticky top-0 z-10' : ''}>
            <tr className="imp-d-bg-s border-b imp-d-bd">
              {selectable && (
                <th className="w-11 px-2 py-2 text-left">
                  <label className="imp-touch-icon inline-flex cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      aria-label={ui.messages.selectAllRows}
                      checked={allVisibleSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someVisibleSelected;
                      }}
                      onChange={toggleSelectAllVisible}
                      className="h-4 w-4 rounded border-default accent-[var(--imp-color-primary)] focus-ring"
                    />
                  </label>
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  aria-sort={sort.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  style={col.width ? { width: col.width } : undefined}
                  className={[
                    'px-3 py-2.5 text-left text-xs font-medium text-muted uppercase tracking-wide',
                    'whitespace-nowrap select-none',
                    col.sortable ? 'cursor-pointer hover:text-body transition-colors' : '',
                  ].join(' ')}
                >
                  <button type="button" disabled={!col.sortable} onClick={() => handleSort(col)} className="imp-touch-target flex items-center gap-1 disabled:cursor-default focus-ring rounded">
                    {col.label}
                    {col.sortable && (
                      <span className="flex flex-col">
                        {sort.key === col.key && sort.dir === 'asc' ? (
                          <ChevronUp className="w-3 h-3 text-primary" />
                        ) : sort.key === col.key && sort.dir === 'desc' ? (
                          <ChevronDown className="w-3 h-3 text-primary" />
                        ) : (
                          <ChevronsUpDown className="w-3 h-3 text-subtle" />
                        )}
                      </span>
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(1, totalColSpan)}
                  className="px-3 py-8 text-center text-subtle text-sm"
                >
                  {resolvedEmptyText}
                </td>
              </tr>
            ) : (
              visibleRows.map(({ row, sourceIndex, rowKey }) => {
                const isSelected = selectable && selectedIds.has(rowKey);
                return (
                  <tr
                    key={rowKey}
                    data-selected={isSelected ? 'true' : undefined}
                    onClick={isClickable ? () => handleRowClick(row) : undefined}
                    onKeyDown={isClickable ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleRowClick(row); } } : undefined}
                    tabIndex={isClickable ? 0 : undefined}
                    className={[
                      'border-b imp-d-bd last:border-b-0',
                      'transition-colors',
                      isSelected ? 'imp-d-bg-sel' : '',
                      isClickable
                        ? 'cursor-pointer imp-d-hv-bg'
                        : 'imp-d-hv-bg/50',
                    ].join(' ')}
                  >
                    {selectable && (
                      <td
                        className="w-11 px-2 py-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="imp-touch-icon inline-flex cursor-pointer items-center justify-center">
                          <input
                            type="checkbox"
                            aria-label={`${ui.messages.selectRow} ${rowKey}`}
                            checked={isSelected}
                            onChange={() => toggleRowSelection(rowKey)}
                            className="h-4 w-4 rounded border-default accent-[var(--imp-color-primary)] focus-ring"
                          />
                        </label>
                      </td>
                    )}
                    {columns.map((col) => {
                      const isEditing =
                        editing?.rowIdx === sourceIndex && editing?.colKey === col.key;

                      if (col.editable && col.edit_type === 'toggle') {
                        const boolVal = Boolean(row[col.key]);
                        return (
                          <td
                            key={col.key}
                            className="px-3 py-2.5 text-body text-sm"
                            onClick={(e) => { e.stopPropagation(); handleToggle(row, col); }}
                          >
                            <button
                              type="button"
                              role="switch"
                              aria-label={`Toggle ${col.label}`}
                              aria-checked={boolVal}
                              className={[
                                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-focus/70',
                                "before:content-[''] before:absolute before:-inset-y-2.5 before:-inset-x-1",
                                boolVal ? 'bg-primary' : 'imp-d-bg-c',
                              ].join(' ')}
                            >
                              <span
                                className={[
                                  'imp-d-switch-thumb absolute left-0 top-0.5 h-5 w-5 rounded-full shadow transition-transform',
                                  boolVal ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
                                ].join(' ')}
                              />
                            </button>
                          </td>
                        );
                      }

                      if (col.editable && col.edit_type !== 'toggle') {
                        if (isEditing) {
                          return (
                            <td
                              key={col.key}
                              className="px-3 py-2 text-body text-sm"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                ref={inputRef}
                                type="text"
                                enterKeyHint="done"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={() => commitEdit(row, col, editValue)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEdit(row, col, editValue);
                                  if (e.key === 'Escape') setEditing(null);
                                }}
                                className="field-chrome w-full rounded px-2 py-1 text-body text-sm focus:outline-none focus:ring-2 focus:ring-focus"
                              />
                            </td>
                          );
                        }
                        return (
                          <td
                            key={col.key}
                            className="px-3 py-2.5 text-body text-sm cursor-text imp-d-hv-bg group"
                            onClick={(e) => { e.stopPropagation(); startEdit(sourceIndex, col, row); }}
                          >
                            <span className="flex items-center gap-1">
                              {String(row[col.key] ?? '')}
                              <span className="imp-hover-reveal text-muted text-xs" aria-hidden="true">✎</span>
                            </span>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={col.key}
                          className="px-3 py-2.5 text-body text-sm"
                        >
                          {String(row[col.key] ?? '')}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {safePageSize > 0 && sorted.length > safePageSize && (
        <div
          data-testid="datatable-pagination"
          className="flex flex-wrap items-center justify-between gap-2 border-t imp-d-bd imp-d-bg-s px-3 py-2 text-xs text-muted"
        >
          <span>
            {ui.messages.page} {currentPage} {ui.messages.of} {totalPages} ({sorted.length} {ui.messages.rows})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-size="sm"
              aria-label={ui.messages.previousPage}
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="button-base button-secondary"
            >
              <ChevronLeft aria-hidden={true} className="h-3.5 w-3.5" />
              {ui.messages.prev}
            </button>
            <button
              type="button"
              data-size="sm"
              aria-label={ui.messages.nextPage}
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="button-base button-secondary"
            >
              {ui.messages.next}
              <ChevronRight aria-hidden={true} className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
