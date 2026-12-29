import React, { useEffect, useRef, useState } from 'react';
import { useWorkspaceLocale, wsPick } from './i18n';
import { WorkspaceCloseIcon, WorkspaceOutlineIcon, WorkspacePinIcon } from './icons';
import type { WorkspaceOutlineItem, WorkspaceOutlinePin } from './types';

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
  /** Optional Pinned Messages button rendered beside the Outline toggle (1420 / 4173 parity). */
  pinnedCount?: number;
  pinsActive?: boolean;
  onTogglePins?: () => void;
  pinsLabel?: string;
  /** Optional built-in Pinned Library entries (renders docked Pins panel 1-to-1 with Desktop). */
  pins?: readonly WorkspaceOutlinePin[];
  /** Called when a pinned entry is clicked inside the docked Pins panel. */
  onSelectPin?: (pin: WorkspaceOutlinePin) => void;
  /** Called when the user removes a pin inside the docked Pins panel. */
  onRemovePin?: (pinId: string) => void;
  /** Accessible / visible header title when expanded. */
  title?: string;
  pinsTitle?: string;
  emptyPinsLabel?: string;
  removePinLabel?: string;
  openLabel?: string;
  closeLabel?: string;
  ariaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Canonical Google Docs-style Left-Docked Chat Outline & Pinned Library (Webbee Desktop UX `1420` / `4173` parity).
 *
 * - Collapsed mode: horizontal Outline + Pins action buttons above subtle left-edge tick bars
 *   with hover label preview and automatic active-tick scrolling.
 * - Expanded mode: borderless, shadowless 284px panel backed by a 200% horizontal
 *   gradient veil (`--imp-ws-outline-fade-94` -> `transparent`) and soft stage dimming.
 *   Supports both Outline headings and built-in Pinned Messages Library.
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
  pins,
  onSelectPin,
  onRemovePin,
  title,
  pinsTitle,
  emptyPinsLabel,
  removePinLabel,
  openLabel,
  closeLabel,
  ariaLabel,
  className,
  'data-testid': testId = 'workspace-chat-outline',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedPinsLabel = pinsLabel ?? wsPick(locale, 'Pinned messages', 'Закреплённые сообщения');
  const resolvedTitle = title ?? wsPick(locale, 'Chat outline', 'Оглавление чата');
  const resolvedPinsTitle = pinsTitle ?? resolvedPinsLabel;
  const resolvedEmptyPins =
    emptyPinsLabel ??
    wsPick(
      locale,
      'No pinned messages yet.',
      'Закреплённых сообщений пока нет.',
    );
  const resolvedRemovePin = removePinLabel ?? wsPick(locale, 'Remove pin', 'Открепить');
  const resolvedOpenLabel = openLabel ?? wsPick(locale, 'Open chat outline', 'Открыть оглавление чата');
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close chat outline', 'Закрыть оглавление чата');
  const resolvedAriaLabel = ariaLabel ?? resolvedTitle;

  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const [panelMode, setPanelMode] = useState<'outline' | 'pins'>('outline');
  const activeTickRef = useRef<HTMLButtonElement | null>(null);
  const activeRowRef = useRef<HTMLButtonElement | null>(null);

  const isControlled = controlledExpanded !== undefined;
  const isExpanded = isControlled ? controlledExpanded : internalExpanded;
  const hasBuiltInPins = pins !== undefined;
  const resolvedPinnedCount = typeof pinnedCount === 'number' ? pinnedCount : pins?.length;

  const setExpanded = (next: boolean) => {
    if (!isControlled) setInternalExpanded(next);
    onExpandedChange?.(next);
  };

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  useEffect(() => {
    if (!activeId) return;
    const target = isExpanded ? activeRowRef.current : activeTickRef.current;
    if (target && typeof target.scrollIntoView === 'function') {
      try {
        target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch {
        // jsdom / unsupported scrollIntoView options
      }
    }
  }, [activeId, isExpanded, panelMode]);

  const pinList = pins ?? [];
  if (items.length === 0 && pinList.length === 0) return null;

  const handleOpenOutline = () => {
    setPanelMode('outline');
    setExpanded(true);
  };

  const handleTogglePins = () => {
    if (hasBuiltInPins && !onTogglePins) {
      if (isExpanded && panelMode === 'pins') {
        setExpanded(false);
      } else {
        setPanelMode('pins');
        setExpanded(true);
      }
      return;
    }
    onTogglePins?.();
  };

  const showingPins = isExpanded && panelMode === 'pins' && hasBuiltInPins;
  const pinsBtnActive = pinsActive || showingPins;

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
        data-mode={isExpanded ? panelMode : 'compact'}
        data-testid={testId}
      >
        {!isExpanded ? (
          <div className="imp-ws-outline-compact" data-testid={`${testId}-compact`}>
            <div className="imp-ws-outline-dock-actions">
              {items.length > 0 ? (
                <button
                  type="button"
                  className="imp-ws-outline-toggle"
                  aria-label={resolvedOpenLabel}
                  aria-expanded={false}
                  title={resolvedOpenLabel}
                  onClick={handleOpenOutline}
                  data-testid={`${testId}-toggle`}
                >
                  <WorkspaceOutlineIcon size={18} />
                </button>
              ) : null}
              {onTogglePins || hasBuiltInPins || typeof pinnedCount === 'number' ? (
                <button
                  type="button"
                  className={['imp-ws-outline-toggle', pinsBtnActive ? 'is-active' : ''].filter(Boolean).join(' ')}
                  aria-label={resolvedPinsLabel}
                  aria-pressed={pinsBtnActive}
                  title={resolvedPinsLabel}
                  onClick={handleTogglePins}
                  data-testid={`${testId}-pins`}
                >
                  <WorkspacePinIcon size={17} />
                  {typeof resolvedPinnedCount === 'number' && resolvedPinnedCount > 0 ? (
                    <span className="imp-ws-outline-pin-badge" aria-hidden="true">
                      {resolvedPinnedCount > 99 ? '99+' : resolvedPinnedCount}
                    </span>
                  ) : null}
                </button>
              ) : null}
            </div>
            {items.length > 0 ? (
              <div className="imp-ws-outline-track">
                {items.map((item) => {
                  const isActive = item.active ?? item.id === activeId;
                  const isSub = item.level === 2;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeTickRef : undefined}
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
            ) : null}
          </div>
        ) : (
          <div className="imp-ws-outline-panel" data-testid={`${testId}-panel`}>
            <div className="imp-ws-outline-panel-head">
              <div className="imp-ws-outline-panel-title-wrap">
                <span className="imp-ws-outline-panel-title">
                  {showingPins ? resolvedPinsTitle : resolvedTitle}
                </span>
                <span className="imp-ws-outline-panel-count">
                  {showingPins ? pinList.length : items.length}
                </span>
              </div>
              <div className="imp-ws-outline-panel-head-actions">
                {hasBuiltInPins && items.length > 0 ? (
                  <button
                    type="button"
                    className="imp-ws-outline-close"
                    aria-label={showingPins ? resolvedTitle : resolvedPinsLabel}
                    title={showingPins ? resolvedTitle : resolvedPinsLabel}
                    onClick={() => setPanelMode((m) => (m === 'pins' ? 'outline' : 'pins'))}
                    data-testid={`${testId}-switch-mode`}
                  >
                    {showingPins ? <WorkspaceOutlineIcon size={16} /> : <WorkspacePinIcon size={15} />}
                  </button>
                ) : null}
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
            </div>
            {showingPins ? (
              <div className="imp-ws-outline-panel-list" data-testid={`${testId}-pins-list`}>
                {pinList.length === 0 ? (
                  <p className="imp-ws-outline-empty">{resolvedEmptyPins}</p>
                ) : (
                  pinList.map((pin) => (
                    <div key={pin.id} className="imp-ws-outline-pin-row" data-testid={`${testId}-pin-${pin.id}`}>
                      <button
                        type="button"
                        className="imp-ws-outline-pin-jump"
                        onClick={() => {
                          if (onSelectPin) {
                            onSelectPin(pin);
                          } else {
                            onSelect?.({ id: pin.messageId, label: pin.text, time: pin.time });
                          }
                        }}
                      >
                        <span className="imp-ws-outline-panel-text">{pin.text}</span>
                        {pin.author || pin.time ? (
                          <span className="imp-ws-outline-pin-meta">
                            {[pin.author, pin.time].filter(Boolean).join(' · ')}
                          </span>
                        ) : null}
                      </button>
                      {onRemovePin ? (
                        <button
                          type="button"
                          className="imp-ws-outline-pin-remove"
                          aria-label={resolvedRemovePin}
                          title={resolvedRemovePin}
                          onClick={() => onRemovePin(pin.id)}
                          data-testid={`${testId}-pin-remove-${pin.id}`}
                        >
                          <WorkspaceCloseIcon size={13} />
                        </button>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="imp-ws-outline-panel-list">
                {items.map((item) => {
                  const isActive = item.active ?? item.id === activeId;
                  const isSub = item.level === 2;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeRowRef : undefined}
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
            )}
          </div>
        )}
      </aside>
    </>
  );
};
