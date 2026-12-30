'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Command, PanelLeft, PanelRight, Search, X } from 'lucide-react';
import type { UIAction, UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';
import { useImperalUI } from '../ImperalUIProvider';
import { DeclarativePortal } from './portal';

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

  const [leftOpen, setLeftOpen] = useState<boolean>(() => !isCompact);
  const [dockOpen, setDockOpen] = useState<boolean>(() =>
    right_dock_open !== undefined ? right_dock_open : !isCompact,
  );
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);

  const cmdInputRef = useRef<HTMLInputElement>(null);
  const cmdDialogTitleId = useId();

  useEffect(() => {
    if (isCompact) setLeftOpen(false);
  }, [isCompact]);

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
      <header className="flex flex-wrap items-start sm:items-center justify-between gap-3 border-b imp-d-bd imp-d-bg-s px-4 pt-[max(0.625rem,var(--imp-safe-top,env(safe-area-inset-top,0px)))] pb-2.5 shrink-0">
        <div className="flex items-start gap-2.5 min-w-[min(100%,14rem)] flex-1">
          {left_rail && (
            <button
              type="button"
              onClick={() => setLeftOpen((prev) => !prev)}
              aria-label={ui.messages.toggleSidebar}
              aria-expanded={leftOpen}
              className="icon-btn button-ghost imp-touch-icon mt-0.5 shrink-0"
              data-size="sm"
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
              className="inline-flex max-w-full overflow-x-auto overscroll-x-contain items-center gap-1 rounded-lg border imp-d-bd imp-d-bg-i p-1"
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
                      'imp-touch-target inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-ring',
                      isActive
                        ? 'imp-d-bg-c imp-d-tx'
                        : 'imp-d-tx-m imp-d-hv-tx imp-d-hv-bg',
                      view.disabled ? 'opacity-45 cursor-not-allowed' : '',
                    ].join(' ')}
                    data-testid={`workspace-view-${view.id}`}
                  >
                    <span>{view.label}</span>
                    {typeof view.badge === 'number' && view.badge > 0 && (
                      <span className="count-badge count-badge-quiet">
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
              data-size="sm"
              onClick={() => setCmdOpen(true)}
              aria-label={ui.messages.openCommandBar}
              className="button-base button-secondary text-xs"
              data-testid="workspace-command-trigger"
            >
              <Command aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{ui.messages.openCommandBar}</span>
              <kbd className="rounded imp-d-bg-i px-1 py-0.5 font-mono text-[10px] text-subtle">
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
                'icon-btn imp-touch-icon shrink-0 transition-colors',
                dockOpen ? 'button-secondary' : 'button-ghost',
              ].join(' ')}
              data-size="sm"
              data-testid="workspace-toggle-dock"
            >
              <PanelRight aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main 3-column workspace body */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {left_rail && leftOpen && !isCompact && (
          <aside
            className="w-64 shrink-0 border-r imp-d-bd imp-d-bg-sb overflow-y-auto overscroll-contain p-3 hidden md:flex md:flex-col min-h-0"
            data-testid="workspace-left-rail"
          >
            {renderChildren([left_rail], dispatch)}
          </aside>
        )}

        {left_rail && leftOpen && isCompact && (
          <DeclarativePortal>
            <div className="fixed inset-0 z-[var(--imp-z-modal)] flex md:hidden" role="presentation" data-testid="workspace-left-drawer">
              <button
                type="button"
                aria-label={ui.messages.close}
                className="imp-d-scrim absolute inset-0"
                onClick={() => setLeftOpen(false)}
              />
              <aside
                role="dialog"
                aria-modal="true"
                aria-label={ui.messages.toggleSidebar}
                className="imp-d-drawer relative flex h-[100dvh] w-[min(18rem,85vw)] max-w-[100vw] flex-col overflow-y-auto overscroll-contain px-3 pt-[max(0.75rem,var(--imp-safe-top,env(safe-area-inset-top,0px)),var(--ws4173-macos-bar-h,0px))] pb-[max(1rem,var(--imp-safe-bottom,env(safe-area-inset-bottom,0px)))] pl-[max(0.75rem,var(--imp-safe-left,env(safe-area-inset-left,0px)))]"
                data-testid="workspace-left-rail"
              >
                <div className="mb-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setLeftOpen(false)}
                    aria-label={ui.messages.close}
                    className="icon-btn button-ghost imp-touch-icon"
                    data-size="sm"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
                {renderChildren([left_rail], dispatch)}
              </aside>
            </div>
          </DeclarativePortal>
        )}

        <main
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden imp-d-bg-0"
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
        <DeclarativePortal>
          <div
            className="fixed inset-0 z-[var(--imp-z-modal)] flex items-start justify-center pt-[max(12dvh,calc(var(--imp-safe-top,env(safe-area-inset-top,0px))+var(--ws4173-macos-bar-h,0px)+1rem))] px-4 pb-[max(1rem,var(--imp-safe-bottom,env(safe-area-inset-bottom,0px)))]"
            role="presentation"
            data-testid="workspace-command-modal"
          >
            <button
              type="button"
              aria-label={ui.messages.close}
              className="imp-d-scrim absolute inset-0"
              onClick={() => setCmdOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={cmdDialogTitleId}
              className="imp-d-overlay relative w-full max-w-lg overflow-hidden"
            >
              <div className="flex items-center gap-2 border-b imp-d-bd px-3 py-2.5">
                <Search aria-hidden="true" className="h-4 w-4 shrink-0 imp-d-tx-m" />
                <input
                  ref={cmdInputRef}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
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
                  className="w-full bg-transparent text-sm imp-d-tx imp-d-ph-m focus:outline-none"
                  data-testid="workspace-command-input"
                />
                <span id={cmdDialogTitleId} className="sr-only">
                  {ui.messages.openCommandBar}
                </span>
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  aria-label={ui.messages.close}
                  className="icon-btn button-ghost imp-touch-icon shrink-0"
                  data-size="sm"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto overscroll-contain p-2" role="listbox">
                {filteredCommands.length === 0 ? (
                  <div className="px-3 py-6 text-center text-sm imp-d-tx-m">
                    {ui.messages.noMatches}
                  </div>
                ) : (
                  groupedCommands.map((grp) => (
                    <div key={grp.group || '_default'} className="mb-2 last:mb-0">
                      {grp.group && (
                        <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider imp-d-tx-m">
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
                              'imp-touch-target flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-ring',
                              highlighted
                                ? 'imp-d-bg-h imp-d-tx'
                                : 'imp-d-tx-m imp-d-hv-bg imp-d-hv-tx',
                            ].join(' ')}
                          >
                            <span className="truncate">{item.label}</span>
                            {item.shortcut && (
                              <kbd className="rounded imp-d-bg-i px-1.5 py-0.5 font-mono text-[10px] imp-d-tx-m">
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
        </DeclarativePortal>
      )}
    </div>
  );
};
