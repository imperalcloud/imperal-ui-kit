import React from 'react';
import {
  WorkspaceAutomationIcon,
  WorkspaceChatIcon,
  WorkspaceClockIcon,
  WorkspaceHomeIcon,
  WorkspaceSearchIcon,
  WorkspaceSpaceIcon,
} from './icons';
import type { WorkspaceTopNavTab } from './types';

export interface WorkspaceLeftTopBarProps {
  /** Whether Home is currently active. */
  homeActive?: boolean;
  /** Called when the Home button in the left 50px rail cell is clicked. */
  onHomeClick?: () => void;
  homeLabel?: string;
  /** Navigation tabs rendered across the sidebar strip (Search, Chats, Automations, Routines, Space). */
  tabs?: readonly WorkspaceTopNavTab[];
  /** Convenience active mode id when using default canonical tabs. */
  activeTabId?: string;
  /** Convenience handler when using default canonical tabs. */
  onTabSelect?: (tabId: string) => void;
  /** Stacks vertically into the 50px rail column (used on Home or when sidebar is collapsed). */
  stacked?: boolean;
  ariaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

const DEFAULT_TABS: readonly Omit<WorkspaceTopNavTab, 'active' | 'onClick'>[] = [
  { id: 'search', label: 'Search (⌘K)', icon: <WorkspaceSearchIcon size={18} />, isMode: false },
  { id: 'chats', label: 'Chats', icon: <WorkspaceChatIcon size={18} />, isMode: true },
  { id: 'automations', label: 'Automations', icon: <WorkspaceClockIcon size={18} />, isMode: true },
  { id: 'routines', label: 'Routines', icon: <WorkspaceAutomationIcon size={18} />, isMode: true },
  { id: 'myspace', label: 'Space', icon: <WorkspaceSpaceIcon size={18} />, isMode: true },
];

/**
 * Canonical 54px Left Top Navigation Bar (1420 / 4173 parity).
 * Spans Zone 1 (50px Home cell) + Zone 2 (sidebar width strip with Search, Chats, Automations, Routines, Space).
 * Stacks vertically into the 50px rail column when `stacked` is true or on narrow viewports.
 */
export const WorkspaceLeftTopBar: React.FC<WorkspaceLeftTopBarProps> = ({
  homeActive = false,
  onHomeClick,
  homeLabel = 'Home',
  tabs,
  activeTabId = 'chats',
  onTabSelect,
  stacked = false,
  ariaLabel = 'Primary navigation',
  className,
  'data-testid': testId = 'workspace-left-top-bar',
}) => {
  const resolvedTabs: readonly WorkspaceTopNavTab[] =
    tabs ??
    DEFAULT_TABS.map((t) => ({
      ...t,
      active: Boolean(t.isMode) && !homeActive && activeTabId === t.id,
      onClick: onTabSelect ? () => onTabSelect(t.id) : undefined,
    }));

  return (
    <nav
      className={['imp-ws-left-top-bar', stacked ? 'is-stacked' : '', className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <div className="imp-ws-top-nav-home-cell">
        <button
          type="button"
          className={['imp-ws-top-nav-btn', homeActive ? 'is-active' : ''].filter(Boolean).join(' ')}
          aria-label={homeLabel}
          aria-current={homeActive ? 'page' : undefined}
          title={homeLabel}
          onClick={onHomeClick}
          data-testid={`${testId}-home`}
        >
          <WorkspaceHomeIcon size={18} />
        </button>
      </div>

      <div className="imp-ws-top-nav-tabs">
        {resolvedTabs.map((tab) => {
          const isMode = tab.isMode ?? true;
          const active = Boolean(tab.active);
          return (
            <button
              key={tab.id}
              type="button"
              className={[
                'imp-ws-top-nav-btn',
                isMode ? 'is-mode' : '',
                active ? 'is-active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              title={tab.label}
              onClick={tab.onClick}
              data-testid={`${testId}-tab-${tab.id}`}
            >
              {tab.icon}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
