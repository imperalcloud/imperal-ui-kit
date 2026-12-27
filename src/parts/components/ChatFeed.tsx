import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Loader2,
  Paperclip,
  XCircle,
} from 'lucide-react';
import { useStickToBottom } from '../lib/stickToBottom';
import { tx } from '../lib/i18n';
import { ChatBubble, type ChatBubbleProps } from './ChatBubble';
import { AgentMessageCard } from './AgentMessageCard';
import {
  AgentActivityGroup,
  GuideDialogueMessage,
  type ActivityGroupEntry,
} from './FunctionCallBlock';
import { ChatErrorLine } from './ChatErrorLine';
import {
  ChatMessageMetaBar,
  formatChatSurfaceLabel,
  type ChatMessageMetaBarProps,
  type ChatMessageSurface,
} from './ChatMessageMetaBar';

export {
  ChatMessageMetaBar,
  formatChatSurfaceLabel,
  type ChatMessageMetaBarProps,
  type ChatMessageSurface,
};

export type ChatFeedLayout = 'standard' | 'workspace' | 'full';
export type ChatFeedDensity = 'compact' | 'default' | 'roomy';

/* ─── Base Item Wrapper (Hard 375px anti-overflow boundary) ──────────────── */

export interface ChatFeedItemWrapperProps {
  children: React.ReactNode;
  className?: string;
  testId?: string;
}

export const ChatFeedItemWrapper: React.FC<ChatFeedItemWrapperProps> = ({
  children,
  className,
  testId,
}) => (
  <div
    data-testid={testId}
    className={className ? `imp-chat-item ${className}` : 'imp-chat-item'}
  >
    {children}
  </div>
);

/* ─── Adaptive Attachment / File Chips Strip ─────────────────────────────── */

export interface ChatAttachmentChipItem {
  id: string;
  name: string;
  meta?: string;
  icon?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  title?: string;
  testId?: string;
}

export interface ChatAttachmentChipsProps {
  items: readonly ChatAttachmentChipItem[];
  /** `wrap` (default) wraps cleanly onto multiple lines; `scroll` enables strictly local horizontal scroll. */
  overflow?: 'wrap' | 'scroll';
  align?: 'start' | 'end';
  className?: string;
  testId?: string;
}

export const ChatAttachmentChips: React.FC<ChatAttachmentChipsProps> = ({
  items,
  overflow = 'wrap',
  align = 'start',
  className,
  testId = 'chat-attachment-chips',
}) => {
  if (!items.length) return null;
  const cls = [
    'imp-chat-chips',
    overflow === 'scroll' ? 'imp-chat-chips--scroll' : '',
    align === 'end' ? 'imp-chat-chips--end' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div data-testid={testId} className={cls}>
      {items.map((item) => {
        const icon = item.icon ?? <Paperclip className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />;
        const body = (
          <>
            {icon}
            <span className="imp-chat-chip-label">{item.name}</span>
            {item.meta ? <span className="imp-chat-chip-meta">{item.meta}</span> : null}
          </>
        );
        if (item.href) {
          return (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              title={item.title ?? item.name}
              data-testid={item.testId}
              className="imp-chat-chip imp-chat-chip--interactive"
            >
              {body}
            </a>
          );
        }
        if (item.onClick) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              title={item.title ?? item.name}
              data-testid={item.testId}
              className="imp-chat-chip imp-chat-chip--interactive"
            >
              {body}
            </button>
          );
        }
        return (
          <span
            key={item.id}
            title={item.title ?? item.name}
            data-testid={item.testId}
            className="imp-chat-chip"
          >
            {body}
          </span>
        );
      })}
    </div>
  );
};

/* ─── Canonical Automation Run Card ──────────────────────────────────────── */

export type ChatAutomationStatus = 'running' | 'completed' | 'failed' | 'queued';

export interface ChatAutomationCardProps {
  title: string;
  status: ChatAutomationStatus;
  statusLabel?: string;
  summary?: string;
  time?: string;
  duration?: string;
  meta?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  children?: React.ReactNode;
  className?: string;
  testId?: string;
}

export const ChatAutomationCard: React.FC<ChatAutomationCardProps> = ({
  title,
  status,
  statusLabel,
  summary,
  time,
  duration,
  meta,
  action,
  children,
  className,
  testId = 'chat-automation-card',
}) => {
  const statusIcon =
    status === 'running' ? (
      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-primary" aria-hidden="true" />
    ) : status === 'completed' ? (
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
    ) : status === 'failed' ? (
      <XCircle className="h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
    ) : (
      <Clock className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
    );

  const badgeText =
    statusLabel ??
    (status === 'running'
      ? tx('functionCallBlock.running')
      : status === 'completed'
        ? tx('chatFeed.status_completed')
        : status === 'failed'
          ? tx('agentDirectory.failed')
          : tx('chatFeed.status_queued'));

  return (
    <article
      data-testid={testId}
      data-automation-status={status}
      className={['imp-chat-automation', `imp-chat-automation--${status}`, className ?? '']
        .filter(Boolean)
        .join(' ')}
    >
      <div className="imp-chat-automation-head">
        <div className="imp-chat-automation-title-wrap">
          <Bot className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="imp-chat-automation-title">{title}</span>
        </div>
        <span className={`imp-chat-automation-badge imp-chat-automation-badge--${status}`}>
          {statusIcon}
          <span>{badgeText}</span>
        </span>
      </div>

      {summary ? <div className="imp-chat-automation-summary">{summary}</div> : null}
      {children ? <div className="imp-chat-automation-body">{children}</div> : null}

      {(time || duration || meta || action) ? (
        <div className="imp-chat-automation-footer">
          <div className="imp-chat-automation-meta">
            {time ? <span>{time}</span> : null}
            {duration ? <span className="tabular-nums">{duration}</span> : null}
            {meta}
          </div>
          {action ? (
            <button
              type="button"
              onClick={action.onClick}
              className="imp-chat-automation-action"
            >
              {action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
};

/* ─── System / Date Divider Message ──────────────────────────────────────── */

export interface ChatSystemMessageProps {
  text: string;
  /** `divider` renders a centered date/session rule; `notice` renders a quiet subtle notice pill. */
  variant?: 'divider' | 'notice';
  icon?: React.ReactNode;
  className?: string;
  testId?: string;
}

export const ChatSystemMessage: React.FC<ChatSystemMessageProps> = ({
  text,
  variant = 'divider',
  icon,
  className,
  testId = 'chat-system-message',
}) => {
  if (variant === 'notice') {
    return (
      <div
        data-testid={testId}
        data-system-variant="notice"
        className={['imp-chat-system-notice', className ?? ''].filter(Boolean).join(' ')}
      >
        {icon ?? <Info className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />}
        <span className="imp-chat-system-text">{text}</span>
      </div>
    );
  }
  return (
    <div
      data-testid={testId}
      data-system-variant="divider"
      role="separator"
      aria-label={text}
      className={['imp-chat-system-divider', className ?? ''].filter(Boolean).join(' ')}
    >
      <span className="imp-chat-system-line" aria-hidden="true" />
      <span className="imp-chat-system-label">{text}</span>
      <span className="imp-chat-system-line" aria-hidden="true" />
    </div>
  );
};

/* ─── Streaming / Thinking Indicator ─────────────────────────────────────── */

export interface ChatStreamingIndicatorProps {
  label?: string;
  className?: string;
  testId?: string;
}

export const ChatStreamingIndicator: React.FC<ChatStreamingIndicatorProps> = ({
  label,
  className,
  testId = 'chat-streaming-indicator',
}) => (
  <div
    role="status"
    aria-live="polite"
    data-testid={testId}
    className={['imp-chat-streaming', className ?? ''].filter(Boolean).join(' ')}
  >
    <span className="imp-chat-streaming-dots" aria-hidden="true">
      <span className="imp-chat-streaming-dot" />
      <span className="imp-chat-streaming-dot" />
      <span className="imp-chat-streaming-dot" />
    </span>
    <span className="imp-chat-streaming-label">{label ?? tx('chatFeed.streaming')}</span>
  </div>
);

/* ─── Feed Loading Skeleton ──────────────────────────────────────────────── */

export interface ChatFeedSkeletonProps {
  rows?: number;
  className?: string;
  testId?: string;
}

export const ChatFeedSkeleton: React.FC<ChatFeedSkeletonProps> = ({
  rows = 3,
  className,
  testId = 'chat-feed-skeleton',
}) => {
  const count = Math.max(1, Math.min(8, rows));
  return (
    <div
      role="status"
      aria-label={tx('chatFeed.loading')}
      data-testid={testId}
      className={['imp-chat-skeleton', className ?? ''].filter(Boolean).join(' ')}
    >
      {Array.from({ length: count }).map((_, idx) => {
        const isUser = idx % 2 === 0;
        return (
          <div
            key={idx}
            className={`imp-chat-skeleton-row ${isUser ? 'imp-chat-skeleton-row--user' : ''}`}
          >
            {isUser ? (
              <div className="imp-chat-skeleton-bubble" />
            ) : (
              <>
                <div className="imp-chat-skeleton-bar" style={{ width: '92%' }} />
                <div className="imp-chat-skeleton-bar" style={{ width: '76%' }} />
                <div className="imp-chat-skeleton-bar" style={{ width: '54%' }} />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ─── Declarative Feed Item Union ────────────────────────────────────────── */

export type ChatFeedItem =
  | ({ id: string; kind: 'message' } & Omit<ChatBubbleProps, 'testId'> & { testId?: string })
  | {
      id: string;
      kind: 'agent';
      content: string;
      time?: string;
      direction?: 'in' | 'out';
      to?: string;
    }
  | {
      id: string;
      kind: 'guide';
      text: string;
      phase?: string;
      live?: boolean;
      compact?: boolean;
    }
  | {
      id: string;
      kind: 'activity';
      entries: ActivityGroupEntry[];
      running?: boolean;
      defaultOpen?: boolean;
      compact?: boolean;
      variant?: 'cards' | 'terminal';
    }
  | ({ id: string; kind: 'automation' } & ChatAutomationCardProps)
  | ({ id: string; kind: 'system' } & ChatSystemMessageProps)
  | {
      id: string;
      kind: 'error';
      text: string;
      action?: { label: string; onClick: () => void };
      onDismiss?: () => void;
      inFeed?: boolean;
    }
  | {
      id: string;
      kind: 'custom';
      render: () => React.ReactNode;
    };

/* ─── Canonical Adaptive ChatFeed Container ──────────────────────────────── */

export interface ChatFeedProps {
  /** Declarative feed items (optional — compose freely via `children` or combine both). */
  items?: readonly ChatFeedItem[];
  /** Optional custom renderer override for any declarative item (return `undefined` to fall back to default). */
  renderItem?: (item: ChatFeedItem, index: number) => React.ReactNode | undefined;
  /** Composable feed content (ChatBubble, AgentMessageCard, GuideDialogueMessage, AgentActivityGroup, etc.). */
  children?: React.ReactNode;
  /** Column width preset: `standard` (700px), `workspace` (780px), or `full` (100%). */
  layout?: ChatFeedLayout;
  /** Vertical spacing density between messages. */
  density?: ChatFeedDensity;
  /** Add top inset for floating WorkspaceTopbar overlays. */
  insetTop?: boolean;
  /** Add bottom inset for floating WorkspaceComposerIsland overlays. */
  insetBottom?: boolean;
  /** Enable mobile env(safe-area-inset-*) padding for iOS / notched viewport containers. */
  safeArea?: boolean;
  /** External scroll container ref (combined seamlessly with internal stick-to-bottom tracking). */
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  /** Conversation / thread identity key — changing it resets auto-scroll to the newest message. */
  resetKey?: unknown;
  /** Keep scroll pinned to bottom while streaming or growing (default: true). */
  stickToBottom?: boolean;
  /** Show a floating "Jump to latest" pill when scrolled away from the bottom (default: true). */
  showJumpToBottom?: boolean;
  jumpToBottomLabel?: string;
  /** Optional scroll event observer. */
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  /** Pagination: older messages available above the current view. */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  loadMoreLabel?: string;
  /** Initial thread loading skeleton state. */
  loading?: boolean;
  skeletonRows?: number;
  /** Rendered when there are no items and no children (and not loading). */
  emptyState?: React.ReactNode;
  /** Optional slot above messages inside the reading column (e.g. pinned context / room banner). */
  headerSlot?: React.ReactNode;
  /** Optional slot below messages inside the reading column (e.g. pending decision cards, reply box). */
  footerSlot?: React.ReactNode;
  /** Active assistant streaming indicator at the bottom of the feed. */
  streaming?: boolean | ChatStreamingIndicatorProps;
  /** Inline feed error banner rendered at the bottom of the feed. */
  error?:
    | string
    | {
        text: string;
        action?: { label: string; onClick: () => void };
        onDismiss?: () => void;
      }
    | null;
  ariaLabel?: string;
  className?: string;
  scrollClassName?: string;
  columnClassName?: string;
  testId?: string;
}

const JUMP_THRESHOLD_PX = 160;

function renderDefaultItem(item: ChatFeedItem): React.ReactNode {
  switch (item.kind) {
    case 'message': {
      const { id, kind: _kind, ...bubbleProps } = item;
      void _kind;
      return <ChatBubble key={id} {...bubbleProps} />;
    }
    case 'agent':
      return (
        <AgentMessageCard
          key={item.id}
          content={item.content}
          time={item.time}
          direction={item.direction}
          to={item.to}
        />
      );
    case 'guide':
      return (
        <GuideDialogueMessage
          key={item.id}
          text={item.text}
          phase={item.phase}
          live={item.live}
          compact={item.compact}
        />
      );
    case 'activity':
      return (
        <AgentActivityGroup
          key={item.id}
          entries={item.entries}
          running={item.running}
          defaultOpen={item.defaultOpen}
          compact={item.compact}
          variant={item.variant}
        />
      );
    case 'automation': {
      const { id, kind: _kind, ...autoProps } = item;
      void _kind;
      return <ChatAutomationCard key={id} {...autoProps} />;
    }
    case 'system': {
      const { id, kind: _kind, ...sysProps } = item;
      void _kind;
      return <ChatSystemMessage key={id} {...sysProps} />;
    }
    case 'error':
      return (
        <ChatErrorLine
          key={item.id}
          text={item.text}
          action={item.action}
          onDismiss={item.onDismiss}
          inFeed={item.inFeed}
        />
      );
    case 'custom':
      return <React.Fragment key={item.id}>{item.render()}</React.Fragment>;
  }
}

/**
 * Canonical Adaptive Chat Feed shared across Imperal Panel, Webbee Desktop, and Webbee iOS/Mobile.
 *
 * Enforces strict zero-horizontal-overflow geometry down to 375px viewports:
 * the feed, column, bubbles, agent cards, markdown text, inline code, and URLs wrap cleanly,
 * while horizontal scrolling is contained strictly inside `<pre>` code blocks and `<table>` wrappers.
 */
export const ChatFeed: React.FC<ChatFeedProps> = ({
  items,
  renderItem,
  children,
  layout = 'standard',
  density = 'default',
  insetTop = false,
  insetBottom = false,
  safeArea = false,
  scrollRef: externalScrollRef,
  resetKey,
  stickToBottom = true,
  showJumpToBottom = true,
  jumpToBottomLabel,
  onScroll,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  loadMoreLabel,
  loading = false,
  skeletonRows = 3,
  emptyState,
  headerSlot,
  footerSlot,
  streaming,
  error,
  ariaLabel,
  className,
  scrollClassName,
  columnClassName,
  testId = 'chat-feed',
}) => {
  const internalScrollRef = useRef<HTMLDivElement | null>(null);
  const activeScrollRef = externalScrollRef ?? internalScrollRef;
  const [awayFromBottom, setAwayFromBottom] = useState(false);

  useStickToBottom(activeScrollRef, resetKey, stickToBottom);

  const checkScrollDistance = useCallback(() => {
    const el = activeScrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setAwayFromBottom(distance > JUMP_THRESHOLD_PX);
  }, [activeScrollRef]);

  useEffect(() => {
    setAwayFromBottom(false);
  }, [resetKey]);

  const handleScroll: React.UIEventHandler<HTMLDivElement> = useCallback(
    (e) => {
      checkScrollDistance();
      onScroll?.(e);
    },
    [checkScrollDistance, onScroll],
  );

  const handleJumpToBottom = useCallback(() => {
    const el = activeScrollRef.current;
    if (!el) return;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      el.scrollTop = el.scrollHeight;
    }
    setAwayFromBottom(false);
  }, [activeScrollRef]);

  const hasItems = Boolean(items && items.length > 0);
  const hasChildren = children !== undefined && children !== null && children !== false;
  const isEmpty = !loading && !hasItems && !hasChildren;

  const feedClass = [
    'imperal-ui',
    'imp-chat-feed',
    layout !== 'standard' ? `imp-chat-feed--${layout}` : '',
    density !== 'default' ? `imp-chat-feed--${density}` : '',
    insetTop ? 'imp-chat-feed--inset-top' : '',
    insetBottom ? 'imp-chat-feed--inset-bottom' : '',
    safeArea ? 'imp-chat-feed--safe-area' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const errorProps =
    typeof error === 'string'
      ? { text: error }
      : error && typeof error === 'object'
        ? error
        : null;

  return (
    <section
      data-testid={testId}
      data-chat-layout={layout}
      data-chat-density={density}
      aria-label={ariaLabel ?? tx('chatFeed.aria_label')}
      className={feedClass}
    >
      <div
        ref={activeScrollRef}
        data-testid={`${testId}-scroll`}
        onScroll={handleScroll}
        className={['imp-chat-feed-scroll', scrollClassName ?? ''].filter(Boolean).join(' ')}
      >
        <div
          data-testid={`${testId}-column`}
          className={['imp-chat-feed-inner', columnClassName ?? ''].filter(Boolean).join(' ')}
        >
          {hasMore ? (
            <div className="imp-chat-load-more-wrap">
              <button
                type="button"
                data-testid={`${testId}-load-more`}
                disabled={loadingMore || !onLoadMore}
                aria-busy={loadingMore}
                onClick={onLoadMore}
                className="imp-chat-load-more-btn"
              >
                {loadingMore ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                )}
                <span>
                  {loadingMore
                    ? tx('chatFeed.loading')
                    : (loadMoreLabel ?? tx('chatFeed.load_more'))}
                </span>
              </button>
            </div>
          ) : null}

          {headerSlot ? <ChatFeedItemWrapper>{headerSlot}</ChatFeedItemWrapper> : null}

          {loading ? (
            <ChatFeedSkeleton rows={skeletonRows} />
          ) : isEmpty ? (
            emptyState ? (
              <div data-testid={`${testId}-empty`} className="imp-chat-empty">
                {emptyState}
              </div>
            ) : null
          ) : (
            <div data-testid={`${testId}-list`} className="imp-chat-list">
              {items?.map((item, index) => {
                const custom = renderItem?.(item, index);
                const node = custom !== undefined ? custom : renderDefaultItem(item);
                if (node === null || node === undefined || node === false) return null;
                return (
                  <ChatFeedItemWrapper key={item.id} testId={`${testId}-item-${item.id}`}>
                    {node}
                  </ChatFeedItemWrapper>
                );
              })}
              {hasChildren ? children : null}
            </div>
          )}

          {streaming ? (
            <ChatFeedItemWrapper>
              <ChatStreamingIndicator
                {...(typeof streaming === 'object' ? streaming : {})}
              />
            </ChatFeedItemWrapper>
          ) : null}

          {errorProps ? (
            <ChatFeedItemWrapper>
              <ChatErrorLine
                text={errorProps.text}
                action={errorProps.action}
                onDismiss={errorProps.onDismiss}
              />
            </ChatFeedItemWrapper>
          ) : null}

          {footerSlot ? <ChatFeedItemWrapper>{footerSlot}</ChatFeedItemWrapper> : null}
        </div>
      </div>

      {showJumpToBottom && awayFromBottom ? (
        <div className="imp-chat-jump-wrap">
          <button
            type="button"
            data-testid={`${testId}-jump-bottom`}
            onClick={handleJumpToBottom}
            aria-label={jumpToBottomLabel ?? tx('chatFeed.jump_to_bottom')}
            className="imp-chat-jump-btn"
          >
            <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{jumpToBottomLabel ?? tx('chatFeed.jump_to_bottom')}</span>
          </button>
        </div>
      ) : null}
    </section>
  );
};
