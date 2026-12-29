import React, { useEffect, useRef, useState } from 'react';
import {
  WorkspaceAttentionIcon,
  WorkspaceBoardIcon,
  WorkspaceChevronUpIcon,
  WorkspaceFolderIcon,
  WorkspaceFolderOpenIcon,
  WorkspacePlusIcon,
  WorkspaceSearchIcon,
  WorkspaceSettingsIcon,
  WorkspaceStoppedCircleIcon,
  WorkspaceUsersIcon,
  renderItemKindIcon,
  renderProjectEnvironmentIcon,
  renderSectionIcon,
} from './icons';
import type {
  WorkspaceAgentLocality,
  WorkspaceDropPosition,
  WorkspaceItemKind,
  WorkspaceItemStatus,
  WorkspaceProjectEnvironment,
  WorkspaceSectionId,
  WorkspaceShareRole,
} from './types';

/* ─── Inline rename input (IME-safe, F2 / dblclick, no blur double-save) ─── */

interface InlineRenameInputProps {
  initialValue: string;
  ariaLabel: string;
  onCommit: (nextName: string) => void;
  onCancel: () => void;
  testId?: string;
}

const InlineRenameInput: React.FC<InlineRenameInputProps> = ({
  initialValue,
  ariaLabel,
  onCommit,
  onCancel,
  testId,
}) => {
  const [draft, setDraft] = useState(initialValue);
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const settledRef = useRef(false);
  const composingRef = useRef(false);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    el.select();
  }, []);

  const commit = () => {
    if (settledRef.current) return;
    const trimmed = draft.trim();
    if (!trimmed) {
      setInvalid(true);
      inputRef.current?.focus();
      return;
    }
    settledRef.current = true;
    onCommit(trimmed);
  };

  const cancel = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    onCancel();
  };

  return (
    <input
      ref={inputRef}
      type="text"
      className={['imp-ws-edit', invalid ? 'is-invalid' : ''].filter(Boolean).join(' ')}
      value={draft}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        setDraft(e.target.value);
        if (invalid && e.target.value.trim()) setInvalid(false);
      }}
      onCompositionStart={() => {
        composingRef.current = true;
      }}
      onCompositionEnd={() => {
        composingRef.current = false;
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (composingRef.current || e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          cancel();
        }
      }}
      onBlur={() => {
        cancel();
      }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      data-testid={testId}
    />
  );
};

/* ─── Sidebar Header: Start new (36px accent) + Search (36x36 control) ───── */

export interface WorkspaceSidebarHeaderProps {
  onStartNew?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSearch?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  startLabel?: string;
  searchLabel?: string;
  searchTooltip?: string;
  searchButtonRef?: React.Ref<HTMLButtonElement>;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSidebarHeader: React.FC<WorkspaceSidebarHeaderProps> = ({
  onStartNew,
  onSearch,
  startLabel = 'Start new',
  searchLabel = 'Search workspace',
  searchTooltip,
  searchButtonRef,
  className,
  'data-testid': testId = 'workspace-sidebar-header',
}) => (
  <div className={['imp-ws-sidebar-top', className].filter(Boolean).join(' ')} data-testid={testId}>
    {onStartNew ? (
      <button
        type="button"
        className="imp-ws-start-btn"
        onClick={onStartNew}
        data-testid={`${testId}-start`}
      >
        <WorkspacePlusIcon size={16} />
        <span>{startLabel}</span>
      </button>
    ) : null}
    <button
      ref={searchButtonRef}
      type="button"
      className={['imp-ws-search-btn', !onStartNew ? 'is-full' : ''].filter(Boolean).join(' ')}
      aria-label={searchLabel}
      title={searchTooltip ?? searchLabel}
      onClick={onSearch}
      data-testid={`${testId}-search`}
    >
      <WorkspaceSearchIcon size={16} />
      {!onStartNew ? <span className="imp-ws-search-btn-label">{searchLabel}</span> : null}
    </button>
  </div>
);

/* ─── Sidebar Scroll Container ───────────────────────────────────────────── */

export interface WorkspaceSidebarScrollProps {
  children: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSidebarScroll: React.FC<WorkspaceSidebarScrollProps> = ({
  children,
  className,
  'data-testid': testId = 'workspace-sidebar-scroll',
}) => (
  <div className={['imp-ws-sidebar-scroll', className].filter(Boolean).join(' ')} data-testid={testId}>
    {children}
  </div>
);

/* ─── Sidebar Section (Vlad v4: 5 sections without Files) ────────────────── */

export interface WorkspaceSidebarSectionProps {
  id: WorkspaceSectionId;
  title: string;
  /** Optional custom icon; defaults to canonical section icon. */
  icon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  onAdd?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  addLabel?: string;
  /** Renders a 1px divider above this section. */
  divider?: boolean;
  /** Optional muted empty message shown when open and children is empty. */
  emptyLabel?: string;
  /** Canonical pointer-DnD drop-zone id (e.g. 'section:chats'). Applied to body when open, head when collapsed (4173 parity). */
  dropZoneId?: string;
  /** Highlights the section as an active drag-and-drop container target (e.g. dropping an item out of a project). */
  dropActive?: boolean;
  onDragOver?: React.DragEventHandler<HTMLElement>;
  onDragLeave?: React.DragEventHandler<HTMLElement>;
  onDrop?: React.DragEventHandler<HTMLElement>;
  children?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSidebarSection: React.FC<WorkspaceSidebarSectionProps> = ({
  id,
  title,
  icon,
  open,
  onToggle,
  onAdd,
  addLabel,
  divider = false,
  emptyLabel,
  dropZoneId,
  dropActive = false,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
  className,
  'data-testid': testId,
}) => {
  const resolvedTestId = testId ?? `workspace-section-${id}`;
  const hasChildren = React.Children.count(children) > 0;
  const headIsDropZone = Boolean(dropZoneId) && !open;
  const bodyIsDropZone = Boolean(dropZoneId) && open;

  return (
    <section
      className={['imp-ws-section', open ? 'is-open' : '', dropActive ? 'drop-inside' : '', className]
        .filter(Boolean)
        .join(' ')}
      aria-label={title}
      data-section-id={id}
      data-testid={resolvedTestId}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {divider ? <div className="imp-ws-divider" role="separator" /> : null}
      <div
        className={['imp-ws-section-head', headIsDropZone ? 'imp-ws-drop-zone' : ''].filter(Boolean).join(' ')}
        data-drop-zone={headIsDropZone ? dropZoneId : undefined}
        data-testid={`${resolvedTestId}-head`}
      >
        <button
          type="button"
          className="imp-ws-section-toggle"
          aria-expanded={open}
          onClick={onToggle}
          data-testid={`${resolvedTestId}-toggle`}
        >
          <span
            className="imp-ws-section-icon"
            aria-hidden="true"
            data-folder-state={id === 'projects' ? (open ? 'open' : 'closed') : undefined}
            data-testid={`${resolvedTestId}-icon`}
          >
            {icon ?? renderSectionIcon(id, 18, open)}
          </span>
          <span className="imp-ws-row-label">{title}</span>
          {open ? (
            <span className="imp-ws-section-chevron" aria-hidden="true">
              <WorkspaceChevronUpIcon size={14} />
            </span>
          ) : null}
        </button>

        {onAdd ? (
          <button
            type="button"
            className="imp-ws-icon-btn imp-ws-plus imp-ws-quiet"
            aria-label={addLabel ?? `Add to ${title}`}
            title={addLabel ?? `Add to ${title}`}
            onClick={(e) => {
              e.stopPropagation();
              onAdd(e);
            }}
            data-testid={`${resolvedTestId}-add`}
          >
            <WorkspacePlusIcon size={17} />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          className={['imp-ws-section-body', bodyIsDropZone ? 'imp-ws-drop-zone' : ''].filter(Boolean).join(' ')}
          data-drop-zone={bodyIsDropZone ? dropZoneId : undefined}
          data-testid={`${resolvedTestId}-body`}
        >
          {hasChildren ? children : emptyLabel ? <p className="imp-ws-empty">{emptyLabel}</p> : null}
        </div>
      ) : null}
    </section>
  );
};

/* ─── Project Row (Vlad v4: 38px, no chevron, Board/Settings/+ on hover) ─── */

export interface WorkspaceProjectRowProps {
  id: string;
  name: string;
  open: boolean;
  onToggle: () => void;
  /** Optional cloud (filled) or local (outline monitor) environment glyph. */
  environment?: WorkspaceProjectEnvironment | null;
  environmentTooltip?: string;
  /** Optional shared member count (>0 shows access button independently of env icon). */
  accessCount?: number;
  accessTooltip?: string;
  onOpenAccess?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Marks an incoming shared project (owned by another person) with a distinct badge and owner attribution. */
  shared?: boolean;
  sharedLabel?: string;
  ownerLabel?: string;
  role?: WorkspaceShareRole | string;
  /** Hover/focus actions strictly in order: Board, Settings, +. */
  onOpenBoard?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  boardActive?: boolean;
  boardExpanded?: boolean;
  onOpenSettings?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onAdd?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Inline rename state (triggered via F2 on project row). */
  editing?: boolean;
  onStartRename?: () => void;
  onCommitRename?: (nextName: string) => void;
  onCancelRename?: () => void;
  /** i18n labels with English defaults. */
  boardLabel?: string;
  settingsLabel?: string;
  addLabel?: string;
  renameLabel?: string;
  /** Canonical pointer-DnD drop-zone id for the project block (e.g. `project:${id}`). */
  dropZoneId?: string;
  /** Pointer-event drag-and-drop starter (4173 parity). */
  onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  /** Keyboard reorder callbacks (Alt+ArrowUp / Alt+ArrowDown). */
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  /** Drag-and-drop state & handlers (ordering only). */
  draggable?: boolean;
  dragging?: boolean;
  dropPosition?: WorkspaceDropPosition;
  onDragStart?: React.DragEventHandler<HTMLDivElement>;
  onDragOver?: React.DragEventHandler<HTMLDivElement>;
  onDragLeave?: React.DragEventHandler<HTMLDivElement>;
  onDrop?: React.DragEventHandler<HTMLDivElement>;
  onDragEnd?: React.DragEventHandler<HTMLDivElement>;
  /** Nested project subgroups & item rows rendered when open. */
  children?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceProjectRow: React.FC<WorkspaceProjectRowProps> = ({
  id,
  name,
  open,
  onToggle,
  environment = null,
  environmentTooltip,
  accessCount,
  accessTooltip,
  onOpenAccess,
  shared = false,
  sharedLabel = 'Shared',
  ownerLabel,
  role,
  onOpenBoard,
  boardActive = false,
  boardExpanded,
  onOpenSettings,
  onAdd,
  editing = false,
  onStartRename,
  onCommitRename,
  onCancelRename,
  boardLabel = 'Project board',
  settingsLabel = 'Project settings',
  addLabel = 'Add to project',
  renameLabel = 'Rename project',
  dropZoneId,
  onPointerDown,
  onMoveUp,
  onMoveDown,
  draggable = false,
  dragging = false,
  dropPosition = null,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  children,
  className,
  'data-testid': testId,
}) => {
  const resolvedTestId = testId ?? `workspace-project-${id}`;
  const showAccess = typeof accessCount === 'number' && accessCount > 0;
  const defaultEnvTip = environment === 'cloud' ? 'Cloud project' : environment === 'local' ? 'Local project' : undefined;
  const defaultAccessTip =
    showAccess ? `Shared with ${accessCount} ${accessCount === 1 ? 'person' : 'people'} · Click to open` : undefined;
  const sharedMetaParts = [
    ownerLabel ? `by ${ownerLabel}` : null,
    role ? String(role) : null,
  ].filter(Boolean);
  const sharedTooltip = shared
    ? [sharedLabel, ...sharedMetaParts].join(' · ')
    : undefined;

  const rowClasses = [
    'imp-ws-row',
    'imp-ws-project',
    shared ? 'is-shared' : '',
    boardActive ? 'is-board-active' : '',
    dragging ? 'is-dragging' : '',
    dropPosition === 'before' ? 'drop-before' : '',
    dropPosition === 'after' ? 'drop-after' : '',
    dropPosition === 'inside' ? 'drop-inside' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={['imp-ws-project-block', open ? 'is-open' : '', dropZoneId ? 'imp-ws-drop-zone' : '', className]
        .filter(Boolean)
        .join(' ')}
      data-project-id={id}
      data-drop-zone={dropZoneId}
      data-testid={resolvedTestId}
    >
      <div
        className={rowClasses}
        draggable={draggable && !editing}
        onPointerDown={!editing ? onPointerDown : undefined}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        data-testid={`${resolvedTestId}-row`}
      >
        <span
          className="imp-ws-project-folder"
          aria-hidden="true"
          data-folder-state={open ? 'open' : 'closed'}
          data-testid={`${resolvedTestId}-folder`}
        >
          {open ? <WorkspaceFolderOpenIcon size={18} /> : <WorkspaceFolderIcon size={18} />}
        </span>

        {environment ? (
          <span
            className={['imp-ws-env', environment === 'cloud' ? 'is-cloud' : 'is-local'].join(' ')}
            role="img"
            data-tip={environmentTooltip ?? defaultEnvTip}
            aria-label={environmentTooltip ?? defaultEnvTip}
            data-testid={`${resolvedTestId}-env`}
          >
            {renderProjectEnvironmentIcon(environment, 12)}
          </span>
        ) : null}

        {showAccess ? (
          <button
            type="button"
            className="imp-ws-sharing"
            aria-label={accessTooltip ?? defaultAccessTip}
            data-tip={accessTooltip ?? defaultAccessTip}
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onOpenAccess?.(e);
            }}
            data-testid={`${resolvedTestId}-access`}
          >
            <WorkspaceUsersIcon size={13} />
            <span>{accessCount}</span>
          </button>
        ) : null}

        {shared ? (
          <span
            className="imp-ws-shared-pill"
            role="img"
            aria-label={sharedTooltip ?? sharedLabel}
            data-tip={sharedTooltip ?? sharedLabel}
            title={sharedTooltip ?? sharedLabel}
            data-testid={`${resolvedTestId}-shared`}
          >
            <WorkspaceUsersIcon size={11} />
            <span>{sharedLabel}</span>
          </span>
        ) : null}

        {editing && onCommitRename && onCancelRename ? (
          <InlineRenameInput
            initialValue={name}
            ariaLabel={renameLabel}
            onCommit={onCommitRename}
            onCancel={onCancelRename}
            testId={`${resolvedTestId}-rename-input`}
          />
        ) : (
          <button
            type="button"
            className="imp-ws-row-title"
            aria-expanded={open}
            aria-keyshortcuts={onMoveUp || onMoveDown ? 'Alt+ArrowUp Alt+ArrowDown' : undefined}
            title={shared && sharedTooltip ? `${name} (${sharedTooltip})` : name}
            onClick={onToggle}
            onKeyDown={(e) => {
              if (e.altKey && e.key === 'ArrowUp' && onMoveUp) {
                e.preventDefault();
                e.stopPropagation();
                onMoveUp();
                return;
              }
              if (e.altKey && e.key === 'ArrowDown' && onMoveDown) {
                e.preventDefault();
                e.stopPropagation();
                onMoveDown();
                return;
              }
              if (e.key === 'F2' && onStartRename) {
                e.preventDefault();
                e.stopPropagation();
                onStartRename();
              }
            }}
            data-testid={`${resolvedTestId}-title`}
          >
            <span className="imp-ws-row-label">{name}</span>
            {shared && ownerLabel ? (
              <span className="imp-ws-row-owner" data-testid={`${resolvedTestId}-owner`}>
                {ownerLabel}
              </span>
            ) : null}
          </button>
        )}

        <div className="imp-ws-row-actions">
          {onOpenBoard ? (
            <button
              type="button"
              className="imp-ws-icon-btn imp-ws-board-btn imp-ws-quiet"
              aria-label={boardLabel}
              aria-expanded={boardExpanded}
              title={boardLabel}
              onClick={(e) => {
                e.stopPropagation();
                onOpenBoard(e);
              }}
              data-testid={`${resolvedTestId}-board`}
            >
              <WorkspaceBoardIcon size={16} />
            </button>
          ) : null}

          {onOpenSettings ? (
            <button
              type="button"
              className="imp-ws-icon-btn imp-ws-quiet"
              aria-label={settingsLabel}
              title={settingsLabel}
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings(e);
              }}
              data-testid={`${resolvedTestId}-settings`}
            >
              <WorkspaceSettingsIcon size={16} />
            </button>
          ) : null}

          {onAdd ? (
            <button
              type="button"
              className="imp-ws-icon-btn imp-ws-plus imp-ws-quiet"
              aria-label={addLabel}
              title={addLabel}
              onClick={(e) => {
                e.stopPropagation();
                onAdd(e);
              }}
              data-testid={`${resolvedTestId}-add`}
            >
              <WorkspacePlusIcon size={17} />
            </button>
          ) : null}
        </div>
      </div>

      {open ? children : null}
    </div>
  );
};

/* ─── Project Subgroup Header (9/500 uppercase 0.12em, 22px, no chevron) ─── */

export interface WorkspaceSubgroupHeaderProps {
  label: string;
  open?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  tooltip?: string;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceSubgroupHeader: React.FC<WorkspaceSubgroupHeaderProps> = ({
  label,
  open,
  onClick,
  tooltip,
  className,
  'data-testid': testId,
}) => (
  <button
    type="button"
    className={['imp-ws-group-title', className].filter(Boolean).join(' ')}
    aria-expanded={open}
    title={tooltip}
    onClick={onClick}
    data-testid={testId ?? `workspace-subgroup-${label.toLowerCase()}`}
  >
    {label}
  </button>
);

/* ─── Item Row (36px, signals priority error > unseen, working wave, gear) ─ */

const DEFAULT_KIND_TOOLTIP: Record<WorkspaceItemKind, string> = {
  chat: 'Chat',
  agent: 'Agent',
  automation: 'Automation',
  orchestra: 'Orchestra',
};

export interface WorkspaceItemRowProps {
  id: string;
  kind: WorkspaceItemKind;
  name: string;
  /** Optional custom type icon (defaults to monochrome kind icon). */
  icon?: React.ReactNode;
  active?: boolean;
  /** Live execution / signal state: 'error' takes priority over 'unseen' and 'working'. */
  status?: WorkspaceItemStatus;
  /** Explicit working flag when unseen result is also present (ignored while status === 'error'). */
  working?: boolean;
  /** Marks an incoming shared item (e.g. Shared Agent or Shared Chat owned by another person). */
  shared?: boolean;
  sharedLabel?: string;
  ownerLabel?: string;
  role?: WorkspaceShareRole | string;
  /** Optional execution locality indicator (local machine vs remote/cloud) for agents. */
  locality?: WorkspaceAgentLocality | null;
  localityTooltip?: string;
  onSelect: () => void;
  onOpenSettings?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Inline rename state (triggered via F2 or double-click on title). */
  editing?: boolean;
  onStartRename?: () => void;
  onCommitRename?: (nextName: string) => void;
  onCancelRename?: () => void;
  /** i18n labels & tooltips with English defaults. */
  typeTooltip?: string;
  settingsLabel?: string;
  workingLabel?: string;
  unseenTooltip?: string;
  attentionTooltip?: string;
  errorTooltip?: string;
  renameLabel?: string;
  /** Pointer-event drag-and-drop starter (4173 parity). */
  onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  /** Keyboard reorder callbacks (Alt+ArrowUp / Alt+ArrowDown). */
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  /** Drag-and-drop state & handlers. */
  draggable?: boolean;
  dragging?: boolean;
  dropPosition?: WorkspaceDropPosition;
  onDragStart?: React.DragEventHandler<HTMLDivElement>;
  onDragOver?: React.DragEventHandler<HTMLDivElement>;
  onDragLeave?: React.DragEventHandler<HTMLDivElement>;
  onDrop?: React.DragEventHandler<HTMLDivElement>;
  onDragEnd?: React.DragEventHandler<HTMLDivElement>;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceItemRow: React.FC<WorkspaceItemRowProps> = ({
  id,
  kind,
  name,
  icon,
  active = false,
  status = 'idle',
  working = false,
  shared = false,
  sharedLabel = 'Shared',
  ownerLabel,
  role,
  locality = null,
  localityTooltip,
  onSelect,
  onOpenSettings,
  editing = false,
  onStartRename,
  onCommitRename,
  onCancelRename,
  typeTooltip,
  settingsLabel = 'Settings',
  workingLabel = 'working',
  unseenTooltip = 'New result. Open to review.',
  attentionTooltip = 'Waiting on your input.',
  errorTooltip = 'Workflow stopped due to an error.',
  renameLabel = 'Rename item',
  onPointerDown,
  onMoveUp,
  onMoveDown,
  draggable = false,
  dragging = false,
  dropPosition = null,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  className,
  'data-testid': testId,
}) => {
  const resolvedTestId = testId ?? `workspace-item-${id}`;
  const isError = status === 'error';
  const isAttention = !isError && status === 'attention';
  const isUnseen = !isError && !isAttention && status === 'unseen';
  const isWorking = !isError && (status === 'working' || working);
  const resolvedLocalityEnv: WorkspaceProjectEnvironment | null =
    locality === 'local' ? 'local' : locality === 'cloud' || locality === 'remote' ? 'cloud' : null;
  const defaultLocalityTip =
    locality === 'local'
      ? 'On this computer'
      : locality === 'remote'
        ? 'On another computer'
        : locality === 'cloud'
          ? 'In the cloud'
          : undefined;
  const itemSharedMeta = [
    ownerLabel ? `by ${ownerLabel}` : null,
    role ? String(role) : null,
  ].filter(Boolean);
  const itemSharedTip = shared ? [sharedLabel, ...itemSharedMeta].join(' · ') : undefined;

  const rowClasses = [
    'imp-ws-row',
    'imp-ws-item',
    shared ? 'is-shared' : '',
    active ? 'is-active' : '',
    isAttention ? 'is-attention' : '',
    dragging ? 'is-dragging' : '',
    dropPosition === 'before' ? 'drop-before' : '',
    dropPosition === 'after' ? 'drop-after' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rowClasses}
      draggable={draggable && !editing}
      onPointerDown={!editing ? onPointerDown : undefined}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      data-item-id={id}
      data-item-kind={kind}
      data-status={status}
      data-testid={resolvedTestId}
    >
      {isError ? (
        <span
          className="imp-ws-signal imp-ws-stopped"
          role="img"
          aria-label={errorTooltip}
          data-tip={errorTooltip}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          data-testid={`${resolvedTestId}-signal-error`}
        >
          <WorkspaceStoppedCircleIcon size={16} />
        </span>
      ) : isAttention ? (
        <span
          className="imp-ws-signal imp-ws-attention"
          role="img"
          aria-label={attentionTooltip}
          data-tip={attentionTooltip}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          data-testid={`${resolvedTestId}-signal-attention`}
        >
          <WorkspaceAttentionIcon size={16} />
        </span>
      ) : isUnseen ? (
        <span
          className="imp-ws-signal imp-ws-unseen"
          role="img"
          aria-label={unseenTooltip}
          data-tip={unseenTooltip}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          data-testid={`${resolvedTestId}-signal-unseen`}
        />
      ) : null}

      <span
        className="imp-ws-type"
        data-tip={typeTooltip ?? DEFAULT_KIND_TOOLTIP[kind]}
        aria-hidden="true"
        data-testid={`${resolvedTestId}-type`}
      >
        {icon ?? renderItemKindIcon(kind, 16)}
      </span>

      {shared ? (
        <span
          className="imp-ws-shared-pill"
          role="img"
          aria-label={itemSharedTip ?? sharedLabel}
          data-tip={itemSharedTip ?? sharedLabel}
          title={itemSharedTip ?? sharedLabel}
          data-testid={`${resolvedTestId}-shared`}
        >
          <WorkspaceUsersIcon size={11} />
          <span>{sharedLabel}</span>
        </span>
      ) : resolvedLocalityEnv ? (
        <span
          className={['imp-ws-env', resolvedLocalityEnv === 'cloud' ? 'is-cloud' : 'is-local'].join(' ')}
          role="img"
          data-tip={localityTooltip ?? defaultLocalityTip}
          aria-label={localityTooltip ?? defaultLocalityTip}
          data-testid={`${resolvedTestId}-locality`}
        >
          {renderProjectEnvironmentIcon(resolvedLocalityEnv, 12)}
        </span>
      ) : null}

      {editing && onCommitRename && onCancelRename ? (
        <InlineRenameInput
          initialValue={name}
          ariaLabel={renameLabel}
          onCommit={onCommitRename}
          onCancel={onCancelRename}
          testId={`${resolvedTestId}-rename-input`}
        />
      ) : (
        <button
          type="button"
          className="imp-ws-row-title"
          aria-current={active ? 'page' : undefined}
          aria-keyshortcuts={onMoveUp || onMoveDown ? 'Alt+ArrowUp Alt+ArrowDown' : undefined}
          title={shared && itemSharedTip ? `${name} (${itemSharedTip})` : name}
          onClick={onSelect}
          onDoubleClick={(e) => {
            if (onStartRename) {
              e.stopPropagation();
              onStartRename();
            }
          }}
          onKeyDown={(e) => {
            if (e.altKey && e.key === 'ArrowUp' && onMoveUp) {
              e.preventDefault();
              e.stopPropagation();
              onMoveUp();
              return;
            }
            if (e.altKey && e.key === 'ArrowDown' && onMoveDown) {
              e.preventDefault();
              e.stopPropagation();
              onMoveDown();
              return;
            }
            if (e.key === 'F2' && onStartRename) {
              e.preventDefault();
              e.stopPropagation();
              onStartRename();
            }
          }}
          data-testid={`${resolvedTestId}-title`}
        >
          <span className="imp-ws-row-label">{name}</span>
          {shared && ownerLabel ? (
            <span className="imp-ws-row-owner" data-testid={`${resolvedTestId}-owner`}>
              {ownerLabel}
            </span>
          ) : null}
        </button>
      )}

      {isWorking ? (
        <span
          className="imp-ws-working"
          role="status"
          aria-label={workingLabel}
          data-testid={`${resolvedTestId}-working`}
        >
          <span className="imp-ws-wave" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </span>
      ) : null}

      {onOpenSettings ? (
        <button
          type="button"
          className="imp-ws-icon-btn imp-ws-quiet"
          aria-label={settingsLabel}
          title={settingsLabel}
          onClick={(e) => {
            e.stopPropagation();
            onOpenSettings(e);
          }}
          data-testid={`${resolvedTestId}-settings`}
        >
          <WorkspaceSettingsIcon size={16} />
        </button>
      ) : null}
    </div>
  );
};
