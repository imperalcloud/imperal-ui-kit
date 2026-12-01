'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Command, PanelLeft, PanelRight, Search, X } from 'lucide-react';
import type { UIAction, UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';

export type WorkspaceViewId = 'talk' | 'canvas' | 'timeline' | 'files';

export interface WorkspaceViewDef {
  id: WorkspaceViewId;
  label: string;
  badge?: number;
  disabled?: boolean;
}

export interface WorkspaceCommandItem {
  id: string;
  label: string;
  group?: string;
  shortcut?: string;
  action: UIAction;
}

export interface WorkspaceCommandBar {
  placeholder?: string;
  items?: WorkspaceCommandItem[];
}

export interface WorkspaceShellProps {
  active_view?: WorkspaceViewId;
  views?: WorkspaceViewDef[];
  header?: UINode;
  left_rail?: UINode;
  center?: UINode;
  right_dock?: UINode;
  right_dock_open?: boolean;
  command_bar?: WorkspaceCommandBar;
  on_view_change?: UIAction;
  on_toggle_right_dock?: UIAction;
}

function useIsCompactViewport(): boolean {
  const [compact, setCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setCompact(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    return undefined;
  }, []);
  return compact;
}

export const DWorkspaceShell: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const dispatch = onAction ?? ui.onAction;
  const isCompact = useIsCompactViewport();
  const {
    active_view = 'talk',
    views = [],
    header,
    left_rail,
    center,
    right_dock,
    right_dock_open,
    command_bar,
    on_view_change,
    on_toggle_right_dock,
  } = (node.props || {}) as WorkspaceShellProps;

  const [leftOpen, setLeftOpen] = useState(true);
  const [dockOpen, setDockOpen] = useState<boolean>(() =>
    right_dock_open !== undefined ? right_dock_open : !isCompact,
  );
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);

  const cmdInputRef = useRef<HTMLInputElement>(null);
  const cmdDialogTitleId = useId();

  useEffect(() => {
    if (right_dock_open !== undefined) {
      setDockOpen(right_dock_open);
    } else {
      setDockOpen(!isCompact);
    }
  }, [right_dock_open, isCompact]);

  const commandItems = useMemo(() => command_bar?.items ?? [], [command_bar?.items]);
  const filteredCommands = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return commandItems;
    return commandItems.filter((item) => {
      const hay = `${item.label} ${item.group ?? ''} ${item.id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [commandItems, cmdQuery]);

  useEffect(() => {
    setCmdIndex(0);
  }, [cmdQuery, cmdOpen]);

  useEffect(() => {
    if (!command_bar) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (event.key === 'Escape' && cmdOpen) {
        event.preventDefault();
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [command_bar, cmdOpen]);

  useEffect(() => {
    if (cmdOpen) {
      setCmdQuery('');
      setTimeout(() => cmdInputRef.current?.focus(), 0);
    }
  }, [cmdOpen]);

  const handleSelectView = useCallback(
    (viewId: WorkspaceViewId) => {
      if (viewId === active_view) return;
      if (on_view_change && dispatch) {
        void dispatch({
          ...on_view_change,
          params: { ...(on_view_change.params ?? {}), view: viewId },
        });
      }
    },
    [active_view, dispatch, on_view_change],
  );

  const handleToggleDock = useCallback(() => {
    const next = !dockOpen;
    setDockOpen(next);
    if (on_toggle_right_dock && dispatch) {
      void dispatch({
        ...on_toggle_right_dock,
        params: { ...(on_toggle_right_dock.params ?? {}), open: next },
      });
    }
  }, [dispatch, dockOpen, on_toggle_right_dock]);

  const handleExecuteCommand = useCallback(
    (item: WorkspaceCommandItem) => {
      setCmdOpen(false);
      if (dispatch) {
        void dispatch(item.action);
      }
    },
    [dispatch],
  );

  const groupedCommands = useMemo(() => {
    const groups: Array<{ group: string; items: WorkspaceCommandItem[] }> = [];
    const byName = new Map<string, WorkspaceCommandItem[]>();
    for (const item of filteredCommands) {
      const key = item.group || '';
      let list = byName.get(key);
      if (!list) {
        list = [];
        byName.set(key, list);
        groups.push({ group: key, items: list });
      }
      list.push(item);
    }
    return groups;
  }, [filteredCommands]);

  return (
    <div
      className="flex h-full min-h-0 w-full flex-col bg-app text-body [container-type:inline-size]"
      data-testid="workspace-shell"
      data-active-view={active_view}
    >
      {/* Top workspace chrome bar */}
      <header className="flex flex-wrap items-start sm:items-center justify-between gap-3 border-b border-hair bg-panel px-4 py-2.5 shrink-0">
        <div className="flex items-start gap-2.5 min-w-[min(100%,20rem)] flex-1">
          {left_rail && (
            <button
              type="button"
              onClick={() => setLeftOpen((prev) => !prev)}
              aria-label={ui.messages.toggleSidebar}
              aria-expanded={leftOpen}
              className="icon-btn-sm mt-0.5 grid shrink-0 place-items-center text-muted hover:bg-raised hover:text-body focus-ring"
              data-testid="workspace-toggle-left"
            >
              <PanelLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
          {header && (
            <div className="min-w-0 flex-1" data-testid="workspace-header">
              {renderChildren([header], dispatch)}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full shrink-0">
          {views.length > 0 && (
            <nav
              aria-label="Workspace views"
              className="inline-flex max-w-full overflow-x-auto items-center gap-1 rounded-lg border border-hair bg-app p-1"
              data-testid="workspace-view-switcher"
            >
              {views.map((view) => {
                const isActive = view.id === active_view;
                return (
                  <button
                    key={view.id}
                    type="button"
                    disabled={view.disabled}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelectView(view.id)}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-ring',
                      isActive
                        ? 'bg-raised text-body border border-default'
                        : 'border border-transparent text-muted hover:text-body hover:bg-card',
                      view.disabled ? 'opacity-45 cursor-not-allowed' : '',
                    ].join(' ')}
                    data-testid={`workspace-view-${view.id}`}
                  >
                    <span>{view.label}</span>
                    {typeof view.badge === 'number' && view.badge > 0 && (
                      <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-card border border-hair px-1.5 py-0.2 font-mono text-[10px] text-body">
                        {view.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {command_bar && (
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label={ui.messages.openCommandBar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-default bg-card px-2.5 py-1.5 text-xs text-muted hover:border-strong hover:text-body focus-ring"
              data-testid="workspace-command-trigger"
            >
              <Command aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{ui.messages.openCommandBar}</span>
              <kbd className="rounded bg-raised border border-hair px-1 py-0.5 font-mono text-[10px] text-subtle">
                ⌘K
              </kbd>
            </button>
          )}

          {right_dock && (
            <button
              type="button"
              onClick={handleToggleDock}
              aria-label={ui.messages.togglePanel}
              aria-expanded={dockOpen}
              className={[
                'icon-btn-sm grid shrink-0 place-items-center focus-ring transition-colors',
                dockOpen ? 'bg-raised text-body' : 'text-muted hover:bg-raised hover:text-body',
              ].join(' ')}
              data-testid="workspace-toggle-dock"
            >
              <PanelRight aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main 3-column workspace body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {left_rail && leftOpen && (
          <aside
            className="w-64 shrink-0 border-r border-hair bg-panel overflow-y-auto p-3 hidden md:flex md:flex-col min-h-0"
            data-testid="workspace-left-rail"
          >
            {renderChildren([left_rail], dispatch)}
          </aside>
        )}

        <main
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-app"
          data-testid="workspace-center"
        >
          {center ? renderChildren([center], dispatch) : null}
        </main>

        {right_dock && dockOpen && (
          <div className="flex min-h-0 shrink-0" data-testid="workspace-right-dock">
            {renderChildren([right_dock], dispatch)}
          </div>
        )}
      </div>

      {/* Command Bar modal (Cmd+K) */}
      {command_bar && cmdOpen && (
        <div
          className="fixed inset-0 z-[var(--imp-z-modal)] flex items-start justify-center pt-[12vh] px-4"
          role="presentation"
          data-testid="workspace-command-modal"
        >
          <button
            type="button"
            aria-label={ui.messages.close}
            className="absolute inset-0 bg-black/60"
            onClick={() => setCmdOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={cmdDialogTitleId}
            className="surface-overlay relative w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center gap-2 border-b border-hair px-3 py-2.5">
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setCmdIndex((prev) =>
                      filteredCommands.length ? (prev + 1) % filteredCommands.length : 0,
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setCmdIndex((prev) =>
                      filteredCommands.length
                        ? (prev - 1 + filteredCommands.length) % filteredCommands.length
                        : 0,
                    );
                  } else if (e.key === 'Enter' && filteredCommands[cmdIndex]) {
                    e.preventDefault();
                    handleExecuteCommand(filteredCommands[cmdIndex]);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setCmdOpen(false);
                  }
                }}
                placeholder={command_bar.placeholder || ui.messages.commandPlaceholder}
                aria-label={command_bar.placeholder || ui.messages.commandPlaceholder}
                className="w-full bg-transparent text-sm text-body placeholder:text-subtle focus:outline-none"
                data-testid="workspace-command-input"
              />
              <span id={cmdDialogTitleId} className="sr-only">
                {ui.messages.openCommandBar}
              </span>
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                aria-label={ui.messages.close}
                className="icon-btn-sm grid shrink-0 place-items-center text-muted hover:bg-raised focus-ring"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2" role="listbox">
              {filteredCommands.length === 0 ? (
                <div className="px-3 py-6 text-center text-sm text-muted">
                  {ui.messages.noMatches}
                </div>
              ) : (
                groupedCommands.map((grp) => (
                  <div key={grp.group || '_default'} className="mb-2 last:mb-0">
                    {grp.group && (
                      <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                        {grp.group}
                      </div>
                    )}
                    {grp.items.map((item) => {
                      const flatIndex = filteredCommands.findIndex((x) => x.id === item.id);
                      const highlighted = flatIndex === cmdIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={highlighted}
                          onMouseEnter={() => setCmdIndex(flatIndex)}
                          onClick={() => handleExecuteCommand(item)}
                          className={[
                            'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-ring',
                            highlighted
                              ? 'bg-raised text-body'
                              : 'text-muted hover:bg-raised hover:text-body',
                          ].join(' ')}
                        >
                          <span className="truncate">{item.label}</span>
                          {item.shortcut && (
                            <kbd className="rounded bg-card border border-hair px-1.5 py-0.5 font-mono text-[10px] text-subtle">
                              {item.shortcut}
                            </kbd>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
