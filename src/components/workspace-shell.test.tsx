import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeclarativeRenderer, ImperalUIProvider, type UINode } from '../index';

afterEach(cleanup);

const n = (type: string, props: Record<string, unknown> = {}): UINode => ({ type, props });

describe('Step 2.2: DWorkspaceShell, DHeader, DTabs, DSlideOver', () => {
  it('renders DHeader with icon, badges, human status_summary (EN & RU), and actions', () => {
    const onAction = vi.fn();
    const headerNode = n('header', {
      text: 'Imperal Cloud',
      level: 1,
      subtitle: 'Single workspace shell',
      icon: 'layers',
      badges: [{ label: 'v1.0', tone: 'info' }],
      status_summary: { work: 2, wait: 1, idle: 3, fail: 0 },
      actions: [
        n('button', {
          label: 'Refresh',
          on_click: { action: 'call', function: 'workspace.refresh' },
        }),
      ],
    });

    const { rerender } = render(
      <ImperalUIProvider locale="en" onAction={onAction}>
        <DeclarativeRenderer node={headerNode} onAction={onAction} />
      </ImperalUIProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Imperal Cloud' })).toBeTruthy();
    expect(screen.getByText('v1.0')).toBeTruthy();
    expect(screen.getByText('Working')).toBeTruthy();
    expect(screen.getByText('Waiting for you')).toBeTruthy();
    expect(screen.getByText('Idle')).toBeTruthy();
    expect(screen.queryByText('Failed')).toBeNull(); // count === 0 hidden

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'workspace.refresh' });

    rerender(
      <ImperalUIProvider locale="ru" onAction={onAction}>
        <DeclarativeRenderer node={headerNode} onAction={onAction} />
      </ImperalUIProvider>,
    );
    expect(screen.getByText('В работе')).toBeTruthy();
    expect(screen.getByText('Ждёт тебя')).toBeTruthy();
    expect(screen.getByText('Спокоен')).toBeTruthy();
  });

  it('supports controlled DTabs with on_change, badges, dot_tone, and trailing_action', () => {
    const onAction = vi.fn();
    const tabsNode = n('tabs', {
      active_tab: 'details',
      overflow: 'collapse',
      on_change: { action: 'call', function: 'tabs.change' },
      trailing_action: n('button', {
        label: '+ Board',
        on_click: { action: 'call', function: 'board.create' },
      }),
      tabs: [
        {
          id: 'details',
          label: 'Details',
          dot_tone: 'success',
          children: [n('text', { content: 'Details content' })],
        },
        {
          id: 'gates',
          label: 'Gates',
          badge: 2,
          dot_tone: 'warning',
          children: [n('text', { content: 'Gates content' })],
        },
      ],
    });

    render(
      <ImperalUIProvider locale="en" onAction={onAction}>
        <DeclarativeRenderer node={tabsNode} onAction={onAction} />
      </ImperalUIProvider>,
    );

    expect(screen.getByText('Details content')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByTestId('tabs-trailing-action')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Gates/ }));
    expect(onAction).toHaveBeenCalledWith({
      action: 'call',
      function: 'tabs.change',
      params: { tab_id: 'gates' },
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Board' }));
    expect(onAction).toHaveBeenCalledWith({
      action: 'call',
      function: 'board.create',
    });
  });

  it('renders DSlideOver in docked mode without modal backdrop and in modal mode with dialog role', () => {
    const onAction = vi.fn();
    const { rerender } = render(
      <ImperalUIProvider locale="en" onAction={onAction}>
        <DeclarativeRenderer
          node={n('slideover', {
            title: 'Inspector',
            subtitle: 'session-1',
            mode: 'docked',
            open: true,
            on_close: { action: 'call', function: 'slideover.close' },
            children: [n('text', { content: 'Docked body' })],
          })}
          onAction={onAction}
        />
      </ImperalUIProvider>,
    );

    const docked = screen.getByLabelText('Inspector');
    expect(docked.getAttribute('data-slideover-mode')).toBe('docked');
    expect(docked.getAttribute('aria-modal')).toBeNull();
    expect(screen.getByText('Docked body')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'slideover.close' });

    rerender(
      <ImperalUIProvider locale="en" onAction={onAction}>
        <DeclarativeRenderer
          node={n('slideover', {
            title: 'Modal Inspector',
            mode: 'modal',
            open: true,
            children: [n('text', { content: 'Modal body' })],
          })}
          onAction={onAction}
        />
      </ImperalUIProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Modal Inspector' })).toBeTruthy();
  });

  it('renders DWorkspaceShell with 4 views, left rail, docked right panel, and Cmd+K command bar', () => {
    const onAction = vi.fn();
    const shellNode = n('workspaceshell', {
      active_view: 'canvas',
      views: [
        { id: 'talk', label: 'Разговор' },
        { id: 'canvas', label: 'Холст', badge: 3 },
        { id: 'timeline', label: 'Лента' },
        { id: 'files', label: 'Файлы', disabled: true },
      ],
      header: n('header', {
        text: 'Пространство Imperal',
        level: 1,
        status_summary: { work: 2, wait: 1, idle: 1, fail: 0 },
      }),
      left_rail: n('text', { content: 'Список досок' }),
      center: n('text', { content: 'Центральный вид' }),
      right_dock: n('slideover', {
        title: 'Детали',
        mode: 'docked',
        open: true,
        children: [n('text', { content: 'Инспектор агента' })],
      }),
      right_dock_open: true,
      command_bar: {
        items: [
          {
            id: 'go-talk',
            label: 'Перейти в Разговор',
            group: 'Виды',
            shortcut: '1',
            action: { action: 'call', function: 'workspace.view.change', params: { view: 'talk' } },
          },
          {
            id: 'auto-layout',
            label: 'Выровнять холст',
            group: 'Холст',
            action: { action: 'call', function: 'canvas.layout.auto' },
          },
        ],
      },
      on_view_change: { action: 'call', function: 'workspace.view.change' },
      on_toggle_right_dock: { action: 'call', function: 'workspace.dock.toggle' },
    });

    render(
      <ImperalUIProvider locale="ru" onAction={onAction}>
        <DeclarativeRenderer node={shellNode} onAction={onAction} />
      </ImperalUIProvider>,
    );

    expect(screen.getByTestId('workspace-shell').getAttribute('data-active-view')).toBe('canvas');
    expect(screen.getByText('Список досок')).toBeTruthy();
    expect(screen.getByText('Центральный вид')).toBeTruthy();
    expect(screen.getByText('Инспектор агента')).toBeTruthy();

    // Disabled view cannot trigger on_view_change
    const filesBtn = screen.getByTestId('workspace-view-files') as HTMLButtonElement;
    expect(filesBtn.disabled).toBe(true);
    fireEvent.click(filesBtn);
    expect(onAction).not.toHaveBeenCalled();

    // Active view switch dispatches workspace.view.change
    fireEvent.click(screen.getByTestId('workspace-view-talk'));
    expect(onAction).toHaveBeenCalledWith({
      action: 'call',
      function: 'workspace.view.change',
      params: { view: 'talk' },
    });

    // Right dock toggle dispatches workspace.dock.toggle
    fireEvent.click(screen.getByTestId('workspace-toggle-dock'));
    expect(onAction).toHaveBeenCalledWith({
      action: 'call',
      function: 'workspace.dock.toggle',
      params: { open: false },
    });
    expect(screen.queryByTestId('workspace-right-dock')).toBeNull();

    // Open command bar via Cmd+K, filter and execute
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(screen.getByTestId('workspace-command-modal')).toBeTruthy();
    const input = screen.getByTestId('workspace-command-input');
    fireEvent.change(input, { target: { value: 'Выровнять' } });
    expect(screen.queryByText('Перейти в Разговор')).toBeNull();
    fireEvent.click(screen.getByText('Выровнять холст'));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'canvas.layout.auto' });
    expect(screen.queryByTestId('workspace-command-modal')).toBeNull();
  });

  it('keeps right dock closed by default on compact viewports (<1024px) and opens on toggle', () => {
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('1023px'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      const onAction = vi.fn();
      render(
        <ImperalUIProvider locale="ru" onAction={onAction}>
          <DeclarativeRenderer
            node={n('workspaceshell', {
              active_view: 'talk',
              views: [{ id: 'talk', label: 'Разговор' }],
              header: n('header', { text: 'Пространство' }),
              center: n('text', { content: 'Лента разговора' }),
              right_dock: n('slideover', {
                title: 'Контроль и ворота',
                mode: 'docked',
                open: true,
                children: [n('text', { content: 'Содержимое панели' })],
              }),
              on_toggle_right_dock: { action: 'call', function: 'workspace.dock.toggle' },
            })}
            onAction={onAction}
          />
        </ImperalUIProvider>,
      );

      expect(screen.queryByTestId('workspace-right-dock')).toBeNull();
      expect(screen.queryByText('Содержимое панели')).toBeNull();

      fireEvent.click(screen.getByTestId('workspace-toggle-dock'));
      expect(onAction).toHaveBeenCalledWith({
        action: 'call',
        function: 'workspace.dock.toggle',
        params: { open: true },
      });
      expect(screen.getByTestId('workspace-right-dock')).toBeTruthy();
      expect(screen.getByText('Содержимое панели')).toBeTruthy();
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });

  it('infers DStat up/down trend direction from +/- sign and renders no dash icon for neutral', () => {
    const { container } = render(
      <ImperalUIProvider locale="ru">
        <DeclarativeRenderer
          node={n('grid', {
            columns: 3,
            children: [
              n('stat', { label: 'В работе', value: '2', trend: '+1' }),
              n('stat', { label: 'Ошибки', value: '1', trend: '-1' }),
              n('stat', { label: 'Стабильно', value: '3', trend: '0%' }),
            ],
          })}
        />
      </ImperalUIProvider>,
    );

    const plusTrend = screen.getByText('+1');
    expect(plusTrend.className).toContain('text-success');
    expect(plusTrend.querySelector('svg')).toBeTruthy();

    const minusTrend = screen.getByText('-1');
    expect(minusTrend.className).toContain('text-danger');
    expect(minusTrend.querySelector('svg')).toBeTruthy();

    const neutralTrend = screen.getByText('0%');
    expect(neutralTrend.className).toContain('text-muted');
    expect(neutralTrend.querySelector('svg')).toBeNull();
    expect(container.textContent).not.toContain('— +1');
  });
});
