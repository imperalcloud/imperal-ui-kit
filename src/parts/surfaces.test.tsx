import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { UnifiedSessionsHub } from './components/UnifiedSessionsHub';
import { ByollmQuickControl } from './components/ByollmQuickControl';
import { UnifiedSecurityCenter } from './components/UnifiedSecurityCenter';
import { NotificationBell } from './components/NotificationBell';
import { DecisionCard } from './components/DecisionCard';
import { StartLauncher, StartLauncherHostProvider, type StartLauncherHost } from './components/StartLauncher';
import { DesktopShellProvider, type DesktopShellContextValue } from './components/DesktopShellContext';
import { ChatBubble } from './components/ChatBubble';
import { AgentMessageCard } from './components/AgentMessageCard';
import { AgentActivityGroup, FunctionCallRow } from './components/FunctionCallBlock';
import { UnifiedPromptComposer } from './components/UnifiedPromptComposer';
import { CloudSyncBadge } from './components/CloudSyncBadge';
import type { ConfirmationGate } from './features/verification/types';

/** Presses every enabled button once (a smoke walk over a piece's states: tabs, menus, toggles). */
async function pressAll(container: HTMLElement, rounds = 2) {
  for (let r = 0; r < rounds; r++) {
    for (const b of Array.from(container.querySelectorAll('button:not([disabled])'))) {
      await act(async () => {
        fireEvent.click(b);
      });
    }
  }
}

const gate = {
  confirmation_id: 'c1',
  action: 'delete_file',
  app_id: 'files',
  user_id: 'u1',
  status: 'pending',
  created_at: Math.floor(Date.now() / 1000) - 30,
  requires_panel_release: false,
  params: { path: '/tmp/a.txt' },
} as unknown as ConfirmationGate;

describe('the lifted surfaces draw from host data and survive every press', () => {
  it('UnifiedSessionsHub', async () => {
    const { container } = render(
      <UnifiedSessionsHub
        agents={[]}
        rooms={[]}
        pendingConfirmations={[gate]}
        onDecideConfirmation={async () => ({ ok: true })}
        localWork={{ running: 1, held: 0 }}
        remote={{ accountOn: true, accountSummary: 'on', routeFor: () => null }}
        renderRemotePanel={() => <span>remote</span>}
        serversPanel={<span>servers</span>}
        tasksPanel={<span>tasks</span>}
        variant="page"
      />
    );
    await pressAll(container);
    expect(container.firstChild).toBeTruthy();
  });

  it('ByollmQuickControl', async () => {
    const { container } = render(
      <ByollmQuickControl config={null} onSaveChanges={async () => true} renderConnect={() => <span>connect</span>} />
    );
    await pressAll(container, 1);
    expect(container.firstChild).toBeTruthy();
  });

  it('UnifiedSecurityCenter', async () => {
    const ok = async () => ({ ok: true });
    const { container } = render(
      <UnifiedSecurityCenter
        confirmations={[gate]}
        sessions={[]}
        pendingGateId={null}
        pendingSessionId={null}
        revokingOthers={false}
        approvingDevice={false}
        denyingDevice={false}
        onDecideConfirmation={ok}
        onApproveDeviceCode={ok}
        onDenyDeviceCode={ok}
        onRevokeSession={ok}
        onRevokeOtherSessions={ok}
        variant="page"
      />
    );
    await pressAll(container);
    expect(container.firstChild).toBeTruthy();
  });

  it('NotificationBell lists what the host source gives', async () => {
    const source = {
      list: vi.fn(async () => ({
        available: true,
        unseen: 1,
        items: [{ message: 'Deploy done', timestamp: new Date().toISOString(), extension_id: 'ops', channel: 'bell', chips: [] }],
      })),
      markSeen: vi.fn(async () => ({})),
    };
    const { container } = render(<NotificationBell source={source} soundOn={false} onToggleSound={() => {}} open />);
    await act(async () => {});
    await pressAll(container, 1);
    expect(source.list).toHaveBeenCalled();
  });

  it('DecisionCard decides through the host', async () => {
    const onDecide = vi.fn(async () => ({ ok: true }));
    const { container } = render(<DecisionCard gate={gate} onDecide={onDecide} size="large" canReleaseHere />);
    await pressAll(container, 1);
    expect(container.firstChild).toBeTruthy();
  });

  it('StartLauncher loads from the host source', async () => {
    const source = {
      loadInstalled: vi.fn(async () => []),
      loadStorePage: vi.fn(async () => ({ apps: [], total: 0 })),
      install: vi.fn(async () => ({})),
    };
    const value = {
      apps: [],
      setApps: () => {},
      resolvedTheme: 'dark',
      startLauncherOpen: true,
      setStartLauncherOpen: () => {},
      openExtApp: () => {},
      togglePinnedApp: async () => {},
      user: { id: 'u1', email: 'a@b.c' },
      setActiveNav: () => {},
      triggerNewChat: () => {},
      onToggleTheme: () => {},
      onOpenCloudPanel: () => {},
      openSettingsSection: () => {},
    } as unknown as DesktopShellContextValue;
    const { container } = render(
      <DesktopShellProvider value={value}>
        <StartLauncher source={source} />
      </DesktopShellProvider>
    );
    await act(async () => {});
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'notes' } });
    await pressAll(container, 1);
    expect(source.loadInstalled).toHaveBeenCalled();
  });

  it('StartLauncher runs on a narrow host with no desktop shell', async () => {
    const source = {
      loadInstalled: vi.fn(async () => []),
      loadStorePage: vi.fn(async () => ({ apps: [], total: 0 })),
      install: vi.fn(async () => ({})),
    };
    const host = {
      apps: [],
      setApps: () => {},
      resolvedTheme: 'light',
      startLauncherOpen: true,
      setStartLauncherOpen: () => {},
      user: { id: 'u1', email: 'a@b.c' },
      setActiveNav: () => {},
      triggerNewChat: () => {},
      onToggleTheme: () => {},
      onOpenCloudPanel: () => {},
    } as unknown as StartLauncherHost;
    render(
      <StartLauncherHostProvider value={host}>
        <StartLauncher source={source} />
      </StartLauncherHostProvider>
    );
    await act(async () => {});
    expect(source.loadInstalled).toHaveBeenCalled();
    expect(() => render(<StartLauncher source={source} />)).toThrow(/StartLauncherHostProvider/);
  });

  it('StartLauncher draws only the actions the host has, without key hints when asked', async () => {
    const source = {
      loadInstalled: vi.fn(async () => []),
      loadStorePage: vi.fn(async () => ({ apps: [], total: 0 })),
      install: vi.fn(async () => ({})),
    };
    const host = {
      apps: [],
      setApps: () => {},
      resolvedTheme: 'dark',
      startLauncherOpen: true,
      setStartLauncherOpen: () => {},
      user: { id: 'u1', email: 'a@b.c' },
      setActiveNav: () => {},
    } as unknown as StartLauncherHost;
    const { container } = render(
      <StartLauncherHostProvider value={host}>
        <StartLauncher source={source} shortcuts={false} actions={['nav-conversations', 'nav-settings', 'open-panel']} descriptions={{ 'nav-conversations': 'Chats with Webbee' }} titles={{ 'nav-conversations': 'Conversations' }} systemLabel="Panel space" />
      </StartLauncherHostProvider>
    );
    await act(async () => {});
    const text = container.textContent ?? '';
    expect(text).toContain('Chats with Webbee');
    expect(text).toContain('Panel space');
    expect(text).not.toContain('Webbee Code');
    expect(text).not.toContain('System & Desktop');
    expect(text).not.toContain('panel.imperal.io');
    expect(text).not.toContain('Cloud SSH');
    expect(text).not.toMatch(/⌘1|Ctrl\+1|⌘,|Ctrl\+,/);
    expect([...container.querySelectorAll('span')].some((s) => s.textContent === 'Panel')).toBe(false);
  });

  it('messages, activity and the composer', async () => {
    const { container } = render(
      <div>
        <ChatBubble {...({ role: 'user', content: 'Hello **there**' } as unknown as React.ComponentProps<typeof ChatBubble>)} />
        <ChatBubble {...({ role: 'assistant', content: '# Title\n\n- one\n- two' } as unknown as React.ComponentProps<typeof ChatBubble>)} />
        <AgentMessageCard {...({ content: 'done', text: 'done' } as unknown as React.ComponentProps<typeof AgentMessageCard>)} />
        <FunctionCallRow call={{ id: 'c', tool: 'bash', args: { command: 'ls -la', reasoning: 'look' }, ok: false, output: 'err', diff: '+a\n-b' }} defaultOpen terminal />
        <AgentActivityGroup
          {...({
            entries: [
              { id: '1', kind: 'thinking', text: 'thinking' },
              { id: '2', kind: 'tool', tool: 'read_file', args: { path: 'a.ts' }, ok: true },
              { id: '3', kind: 'status', text: 'ok' },
            ],
            running: true,
          } as unknown as React.ComponentProps<typeof AgentActivityGroup>)}
        />
        <UnifiedPromptComposer
          value="hi"
          onChange={() => {}}
          onSubmit={() => {}}
          placeholder="Ask"
          running
          onStop={() => {}}
          attachments={[{ id: 'a', name: 'a.png', size: 10, status: 'uploading' } as never]}
          queue={[{ id: 'q', text: 'next' } as never]}
          onRemoveQueued={() => {}}
          onClearQueue={() => {}}
        />
        <CloudSyncBadge {...({ state: 'syncing' } as unknown as React.ComponentProps<typeof CloudSyncBadge>)} />
      </div>
    );
    await pressAll(container, 1);
    expect(container.textContent).toContain('Hello');
  });
});
