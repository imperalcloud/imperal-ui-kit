import React, { useState } from 'react';
import { Bot, Check, Folder, FolderOpen, Link, MessageSquare, Pencil, Plus, Settings, Share2, Trash2, User, X } from 'lucide-react';
import { Menu } from '../../controls';
import { tx } from '../lib/i18n';

/**
 * One project row for every list of projects (owner 12-12: "единый стиль"; 12-16: calm; 12-18: v4): folder, name,
 * who it is shared with - and on the right only + (a new chat or agent in it) and the gear (invite, rename, delete,
 * which asks first; the chats stay). Rename and the delete question live inside the row.
 * v4: no chevron - a click on the row opens or closes it (the folder is its keyboard door: a button with
 * aria-expanded), a click on the name selects it; + and the gear keep their place but show only on hover or focus.
 */
export const ProjectRow: React.FC<{
  id: string;
  name: string;
  active?: boolean;
  expanded?: boolean;
  dropTarget?: boolean;
  shared?: boolean;
  sharedCount?: number;
  sharedTitle?: string;
  pendingCloud?: boolean;
  onToggle?: () => void;
  onSelect: () => void;
  onNewChat?: () => void;
  onNewAgent?: () => void;
  /** an existing agent into this project: when given, the + menu ends with "Add existing..." after a separator */
  onAddExisting?: () => void;
  onShare?: () => void;
  onRename?: (name: string) => void;
  onDelete?: () => void;
}> = ({
  id,
  name,
  active,
  expanded,
  dropTarget,
  shared,
  sharedCount,
  sharedTitle,
  pendingCloud,
  onToggle,
  onSelect,
  onNewChat,
  onNewAgent,
  onAddExisting,
  onShare,
  onRename,
  onDelete,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const iconTone = dropTarget ? 'text-primary' : active ? 'text-body' : 'text-muted';
  const FolderIcon = expanded ? FolderOpen : Folder;
  const folderIcon = <FolderIcon aria-hidden="true" className={`h-[18px] w-[18px] shrink-0 ${iconTone}`} />;

  return (
    <>
      {/* a click anywhere on the row that is not one of its controls opens or closes it; the keyboard door is the
          folder button (Enter/Space), so the row itself needs no key handler */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        data-testid={`chat-project-row-${id}`}
        className={`imp-sb-host group flex items-center gap-1 h-[38px] px-1.5 rounded-lg transition-colors hover:bg-card ${
          dropTarget ? 'bg-primary/12' : ''
        } ${onToggle ? 'cursor-pointer' : ''}`}
        onClick={(e) => {
          if (!onToggle || editing) return;
          const target = e.target as Element;
          // a click from a menu (portal) bubbles here through React; only clicks inside the row itself count
          if (!(e.currentTarget as Element).contains(target)) return;
          if (target.closest('button, input, form, a, [role="menu"], [role="menuitem"]')) return;
          onToggle();
        }}
      >
        {onToggle && !editing ? (
          <button
            type="button"
            data-testid={`chat-project-toggle-${id}`}
            onClick={onToggle}
            className="shrink-0 flex items-center justify-center rounded-md"
            aria-label={expanded ? (tx('projectRow.collapse_project')) : tx('projectRow.expand_project')}
            aria-expanded={!!expanded}
          >
            {folderIcon}
          </button>
        ) : (
          !editing && <span className="shrink-0 flex">{folderIcon}</span>
        )}
        {editing ? (
          // the click guard only keeps a click inside the rename form from opening the row; the form's own input and
          // buttons carry the keyboard (Enter submits, Escape cancels)
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const next = draft.trim();
              if (next && next !== name) onRename?.(next);
              setEditing(false);
            }}
            className="flex-1 min-w-0 flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              data-testid={`chat-project-rename-input-${id}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditing(false);
              }}
              autoFocus
              data-size="sm" className="control-base flex-1 min-w-0"
            />
            <button type="submit" disabled={!draft.trim()} data-size="xs" className="icon-btn button-ghost text-primary" title={tx('projectRow.save_the_new_name')}>
              <Check className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => setEditing(false)} data-size="xs" className="icon-btn button-ghost" title={tx('projectRow.cancel')}>
              <X className="h-3 w-3" />
            </button>
          </form>
        ) : (
          <div className="flex-1 min-w-0 flex items-center gap-1.5 ps-1">
            <button type="button" data-testid={`project-row-${id}`} onClick={onSelect} className="min-w-0 flex items-center gap-1.5 text-left rounded-md">
              <span className="truncate text-sm font-[550] text-body">{name}</span>
              {pendingCloud && <span className="status-dot status-dot-wait shrink-0" title={tx('projectRow.this_project_is_on_this')} />}
            </button>
            {/* who it is shared with: a person and the count, muted, white on row hover (owner 12-16, v4 12-18) */}
            {shared && (
              <span
                data-testid={`chat-project-shared-badge-${id}`}
                className="inline-flex items-center gap-0.5 text-2xs text-muted group-hover:text-body transition-colors shrink-0"
                title={sharedTitle || tx('projectRow.shared_project')}
              >
                <User aria-hidden="true" className="h-[13px] w-[13px] shrink-0" />
                {sharedCount ? <span className="tabular-nums">{sharedCount}</span> : null}
              </span>
            )}
          </div>
        )}
        {/* on the right only two doors, always in place (owner 12-16): + makes something new in the project (12-18: a new
            agent, a new chat, then - when the host gives onAddExisting - an existing one added),
            the gear holds everything else; both open a small menu like the tray's. v4: their space is kept, they
            show on hover or focus (always on touch), so the name never moves */}
        {!editing && (onNewChat || onNewAgent || onAddExisting) && (
          <Menu
            align="end"
            label={tx('projectRow.new_in_this_project')}
            trigger={(p) => (
              <button
                {...p}
                type="button"
                data-testid={`chat-project-new-menu-${id}`}
                data-size="xs"
                className="imp-sb-reveal icon-btn button-ghost text-muted hover:text-body"
                title={tx('projectRow.new_in_this_project')}
                aria-label={tx('projectRow.new_in_this_project')}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
            items={[
              ...(onNewAgent ? [{ label: tx('projectRow.new_agent_in_project_folder'), icon: <Bot className="h-3.5 w-3.5" />, onSelect: onNewAgent }] : []),
              ...(onNewChat ? [{ label: tx('projectRow.new_chat'), icon: <MessageSquare className="h-3.5 w-3.5" />, onSelect: onNewChat }] : []),
              ...(onAddExisting
                ? [...(onNewChat || onNewAgent ? ['separator' as const] : []), { label: tx('projectRow.add_existing'), icon: <Link className="h-3.5 w-3.5" />, onSelect: onAddExisting }]
                : []),
            ]}
          />
        )}
        {!editing && (onShare || onRename || onDelete) && (
          <Menu
            align="end"
            label={tx('projectRow.project_settings')}
            trigger={(p) => (
              <button
                {...p}
                type="button"
                data-testid={`chat-project-settings-${id}`}
                data-size="xs"
                className="imp-sb-reveal icon-btn button-ghost text-muted hover:text-body"
                title={tx('projectRow.project_settings')}
                aria-label={tx('projectRow.project_settings')}
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            )}
            items={[
              ...(onShare
                ? [{ label: tx('projectRow.invite_people_and_agents_to'), icon: <Share2 className="h-3.5 w-3.5" />, onSelect: () => { setConfirmDelete(false); onShare(); } }]
                : []),
              ...(onRename
                ? [{ label: tx('projectRow.rename_project'), icon: <Pencil className="h-3.5 w-3.5" />, onSelect: () => { setConfirmDelete(false); setDraft(name); setEditing(true); } }]
                : []),
              ...(onDelete ? ['separator' as const, { label: tx('projectRow.delete_project'), icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onSelect: () => setConfirmDelete(true) }] : []),
            ]}
          />
        )}
      </div>

      {confirmDelete && onDelete && (
        <div
          data-testid={`chat-project-delete-confirm-${id}`}
          className="mx-1.5 mb-1.5 pt-1.5 border-t border-danger/30 flex items-center justify-between gap-1.5 text-xs"
        >
          <span className="text-danger font-medium truncate">
            {tx('projectRow.delete_the_project_the_chats')}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={() => setConfirmDelete(false)} data-size="xs" className="button-base button-secondary">
              {tx('projectRow.cancel')}
            </button>
            <button
              type="button"
              data-testid={`chat-project-delete-confirm-yes-${id}`}
              onClick={() => {
                onDelete();
                setConfirmDelete(false);
              }}
              data-size="xs" className="button-base button-danger"
            >
              {tx('projectRow.delete')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
