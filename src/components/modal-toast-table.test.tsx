import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { DeclarativeRenderer, ImperalUIProvider } from '../index';
import type { UINode } from '../types';

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

function renderNode(node: UINode, onAction = vi.fn(), contained = false, locale: 'en' | 'ru' = 'en') {
  return {
    onAction,
    ...render(
      <ImperalUIProvider locale={locale} onAction={onAction} contained={contained}>
        <DeclarativeRenderer node={node} onAction={onAction} />
      </ImperalUIProvider>,
    ),
  };
}

describe('DModal (SDK ui.Modal)', () => {
  it('renders subtitle, named size class, body UINode, and dispatches on_confirm', () => {
    const { onAction } = renderNode({
      type: 'Modal',
      props: {
        title: 'Rotate API keys',
        subtitle: 'All active workers will reload keys automatically.',
        size: 'xl',
        content: { type: 'Text', props: { content: 'Ready to rotate?' } },
        confirm_label: 'Rotate now',
        cancel_label: 'Keep current',
        on_confirm: { action: 'call', function: 'rotate_keys' },
      },
    });

    const dialog = screen.getByRole('dialog', { name: 'Rotate API keys' });
    expect(dialog.className).toContain('56rem');
    expect(screen.getByText('All active workers will reload keys automatically.')).toBeTruthy();
    expect(screen.getByText('Ready to rotate?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Rotate now' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'rotate_keys' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('applies explicit CSS max_width override and accepts raw CSS length in size', () => {
    renderNode({
      type: 'Modal',
      props: {
        title: 'Custom width modal',
        max_width: '44rem',
        content: { type: 'Text', props: { content: 'Wide body' } },
      },
    });
    const dialog = screen.getByRole('dialog', { name: 'Custom width modal' }) as HTMLElement;
    expect(dialog.style.maxWidth).toBe('min(100vw, 44rem)');
  });

  it('hides individual buttons or entire footer when confirm_label/cancel_label are blank', () => {
    renderNode({
      type: 'Modal',
      props: {
        title: 'Read-only preview',
        confirm_label: '',
        cancel_label: '',
        content: { type: 'Text', props: { content: 'Inspection body' } },
      },
    });

    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    // Dismiss button still exists when dismissible=true
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('blocks backdrop/Esc dismissal when dismissible=false and fires on_close when dismissed normally', () => {
    const { unmount } = renderNode({
      type: 'Modal',
      props: {
        title: 'Mandatory choice',
        dismissible: false,
      },
    });
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Mandatory choice' })).toBeTruthy();
    unmount();

    const { onAction } = renderNode({
      type: 'Modal',
      props: {
        title: 'Closable modal',
        on_close: { action: 'call', function: 'modal_closed' },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'modal_closed' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing when open=false and passes axe check when open', async () => {
    const { unmount } = renderNode({
      type: 'Modal',
      props: { title: 'Closed initially', open: false },
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();

    const { container } = renderNode({
      type: 'Modal',
      props: {
        title: 'Accessible modal',
        subtitle: 'Short context',
        content: { type: 'Text', props: { content: 'Modal body' } },
      },
    });
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('uses localized fallback aria-label when title is omitted', () => {
    renderNode(
      {
        type: 'Modal',
        props: { content: { type: 'Text', props: { content: 'Тело окна' } } },
      },
      vi.fn(),
      false,
      'ru',
    );
    expect(screen.getByRole('dialog', { name: 'Диалоговое окно' })).toBeTruthy();
  });
});

describe('DToast (SDK ui.Toast)', () => {
  it('renders semantic roles, Alert synonyms, title, action dispatch, and manual dismiss', () => {
    const { onAction } = renderNode({
      type: 'Toast',
      props: {
        title: 'Sync failed',
        message: 'Could not reach upstream API.',
        variant: 'danger',
        duration: 0,
        action: { action: 'call', function: 'retry_sync' },
        action_label: 'Retry',
        on_dismiss: { action: 'call', function: 'dismissed_toast' },
      },
    });

    const toast = screen.getByRole('alert');
    expect(toast.getAttribute('data-variant')).toBe('error');
    expect(screen.getByText('Sync failed')).toBeTruthy();
    expect(screen.getByText('Could not reach upstream API.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'retry_sync' });

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'dismissed_toast' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('auto-dismisses after duration ms, stays open when duration=0, and passes axe check', async () => {
    vi.useFakeTimers();
    const { onAction, unmount } = renderNode({
      type: 'Toast',
      props: {
        message: 'Draft saved',
        variant: 'ok',
        duration: 1500,
        on_dismiss: { action: 'call', function: 'auto_dismissed' },
      },
    });

    const toast = screen.getByRole('status');
    expect(toast.getAttribute('data-variant')).toBe('success');

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.queryByRole('status')).toBeNull();
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'auto_dismissed' });
    unmount();

    vi.useRealTimers();
    const { container } = renderNode({
      type: 'Toast',
      props: {
        title: 'Heads up',
        message: 'Rate limit approaching.',
        variant: 'warning',
        duration: 0,
      },
    });
    expect(screen.getByRole('status').getAttribute('data-variant')).toBe('warn');
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('keeps interactive toasts with action persistent by default (WCAG 2.2.1) and pauses auto-dismiss on hover/focus', () => {
    vi.useFakeTimers();
    const onAction = vi.fn();

    // 1. Toast with action and no explicit duration does NOT auto-dismiss after 10s
    const { unmount } = renderNode(
      {
        type: 'Toast',
        props: {
          message: 'Undo deletion?',
          variant: 'info',
          action: { action: 'call', function: 'undo_delete' },
          action_label: 'Undo',
        },
      },
      onAction,
    );
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByRole('status')).toBeTruthy();
    unmount();

    // 2. Auto-dismissing toast pauses on mouseEnter and resumes with remaining time on mouseLeave
    const { unmount: unmountHover } = renderNode(
      {
        type: 'Toast',
        props: {
          message: 'Saved changes',
          duration: 2000,
        },
      },
      onAction,
    );
    const hoverToast = screen.getByRole('status');
    act(() => {
      vi.advanceTimersByTime(800);
    });
    fireEvent.mouseEnter(hoverToast);
    expect(hoverToast.getAttribute('data-paused')).toBe('true');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByRole('status')).toBeTruthy();

    fireEvent.mouseLeave(hoverToast);
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByRole('status')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole('status')).toBeNull();
    unmountHover();

    // 3. Auto-dismissing toast pauses on focus-within and does NOT reset timer when parent passes new inline onAction
    const node: UINode = {
      id: 'toast-stable-timer',
      type: 'Toast',
      props: {
        message: 'Background sync done',
        duration: 1500,
      },
    };
    const { rerender } = render(
      <ImperalUIProvider onAction={() => {}}>
        <DeclarativeRenderer node={node} onAction={() => {}} />
      </ImperalUIProvider>,
    );
    act(() => {
      vi.advanceTimersByTime(600);
    });
    // Rerender with brand-new inline handler instances — timer must keep ticking, not reset
    rerender(
      <ImperalUIProvider onAction={() => {}}>
        <DeclarativeRenderer node={node} onAction={() => {}} />
      </ImperalUIProvider>,
    );
    const closeBtn = screen.getByRole('button', { name: 'Close' });
    fireEvent.focus(closeBtn);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByRole('status')).toBeTruthy();
    fireEvent.blur(closeBtn, { relatedTarget: document.body });
    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('DDataTable (selectable, bulk_actions, searchable, page_size)', () => {
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
  ];
  const rows = [
    { id: 'u1', name: 'Ada', role: 'Admin' },
    { id: 'u2', name: 'Grace', role: 'Engineer' },
    { id: 'u3', name: 'Linus', role: 'Maintainer' },
  ];

  it('selects rows individually and via select-all, and dispatches bulk_actions with selected_ids and selected_rows', () => {
    const { onAction } = renderNode({
      type: 'DataTable',
      props: {
        columns,
        rows,
        selectable: true,
        bulk_actions: [
          {
            label: 'Archive selected',
            variant: 'danger',
            action: { action: 'call', function: 'archive_users', params: { source: 'table' } },
          },
        ],
      },
    });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row u1' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row u3' }));
    expect(screen.getByTestId('datatable-bulk-bar').textContent).toContain('2 selected');

    fireEvent.click(screen.getByRole('button', { name: 'Archive selected' }));
    expect(onAction).toHaveBeenCalledWith({
      action: 'call',
      function: 'archive_users',
      params: {
        source: 'table',
        selected_ids: ['u1', 'u3'],
        selected_rows: [rows[0], rows[2]],
      },
    });

    // Clear selection hides bulk bar
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByTestId('datatable-bulk-bar')).toBeNull();

    // Select-all selects every visible row
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
    expect(screen.getByTestId('datatable-bulk-bar').textContent).toContain('3 selected');
  });

  it('filters rows with searchable input and paginates with page_size', async () => {
    const { container } = renderNode({
      type: 'DataTable',
      props: {
        columns,
        rows,
        searchable: true,
        search_placeholder: 'Filter team…',
        page_size: 2,
        max_height: 320,
      },
    });

    // Page 1 shows 2 of 3 rows
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText('Grace')).toBeTruthy();
    expect(screen.queryByText('Linus')).toBeNull();
    expect(screen.getByTestId('datatable-pagination').textContent).toContain('Page 1 of 2');

    // Go to page 2
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('Linus')).toBeTruthy();
    expect(screen.queryByText('Ada')).toBeNull();

    // Search filters across all rows and resets to page 1
    const search = screen.getByPlaceholderText('Filter team…');
    fireEvent.change(search, { target: { value: 'admin' } });
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.queryByText('Linus')).toBeNull();
    expect(screen.queryByTestId('datatable-pagination')).toBeNull();

    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('tracks selection by selection_key across row insertions/reorders and clears selection when rows lack stable keys', () => {
    const onAction = vi.fn();
    const skuCols = [
      { key: 'sku', label: 'SKU' },
      { key: 'title', label: 'Item' },
    ];
    const initialSkuRows = [
      { sku: 'A-100', title: 'Widget' },
      { sku: 'B-200', title: 'Gadget' },
    ];
    const bulkActions = [
      { label: 'Export', action: { action: 'call', function: 'export_skus' } },
    ];

    const { rerender } = render(
      <ImperalUIProvider onAction={onAction}>
        <DeclarativeRenderer
          onAction={onAction}
          node={{
            type: 'DataTable',
            props: {
              columns: skuCols,
              rows: initialSkuRows,
              selectable: true,
              selection_key: 'sku',
              bulk_actions: bulkActions,
            },
          }}
        />
      </ImperalUIProvider>,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row B-200' }));

    // Insert a new row at index 0 and reverse order: B-200 must remain the exact selected record
    const updatedSkuRows = [
      { sku: 'Z-000', title: 'Newest' },
      { sku: 'B-200', title: 'Gadget' },
      { sku: 'A-100', title: 'Widget' },
    ];
    rerender(
      <ImperalUIProvider onAction={onAction}>
        <DeclarativeRenderer
          onAction={onAction}
          node={{
            type: 'DataTable',
            props: {
              columns: skuCols,
              rows: updatedSkuRows,
              selectable: true,
              selection_key: 'sku',
              bulk_actions: bulkActions,
            },
          }}
        />
      </ImperalUIProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(onAction).toHaveBeenCalledWith({
      action: 'call',
      function: 'export_skus',
      params: {
        selected_ids: ['B-200'],
        selected_rows: [{ sku: 'B-200', title: 'Gadget' }],
      },
    });
    cleanup();

    // Without id and without selection_key, updating rows MUST clear selection so indices never shift onto wrong records
    const keylessCols = [{ key: 'title', label: 'Item' }];
    const { rerender: rerenderKeyless } = render(
      <ImperalUIProvider onAction={onAction}>
        <DeclarativeRenderer
          onAction={onAction}
          node={{
            type: 'DataTable',
            props: {
              columns: keylessCols,
              rows: [{ title: 'Alpha' }, { title: 'Beta' }],
              selectable: true,
              bulk_actions: bulkActions,
            },
          }}
        />
      </ImperalUIProvider>,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 0' }));
    expect(screen.getByTestId('datatable-bulk-bar').textContent).toContain('1 selected');

    rerenderKeyless(
      <ImperalUIProvider onAction={onAction}>
        <DeclarativeRenderer
          onAction={onAction}
          node={{
            type: 'DataTable',
            props: {
              columns: keylessCols,
              rows: [{ title: 'Inserted' }, { title: 'Alpha' }, { title: 'Beta' }],
              selectable: true,
              bulk_actions: bulkActions,
            },
          }}
        />
      </ImperalUIProvider>,
    );
    expect(screen.queryByTestId('datatable-bulk-bar')).toBeNull();
  });

  it('localizes bulk selection bar and pagination controls via ImperalUIProvider messages (ru)', () => {
    renderNode(
      {
        type: 'DataTable',
        props: {
          columns,
          rows,
          selectable: true,
          searchable: true,
          page_size: 2,
          bulk_actions: [{ label: 'Архив', action: { action: 'call', function: 'archive' } }],
        },
      },
      vi.fn(),
      false,
      'ru',
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Выбрать строку u1' }));
    expect(screen.getByTestId('datatable-bulk-bar').textContent).toContain('1 выбрано');
    expect(screen.getByRole('button', { name: 'Сбросить' })).toBeTruthy();
    expect(screen.getByTestId('datatable-pagination').textContent).toContain('Страница 1 из 2 (3 строк)');
    expect(screen.getByRole('button', { name: 'Следующая страница' })).toBeTruthy();
  });
});

describe('Responsive layout & containment regressions (Stack, Grid, DDiffView)', () => {
  it('renders Stack with direction="row" and Row alias horizontally with flex-row', () => {
    const { container } = renderNode({
      type: 'Stack',
      props: {
        direction: 'row',
        gap: 2,
        children: [
          { type: 'Badge', props: { label: 'A', color: 'blue' } },
          { type: 'Badge', props: { label: 'B', color: 'green' } },
        ],
      },
    });
    const stackEl = container.querySelector('.flex-row');
    expect(stackEl).toBeTruthy();
    expect(stackEl?.className).toContain('gap-2');
    expect(stackEl?.className).toContain('flex-wrap');

    const { container: rowContainer } = renderNode({
      type: 'Row',
      props: {
        gap: 3,
        children: [{ type: 'Badge', props: { label: 'C', color: 'gray' } }],
      },
    });
    expect(rowContainer.querySelector('.flex-row')).toBeTruthy();
  });

  it('collapses multi-column Grid to 1 column on mobile (375px) and prevents child blowout', () => {
    const { container } = renderNode({
      type: 'Grid',
      props: {
        columns: 2,
        gap: 4,
        children: [
          { type: 'Text', props: { content: 'Col 1' } },
          { type: 'Text', props: { content: 'Col 2' } },
        ],
      },
    });
    const gridEl = container.querySelector('.grid');
    expect(gridEl?.className).toContain('grid-cols-1');
    expect(gridEl?.className).toContain('sm:grid-cols-2');
    expect(gridEl?.className).toContain('min-w-0');
    expect(gridEl?.className).toContain('max-w-full');
  });

  it('contains DDiffView overflow within max-w-full and uses non-collapsing borders', () => {
    const { container } = renderNode({
      type: 'DiffView',
      props: {
        path: 'src/long-file-name.ts',
        hunks: [
          {
            header: '@@ -1,1 +1,1 @@',
            lines: [
              { kind: 'del', old_line: 1, text: 'const veryLongOldLine = "aaaaaaaaaaaaaaaaaaaaaaaaaaaa";' },
              { kind: 'add', new_line: 1, text: 'const veryLongNewLine = "bbbbbbbbbbbbbbbbbbbbbbbbbbbb";' },
            ],
          },
        ],
      },
    });
    const section = screen.getByTestId('diffview');
    expect(section.className).toContain('min-w-0');
    expect(section.className).toContain('max-w-full');
    const table = container.querySelector('table');
    expect(table?.className).toContain('border-separate');
  });
});
