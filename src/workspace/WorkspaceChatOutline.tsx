import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  /** Optional explicit safe top offset (>= chat header height) overriding `--imp-ws-outline-top`. */
  topOffset?: number | string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Canonical Left-Docked Chat Outline & Pinned Library.
 *
 * - Collapsed mode: slim single-line vertical rail below the chat header containing
 *   Outline toggle, explicit separator, Pin toggle with badge, separator, and compact tick bars.
 *   Never overlaps chat text at rest and never shifts the chat column. Hovering or focusing a
 *   single tick floats a preview card ONLY for that one entry.
 * - Expanded mode: floating overlay panel with surface, border, and shadow (`--imp-ws-shadow-dialog`)
 *   docked strictly below the chat header (`--imp-ws-outline-top >= header height`), never shifting chat text.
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
  topOffset,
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
  const [hoveredPreview, setHoveredPreview] = useState<{ item: WorkspaceOutlineItem; top: number } | null>(null);
  const compactRef = useRef<HTMLDivElement | null>(null);
  const activeTickRef = useRef<HTMLButtonElement | null>(null);
  const activeRowRef = useRef<HTMLButtonElement | null>(null);

  const isControlled = controlledExpanded !== undefined;
  const isExpanded = isControlled ? controlledExpanded : internalExpanded;
  const hasBuiltInPins = pins !== undefined;
  const resolvedPinnedCount = typeof pinnedCount === 'number' ? pinnedCount : pins?.length;

  const setExpanded = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalExpanded(next);
      onExpandedChange?.(next);
    },
    [isControlled, onExpandedChange],
  );

  useEffect(() => {
    if (isExpanded) setHoveredPreview(null);
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded, setExpanded]);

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

  const hasOutlineTrigger = items.length > 0;
  const hasPinsTrigger = Boolean(onTogglePins || hasBuiltInPins || typeof pinnedCount === 'number');

  const handleOpenOutline = () => {
    setHoveredPreview(null);
    setPanelMode('outline');
    setExpanded(true);
  };

  const handleTogglePins = () => {
    setHoveredPreview(null);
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

  const showItemPreview = (item: WorkspaceOutlineItem, target: HTMLButtonElement) => {
    const compactEl = compactRef.current;
    let top = 20;
    if (compactEl) {
      const compactRect = compactEl.getBoundingClientRect();
      const btnRect = target.getBoundingClientRect();
      const rawTop = btnRect.top - compactRect.top + btnRect.height / 2;
      if (compactEl.clientHeight > 0) {
        const maxTop = Math.max(20, compactEl.clientHeight - 20);
        top = Math.min(Math.max(20, rawTop), maxTop);
      } else {
        top = Math.max(20, rawTop);
      }
    }
    setHoveredPreview({ item, top });
  };

  const clearItemPreview = (itemId?: string) => {
    setHoveredPreview((cur) => {
      if (!cur) return null;
      if (itemId && cur.item.id !== itemId) return cur;
      return null;
    });
  };

  const showingPins = isExpanded && panelMode === 'pins' && hasBuiltInPins;
  const pinsBtnActive = pinsActive || showingPins;
  const resolvedTopOffset =
    typeof topOffset === 'number' ? `${topOffset}px` : topOffset;
  const topOffsetStyle = resolvedTopOffset
    ? ({ '--imp-ws-outline-top': resolvedTopOffset } as React.CSSProperties)
    : undefined;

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
        style={topOffsetStyle}
        aria-label={resolvedAriaLabel}
        data-expanded={isExpanded ? 'true' : 'false'}
        data-mode={isExpanded ? panelMode : 'compact'}
        data-testid={testId}
      >
        {!isExpanded ? (
          <div
            ref={compactRef}
            className="imp-ws-outline-compact"
            style={topOffsetStyle}
            data-layout="single-rail"
            onMouseLeave={() => setHoveredPreview(null)}
            data-testid={`${testId}-compact`}
          >
            <div className="imp-ws-outline-dock-actions" data-testid={`${testId}-dock-actions`}>
              {hasOutlineTrigger ? (
                <button
                  type="button"
                  className="imp-ws-outline-toggle"
                  aria-label={resolvedOpenLabel}
                  aria-expanded={false}
                  title={resolvedOpenLabel}
                  onClick={handleOpenOutline}
                  onMouseEnter={() => setHoveredPreview(null)}
                  data-testid={`${testId}-toggle`}
                >
                  <WorkspaceOutlineIcon size={17} />
                </button>
              ) : null}
              {hasOutlineTrigger && hasPinsTrigger ? (
                <span className="imp-ws-outline-sep" aria-hidden="true" data-testid={`${testId}-actions-sep`} />
              ) : null}
              {hasPinsTrigger ? (
                <button
                  type="button"
                  className={['imp-ws-outline-toggle', pinsBtnActive ? 'is-active' : ''].filter(Boolean).join(' ')}
                  aria-label={resolvedPinsLabel}
                  aria-pressed={pinsBtnActive}
                  title={resolvedPinsLabel}
                  onClick={handleTogglePins}
                  onMouseEnter={() => setHoveredPreview(null)}
                  data-testid={`${testId}-pins`}
                >
                  <WorkspacePinIcon size={16} />
                  {typeof resolvedPinnedCount === 'number' && resolvedPinnedCount > 0 ? (
                    <span className="imp-ws-outline-pin-badge" aria-hidden="true">
                      {resolvedPinnedCount > 99 ? '99+' : resolvedPinnedCount}
                    </span>
                  ) : null}
                </button>
              ) : null}
            </div>
            {hasOutlineTrigger ? (
              <>
                <span
                  className="imp-ws-outline-sep imp-ws-outline-sep--track"
                  aria-hidden="true"
                  data-testid={`${testId}-track-sep`}
                />
                <div
                  className="imp-ws-outline-track"
                  onScroll={() => setHoveredPreview(null)}
                >
                  {items.map((item) => {
                    const isActive = item.active ?? item.id === activeId;
                    const isSub = item.level === 2;
                    const isHovered = hoveredPreview?.item.id === item.id;
                    return (
                      <button
                        key={item.id}
                        ref={isActive ? activeTickRef : undefined}
                        type="button"
                        className={[
                          'imp-ws-outline-item',
                          isSub ? 'is-sub' : '',
                          isActive ? 'is-active' : '',
                          isHovered ? 'is-hovered' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-label={item.label}
                        aria-current={isActive ? 'location' : undefined}
                        onMouseEnter={(e) => showItemPreview(item, e.currentTarget)}
                        onMouseLeave={() => clearItemPreview(item.id)}
                        onFocus={(e) => showItemPreview(item, e.currentTarget)}
                        onBlur={() => clearItemPreview(item.id)}
                        onClick={() => {
                          setHoveredPreview(null);
                          onSelect?.(item);
                        }}
                        data-testid={`${testId}-tick-${item.id}`}
                      >
                        <span className="imp-ws-outline-bar" aria-hidden="true" />
                        <span className="imp-ws-outline-label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                {hoveredPreview ? (
                  <div
                    className="imp-ws-outline-hover-card"
                    style={{ top: `${hoveredPreview.top}px` }}
                    role="tooltip"
                    data-item-id={hoveredPreview.item.id}
                    data-testid={`${testId}-hover-card`}
                  >
                    <span className="imp-ws-outline-hover-text">{hoveredPreview.item.label}</span>
                    {hoveredPreview.item.time ? (
                      <span className="imp-ws-outline-hover-time">{hoveredPreview.item.time}</span>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        ) : (
          <div className="imp-ws-outline-panel" style={topOffsetStyle} data-testid={`${testId}-panel`}>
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
                    className="imp-ws-outline-mode-btn"
                    aria-label={showingPins ? resolvedTitle : resolvedPinsLabel}
                    title={showingPins ? resolvedTitle : resolvedPinsLabel}
                    onClick={() => setPanelMode((m) => (m === 'pins' ? 'outline' : 'pins'))}
                    data-testid={`${testId}-switch-mode`}
                  >
                    {showingPins ? <WorkspaceOutlineIcon size={15} /> : <WorkspacePinIcon size={14} />}
                    <span>{showingPins ? resolvedTitle : resolvedPinsLabel}</span>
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
