import React from 'react';
import { tx } from '../lib/i18n';

export type ChatMessageSurface =
  | 'web'
  | 'desktop'
  | 'ios'
  | 'terminal'
  | 'telegram'
  | 'automation'
  | 'mcp'
  | (string & {});

const SURFACE_KEYS: Record<string, string> = {
  web: 'chatFeed.surface.web',
  panel: 'chatFeed.surface.web',
  web_panel: 'chatFeed.surface.web',
  desktop: 'chatFeed.surface.desktop',
  ios: 'chatFeed.surface.ios',
  mobile: 'chatFeed.surface.ios',
  terminal: 'chatFeed.surface.terminal',
  cli: 'chatFeed.surface.terminal',
  telegram: 'chatFeed.surface.telegram',
  automation: 'chatFeed.surface.automation',
  mcp: 'chatFeed.surface.mcp',
};

/** Resolves a canonical surface identifier (e.g. `ios`, `desktop`, `web`) to a localized badge label. */
export function formatChatSurfaceLabel(surface?: ChatMessageSurface | null): string {
  if (!surface) return '';
  const trimmed = String(surface).trim();
  if (!trimmed) return '';
  const key = SURFACE_KEYS[trimmed.toLowerCase()];
  return key ? tx(key) : trimmed;
}

export interface ChatMessageMetaBarProps {
  /** Author name or role label for Coworking v2 shared threads (e.g. "Valentin", "Webbee"). */
  authorLabel?: string;
  /** Surface badge identifier or display label (e.g. "web", "desktop", "ios", "terminal", "telegram", "automation"). */
  surfaceBadge?: ChatMessageSurface;
  /** Optional custom metadata slot (e.g. room role pill, timestamp, or verification icon). */
  metaSlot?: React.ReactNode;
  /** Horizontal alignment inside the chat column (`end` for user messages, `start` for assistant/agent). */
  align?: 'start' | 'end';
  className?: string;
  testId?: string;
}

/**
 * Compact Coworking v2 author + surface metadata strip rendered above a message bubble.
 * Strictly wraps and truncates cleanly inside 375px viewports without ever causing horizontal overflow.
 */
export const ChatMessageMetaBar: React.FC<ChatMessageMetaBarProps> = ({
  authorLabel,
  surfaceBadge,
  metaSlot,
  align = 'start',
  className,
  testId = 'chat-message-meta-bar',
}) => {
  const surfaceText = formatChatSurfaceLabel(surfaceBadge);
  if (!authorLabel && !surfaceText && !metaSlot) return null;

  return (
    <div
      data-testid={testId}
      className={[
        'imp-chat-meta-bar',
        align === 'end' ? 'imp-chat-meta-bar--end' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {authorLabel ? (
        <span className="imp-chat-meta-author" title={authorLabel}>
          {authorLabel}
        </span>
      ) : null}
      {surfaceText ? (
        <span
          className="imp-chat-meta-surface"
          data-surface={String(surfaceBadge).toLowerCase()}
        >
          {surfaceText}
        </span>
      ) : null}
      {metaSlot ? <span className="imp-chat-meta-slot">{metaSlot}</span> : null}
    </div>
  );
};
