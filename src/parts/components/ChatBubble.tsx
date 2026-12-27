import React from 'react';
import { Square, Volume2 } from 'lucide-react';
import { UiMarkdown } from '../lib/ui-helpers';
import { WebbeeAvatar } from './WebbeeAvatar';
import { ANSWER_COLUMN, AVATAR_GUTTER, MESSAGE_TEXT, USER_BUBBLE, USER_COLUMN, USER_ROW_MEASURE } from './chatLayout';
import { tx } from '../lib/i18n';
import { CopyMessageButton, MESSAGE_ACTION, MESSAGE_ACTION_BASE } from './CopyMessageButton';
import { withoutClaimMarks } from '../lib/copyMessage';
import { ChatMessageMetaBar, type ChatMessageSurface } from './ChatMessageMetaBar';

export { withoutClaimMarks };

/**
 * The one message bubble of every chat (owner 12-13: the agent chat looked like another product - other sizes,
 * other cards). Chats, agents and coworking draw a person's line and Webbee's answer with this component only:
 * the same width, type size, colours, corners, the actions under it (copy, read aloud) and the line beside them.
 */
export interface ChatBubbleProps {
  role: 'user' | 'assistant';
  /** the message text: plain for the person, Markdown for Webbee */
  content: string;
  /** a bubble of a run of messages from one speaker: its corners (getBubbleRadius); a single bubble by default.
   *  Since 0.13.0 only the person's bubble has corners - an answer has no frame, the prop is accepted and unused there */
  radiusClass?: string;
  /** Webbee's avatar next to this bubble (the last of a run); the place is kept for the others */
  showAvatar?: boolean;
  /** the assistant's own face in place of Webbee's (a white-label assistant); showAvatar still decides where */
  avatar?: React.ReactNode;
  /** space between this bubble and the one before (a new speaker starts further away) */
  gapClass?: string;
  /** read-aloud: on when this bubble is being spoken */
  speaking?: boolean;
  onSpeak?: () => void;
  speakLabel?: string;
  /** what sits above the bubble in the answer column (the kind of message, the steps of the work) */
  above?: React.ReactNode;
  /** Coworking v2: author display label shown above the bubble in shared threads */
  authorLabel?: string;
  /** Coworking v2: origin surface badge (web, desktop, ios, terminal, telegram, automation, mcp) */
  surfaceBadge?: ChatMessageSurface;
  /** Coworking v2: optional custom metadata slot rendered alongside authorLabel and surfaceBadge */
  metaSlot?: React.ReactNode;
  /** what sits inside the bubble after the text (attachments) */
  extra?: React.ReactNode;
  /** a person's message: replaces the plain text (e.g. the folder note) */
  userContent?: React.ReactNode;
  /** the line under the bubble (where, when, details) and anything after it (suggested replies); since 0.13.2 it
   *  stands in one row after the copy and read-aloud actions */
  footer?: React.ReactNode;
  /** extra action icon buttons placed inline next to Copy & Speak inside the message actions bar */
  actionsExtra?: React.ReactNode;
  /** the last answer of the chat: its actions stay in sight (others show on hover, focus and always on touch) */
  isLast?: boolean;
  onHoverChange?: (hovered: boolean) => void;
  testId?: string;
}

export const DEFAULT_USER_RADIUS = 'rounded-2xl rounded-br-sm';
export const DEFAULT_ASSISTANT_RADIUS = 'rounded-2xl rounded-bl-sm';

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  role,
  content,
  radiusClass,
  showAvatar = true,
  avatar,
  gapClass = '',
  speaking = false,
  onSpeak,
  speakLabel,
  above,
  authorLabel,
  surfaceBadge,
  metaSlot,
  extra,
  userContent,
  footer,
  actionsExtra,
  isLast = false,
  onHoverChange,
  testId,
}) => {
  const isUser = role === 'user';
  const alwaysShown = speaking || (isLast && !isUser);
  const radius = radiusClass || DEFAULT_USER_RADIUS;
  const speakText = speaking ? (tx('chatBubble.stop_playback')) : speakLabel || (tx('chatBubble.read_aloud'));
  const hasMeta = Boolean(authorLabel || surfaceBadge || metaSlot);

  return (
    <div
      data-testid={testId}
      className={`group group/msg flex w-full min-w-0 max-w-full ${isUser ? `justify-end ${USER_ROW_MEASURE}` : 'justify-start'} ${gapClass}`}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
    >
      {!isUser && (
        <div className={`${AVATAR_GUTTER} items-start pt-0.5`}>
          {/* beside the start of the answer, not under it by the time line (owner 12-14) */}
          {showAvatar && (avatar ?? <WebbeeAvatar size="sm" />)}
        </div>
      )}

      <div className={`flex flex-col gap-1.5 min-w-0 max-w-full ${isUser ? USER_COLUMN : ANSWER_COLUMN}`}>
        {hasMeta ? (
          <ChatMessageMetaBar
            authorLabel={authorLabel}
            surfaceBadge={surfaceBadge}
            metaSlot={metaSlot}
            align={isUser ? 'end' : 'start'}
          />
        ) : null}
        {above}
        {/* 12-18: only the person's own line is a bubble (a quiet tint); the answer is plain text on the page */}
        <div
          data-bubble={isUser ? 'user' : 'answer'}
          className={`${MESSAGE_TEXT} min-w-0 max-w-full overflow-x-hidden select-text ${isUser ? `px-3.5 py-2.5 ${radius} ${USER_BUBBLE}` : 'text-body'}`}
        >
          {isUser ? (
            userContent ?? <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{content}</div>
          ) : (
            <UiMarkdown content={withoutClaimMarks(content || '')} />
          )}
          {extra}
        </div>
        {/* 12-18: the actions sit under the message in one quiet row with the line under it - never over the text or the
            attachment chip. The row keeps its height and hides by opacity, so nothing moves when it shows. */}
        <div data-message-actions="" className={`flex min-h-6 min-w-0 max-w-full flex-wrap items-start gap-2 ${isUser ? 'justify-end' : ''}`}>
          <div
            className={`flex h-6 shrink-0 items-center gap-0.5 select-none transition-opacity ${
 alwaysShown ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100'
 }`}
          >
            <CopyMessageButton content={content || ''} plainOnly={isUser} />
            {actionsExtra}
            {onSpeak && (
              <button
                type="button"
                data-action="speak"
                onClick={onSpeak}
                className={speaking ? `${MESSAGE_ACTION_BASE} text-primary` : MESSAGE_ACTION}
                title={speakText}
                aria-label={speakText}
                aria-pressed={speaking}
              >
                {speaking ? <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            )}
          </div>
          {footer != null && footer !== false && (
            <div className={`flex min-h-6 min-w-0 flex-col justify-center text-xs text-muted ${isUser ? '' : 'flex-1'}`}>{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
};
