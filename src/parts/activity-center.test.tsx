import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import React from 'react';
import {
  AgentReplyBox,
  LocalTasksPanel,
  RemoteControlPanel,
  ServersQuickList,
  UnifiedSessionsHub,
  formatRemoteControlSummary,
  type LocalTaskItem,
  type RemoteControlNodeItem,
  type ServerQuickItem,
} from '../work';
import { TextProvider, setTextSource } from '../text';

afterEach(() => {
  cleanup();
});

describe('Activity Center presentational primitives (@imperal/ui-kit/work)', () => {
  describe('ServersQuickList', () => {
    const sampleServers: ServerQuickItem[] = [
      {
        id: 'srv-1',
        label: 'Prod EU',
        host: '10.10.0.15',
        port: 2222,
        username: 'deploy',
        status: 'connected',
      },
      {
        id: 'srv-2',
        endpoint: 'staging.imperal.internal:22',
        user: 'root',
        status: 'error',
        lastError: 'Connection timed out',
      },
    ];

    it('renders loading, empty, not_on_plan, and error states with retry', () => {
      const onRetry = vi.fn();
      const { rerender } = render(<ServersQuickList items={[]} loading />);
      expect(screen.getByTestId('servers-quick-list').getAttribute('data-state')).toBe('loading');

      rerender(<ServersQuickList items={[]} state="not_on_plan" />);
      expect(screen.getByTestId('servers-quick-list-not-on-plan')).toBeTruthy();

      rerender(<ServersQuickList items={[]} error="Gateway unreachable" onRetry={onRetry} />);
      expect(screen.getByTestId('servers-quick-list-error').textContent).toContain('Gateway unreachable');
      fireEvent.click(screen.getByText('Retry'));
      expect(onRetry).toHaveBeenCalledTimes(1);

      rerender(<ServersQuickList items={[]} />);
      expect(screen.getByTestId('servers-quick-list-empty')).toBeTruthy();
    });

    it('tests, confirms removal, and adds a server via inline form without direct network calls', async () => {
      const onTest = vi.fn(async () => ({ ok: true, detail: '14ms' }));
      const onRemove = vi.fn(async () => ({ ok: true }));
      const onAdd = vi.fn(async () => ({ ok: true }));
      const onManage = vi.fn();

      const { container } = render(
        <ServersQuickList
          items={sampleServers}
          onTest={onTest}
          onRemove={onRemove}
          onAdd={onAdd}
          onManage={onManage}
        />
      );

      expect(screen.getByText('Prod EU')).toBeTruthy();
      expect(screen.getByText(/deploy@10\.10\.0\.15:2222/)).toBeTruthy();
      expect(screen.getByText(/Connection timed out/)).toBeTruthy();

      await act(async () => {
        fireEvent.click(screen.getByTestId('servers-quick-list-test-srv-1'));
      });
      expect(onTest).toHaveBeenCalledWith('srv-1');
      await waitFor(() => {
        expect(screen.getByTestId('servers-quick-list-row-srv-1').textContent).toContain('14ms');
      });

      fireEvent.click(screen.getByTestId('servers-quick-list-remove-srv-2'));
      expect(screen.getByTestId('servers-quick-list-confirm-remove-srv-2')).toBeTruthy();
      await act(async () => {
        fireEvent.click(screen.getByTestId('servers-quick-list-confirm-remove-btn-srv-2'));
      });
      expect(onRemove).toHaveBeenCalledWith('srv-2');

      fireEvent.click(screen.getByTestId('servers-quick-list-add-toggle'));
      const form = screen.getByTestId('servers-quick-list-add-form');
      expect(form).toBeTruthy();
      fireEvent.change(screen.getByPlaceholderText('prod-box'), { target: { value: 'Edge Node' } });
      fireEvent.change(screen.getByPlaceholderText('1.2.3.4:22'), { target: { value: '192.0.2.10:2200' } });
      fireEvent.change(screen.getByPlaceholderText('root'), { target: { value: 'ubuntu' } });
      fireEvent.change(screen.getByTestId('servers-quick-list-add-secret'), {
        target: { value: '-----BEGIN OPENSSH PRIVATE KEY-----\ntest' },
      });

      await act(async () => {
        fireEvent.submit(form);
      });
      expect(onAdd).toHaveBeenCalledWith({
        label: 'Edge Node',
        endpoint: '192.0.2.10:2200',
        host: '192.0.2.10',
        port: 2200,
        username: 'ubuntu',
        authMode: 'key',
        secret: '-----BEGIN OPENSSH PRIVATE KEY-----\ntest',
      });

      fireEvent.click(screen.getByTestId('servers-quick-list-manage-btn'));
      expect(onManage).toHaveBeenCalledTimes(1);

      const results = await axe(container);
      expect(results.violations).toHaveLength(0);
    });
  });

  describe('LocalTasksPanel', () => {
    const sampleTasks: LocalTaskItem[] = [
      {
        id: 'job-1',
        title: 'Run vitest suite',
        status: 'running',
        stage: 'Checking coverage',
        progress: 64,
        source: 'local',
        sessionLabel: 'Webbee · ui-kit',
        startedAt: Math.floor(Date.now() / 1000) - 45,
      },
      {
        id: 'job-2',
        title: 'Build Docker image',
        status: 'failed',
        exitCode: 137,
        detail: 'docker build -t imperal/panel .',
        source: 'cloud',
        startedAt: Math.floor(Date.now() / 1000) - 300,
      },
      {
        id: 'job-3',
        title: 'Sync design tokens',
        status: 'completed',
        source: 'local',
        startedAt: Math.floor(Date.now() / 1000) - 600,
      },
    ];

    it('filters tasks, renders progress/stage, stops running tasks, loads logs, and clears ended', async () => {
      const onStop = vi.fn(async () => ({ ok: true }));
      const onRemove = vi.fn(async () => ({ ok: true }));
      const onClearEnded = vi.fn(async () => ({ ok: true }));
      const onLoadLog = vi.fn(async () => '462 passed (462)');

      const { container } = render(
        <LocalTasksPanel
          items={sampleTasks}
          onStop={onStop}
          onRemove={onRemove}
          onClearEnded={onClearEnded}
          onLoadLog={onLoadLog}
        />
      );

      expect(screen.getByText('Run vitest suite')).toBeTruthy();
      expect(screen.getByText('Checking coverage')).toBeTruthy();
      expect(screen.getByText('64%')).toBeTruthy();
      expect(screen.getByText('Failed (exit 137)')).toBeTruthy();

      await act(async () => {
        fireEvent.click(screen.getByTestId('local-tasks-panel-log-btn-job-1'));
      });
      expect(onLoadLog).toHaveBeenCalledWith(sampleTasks[0]);
      await waitFor(() => {
        expect(screen.getByTestId('local-tasks-panel-log-job-1').textContent).toContain('462 passed');
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('local-tasks-panel-stop-btn-job-1'));
      });
      expect(onStop).toHaveBeenCalledWith(sampleTasks[0]);

      await act(async () => {
        fireEvent.click(screen.getByTestId('local-tasks-panel-remove-btn-job-2'));
      });
      expect(onRemove).toHaveBeenCalledWith(sampleTasks[1]);

      await act(async () => {
        fireEvent.click(screen.getByTestId('local-tasks-panel-clear-ended'));
      });
      expect(onClearEnded).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('radio', { name: /Running/ }));
      expect(screen.queryByText('Sync design tokens')).toBeNull();
      expect(screen.getByText('Run vitest suite')).toBeTruthy();

      const results = await axe(container);
      expect(results.violations).toHaveLength(0);
    });

    it('renders loading, empty, and error states cleanly', () => {
      const { rerender } = render(<LocalTasksPanel items={[]} loading />);
      expect(screen.getByTestId('local-tasks-panel').getAttribute('data-state')).toBe('loading');

      rerender(<LocalTasksPanel items={[]} error="Worker offline" />);
      expect(screen.getByTestId('local-tasks-panel-error').textContent).toContain('Worker offline');

      rerender(<LocalTasksPanel items={[]} />);
      expect(screen.getByTestId('local-tasks-panel-empty')).toBeTruthy();
    });
  });

  describe('RemoteControlPanel', () => {
    const sampleNodes: RemoteControlNodeItem[] = [
      { id: 'n-1', name: 'MacBook Pro M4', detail: 'Desktop · main', status: 'online', enabled: true },
      { id: 'n-2', name: 'whm-jump-eu', detail: 'SSH · prod', status: 'busy', enabled: false },
    ];

    it('toggles master switch, edits places, toggles nodes, saves, and confirms turn-off everywhere', async () => {
      const onToggleEnabled = vi.fn(async () => ({ ok: true }));
      const onSave = vi.fn(async () => ({ ok: true }));
      const onToggleNode = vi.fn(async () => ({ ok: true }));
      const onTurnOffEverywhere = vi.fn(async () => ({ ok: true }));
      const onDone = vi.fn();

      const { container } = render(
        <RemoteControlPanel
          enabled
          selectedPlaces={['web']}
          places={[
            { id: 'web', available: true },
            { id: 'tg', available: true },
            { id: 'ios', available: false, unavailableReason: 'Link iOS first' },
          ]}
          nodes={sampleNodes}
          onToggleEnabled={onToggleEnabled}
          onSave={onSave}
          onToggleNode={onToggleNode}
          onTurnOffEverywhere={onTurnOffEverywhere}
          onDone={onDone}
        />
      );

      expect(formatRemoteControlSummary(true, ['web', 'tg'])).toBe('Web panel, Telegram');
      expect(formatRemoteControlSummary(false, ['web'])).toBe('off');

      await act(async () => {
        fireEvent.click(screen.getByTestId('remote-control-panel-master-switch'));
      });
      expect(onToggleEnabled).toHaveBeenCalledWith(false);

      fireEvent.click(screen.getByTestId('remote-control-panel-place-tg').querySelector('input')!);
      await act(async () => {
        fireEvent.click(screen.getByTestId('remote-control-panel-save'));
      });
      expect(onSave).toHaveBeenCalledWith({
        inheritAccount: false,
        enabled: true,
        places: ['web', 'tg'],
        sessionId: undefined,
      });
      expect(onDone).toHaveBeenCalledTimes(1);

      await act(async () => {
        fireEvent.click(screen.getByTestId('remote-control-panel-node-toggle-n-2'));
      });
      expect(onToggleNode).toHaveBeenCalledWith('n-2', true);

      fireEvent.click(screen.getByTestId('remote-control-panel-kill-btn'));
      await act(async () => {
        fireEvent.click(screen.getByTestId('remote-control-panel-confirm-kill'));
      });
      expect(onTurnOffEverywhere).toHaveBeenCalledTimes(1);

      const results = await axe(container);
      expect(results.violations).toHaveLength(0);
    });
  });

  describe('AgentReplyBox', () => {
    it('submits on Enter, handles sent and error states, and supports quick option pills', async () => {
      const onSend = vi
        .fn()
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: false, error: 'Session disconnected' });

      const { container } = render(
        <AgentReplyBox
          sessionId="sess-1"
          waitingFor="Deploy v0.20.2 to staging?"
          options={['Yes, proceed', 'Hold']}
          onSend={onSend}
        />
      );

      const input = screen.getByTestId('agent-reply-box-input');
      fireEvent.change(input, { target: { value: 'Proceed carefully' } });
      await act(async () => {
        fireEvent.keyDown(input, { key: 'Enter' });
      });
      expect(onSend).toHaveBeenCalledWith('Proceed carefully');
      await waitFor(() => {
        expect(screen.getByTestId('agent-reply-box-sent')).toBeTruthy();
      });

      await act(async () => {
        fireEvent.click(screen.getByText('Hold'));
      });
      expect(onSend).toHaveBeenCalledWith('Hold');
      await waitFor(() => {
        expect(screen.getByTestId('agent-reply-box-error').textContent).toContain('Session disconnected');
      });

      const results = await axe(container);
      expect(results.violations).toHaveLength(0);
    });

    it('renders inside UnifiedSessionsHub slots and honors host TextProvider i18n', async () => {
      const dict: Record<string, string> = {
        'serversQuickList.add_a_server': 'Добавить сервер',
        'localTasksPanel.empty_title': 'Нет активных задач',
        'agentReplyBox.steer_placeholder': 'Написать агенту...',
      };
      const { container } = render(
        <TextProvider locale="ru" t={(k) => dict[k] ?? k}>
          <UnifiedSessionsHub
            variant="popover"
            agents={[
              {
                id: 'ag-1',
                name: 'Webbee UI',
                state: 'work',
                surface: 'desktop',
                task: 'Building v0.20.2',
              },
            ]}
            rooms={[]}
            onManageServers={() => {}}
            remote={{ accountOn: true, accountSummary: 'Web panel', routeFor: () => 'Web panel' }}
            renderRemotePanel={(done) => <RemoteControlPanel enabled selectedPlaces={['web']} onDone={done} />}
            serversPanel={<ServersQuickList items={[]} onAdd={async () => ({ ok: true })} />}
            tasksPanel={<LocalTasksPanel items={[]} />}
            renderReplyBox={(sid) => <AgentReplyBox sessionId={sid} onSend={async () => ({ ok: true })} />}
          />
        </TextProvider>
      );

      fireEvent.click(screen.getByTestId('sessions-hub-agent-ag-1'));
      expect(screen.getByPlaceholderText('Написать агенту...')).toBeTruthy();

      fireEvent.click(screen.getByTestId('sessions-hub-tab-tasks'));
      expect(screen.getByText('Нет активных задач')).toBeTruthy();

      fireEvent.click(screen.getByTestId('sessions-hub-tab-servers'));
      expect(screen.getByText('Добавить сервер')).toBeTruthy();

      expect(container.querySelector('[data-testid="unified-sessions-hub"]')).toBeTruthy();
      setTextSource(null);
    });
  });
});
