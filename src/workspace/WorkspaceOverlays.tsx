import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { closeAllPopovers } from '../parts/lib/popover';
import { useWorkspaceLocale, wsPick } from './i18n';
import {
  WorkspaceAgentIcon,
  WorkspaceAutomationIcon,
  WorkspaceChatIcon,
  WorkspaceCloseIcon,
  WorkspaceOrchestraIcon,
  WorkspaceSearchIcon,
  renderItemKindIcon,
} from './icons';
import type {
  WorkspaceAccessMember,
  WorkspaceAddExistingItem,
  WorkspaceItemKind,
  WorkspaceSearchItem,
} from './types';

/* ─── Base Accessible Modal (Escape + Scrim + Focus Restore + Portal) ────── */

export interface WorkspaceModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  closeLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Render into `document.body` via React portal (default: true in browser environments). */
  portal?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceModal: React.FC<WorkspaceModalProps> = ({
  open,
  onClose,
  title,
  description,
  closeLabel,
  size = 'md',
  portal = true,
  children,
  footer,
  className,
  'data-testid': testId = 'workspace-modal',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close dialog', 'Закрыть окно');
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = `${testId}-title`;
  const descId = description ? `${testId}-desc` : undefined;

  useEffect(() => {
    if (!open) return;
    closeAllPopovers();
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && prev.isConnected) {
        prev.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const modalNode = (
    <div
      className="imp-ws-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid={`${testId}-backdrop`}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={['imp-ws-modal', `imp-ws-modal--${size}`, className].filter(Boolean).join(' ')}
        data-testid={testId}
      >
        <div className="imp-ws-modal-header">
          <div className="imp-ws-modal-title-wrap">
            <h2 id={titleId} className="imp-ws-modal-title">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="imp-ws-modal-desc">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="imp-ws-icon-btn"
            aria-label={resolvedCloseLabel}
            title={resolvedCloseLabel}
            onClick={onClose}
            data-testid={`${testId}-close`}
          >
            <WorkspaceCloseIcon size={16} />
          </button>
        </div>
        <div className="imp-ws-modal-body">{children}</div>
        {footer ? <div className="imp-ws-modal-footer">{footer}</div> : null}
      </div>
    </div>
  );

  if (portal && typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
};

/* ─── Workspace Search Modal ─────────────────────────────────────────────── */

export interface WorkspaceSearchModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  placeholder?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  items?: readonly WorkspaceSearchItem[];
  onSelectItem?: (item: WorkspaceSearchItem) => void;
  emptyLabel?: string;
  noMatchesLabel?: string;
  closeLabel?: string;
  children?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSearchModal: React.FC<WorkspaceSearchModalProps> = ({
  open,
  onClose,
  title,
  placeholder,
  query,
  onQueryChange,
  items,
  onSelectItem,
  emptyLabel,
  noMatchesLabel,
  closeLabel,
  children,
  className,
  'data-testid': testId = 'workspace-search-modal',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedTitle = title ?? wsPick(locale, 'Workspace search', 'Поиск по рабочему пространству');
  const resolvedPlaceholder =
    placeholder ??
    wsPick(
      locale,
      'Search chats, agents, projects, automations, orchestra...',
      'Поиск по чатам, агентам, проектам, автоматизациям, оркестрам...',
    );
  const resolvedEmptyLabel =
    emptyLabel ??
    wsPick(locale, 'Type to search across your workspace.', 'Введите запрос для поиска по рабочему пространству.');
  const resolvedNoMatchesLabel = noMatchesLabel ?? wsPick(locale, 'No matches', 'Ничего не найдено');
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close search', 'Закрыть поиск');
  const [internalQuery, setInternalQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const currentQuery = query !== undefined ? query : internalQuery;

  const setQuery = (next: string) => {
    if (query === undefined) setInternalQuery(next);
    onQueryChange?.(next);
  };

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else if (query === undefined) {
      setInternalQuery('');
    }
  }, [open, query]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = currentQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.name} ${item.kind} ${item.source ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, currentQuery]);

  return (
    <WorkspaceModal
      open={open}
      onClose={onClose}
      title={resolvedTitle}
      closeLabel={resolvedCloseLabel}
      size="md"
      className={className}
      data-testid={testId}
    >
      <div className="imp-ws-search-input-wrap">
        <span className="imp-ws-search-input-icon" aria-hidden="true">
          <WorkspaceSearchIcon size={16} />
        </span>
        <input
          ref={inputRef}
          type="search"
          className="imp-ws-input"
          value={currentQuery}
          placeholder={resolvedPlaceholder}
          aria-label={resolvedTitle}
          onChange={(e) => setQuery(e.target.value)}
          data-testid={`${testId}-input`}
        />
      </div>

      {children ? (
        children
      ) : items ? (
        <div className="imp-ws-search-list" role="listbox" aria-label={resolvedTitle} data-testid={`${testId}-list`}>
          {filtered.length === 0 ? (
            <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
              {currentQuery.trim() ? resolvedNoMatchesLabel : resolvedEmptyLabel}
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={false}
                className="imp-ws-result-row"
                onClick={() => {
                  onSelectItem?.(item);
                  onClose();
                }}
                data-testid={`${testId}-item-${item.id}`}
              >
                <span className="imp-ws-result-icon" aria-hidden="true">
                  {item.icon ??
                    (item.kind === 'project' ? null : renderItemKindIcon(item.kind, 16))}
                </span>
                <span className="imp-ws-result-text">
                  <b className="imp-ws-result-name">{item.name}</b>
                  <small className="imp-ws-result-meta">
                    {[item.kind, item.source].filter(Boolean).join(' · ')}
                  </small>
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </WorkspaceModal>
  );
};

/* ─── Add To Project Modal (Sidebar Vlad v4 spec) ────────────────────────── */

export interface WorkspaceAddToProjectModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  /** Whether the target project contains at least one agent (unlocks New orchestra & Orchestra existing items). */
  canAddOrchestra?: boolean;
  /** Hint shown when Orchestra creation is disabled because the project has no agent yet. */
  orchestraDisabledReason?: string;
  onCreateNew?: (kind: WorkspaceItemKind) => void;
  existingItems?: readonly WorkspaceAddExistingItem[];
  onAssignExisting?: (item: WorkspaceAddExistingItem) => void;
  /** i18n labels with English defaults */
  title?: string;
  newChatLabel?: string;
  newAgentLabel?: string;
  newAutomationLabel?: string;
  newOrchestraLabel?: string;
  addExistingHeading?: string;
  searchPlaceholder?: string;
  noMatchesLabel?: string;
  noItemsLabel?: string;
  unassignedLabel?: string;
  confirmMoveTitle?: string;
  confirmMoveDescription?: (item: WorkspaceAddExistingItem, targetProjectName: string) => string;
  moveConfirmLabel?: string;
  backLabel?: string;
  closeLabel?: string;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceAddToProjectModal: React.FC<WorkspaceAddToProjectModalProps> = ({
  open,
  onClose,
  projectName,
  canAddOrchestra = false,
  orchestraDisabledReason,
  onCreateNew,
  existingItems = [],
  onAssignExisting,
  title,
  newChatLabel,
  newAgentLabel,
  newAutomationLabel,
  newOrchestraLabel,
  addExistingHeading,
  searchPlaceholder,
  noMatchesLabel,
  noItemsLabel,
  unassignedLabel,
  confirmMoveTitle,
  confirmMoveDescription,
  moveConfirmLabel,
  backLabel,
  closeLabel,
  className,
  'data-testid': testId = 'workspace-add-to-project-modal',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedOrchestraDisabledReason =
    orchestraDisabledReason ?? wsPick(locale, 'Add an agent to a project first.', 'Сначала добавьте агента в проект.');
  const resolvedNewChatLabel = newChatLabel ?? wsPick(locale, 'New chat', 'Новый чат');
  const resolvedNewAgentLabel = newAgentLabel ?? wsPick(locale, 'New agent', 'Новый агент');
  const resolvedNewAutomationLabel = newAutomationLabel ?? wsPick(locale, 'New automation', 'Новая автоматизация');
  const resolvedNewOrchestraLabel = newOrchestraLabel ?? wsPick(locale, 'New orchestra', 'Новый оркестр');
  const resolvedAddExistingHeading = addExistingHeading ?? wsPick(locale, 'Add existing', 'Добавить существующее');
  const resolvedSearchPlaceholder =
    searchPlaceholder ??
    wsPick(locale, 'Filter by name, type, or project...', 'Фильтр по названию, типу или проекту...');
  const resolvedNoMatchesLabel = noMatchesLabel ?? wsPick(locale, 'No matches', 'Ничего не найдено');
  const resolvedNoItemsLabel = noItemsLabel ?? wsPick(locale, 'No other items available', 'Нет доступных элементов');
  const resolvedUnassignedLabel = unassignedLabel ?? wsPick(locale, 'Unassigned', 'Без проекта');
  const resolvedConfirmMoveTitle = confirmMoveTitle ?? wsPick(locale, 'Move to project?', 'Переместить в проект?');
  const resolvedMoveConfirmLabel = moveConfirmLabel ?? wsPick(locale, 'Move', 'Переместить');
  const resolvedBackLabel = backLabel ?? wsPick(locale, 'Back', 'Назад');
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close dialog', 'Закрыть окно');
  const [query, setQuery] = useState('');
  const [pendingMove, setPendingMove] = useState<WorkspaceAddExistingItem | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setPendingMove(null);
      searchInputRef.current?.focus();
    }
  }, [open]);

  const eligibleItems = useMemo(
    () => existingItems.filter((item) => canAddOrchestra || item.kind !== 'orchestra'),
    [existingItems, canAddOrchestra],
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return eligibleItems;
    return eligibleItems.filter((item) => {
      const source = item.sourceProjectName ?? resolvedUnassignedLabel;
      const hay = `${item.name} ${item.kind} ${source}`.toLowerCase();
      return hay.includes(q);
    });
  }, [eligibleItems, query, resolvedUnassignedLabel]);

  const handleSelectExisting = (item: WorkspaceAddExistingItem) => {
    if (item.sourceProjectName) {
      setPendingMove(item);
    } else {
      onAssignExisting?.(item);
      onClose();
    }
  };

  const confirmText =
    pendingMove &&
    (confirmMoveDescription
      ? confirmMoveDescription(pendingMove, projectName)
      : wsPick(
          locale,
          `Move "${pendingMove.name}" from "${pendingMove.sourceProjectName}" to "${projectName}"?`,
          `Переместить «${pendingMove.name}» из «${pendingMove.sourceProjectName}» в «${projectName}»?`,
        ));

  const resolvedTitle = title ?? wsPick(locale, `Add to ${projectName}`, `Добавить в ${projectName}`);

  return (
    <WorkspaceModal
      open={open}
      onClose={onClose}
      title={pendingMove ? resolvedConfirmMoveTitle : resolvedTitle}
      closeLabel={resolvedCloseLabel}
      size="md"
      className={className}
      data-testid={testId}
    >
      {pendingMove ? (
        <div className="imp-ws-confirm-move" data-testid={`${testId}-confirm`}>
          <p className="imp-ws-modal-desc">{confirmText}</p>
          <div className="imp-ws-confirm-actions">
            <button
              type="button"
              className="imp-ws-btn"
              onClick={() => setPendingMove(null)}
              data-testid={`${testId}-back`}
            >
              {resolvedBackLabel}
            </button>
            <button
              type="button"
              className="imp-ws-btn imp-ws-btn--primary"
              onClick={() => {
                onAssignExisting?.(pendingMove);
                setPendingMove(null);
                onClose();
              }}
              data-testid={`${testId}-confirm-move`}
            >
              {resolvedMoveConfirmLabel}
            </button>
          </div>
        </div>
      ) : (
        <>
          {onCreateNew ? (
            <div className="imp-ws-choices" data-testid={`${testId}-choices`}>
              <button
                type="button"
                className="imp-ws-choice-btn"
                onClick={() => {
                  onCreateNew('chat');
                  onClose();
                }}
                data-testid={`${testId}-new-chat`}
              >
                <WorkspaceChatIcon size={16} />
                <span>{resolvedNewChatLabel}</span>
              </button>
              <button
                type="button"
                className="imp-ws-choice-btn"
                onClick={() => {
                  onCreateNew('agent');
                  onClose();
                }}
                data-testid={`${testId}-new-agent`}
              >
                <WorkspaceAgentIcon size={16} />
                <span>{resolvedNewAgentLabel}</span>
              </button>
              <button
                type="button"
                className="imp-ws-choice-btn"
                onClick={() => {
                  onCreateNew('automation');
                  onClose();
                }}
                data-testid={`${testId}-new-automation`}
              >
                <WorkspaceAutomationIcon size={16} />
                <span>{resolvedNewAutomationLabel}</span>
              </button>
              <button
                type="button"
                className="imp-ws-choice-btn"
                disabled={!canAddOrchestra}
                title={!canAddOrchestra ? resolvedOrchestraDisabledReason : undefined}
                aria-describedby={!canAddOrchestra ? `${testId}-orchestra-hint` : undefined}
                onClick={() => {
                  if (!canAddOrchestra) return;
                  onCreateNew('orchestra');
                  onClose();
                }}
                data-testid={`${testId}-new-orchestra`}
              >
                <WorkspaceOrchestraIcon size={16} />
                <span>{resolvedNewOrchestraLabel}</span>
              </button>
            </div>
          ) : null}

          {onCreateNew && !canAddOrchestra ? (
            <p id={`${testId}-orchestra-hint`} className="imp-ws-choice-hint" data-testid={`${testId}-orchestra-hint`}>
              {resolvedOrchestraDisabledReason}
            </p>
          ) : null}

          <div className="imp-ws-modal-caption">{resolvedAddExistingHeading}</div>

          <div className="imp-ws-search-input-wrap">
            <span className="imp-ws-search-input-icon" aria-hidden="true">
              <WorkspaceSearchIcon size={16} />
            </span>
            <input
              ref={searchInputRef}
              type="search"
              className="imp-ws-input"
              value={query}
              placeholder={resolvedSearchPlaceholder}
              aria-label={resolvedAddExistingHeading}
              onChange={(e) => setQuery(e.target.value)}
              data-testid={`${testId}-search`}
            />
          </div>

          <div className="imp-ws-search-list" role="listbox" aria-label={resolvedAddExistingHeading} data-testid={`${testId}-results`}>
            {filteredItems.length === 0 ? (
              <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
                {query.trim() ? resolvedNoMatchesLabel : resolvedNoItemsLabel}
              </div>
            ) : (
              filteredItems.map((item) => {
                const source = item.sourceProjectName ?? resolvedUnassignedLabel;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="imp-ws-result-row"
                    onClick={() => handleSelectExisting(item)}
                    data-testid={`${testId}-existing-${item.id}`}
                  >
                    <span className="imp-ws-result-icon" aria-hidden="true">
                      {item.icon ?? renderItemKindIcon(item.kind, 16)}
                    </span>
                    <span className="imp-ws-result-text">
                      <b className="imp-ws-result-name">{item.name}</b>
                      <small className="imp-ws-result-meta">
                        {item.kind} · {source}
                      </small>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
    </WorkspaceModal>
  );
};

/* ─── Project Access Popover / Dialog (Read-Only Members List) ───────────── */

export interface WorkspaceProjectAccessPopoverProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  members: readonly WorkspaceAccessMember[];
  title?: string;
  emptyLabel?: string;
  closeLabel?: string;
  footer?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceProjectAccessPopover: React.FC<WorkspaceProjectAccessPopoverProps> = ({
  open,
  onClose,
  projectName,
  members,
  title,
  emptyLabel,
  closeLabel,
  footer,
  className,
  'data-testid': testId = 'workspace-project-access',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedTitle = title ?? wsPick(locale, 'Project access', 'Доступ к проекту');
  const resolvedEmptyLabel =
    emptyLabel ?? wsPick(locale, 'Only you have access to this project.', 'Доступ к этому проекту есть только у вас.');
  const resolvedCloseLabel = closeLabel ?? wsPick(locale, 'Close project access', 'Закрыть доступ к проекту');

  return (
    <WorkspaceModal
      open={open}
      onClose={onClose}
      title={resolvedTitle}
      description={projectName}
      closeLabel={resolvedCloseLabel}
      size="sm"
      footer={footer}
      className={className}
      data-testid={testId}
    >
      {members.length === 0 ? (
        <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
          {resolvedEmptyLabel}
        </div>
      ) : (
        <ul className="imp-ws-member-list" data-testid={`${testId}-list`}>
          {members.map((member) => {
            const initials = member.name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? '')
              .join('');
            return (
              <li key={member.id} className="imp-ws-member-row" data-testid={`${testId}-member-${member.id}`}>
                <span className="imp-ws-member-avatar" aria-hidden="true">
                  {member.avatar ?? initials}
                </span>
                <span className="imp-ws-member-info">
                  <span className="imp-ws-member-name">{member.name}</span>
                  {member.email ? <span className="imp-ws-member-email">{member.email}</span> : null}
                </span>
                {member.role ? <span className="imp-ws-member-role">{member.role}</span> : null}
              </li>
            );
          })}
        </ul>
      )}
    </WorkspaceModal>
  );
};
