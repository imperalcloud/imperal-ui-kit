import React, { useEffect, useMemo, useRef, useState } from 'react';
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

/* ─── Base Accessible Modal (Escape + Scrim + Focus Restore) ─────────────── */

export interface WorkspaceModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  closeLabel?: string;
  size?: 'sm' | 'md' | 'lg';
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
  closeLabel = 'Close dialog',
  size = 'md',
  children,
  footer,
  className,
  'data-testid': testId = 'workspace-modal',
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = `${testId}-title`;
  const descId = description ? `${testId}-desc` : undefined;

  useEffect(() => {
    if (!open) return;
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

  return (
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
            aria-label={closeLabel}
            title={closeLabel}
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
  title = 'Workspace search',
  placeholder = 'Search chats, agents, projects, automations, orchestra...',
  query,
  onQueryChange,
  items,
  onSelectItem,
  emptyLabel = 'Type to search across your workspace.',
  noMatchesLabel = 'No matches',
  closeLabel = 'Close search',
  children,
  className,
  'data-testid': testId = 'workspace-search-modal',
}) => {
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
      title={title}
      closeLabel={closeLabel}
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
          placeholder={placeholder}
          aria-label={title}
          onChange={(e) => setQuery(e.target.value)}
          data-testid={`${testId}-input`}
        />
      </div>

      {children ? (
        children
      ) : items ? (
        <div className="imp-ws-search-list" role="listbox" aria-label={title} data-testid={`${testId}-list`}>
          {filtered.length === 0 ? (
            <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
              {currentQuery.trim() ? noMatchesLabel : emptyLabel}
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
  orchestraDisabledReason = 'Add an agent to a project first.',
  onCreateNew,
  existingItems = [],
  onAssignExisting,
  title,
  newChatLabel = 'New chat',
  newAgentLabel = 'New agent',
  newAutomationLabel = 'New automation',
  newOrchestraLabel = 'New orchestra',
  addExistingHeading = 'Add existing',
  searchPlaceholder = 'Filter by name, type, or project...',
  noMatchesLabel = 'No matches',
  noItemsLabel = 'No other items available',
  unassignedLabel = 'Unassigned',
  confirmMoveTitle = 'Move to project?',
  confirmMoveDescription,
  moveConfirmLabel = 'Move',
  backLabel = 'Back',
  closeLabel = 'Close dialog',
  className,
  'data-testid': testId = 'workspace-add-to-project-modal',
}) => {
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
      const source = item.sourceProjectName ?? unassignedLabel;
      const hay = `${item.name} ${item.kind} ${source}`.toLowerCase();
      return hay.includes(q);
    });
  }, [eligibleItems, query, unassignedLabel]);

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
      : `Move "${pendingMove.name}" from "${pendingMove.sourceProjectName}" to "${projectName}"?`);

  return (
    <WorkspaceModal
      open={open}
      onClose={onClose}
      title={pendingMove ? confirmMoveTitle : (title ?? `Add to ${projectName}`)}
      closeLabel={closeLabel}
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
              {backLabel}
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
              {moveConfirmLabel}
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
                <span>{newChatLabel}</span>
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
                <span>{newAgentLabel}</span>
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
                <span>{newAutomationLabel}</span>
              </button>
              <button
                type="button"
                className="imp-ws-choice-btn"
                disabled={!canAddOrchestra}
                title={!canAddOrchestra ? orchestraDisabledReason : undefined}
                aria-describedby={!canAddOrchestra ? `${testId}-orchestra-hint` : undefined}
                onClick={() => {
                  if (!canAddOrchestra) return;
                  onCreateNew('orchestra');
                  onClose();
                }}
                data-testid={`${testId}-new-orchestra`}
              >
                <WorkspaceOrchestraIcon size={16} />
                <span>{newOrchestraLabel}</span>
              </button>
            </div>
          ) : null}

          {onCreateNew && !canAddOrchestra ? (
            <p id={`${testId}-orchestra-hint`} className="imp-ws-choice-hint" data-testid={`${testId}-orchestra-hint`}>
              {orchestraDisabledReason}
            </p>
          ) : null}

          <div className="imp-ws-modal-caption">{addExistingHeading}</div>

          <div className="imp-ws-search-input-wrap">
            <span className="imp-ws-search-input-icon" aria-hidden="true">
              <WorkspaceSearchIcon size={16} />
            </span>
            <input
              ref={searchInputRef}
              type="search"
              className="imp-ws-input"
              value={query}
              placeholder={searchPlaceholder}
              aria-label={addExistingHeading}
              onChange={(e) => setQuery(e.target.value)}
              data-testid={`${testId}-search`}
            />
          </div>

          <div className="imp-ws-search-list" role="listbox" aria-label={addExistingHeading} data-testid={`${testId}-results`}>
            {filteredItems.length === 0 ? (
              <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
                {query.trim() ? noMatchesLabel : noItemsLabel}
              </div>
            ) : (
              filteredItems.map((item) => {
                const source = item.sourceProjectName ?? unassignedLabel;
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
  title = 'Project access',
  emptyLabel = 'Only you have access to this project.',
  closeLabel = 'Close project access',
  footer,
  className,
  'data-testid': testId = 'workspace-project-access',
}) => (
  <WorkspaceModal
    open={open}
    onClose={onClose}
    title={title}
    description={projectName}
    closeLabel={closeLabel}
    size="sm"
    footer={footer}
    className={className}
    data-testid={testId}
  >
    {members.length === 0 ? (
      <div className="imp-ws-modal-empty" data-testid={`${testId}-empty`}>
        {emptyLabel}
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
