import React, { useState } from 'react';
import { useWorkspaceLocale, wsPick } from './i18n';
import { WorkspaceCloseIcon, WorkspaceOutlineIcon, WorkspacePinIcon } from './icons';
import type { WorkspaceOutlineItem } from './types';

export interface WorkspaceChatOutlineProps {
  /** Heading / prompt entries rendered in the compact bar track and expanded panel. */
  items: readonly WorkspaceOutlineItem[];
  /** Currently active item id (highlights bar and bolds row). */
  activeId?: string;
  /** Called when the user selects an outline entry to jump to a message/section. */
  onSelect?: (item: WorkspaceOutlineItem) => void;
  /** Controlled expanded state of the Google Docs-style left-docked panel. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Optional Pinned Messages button rendered beside the Outline toggle (1420 parity). */
  pinnedCount?: number;
  pinsActive?: boolean;
  onTogglePins?: () => void;
  pinsLabel?: string;
  /** Accessible / visible header title when expanded. */
  title?: string;
  openLabel?: string;
  closeLabel?: string;
  ariaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Canonical Google Docs-style Left-Docked Chat Outline (Webbee Desktop UX `1420` / `4173` parity).
 *
 * - Collapsed mode: horizontal Outline + Pins action buttons above subtle left-edge tick bars
 *   with hover label preview.
 * - Expanded mode: borderless, shadowless 252px panel backed by a 200% horizontal
 *   gradient veil (`--imp-ws-outline-fade-94` -> `transparent`) and soft stage dimming.
 */
export const WorkspaceChatOutline: React.FC<WorkspaceChatOutlineProps> = ({
  items,
  activeId,
  onSelect,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  pinnedCount,
  pinsActive = false,
  onTogglePins,
  pinsLabel,
  title,
  openLabel,
  closeLabel,
  ariaLabel,
  className,
  'data-testid': testId = 'workspace-chat-outline',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedPinsLabel = pinsLabel ?? wsPick(locale, 'Pinned messages', 'Закреплённые сообщения');
  const resolvedTitle = title ?? wsPick(locale, 'Chat outline', 'Оглавление чата');
  const resolvedOpenLabel = openLabel ?? wsPick(locale, 'Open chat outline', 'Открыть оглавление чата');
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close chat outline', 'Закрыть оглавление чата');
  const resolvedAriaLabel = ariaLabel ?? resolvedTitle;
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isControlled = controlledExpanded !== undefined;
  const isExpanded = isControlled ? controlledExpanded : internalExpanded;

  const setExpanded = (next: boolean) => {
    if (!isControlled) setInternalExpanded(next);
    onExpandedChange?.(next);
  };

  if (items.length === 0) return null;

  return (
    <>
      <div
        className={['imp-ws-outline-dim', isExpanded ? 'is-expanded is-visible' : ''].filter(Boolean).join(' ')}
        aria-hidden="true"
        onClick={() => setExpanded(false)}
        data-testid={`${testId}-dim`}
      />
      <aside
        className={['imp-ws-outline', isExpanded ? 'is-expanded' : '', className]
          .filter(Boolean)
          .join(' ')}
        aria-label={resolvedAriaLabel}
        data-expanded={isExpanded ? 'true' : 'false'}
        data-testid={testId}
      >
        {!isExpanded ? (
          <div className="imp-ws-outline-compact" data-testid={`${testId}-compact`}>
            <div className="imp-ws-outline-dock-actions">
              <button
                type="button"
                className="imp-ws-outline-toggle"
                aria-label={resolvedOpenLabel}
                aria-expanded={false}
                title={resolvedOpenLabel}
                onClick={() => setExpanded(true)}
                data-testid={`${testId}-toggle`}
              >
                <WorkspaceOutlineIcon size={18} />
              </button>
              {onTogglePins || typeof pinnedCount === 'number' ? (
                <button
                  type="button"
                  className={['imp-ws-outline-toggle', pinsActive ? 'is-active' : ''].filter(Boolean).join(' ')}
                  aria-label={resolvedPinsLabel}
                  aria-pressed={pinsActive}
                  title={resolvedPinsLabel}
                  onClick={onTogglePins}
                  data-testid={`${testId}-pins`}
                >
                  <WorkspacePinIcon size={17} />
                  {typeof pinnedCount === 'number' && pinnedCount > 0 ? (
                    <span className="imp-ws-outline-pin-badge" aria-hidden="true">
                      {pinnedCount > 99 ? '99+' : pinnedCount}
                    </span>
                  ) : null}
                </button>
              ) : null}
            </div>
            <div className="imp-ws-outline-track">
              {items.map((item) => {
                const isActive = item.active ?? item.id === activeId;
                const isSub = item.level === 2;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={[
                      'imp-ws-outline-item',
                      isSub ? 'is-sub' : '',
                      isActive ? 'is-active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => onSelect?.(item)}
                    data-testid={`${testId}-tick-${item.id}`}
                  >
                    <span className="imp-ws-outline-bar" aria-hidden="true" />
                    <span className="imp-ws-outline-label">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="imp-ws-outline-panel" data-testid={`${testId}-panel`}>
            <div className="imp-ws-outline-panel-head">
              <div className="imp-ws-outline-panel-title-wrap">
                <span className="imp-ws-outline-panel-title">{resolvedTitle}</span>
                <span className="imp-ws-outline-panel-count">{items.length}</span>
              </div>
              <button
                type="button"
                className="imp-ws-outline-close"
                aria-label={resolvedCloseLabel}
                title={resolvedCloseLabel}
                onClick={() => setExpanded(false)}
                data-testid={`${testId}-close`}
              >
                <WorkspaceCloseIcon size={16} />
              </button>
            </div>
            <div className="imp-ws-outline-panel-list">
              {items.map((item) => {
                const isActive = item.active ?? item.id === activeId;
                const isSub = item.level === 2;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={[
                      'imp-ws-outline-panel-row',
                      isSub ? 'is-sub' : '',
                      isActive ? 'is-active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => onSelect?.(item)}
                    data-testid={`${testId}-row-${item.id}`}
                  >
                    <span className="imp-ws-outline-panel-row-main">
                      <span className="imp-ws-outline-panel-text">{item.label}</span>
                    </span>
                    {item.time ? (
                      <span className="imp-ws-outline-panel-time">{item.time}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
