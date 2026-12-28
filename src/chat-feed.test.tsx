import React, { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import {
  AgentActivityGroup,
  AgentMessageCard,
  ChatAttachmentChips,
  ChatAutomationCard,
  ChatBubble,
  ChatErrorLine,
  ChatFeed,
  ChatFeedSkeleton,
  ChatMessageMetaBar,
  ChatStreamingIndicator,
  ChatSystemMessage,
  GuideDialogueMessage,
  IdChip,
  formatChatSurfaceLabel,
  type ChatFeedItem,
} from './work';
import { ChatFeed as WorkspaceChatFeed } from './workspace';

const here = dirname(fileURLToPath(import.meta.url));

expect.extend({
  toHaveNoViolations(results: { violations: unknown[] }) {
    return {
      pass: results.violations.length === 0,
      message: () => JSON.stringify(results.violations, null, 2),
    };
  },
});

afterEach(() => {
  cleanup();
});

describe('Canonical Adaptive ChatFeed (Panel / Desktop / iOS)', () => {
  it('re-exports the exact same ChatFeed component from both /work and /workspace entrypoints', () => {
    expect(WorkspaceChatFeed).toBe(ChatFeed);
  });

  it('renders declarative items (message, agent, guide, activity, automation, system, error, custom) with Coworking v2 metadata', async () => {
    const onRetry = vi.fn();
    const onOpenRun = vi.fn();
    const onLoadMore = vi.fn();
    const items: ChatFeedItem[] = [
      { id: 'sys-1', kind: 'system', text: 'Today · Shared Project Thread', variant: 'divider' },
      {
        id: 'm-user',
        kind: 'message',
        role: 'user',
        content: 'Check https://api.imperal.io/v1/workspaces/super-long-unbroken-token-without-spaces-0123456789abcdef',
        authorLabel: 'Valentin',
        surfaceBadge: 'ios',
        footer: <span>19:14</span>,
        extra: (
          <ChatAttachmentChips
            items={[
              { id: 'f1', name: 'iphone-17-layout-screenshot-very-long-filename.png', meta: '412 KB' },
              { id: 'f2', name: 'trace.json', meta: '18 KB', onClick: vi.fn() },
            ]}
            align="end"
          />
        ),
      },
      {
        id: 'g-1',
        kind: 'guide',
        text: 'Inspecting https://panel.imperal.io/conversations/very-long-room-identifier-1234567890abcdef and checking viewport widths.',
        phase: 'orient',
        live: true,
      },
      {
        id: 'act-1',
        kind: 'activity',
        defaultOpen: true,
        entries: [
          {
            id: 'e1',
            kind: 'tool',
            tool: 'bash',
            ok: true,
            summary: 'npm run build && npm run check --workspace=@imperal/ui-kit',
            args: { command: 'npm run build && npm run check' },
            output: 'PASS: 0 violations',
            durationMs: 1420,
          },
        ],
      },
      {
        id: 'ag-1',
        kind: 'agent',
        content:
          '[from Webbee-iOS-Coordinator-Session, session marathon-imp_u_tE-J9c_NxX-r898dff28e75e-s3tz8f8, about: 375px adaptive chat verification]\nVerified horizontal bounds at 375px on iPhone 17.',
        time: '19:15',
      },
      {
        id: 'auto-1',
        kind: 'automation',
        title: 'Nightly iOS + Desktop Regression Sweep',
        status: 'completed',
        summary: 'All 375px / 768px / 1440px viewport checks passed with zero horizontal overflow.',
        time: '19:16',
        duration: '42s',
        action: { label: 'Open run', onClick: onOpenRun },
      },
      {
        id: 'm-assistant',
        kind: 'message',
        role: 'assistant',
        authorLabel: 'Webbee',
        surfaceBadge: 'desktop',
        content:
          'Verified the long endpoint [https://api.imperal.io/v1/super-long-link-without-breaks-0123456789](https://api.imperal.io/v1/super-long-link-without-breaks-0123456789) and `inline_unbroken_identifier_token_0123456789abcdef`.\n\n| Surface | Viewport | Overflow |\n| --- | --- | --- |\n| iOS | 375px | 0px |\n| Desktop | 1440px | 0px |\n\n```ts\nexport const VERY_LONG_TOKEN = "https://api.imperal.io/v1/workspaces/0123456789abcdef0123456789abcdef";\n```',
        footer: <span>19:17</span>,
      },
      {
        id: 'err-1',
        kind: 'error',
        text: 'Gateway timeout on https://gateway.imperal.io/v2/stream/unbroken-session-id-0123456789abcdef0123456789',
        action: { label: 'Retry', onClick: onRetry },
      },
      {
        id: 'custom-1',
        kind: 'custom',
        render: () => <div data-testid="custom-feed-item">Custom decision slot</div>,
      },
    ];

    const { container } = render(
      <ChatFeed
        items={items}
        layout="workspace"
        density="default"
        insetTop
        insetBottom
        safeArea
        hasMore
        onLoadMore={onLoadMore}
        streaming={{ label: 'Webbee is verifying layout…' }}
        headerSlot={<ChatSystemMessage text="Shared room: Valentin + Webbee" variant="notice" />}
      />,
    );

    const feed = screen.getByTestId('chat-feed');
    expect(feed.className).toContain('imp-chat-feed--workspace');
    expect(feed.className).toContain('imp-chat-feed--inset-top');
    expect(feed.className).toContain('imp-chat-feed--inset-bottom');
    expect(feed.className).toContain('imp-chat-feed--safe-area');

    // Coworking v2 metadata badges
    const metaBars = screen.getAllByTestId('chat-message-meta-bar');
    expect(metaBars.length).toBe(2);
    expect(metaBars[0].textContent).toContain('Valentin');
    expect(metaBars[0].textContent).toContain('iOS');
    expect(metaBars[1].textContent).toContain('Webbee');
    expect(metaBars[1].textContent).toContain('Desktop');

    // Load more pagination button
    fireEvent.click(screen.getByTestId('chat-feed-load-more'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    // Automation action & Error retry action
    fireEvent.click(screen.getByRole('button', { name: 'Open run' }));
    expect(onOpenRun).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    // Custom item & streaming indicator
    expect(screen.getByTestId('custom-feed-item').textContent).toBe('Custom decision slot');
    expect(screen.getByTestId('chat-streaming-indicator').textContent).toContain('Webbee is verifying layout…');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('supports composable children mode, loading skeleton, empty state, and jump-to-bottom button', () => {
    const scrollRef = createRef<HTMLDivElement>();
    const { rerender } = render(<ChatFeed loading skeletonRows={4} />);
    expect(screen.getByTestId('chat-feed-skeleton')).toBeTruthy();

    rerender(<ChatFeed emptyState={<span>Start a conversation</span>} />);
    expect(screen.getByTestId('chat-feed-empty').textContent).toContain('Start a conversation');

    rerender(
      <ChatFeed scrollRef={scrollRef} resetKey="conv-1">
        <ChatBubble role="user" content="Hello from children mode" />
        <ChatBubble role="assistant" content="Hi Valentin!" />
      </ChatFeed>,
    );

    const scrollEl = scrollRef.current!;
    Object.defineProperty(scrollEl, 'scrollHeight', { value: 1600, configurable: true });
    Object.defineProperty(scrollEl, 'clientHeight', { value: 600, configurable: true });
    Object.defineProperty(scrollEl, 'scrollTop', { value: 100, writable: true, configurable: true });
    scrollEl.scrollTo = vi.fn();

    fireEvent.scroll(scrollEl);
    const jumpBtn = screen.getByTestId('chat-feed-jump-bottom');
    expect(jumpBtn).toBeTruthy();

    fireEvent.click(jumpBtn);
    expect(scrollEl.scrollTo).toHaveBeenCalledWith({ top: 1600, behavior: 'smooth' });
    expect(screen.queryByTestId('chat-feed-jump-bottom')).toBeNull();
  });

  it('resolves all canonical Coworking v2 surface badge labels cleanly', () => {
    expect(formatChatSurfaceLabel('web')).toBe('Web');
    expect(formatChatSurfaceLabel('web_panel')).toBe('Web');
    expect(formatChatSurfaceLabel('desktop')).toBe('Desktop');
    expect(formatChatSurfaceLabel('ios')).toBe('iOS');
    expect(formatChatSurfaceLabel('mobile')).toBe('iOS');
    expect(formatChatSurfaceLabel('terminal')).toBe('Terminal');
    expect(formatChatSurfaceLabel('telegram')).toBe('Telegram');
    expect(formatChatSurfaceLabel('automation')).toBe('Automation');
    expect(formatChatSurfaceLabel('mcp')).toBe('MCP');
    expect(formatChatSurfaceLabel('CustomSurface')).toBe('CustomSurface');
    expect(formatChatSurfaceLabel(undefined)).toBe('');
  });

  it('enforces hard 375px anti-overflow classes on ChatBubble, AgentMessageCard, ChatErrorLine, GuideDialogueMessage, ActivityGroup, IdChip, and chat-feed.css', () => {
    render(
      <div>
        <ChatMessageMetaBar authorLabel="Valentin" surfaceBadge="telegram" align="end" />
        <ChatBubble role="user" testId="chat-message-user" content="https://example.com/unbroken-very-long-url" />
        <AgentMessageCard content="[from Agent, session imp_session_0123456789abcdef]\nDone" />
        <ChatErrorLine text="https://example.com/error-token-0123456789abcdef" />
        <GuideDialogueMessage text="Checking layout" />
        <AgentActivityGroup
          entries={[{ id: '1', kind: 'tool', tool: 'read_file', ok: true, summary: 'src/chat-feed.css' }]}
        />
        <IdChip id="marathon-imp_u_tE-J9c_NxX-r898dff28e75e-s3tz8f8" />
        <ChatAutomationCard title="Sync" status="running" />
        <ChatStreamingIndicator />
        <ChatFeedSkeleton rows={2} />
      </div>,
    );

    const userRow = screen.getByTestId('chat-message-user');
    expect(userRow.className).toContain('min-w-0');
    expect(userRow.className).toContain('max-w-full');

    const agentCard = screen.getByTestId('agent-message-card');
    expect(agentCard.className).toContain('max-w-full');
    expect(agentCard.className).toContain('overflow-hidden');

    const errorBox = screen.getByTestId('chat-error');
    expect(errorBox.className).toContain('min-w-0');
    expect(errorBox.className).toContain('max-w-full');
    expect(errorBox.className).toContain('overflow-hidden');

    const guideMsg = screen.getByTestId('guide-dialogue-message');
    expect(guideMsg.className).toContain('min-w-0');
    expect(guideMsg.className).toContain('max-w-full');

    const activity = screen.getByTestId('codex-activity-group');
    expect(activity.className).toContain('min-w-0');
    expect(activity.className).toContain('max-w-full');

    const idChip = screen.getByTestId('id-chip');
    expect(idChip.className).toContain('min-w-0');
    expect(idChip.className).toContain('max-w-full');
    expect(idChip.className).toContain('overflow-hidden');

    const css = readFileSync(resolve(here, 'chat-feed.css'), 'utf8');
    expect(css).toMatch(/\.imp-chat-feed-scroll\s*\{[^}]*overflow-x:\s*hidden/);
    expect(css).toMatch(/\.imp-chat-item\s*\{[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.imp-chat-item\s*\{[^}]*max-width:\s*100%/);
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
    expect(css).toMatch(/safe-area-inset-bottom/);
    expect(css).toMatch(/scroll-padding-top:\s*var\(--imp-chat-inset-top/);
    expect(css).toMatch(/scroll-padding-bottom:\s*var\(--imp-chat-inset-bottom/);
    expect(css).toMatch(/--imp-chat-jump-bottom/);
    // Zero raw hex or rgb colors in chat-feed.css
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(/);
  });
});
