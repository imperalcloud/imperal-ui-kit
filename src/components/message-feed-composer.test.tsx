import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeclarativeRenderer, ImperalUIProvider, type UIAction, type UINode } from '../index';

afterEach(cleanup);

function renderNode(
  node: UINode,
  onAction?: (action: UIAction) => Promise<void> | void,
  locale: 'ru' | 'en' = 'ru',
) {
  return render(
    <ImperalUIProvider locale={locale} onAction={onAction ?? vi.fn()}>
      <DeclarativeRenderer node={node} onAction={onAction} />
    </ImperalUIProvider>,
  );
}

describe('DMessageFeed (Part 1 contract)', () => {
  it('renders human bubbles, assistant markdown, collapsed tool/note service blocks, and distinct agent blocks', () => {
    renderNode({
      type: 'messagefeed',
      props: {
        conversation_id: 'conv-101',
        messages: [
          {
            id: 'm-user',
            seq: 1,
            role: 'user',
            kind: 'request',
            surface: 'panel',
            author_name: 'Владелец',
            content: 'Собери ленту сообщений по контракту v2.1',
            ts: '2026-12-01T00:50:00Z',
          },
          {
            id: 'm-tool',
            seq: 2,
            role: 'user',
            kind: 'tool',
            surface: 'terminal',
            content: '[tool_result] npm test -> 153 passed',
            ts: '2026-12-01T00:51:00Z',
          },
          {
            id: 'm-note',
            seq: 3,
            role: 'user',
            kind: 'note',
            content: 'Служебная заметка журнала ядра',
            ts: '2026-12-01T00:51:30Z',
          },
          {
            id: 'm-agent',
            seq: 4,
            role: 'assistant',
            kind: 'agent',
            surface: 'mcp',
            author_name: 'Claude (ядро и шлюз)',
            content: 'Контракт v2.1 проверен, можно переходить к Шагу 2.',
            ts: '2026-12-01T00:52:00Z',
          },
          {
            id: 'm-final',
            seq: 5,
            role: 'assistant',
            kind: 'final',
            surface: 'terminal',
            author_name: 'Webbee',
            content: 'Готово! **Markdown** работает и `<script>alert(1)</script>` не исполняется.',
            ts: '2026-12-01T00:53:00Z',
            cards: [
              {
                type: 'alert',
                props: {
                  title: 'Проверка пройдена',
                  message: 'Все карточки внутри сообщения рендерятся декларативно.',
                  variant: 'success',
                },
              },
            ],
          },
        ],
      },
    });

    // User message rendered as human bubble
    const userMsg = screen.getByTestId('feed-message-m-user');
    expect(userMsg.getAttribute('data-message-layout')).toBe('user');
    expect(screen.getByText('Собери ленту сообщений по контракту v2.1')).toBeTruthy();

    // Tool and note messages are collapsed service blocks (NOT human bubbles)
    const toolMsg = screen.getByTestId('feed-message-m-tool');
    expect(toolMsg.getAttribute('data-message-layout')).toBe('service');
    expect(toolMsg.getAttribute('data-collapsed')).toBe('true');
    const toolToggle = toolMsg.querySelector('button');
    expect(toolToggle?.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toolToggle!);
    expect(toolMsg.getAttribute('data-collapsed')).toBe('false');
    expect(toolToggle?.getAttribute('aria-expanded')).toBe('true');

    const noteMsg = screen.getByTestId('feed-message-m-note');
    expect(noteMsg.getAttribute('data-message-layout')).toBe('service');
    expect(noteMsg.getAttribute('data-collapsed')).toBe('true');

    // Agent message rendered as distinct agent block (not user bubble)
    const agentMsg = screen.getByTestId('feed-message-m-agent');
    expect(agentMsg.getAttribute('data-message-layout')).toBe('agent');
    expect(screen.getByText('Claude (ядро и шлюз)')).toBeTruthy();
    expect(screen.getByText('MCP')).toBeTruthy();

    // Final assistant reply renders markdown + nested declarative cards
    const finalMsg = screen.getByTestId('feed-message-m-final');
    expect(finalMsg.getAttribute('data-message-layout')).toBe('assistant');
    expect(finalMsg.querySelector('strong')?.textContent).toBe('Markdown');
    expect(finalMsg.querySelector('script')).toBeNull();
    expect(screen.getByText('Проверка пройдена')).toBeTruthy();
  });

  it('dispatches message.load_more with conversation_id and before_seq = next_before_seq', async () => {
    const onAction = vi.fn().mockResolvedValue(undefined);
    renderNode(
      {
        type: 'messagefeed',
        props: {
          conversation_id: 'conv-42',
          has_more: true,
          next_before_seq: 19,
          messages: [
            {
              id: 'm-20',
              seq: 20,
              role: 'assistant',
              content: 'Последний ответ',
              ts: '2026-12-01T00:58:20Z',
            },
          ],
          on_load_more: {
            action: 'message.load_more',
            params: { source: 'panel' },
          },
        },
      },
      onAction,
    );

    const btn = screen.getByTestId('messagefeed-load-more') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);

    await waitFor(() => {
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'message.load_more',
          params: expect.objectContaining({
            source: 'panel',
            conversation_id: 'conv-42',
            before_seq: 19,
          }),
        }),
      );
    });
  });

  it('renders empty state and loading_more disabled button', () => {
    renderNode({
      type: 'messagefeed',
      props: {
        messages: [],
        has_more: true,
        loading_more: true,
        on_load_more: { action: 'message.load_more' },
      },
    });

    expect(screen.getByTestId('messagefeed-empty')).toBeTruthy();
    const btn = screen.getByTestId('messagefeed-load-more') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
  });
});

describe('DMessageComposer (Part 1 contract)', () => {
  it('sends trimmed text on Enter, keeps newline on Shift+Enter, and clears after success', async () => {
    const onAction = vi.fn().mockResolvedValue(undefined);
    renderNode(
      {
        type: 'messagecomposer',
        props: {
          placeholder: 'Ответить в разговор…',
          on_send: {
            action: 'message.send',
            params: { conversation_id: 'conv-7' },
          },
        },
      },
      onAction,
    );

    const textarea = screen.getByTestId('composer-textarea') as HTMLTextAreaElement;
    const sendBtn = screen.getByTestId('composer-send') as HTMLButtonElement;
    expect(sendBtn.disabled).toBe(true);

    // Shift+Enter should NOT submit
    fireEvent.change(textarea, { target: { value: 'Строка 1' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onAction).not.toHaveBeenCalled();

    // Enter submits trimmed text
    fireEvent.change(textarea, { target: { value: '  Привет, ядро!  ' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    await waitFor(() => {
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'message.send',
          params: {
            conversation_id: 'conv-7',
            content: 'Привет, ядро!',
          },
        }),
      );
    });

    await waitFor(() => {
      expect(textarea.value).toBe('');
    });
  });

  it('preserves text and shows error when on_send rejects', async () => {
    const onAction = vi.fn().mockRejectedValue(new Error('Gateway timeout'));
    renderNode(
      {
        type: 'messagecomposer',
        props: {
          on_send: { action: 'message.send' },
        },
      },
      onAction,
    );

    const textarea = screen.getByTestId('composer-textarea') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Важное сообщение' } });
    fireEvent.click(screen.getByTestId('composer-send'));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Gateway timeout');
    });
    expect(textarea.value).toBe('Важное сообщение');
  });

  it('supports attachments when allow_attachments=true and respects disabled/sending states', async () => {
    const onAction = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <ImperalUIProvider locale="ru" onAction={onAction}>
        <DeclarativeRenderer
          node={{
            type: 'messagecomposer',
            props: {
              allow_attachments: true,
              on_send: { action: 'message.send' },
            },
          }}
          onAction={onAction}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByTestId('composer-attach')).toBeTruthy();
    const fileInput = screen.getByTestId('composer-file-input') as HTMLInputElement;
    const file = new File(['hello'], 'report.md', { type: 'text/markdown' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByTestId('composer-attachments').textContent).toContain('report.md');

    fireEvent.click(screen.getByTestId('composer-send'));

    await waitFor(() => {
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'message.send',
          params: expect.objectContaining({
            content: '',
            attachments: [{ name: 'report.md', size: 5, type: 'text/markdown' }],
          }),
        }),
      );
    });

    // Disabled & sending states
    rerender(
      <ImperalUIProvider locale="ru" onAction={onAction}>
        <DeclarativeRenderer
          node={{
            type: 'messagecomposer',
            props: {
              sending: true,
              on_send: { action: 'message.send' },
            },
          }}
          onAction={onAction}
        />
      </ImperalUIProvider>,
    );

    expect((screen.getByTestId('composer-textarea') as HTMLTextAreaElement).disabled).toBe(true);
    const sendingBtn = screen.getByTestId('composer-send') as HTMLButtonElement;
    expect(sendingBtn.disabled).toBe(true);
    expect(sendingBtn.getAttribute('aria-busy')).toBe('true');
  });
});
