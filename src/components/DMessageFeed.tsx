'use client';

import React, { useState } from 'react';
import { Bot, ChevronDown, ChevronRight, FileText, Loader2, Terminal, User } from 'lucide-react';
import type { UIAction, UIComponent, UINode } from '../types';
import { DeclarativeRenderer } from '../DeclarativeRenderer';
import { useImperalUI, useUIAction } from '../ImperalUIProvider';
import MarkdownMessage from './MarkdownMessage';

export type FeedMessageKind = 'request' | 'steer' | 'agent' | 'final' | 'tool' | 'note';

export interface FeedMessage {
  id: string;
  seq?: number;
  role: 'user' | 'assistant';
  kind?: FeedMessageKind;
  surface?: string;
  author_name?: string;
  content: string;
  ts: string;
  cards?: UINode[];
}

export interface MessageFeedProps {
  conversation_id?: string;
  messages?: FeedMessage[];
  has_more?: boolean;
  next_before_seq?: number | null;
  loading_more?: boolean;
  on_load_more?: UIAction;
}

function formatIsoTime(ts: string, locale: string): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  try {
    return d.toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d.toISOString().slice(11, 16);
  }
}

function summarizeContent(content: string, maxLen = 88): string {
  const singleLine = content.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= maxLen) return singleLine;
  return `${singleLine.slice(0, maxLen - 1)}…`;
}

function formatSurfaceLabel(surface: string | undefined, locale: string): string {
  if (!surface) return '';
  const key = surface.toLowerCase();
  if (locale === 'ru') {
    if (key === 'terminal') return 'Терминал';
    if (key === 'panel') return 'Панель';
    if (key === 'telegram') return 'Telegram';
    if (key === 'desktop') return 'Десктоп';
    if (key === 'mcp') return 'MCP';
  } else {
    if (key === 'terminal') return 'Terminal';
    if (key === 'panel') return 'Panel';
    if (key === 'telegram') return 'Telegram';
    if (key === 'desktop') return 'Desktop';
    if (key === 'mcp') return 'MCP';
  }
  return surface;
}

interface ServiceBlockProps {
  msg: FeedMessage;
  kind: 'tool' | 'note';
  locale: string;
  label: string;
  onAction?: Parameters<UIComponent>[0]['onAction'];
}

const CollapsedServiceBlock: React.FC<ServiceBlockProps> = ({ msg, kind, locale, label, onAction }) => {
  const [expanded, setExpanded] = useState(false);
  const Icon = kind === 'tool' ? Terminal : FileText;
  const preview = summarizeContent(msg.content);
  const time = formatIsoTime(msg.ts, locale);
  const surfaceText = formatSurfaceLabel(msg.surface, locale);

  return (
    <div
      data-testid={`feed-message-${msg.id}`}
      data-message-kind={kind}
      data-message-layout="service"
      data-collapsed={expanded ? 'false' : 'true'}
      className="rounded-lg border imp-d-bd bg-[var(--imp-msg-tool-bg,var(--imp-ws-bg-surface))] imp-d-tx-m"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="imp-touch-target focus-ring flex w-full min-h-[36px] items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors imp-d-hv-bg rounded-lg"
      >
        {expanded ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 imp-d-tx-m" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 imp-d-tx-m" aria-hidden="true" />
        )}
        <Icon className="h-3.5 w-3.5 shrink-0 imp-d-tx-m" aria-hidden="true" />
        <span className="shrink-0 font-medium imp-d-tx">{label}</span>
        {msg.author_name && (
          <span className="shrink-0 imp-d-tx-m">· {msg.author_name}</span>
        )}
        {!expanded && preview && (
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] imp-d-tx-m">
            {preview}
          </span>
        )}
        {expanded && <span className="flex-1" />}
        {surfaceText && (
          <span className="shrink-0 rounded imp-d-bg-c px-1.5 py-0.5 text-[10px] imp-d-tx-m">
            {surfaceText}
          </span>
        )}
        {time && (
          <time dateTime={msg.ts} className="shrink-0 text-[11px] tabular-nums imp-d-tx-m">
            {time}
          </time>
        )}
      </button>

      {expanded && (
        <div className="border-t imp-d-bd px-3 py-2.5 text-xs imp-d-tx">
          {msg.content && <MarkdownMessage content={msg.content} />}
          {Array.isArray(msg.cards) && msg.cards.length > 0 && (
            <div className="mt-2.5 flex flex-col gap-2">
              {msg.cards.map((card, idx) => (
                <DeclarativeRenderer key={card.id ?? card.key ?? `${msg.id}-card-${idx}`} node={card} onAction={onAction} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const DMessageFeed: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const action = useUIAction(onAction);
  const {
    conversation_id,
    messages = [],
    has_more = false,
    next_before_seq = null,
    loading_more = false,
    on_load_more,
  } = node.props as MessageFeedProps;

  const busyLoadMore = loading_more || action.pending;

  const handleLoadMore = () => {
    if (!on_load_more || busyLoadMore) return;
    const nextParams: Record<string, unknown> = {
      ...(on_load_more.params ?? {}),
      before_seq: next_before_seq,
    };
    if (conversation_id !== undefined) {
      nextParams.conversation_id = conversation_id;
    }
    void action.run({ ...on_load_more, params: nextParams });
  };

  return (
    <section
      data-testid="message-feed"
      data-conversation-id={conversation_id ?? ''}
      aria-label={ui.locale === 'ru' ? 'Лента сообщений' : 'Message feed'}
      className="flex flex-col gap-3 min-w-0"
    >
      {has_more && (
        <div className="flex justify-center">
          <button
            type="button"
            data-testid="messagefeed-load-more"
            data-size="sm"
            disabled={busyLoadMore || !on_load_more}
            aria-busy={busyLoadMore}
            onClick={handleLoadMore}
            className="button-base button-secondary text-xs"
          >
            {busyLoadMore && <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            <span>{busyLoadMore ? ui.messages.loading : ui.messages.loadMore}</span>
          </button>
        </div>
      )}

      {Boolean(action.error) && (
        <div role="alert" className="rounded-lg bg-[var(--imp-status-fail-bg)] px-3 py-2 text-xs text-[var(--imp-status-fail-ink)]">
          {action.error instanceof Error ? action.error.message : ui.messages.sectionFailed}
        </div>
      )}

      {messages.length === 0 ? (
        <div
          data-testid="messagefeed-empty"
          className="imp-d-card px-4 py-8 text-center text-sm imp-d-tx-m"
        >
          {ui.messages.noData}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {messages.map((msg) => {
            const kind = msg.kind;
            // Rule 1 (v2.1 Fix 6): tool and note are never human user bubbles — always collapsed service blocks
            if (kind === 'tool' || kind === 'note') {
              return (
                <CollapsedServiceBlock
                  key={msg.id}
                  msg={msg}
                  kind={kind}
                  locale={ui.locale}
                  label={kind === 'tool' ? ui.messages.toolStep : ui.messages.noteItem}
                  onAction={onAction}
                />
              );
            }

            const time = formatIsoTime(msg.ts, ui.locale);
            const surfaceText = formatSurfaceLabel(msg.surface, ui.locale);

            // Rule 2 (v2.1 Fix 6): kind === 'agent' is another agent's message, NOT a human user bubble
            if (kind === 'agent') {
              return (
                <article
                  key={msg.id}
                  data-testid={`feed-message-${msg.id}`}
                  data-message-kind="agent"
                  data-message-layout="agent"
                  className="imp-d-panel px-4 py-3 imp-d-tx"
                >
                  <header className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-md imp-d-bg-sel px-1.5 py-0.5 font-medium imp-d-tx-act">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ui.messages.agentMessage}</span>
                    </span>
                    {msg.author_name && (
                      <span className="font-semibold imp-d-tx">{msg.author_name}</span>
                    )}
                    {surfaceText && (
                      <span className="rounded imp-d-bg-c px-1.5 py-0.5 text-[11px] imp-d-tx-m">
                        {surfaceText}
                      </span>
                    )}
                    {time && (
                      <time dateTime={msg.ts} className="ml-auto text-[11px] tabular-nums imp-d-tx-m">
                        {time}
                      </time>
                    )}
                  </header>
                  {msg.content && <MarkdownMessage content={msg.content} />}
                  {Array.isArray(msg.cards) && msg.cards.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2.5">
                      {msg.cards.map((card, idx) => (
                        <DeclarativeRenderer
                          key={card.id ?? card.key ?? `${msg.id}-card-${idx}`}
                          node={card}
                          onAction={onAction}
                        />
                      ))}
                    </div>
                  )}
                </article>
              );
            }

            const isHuman = msg.role === 'user';

            if (isHuman) {
              return (
                <article
                  key={msg.id}
                  data-testid={`feed-message-${msg.id}`}
                  data-message-kind={kind ?? 'user'}
                  data-message-layout="user"
                  className="ml-auto w-full max-w-[92%] sm:max-w-[85%] rounded-2xl bg-[var(--imp-msg-user-bg,var(--imp-ws-bg-surface))] px-4 py-3 imp-d-tx"
                >
                  <header className="mb-1 flex flex-wrap items-center gap-2 text-xs imp-d-tx-m">
                    <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-medium imp-d-tx">
                      {msg.author_name ?? (ui.locale === 'ru' ? 'Вы' : 'You')}
                    </span>
                    {surfaceText && (
                      <span className="rounded imp-d-bg-c px-1.5 py-0.5 text-[10px]">
                        {surfaceText}
                      </span>
                    )}
                    {time && (
                      <time dateTime={msg.ts} className="ml-auto text-[11px] tabular-nums">
                        {time}
                      </time>
                    )}
                  </header>
                  {msg.content && <MarkdownMessage content={msg.content} />}
                  {Array.isArray(msg.cards) && msg.cards.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2.5">
                      {msg.cards.map((card, idx) => (
                        <DeclarativeRenderer
                          key={card.id ?? card.key ?? `${msg.id}-card-${idx}`}
                          node={card}
                          onAction={onAction}
                        />
                      ))}
                    </div>
                  )}
                </article>
              );
            }

            // Assistant reply (role === 'assistant', kind absent or 'final')
            return (
              <article
                key={msg.id}
                data-testid={`feed-message-${msg.id}`}
                data-message-kind={kind ?? 'assistant'}
                data-message-layout="assistant"
                className="w-full rounded-2xl bg-[var(--imp-msg-agent-bg,var(--imp-ws-bg-surface))] px-4 py-3 imp-d-tx"
              >
                <header className="mb-1.5 flex flex-wrap items-center gap-2 text-xs imp-d-tx-m">
                  <span className="font-semibold imp-d-tx">
                    {msg.author_name ?? 'Webbee'}
                  </span>
                  {surfaceText && (
                    <span className="rounded imp-d-bg-c px-1.5 py-0.5 text-[10px]">
                      {surfaceText}
                    </span>
                  )}
                  {time && (
                    <time dateTime={msg.ts} className="ml-auto text-[11px] tabular-nums">
                      {time}
                    </time>
                  )}
                </header>
                {msg.content && <MarkdownMessage content={msg.content} />}
                {Array.isArray(msg.cards) && msg.cards.length > 0 && (
                  <div className="mt-3 flex flex-col gap-2.5">
                    {msg.cards.map((card, idx) => (
                      <DeclarativeRenderer
                        key={card.id ?? card.key ?? `${msg.id}-card-${idx}`}
                        node={card}
                        onAction={onAction}
                      />
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
