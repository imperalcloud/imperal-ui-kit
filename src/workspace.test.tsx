import React, { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { ImperalUIProvider } from './ImperalUIProvider';
import CodeBlock from './components/CodeBlock';

const here = dirname(fileURLToPath(import.meta.url));
import {
  WorkspaceActivityPulseIcon,
  WorkspaceAddToProjectModal,
  WorkspaceAgentIcon,
  WorkspaceAutomationIcon,
  WorkspaceBellIcon,
  WorkspaceChatOutline,
  WorkspaceChatThread,
  WorkspaceComposerIsland,
  WorkspaceComposerSettingsPopover,
  WorkspaceHomeIcon,
  WorkspaceItemRow,
  WorkspaceMessage,
  WorkspaceModal,
  WorkspaceProjectAccessPopover,
  WorkspaceProjectRow,
  WorkspaceRail,
  WorkspaceRailAvatar,
  WorkspaceRailButton,
  WorkspaceRailByoButton,
  WorkspaceRailCredits,
  WorkspaceRailPopover,
  WorkspaceRightDrawer,
  WorkspaceSearchModal,
  WorkspaceSecurityCenter,
  WorkspaceShell,
  WorkspaceShieldIcon,
  WorkspaceSidebarHeader,
  WorkspaceSidebarScroll,
  WorkspaceSidebarSection,
  WorkspaceSpentControl,
  WorkspaceStageBody,
  WorkspaceSubgroupHeader,
  WorkspaceSummaryCard,
  WorkspaceSummaryMetrics,
  WorkspaceSummarySection,
  WorkspaceTandemPopover,
  WorkspaceTopbar,
  WorkspaceTopbarSpent,
  WorkspaceVoiceEqualizer,
  buildWorkspaceMetricRows,
  closeAllPopovers,
  resampleVoiceBands,
  useExclusivePopover,
  type WorkspaceAddExistingItem,
  type WorkspaceModeOption,
  type WorkspaceModelOption,
} from './workspace';

expect.extend({
  toHaveNoViolations(results: { violations: unknown[] }) {
    return {
      pass: results.violations.length === 0,
      message: () => JSON.stringify(results.violations, null, 2),
    };
  },
});

declare module 'vitest' {
  interface Assertion<T = any> {
    toHaveNoViolations(): T;
  }
}

afterEach(cleanup);

describe('WorkspaceShell (4-zone layout & canonical 50/346/312 geometry)', () => {
  it('uses canonical defaults (346px, min 240px, max 480px), supports keyboard resize and dblclick reset', () => {
    const onWidthChange = vi.fn();
    render(
      <WorkspaceShell
        rail={<WorkspaceRail top={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" />} />}
        sidebar={<div>Sidebar</div>}
        rightDrawer={<WorkspaceRightDrawer title="Summary">Body</WorkspaceRightDrawer>}
        onSidebarWidthChange={onWidthChange}
      >
        <div>Stage</div>
      </WorkspaceShell>,
    );

    const root = screen.getByTestId('workspace-shell');
    expect(root.style.getPropertyValue('--ws-sidebar-w')).toBe('346px');
    expect(root.className).toContain('is-right-collapsed');

    const resizer = screen.getByTestId('workspace-shell-resizer');
    expect(resizer.getAttribute('aria-valuemin')).toBe('240');
    expect(resizer.getAttribute('aria-valuemax')).toBe('480');
    expect(resizer.getAttribute('aria-valuenow')).toBe('346');

    fireEvent.keyDown(resizer, { key: 'ArrowRight' });
    expect(onWidthChange).toHaveBeenLastCalledWith(358);
    expect(root.style.getPropertyValue('--ws-sidebar-w')).toBe('358px');

    fireEvent.keyDown(resizer, { key: 'End' });
    expect(onWidthChange).toHaveBeenLastCalledWith(480);

    fireEvent.keyDown(resizer, { key: 'Home' });
    expect(onWidthChange).toHaveBeenLastCalledWith(240);

    fireEvent.doubleClick(resizer);
    expect(onWidthChange).toHaveBeenLastCalledWith(346);
    expect(root.style.getPropertyValue('--ws-sidebar-w')).toBe('346px');
  });

  it('closes open sidebar and right drawer when clicking the mobile scrim', () => {
    const onSidebarCollapsed = vi.fn();
    const onRightCollapsed = vi.fn();
    render(
      <WorkspaceShell
        rail={<WorkspaceRail />}
        sidebar={<div>Sidebar</div>}
        rightDrawer={<div>Summary</div>}
        sidebarCollapsed={false}
        rightCollapsed={false}
        onSidebarCollapsedChange={onSidebarCollapsed}
        onRightCollapsedChange={onRightCollapsed}
      >
        <div>Stage</div>
      </WorkspaceShell>,
    );

    fireEvent.click(screen.getByTestId('workspace-shell-scrim'));
    expect(onSidebarCollapsed).toHaveBeenCalledWith(true);
    expect(onRightCollapsed).toHaveBeenCalledWith(true);
  });
});

describe('WorkspaceRail', () => {
  it('renders top controls, pulsing badges, gold credits with active state, BYO LLM, and avatar', () => {
    const onCredits = vi.fn();
    const onByo = vi.fn();
    render(
      <WorkspaceRail
        top={
          <>
            <WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" active data-testid="rail-home" />
            <WorkspaceRailButton
              icon={<WorkspaceActivityPulseIcon active />}
              label="Activity"
              badgeCount={120}
              badgeVariant="activity"
              data-testid="rail-activity"
            />
            <WorkspaceRailButton
              icon={<WorkspaceBellIcon />}
              label="Notifications"
              badgeCount={3}
              badgeVariant="notifications"
              bellRattle
              data-testid="rail-notif"
            />
          </>
        }
        apps={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Pinned App" data-testid="rail-app" />}
        bottom={
          <>
            <WorkspaceRailCredits amount="4.2k" active onClick={onCredits} />
            <WorkspaceRailByoButton onClick={onByo} />
            <WorkspaceRailAvatar initials="VP" label="Valentin" />
          </>
        }
      />,
    );

    expect(screen.getByTestId('rail-home').getAttribute('aria-current')).toBe('page');
    expect(screen.getByTestId('rail-activity').textContent).toContain('99+');
    expect(screen.getByTestId('rail-notif').querySelector('.imp-ws-bell-rattle')).toBeTruthy();
    expect(screen.getByTestId('workspace-rail-apps')).toBeTruthy();

    const credits = screen.getByTestId('workspace-rail-credits');
    expect(credits.className).toContain('is-active');
    expect(credits.getAttribute('aria-current')).toBe('page');
    fireEvent.click(credits);
    expect(onCredits).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('workspace-rail-byo'));
    expect(onByo).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('workspace-rail-avatar').textContent).toContain('VP');
  });
});

describe('WorkspaceSidebar (Vlad v4 — 5 sections without Files)', () => {
  it('renders header Start new + Search and section toggle without toggling on + click', () => {
    const onStartNew = vi.fn();
    const onSearch = vi.fn();
    const onToggle = vi.fn();
    const onAdd = vi.fn();

    render(
      <>
        <WorkspaceSidebarHeader
          onStartNew={onStartNew}
          onSearch={onSearch}
          startLabel="Начать новый"
          searchLabel="Поиск по рабочему пространству"
        />
        <WorkspaceSidebarScroll>
          <WorkspaceSidebarSection id="chats" title="Chats" open onToggle={onToggle} onAdd={onAdd} divider>
            <div>Chat item</div>
          </WorkspaceSidebarSection>
        </WorkspaceSidebarScroll>
      </>,
    );

    fireEvent.click(screen.getByTestId('workspace-sidebar-header-start'));
    fireEvent.click(screen.getByTestId('workspace-sidebar-header-search'));
    expect(onStartNew).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('workspace-section-chats-add'));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('workspace-section-chats-toggle'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('renders WorkspaceProjectRow actions strictly in Board/Settings/+ order, passes MouseEvent, and handles F2 rename', () => {
    const onToggle = vi.fn();
    const onAccess = vi.fn();
    const onBoard = vi.fn();
    const onSettings = vi.fn();
    const onAdd = vi.fn();
    const onStartRename = vi.fn();
    const onCommitRename = vi.fn();
    const onCancelRename = vi.fn();

    const { rerender } = render(
      <WorkspaceProjectRow
        id="p1"
        name="KS Renovation Group"
        open
        onToggle={onToggle}
        environment="cloud"
        accessCount={2}
        onOpenAccess={onAccess}
        onOpenBoard={onBoard}
        onOpenSettings={onSettings}
        onAdd={onAdd}
        onStartRename={onStartRename}
        boardLabel="Доска"
        settingsLabel="Настройки проекта"
        addLabel="Добавить в проект"
      >
        <WorkspaceSubgroupHeader label="Agents" open tooltip="Agents in project" />
      </WorkspaceProjectRow>,
    );

    const row = screen.getByTestId('workspace-project-p1-row');
    const actionButtons = Array.from(row.querySelectorAll('.imp-ws-row-actions button')).map((btn) =>
      btn.getAttribute('aria-label'),
    );
    expect(actionButtons).toEqual(['Доска', 'Настройки проекта', 'Добавить в проект']);

    fireEvent.click(screen.getByTestId('workspace-project-p1-access'));
    fireEvent.click(screen.getByTestId('workspace-project-p1-board'));
    fireEvent.click(screen.getByTestId('workspace-project-p1-settings'));
    fireEvent.click(screen.getByTestId('workspace-project-p1-add'));
    expect(onAccess).toHaveBeenCalledTimes(1);
    expect(onBoard).toHaveBeenCalledTimes(1);
    expect(onSettings).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByTestId('workspace-project-p1-title'), { key: 'F2' });
    expect(onStartRename).toHaveBeenCalledTimes(1);

    rerender(
      <WorkspaceProjectRow
        id="p1"
        name="KS Renovation Group"
        open
        onToggle={onToggle}
        editing
        onCommitRename={onCommitRename}
        onCancelRename={onCancelRename}
      />,
    );

    const input = screen.getByTestId('workspace-project-p1-rename-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommitRename).not.toHaveBeenCalled();
    expect(input.getAttribute('aria-invalid')).toBe('true');

    fireEvent.change(input, { target: { value: '  Studio North  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(onCommitRename).toHaveBeenCalledTimes(1);
    expect(onCommitRename).toHaveBeenCalledWith('Studio North');
    expect(onCancelRename).not.toHaveBeenCalled();
  });

  it('switches WorkspaceProjectRow folder icon on open/closed and supports canonical drop-inside on project rows and sidebar sections', () => {
    const onSectionDragOver = vi.fn();
    const onSectionDragLeave = vi.fn();
    const onSectionDrop = vi.fn();

    const { rerender } = render(
      <WorkspaceSidebarSection
        id="projects"
        title="Projects"
        open
        onToggle={() => {}}
        dropActive
        onDragOver={onSectionDragOver}
        onDragLeave={onSectionDragLeave}
        onDrop={onSectionDrop}
      >
        <WorkspaceProjectRow
          id="p-dnd"
          name="Alpha Project"
          open={false}
          onToggle={() => {}}
          dropPosition="inside"
        />
      </WorkspaceSidebarSection>,
    );

    const section = screen.getByTestId('workspace-section-projects');
    expect(section.className).toContain('drop-inside');
    const openSectionIcon = screen.getByTestId('workspace-section-projects-icon');
    expect(openSectionIcon.getAttribute('data-folder-state')).toBe('open');
    expect(openSectionIcon.querySelectorAll('path')).toHaveLength(2);
    fireEvent.dragOver(section);
    fireEvent.dragLeave(section);
    fireEvent.drop(section);
    expect(onSectionDragOver).toHaveBeenCalledTimes(1);
    expect(onSectionDragLeave).toHaveBeenCalledTimes(1);
    expect(onSectionDrop).toHaveBeenCalledTimes(1);

    const closedRow = screen.getByTestId('workspace-project-p-dnd-row');
    expect(closedRow.className).toContain('drop-inside');
    const closedFolder = screen.getByTestId('workspace-project-p-dnd-folder');
    expect(closedFolder.getAttribute('data-folder-state')).toBe('closed');
    expect(closedFolder.querySelectorAll('path')).toHaveLength(1);

    rerender(
      <WorkspaceSidebarSection id="projects" title="Projects" open onToggle={() => {}} dropActive={false}>
        <WorkspaceProjectRow
          id="p-dnd"
          name="Alpha Project"
          open
          onToggle={() => {}}
          dropPosition="before"
        />
      </WorkspaceSidebarSection>,
    );

    expect(screen.getByTestId('workspace-section-projects').className).not.toContain('drop-inside');
    const openRow = screen.getByTestId('workspace-project-p-dnd-row');
    expect(openRow.className).toContain('drop-before');
    expect(openRow.className).not.toContain('drop-inside');
    const openFolder = screen.getByTestId('workspace-project-p-dnd-folder');
    expect(openFolder.getAttribute('data-folder-state')).toBe('open');
    expect(openFolder.querySelectorAll('path')).toHaveLength(2);

    rerender(
      <WorkspaceSidebarSection id="projects" title="Projects" open={false} onToggle={() => {}} />,
    );
    const closedSectionIcon = screen.getByTestId('workspace-section-projects-icon');
    expect(closedSectionIcon.getAttribute('data-folder-state')).toBe('closed');
    expect(closedSectionIcon.querySelectorAll('path')).toHaveLength(1);
  });

  it('enforces error > unseen/working priority and inline dblclick rename on WorkspaceItemRow', () => {
    const onSelect = vi.fn();
    const onOpenSettings = vi.fn();
    const onStartRename = vi.fn();

    const { rerender } = render(
      <WorkspaceItemRow
        id="i1"
        kind="orchestra"
        name="Meeting Protocol"
        status="error"
        working
        onSelect={onSelect}
        onOpenSettings={onOpenSettings}
        onStartRename={onStartRename}
      />,
    );

    expect(screen.getByTestId('workspace-item-i1-signal-error')).toBeTruthy();
    expect(screen.queryByTestId('workspace-item-i1-signal-unseen')).toBeNull();
    expect(screen.queryByTestId('workspace-item-i1-working')).toBeNull();

    rerender(
      <WorkspaceItemRow
        id="i1"
        kind="chat"
        name="Estimate Review"
        status="unseen"
        working
        active
        onSelect={onSelect}
        onOpenSettings={onOpenSettings}
        onStartRename={onStartRename}
      />,
    );

    expect(screen.getByTestId('workspace-item-i1-signal-unseen')).toBeTruthy();
    expect(screen.getByTestId('workspace-item-i1-working')).toBeTruthy();
    expect(screen.getByTestId('workspace-item-i1').className).toContain('is-active');

    fireEvent.click(screen.getByTestId('workspace-item-i1-settings'));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    fireEvent.doubleClick(screen.getByTestId('workspace-item-i1-title'));
    expect(onStartRename).toHaveBeenCalledTimes(1);
  });

  it('renders canonical Shared Project and Shared Agent badges, owner attribution, and locality icon', () => {
    render(
      <>
        <WorkspaceProjectRow
          id="p-shared"
          name="Client Delivery"
          open={false}
          onToggle={() => {}}
          shared
          sharedLabel="Shared"
          ownerLabel="vlad@imperal.io"
          role="editor"
        />
        <WorkspaceItemRow
          id="ag-shared"
          kind="agent"
          name="Deploy Helper"
          shared
          sharedLabel="Shared"
          ownerLabel="vlad@imperal.io"
          role="viewer"
          onSelect={() => {}}
        />
        <WorkspaceItemRow
          id="ag-local"
          kind="agent"
          name="Mac Studio CLI"
          locality="local"
          onSelect={() => {}}
        />
      </>,
    );

    const sharedProjRow = screen.getByTestId('workspace-project-p-shared-row');
    expect(sharedProjRow.className).toContain('is-shared');
    expect(screen.getByTestId('workspace-project-p-shared-shared').textContent).toContain('Shared');
    expect(screen.getByTestId('workspace-project-p-shared-owner').textContent).toBe('vlad@imperal.io');

    const sharedAgentRow = screen.getByTestId('workspace-item-ag-shared');
    expect(sharedAgentRow.className).toContain('is-shared');
    expect(screen.getByTestId('workspace-item-ag-shared-shared').textContent).toContain('Shared');
    expect(screen.getByTestId('workspace-item-ag-shared-owner').textContent).toBe('vlad@imperal.io');

    const localBadge = screen.getByTestId('workspace-item-ag-local-locality');
    expect(localBadge.className).toContain('is-local');
    expect(localBadge.getAttribute('aria-label')).toBe('On this computer');
  });
});

describe('WorkspaceStage (Topbar, ChatThread, Editorial Message Asymmetry)', () => {
  it('renders floating topbar toggles, clickable breadcrumbs, and user/assistant message asymmetry', () => {
    const onToggleSidebar = vi.fn();
    const onToggleRight = vi.fn();
    const onCrumbClick = vi.fn();

    render(
      <>
        <WorkspaceTopbar
          sidebarCollapsed={false}
          rightCollapsed={true}
          onToggleSidebar={onToggleSidebar}
          onToggleRight={onToggleRight}
          toggleSidebarLabel="Свернуть панель"
          toggleRightLabel="Открыть сводку"
          breadcrumbs={[
            { id: 'proj', label: 'KS Renovation Group', onClick: onCrumbClick },
            { id: 'chat', label: 'Estimate Review' },
          ]}
        />
        <WorkspaceStageBody>
          <WorkspaceChatThread>
            <WorkspaceMessage sender="user" footer={<span>12:04</span>}>
              Check the latest estimate.
            </WorkspaceMessage>
            <WorkspaceMessage sender="assistant" alwaysShowFooter footer={<span>0.02 credits</span>}>
              All line items match the approved budget.
            </WorkspaceMessage>
          </WorkspaceChatThread>
        </WorkspaceStageBody>
      </>,
    );

    fireEvent.click(screen.getByTestId('workspace-topbar-toggle-sidebar'));
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('workspace-topbar-toggle-sidebar').getAttribute('aria-label')).toBe('Свернуть панель');

    fireEvent.click(screen.getByTestId('workspace-topbar-toggle-right'));
    expect(onToggleRight).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('workspace-topbar-toggle-right').getAttribute('aria-label')).toBe('Открыть сводку');

    fireEvent.click(screen.getByTestId('workspace-topbar-crumb-proj'));
    expect(onCrumbClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('workspace-topbar-crumb-chat').getAttribute('aria-current')).toBe('page');

    const userMsg = screen.getByTestId('workspace-msg-user');
    const assistantMsg = screen.getByTestId('workspace-msg-assistant');
    expect(userMsg.className).toContain('is-user');
    expect(assistantMsg.className).toContain('is-assistant');
    expect(assistantMsg.className).toContain('show-footer');
  });
});

describe('WorkspaceComposerIsland (autofocus, paste, streaming, mode/model menus)', () => {
  const modes: WorkspaceModeOption[] = [
    { id: 'default', label: 'Default', description: 'Balanced questions and actions.' },
    { id: 'no-asking', label: 'No Asking', description: 'Executes immediately without confirmation.', danger: true },
  ];
  const models: WorkspaceModelOption[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'ultra', label: 'Ultra' },
  ];

  it('supports autoFocus, textareaRef, paste/keydown forwarding, submit on Enter, and mode/model popovers', () => {
    const textareaRef = createRef<HTMLTextAreaElement>();
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const onPaste = vi.fn();
    const onKeyDown = vi.fn();
    const onModeChange = vi.fn();
    const onModelChange = vi.fn();
    const onOpenSettings = vi.fn();

    render(
      <WorkspaceComposerIsland
        value="Ship workspace primitives"
        onChange={onChange}
        onSubmit={onSubmit}
        textareaRef={textareaRef}
        autoFocus
        onPaste={onPaste}
        onKeyDown={onKeyDown}
        modes={modes}
        mode="no-asking"
        onModeChange={onModeChange}
        modePrefix="режим:"
        models={models}
        model="auto"
        onModelChange={onModelChange}
        modelPrefix="модель:"
        onOpenSettings={onOpenSettings}
        settingsLabel="Настройки чата"
        sendLabel="Отправить"
      />,
    );

    const textarea = textareaRef.current!;
    expect(textarea).toBeTruthy();
    expect(document.activeElement).toBe(textarea);

    fireEvent.paste(textarea);
    expect(onPaste).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);

    const modeBtn = screen.getByRole('button', { name: /режим:/i });
    expect(modeBtn.className).toContain('is-danger');
    fireEvent.click(modeBtn);
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Default/i }));
    expect(onModeChange).toHaveBeenCalledWith('default');

    const modelBtn = screen.getByRole('button', { name: /модель:/i });
    fireEvent.click(modelBtn);
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Ultra/i }));
    expect(onModelChange).toHaveBeenCalledWith('ultra');

    fireEvent.click(screen.getByRole('button', { name: 'Настройки чата' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('supports glowVariant="tier", glowBehavior="ambient"|"hover-focus", textareaOverlay, and hides bottom bar when empty', () => {
    const { rerender } = render(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        glowVariant="tier"
        glowBehavior="ambient"
        textareaOverlay={<span>Typewriter prompt…</span>}
      />,
    );

    const shell = screen.getByTestId('workspace-composer-shell');
    expect(shell.className).toContain('imp-ws-composer-shell--tier');
    expect(shell.className).toContain('imp-ws-composer-shell--glow-ambient');
    expect(shell.getAttribute('data-glow-variant')).toBe('tier');
    expect(shell.getAttribute('data-glow-behavior')).toBe('ambient');
    expect(screen.getByTestId('workspace-composer-textarea-overlay').textContent).toBe('Typewriter prompt…');
    expect(screen.queryByTestId('workspace-composer-bottom')).toBeNull();

    rerender(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        glowVariant="default"
        glowBehavior="hover-focus"
        leftExtras={<span>Extra</span>}
      />,
    );

    const updatedShell = screen.getByTestId('workspace-composer-shell');
    expect(updatedShell.className).not.toContain('imp-ws-composer-shell--tier');
    expect(updatedShell.className).toContain('imp-ws-composer-shell--glow-hover-focus');
    expect(screen.queryByTestId('workspace-composer-textarea-overlay')).toBeNull();
    expect(screen.getByTestId('workspace-composer-bottom')).toBeTruthy();
  });

  it('omits mode button when modes is empty and renders Stop button when streaming', () => {
    const onStop = vi.fn();
    render(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        onStop={onStop}
        isStreaming
        stopLabel="Остановить"
      />,
    );

    expect(screen.queryByRole('button', { name: /mode:/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Остановить' }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe('WorkspaceRightDrawer & WorkspaceOverlays (Search, AddToProject, ProjectAccess)', () => {
  it('renders right drawer sections and triggers close handler', () => {
    const onClose = vi.fn();
    render(
      <WorkspaceRightDrawer title="Context" closeLabel="Закрыть" onClose={onClose}>
        <WorkspaceSummarySection heading="Active Run">
          <WorkspaceSummaryCard>Running checks</WorkspaceSummaryCard>
        </WorkspaceSummarySection>
      </WorkspaceRightDrawer>,
    );

    expect(screen.getByText('Context')).toBeTruthy();
    expect(screen.getByText('Running checks')).toBeTruthy();
    fireEvent.click(screen.getByTestId('workspace-right-drawer-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('filters and selects items in WorkspaceSearchModal and closes on Escape', () => {
    const onClose = vi.fn();
    const onSelect = vi.fn();
    render(
      <WorkspaceSearchModal
        open
        onClose={onClose}
        onSelectItem={onSelect}
        items={[
          { id: 'c1', kind: 'chat', name: 'Release Checklist', source: 'Core' },
          { id: 'a1', kind: 'agent', name: 'Deploy Agent', source: 'Unassigned' },
        ]}
      />,
    );

    const input = screen.getByTestId('workspace-search-modal-input');
    fireEvent.change(input, { target: { value: 'deploy' } });
    expect(screen.queryByTestId('workspace-search-modal-item-c1')).toBeNull();
    fireEvent.click(screen.getByTestId('workspace-search-modal-item-a1'));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('enforces Orchestra agent prerequisite and cross-project Move confirmation in WorkspaceAddToProjectModal', () => {
    const onClose = vi.fn();
    const onCreateNew = vi.fn();
    const onAssignExisting = vi.fn();
    const existing: WorkspaceAddExistingItem[] = [
      { id: 'u1', kind: 'chat', name: 'Draft chat' },
      { id: 'o1', kind: 'orchestra', name: 'Nightly Orchestra' },
      { id: 'p2c', kind: 'agent', name: 'QA Agent', sourceProjectName: 'Studio North' },
    ];

    const { rerender } = render(
      <WorkspaceAddToProjectModal
        open
        onClose={onClose}
        projectName="KS Renovation"
        canAddOrchestra={false}
        orchestraDisabledReason="Сначала добавьте агента в проект."
        onCreateNew={onCreateNew}
        existingItems={existing}
        onAssignExisting={onAssignExisting}
      />,
    );

    const orchBtn = screen.getByTestId('workspace-add-to-project-modal-new-orchestra') as HTMLButtonElement;
    expect(orchBtn.disabled).toBe(true);
    expect(screen.getByTestId('workspace-add-to-project-modal-orchestra-hint').textContent).toBe(
      'Сначала добавьте агента в проект.',
    );
    expect(screen.queryByTestId('workspace-add-to-project-modal-existing-o1')).toBeNull();

    // Unassigned item assigns immediately
    fireEvent.click(screen.getByTestId('workspace-add-to-project-modal-existing-u1'));
    expect(onAssignExisting).toHaveBeenCalledWith(existing[0]);

    // Cross-project item requires Move / Back confirmation
    rerender(
      <WorkspaceAddToProjectModal
        open
        onClose={onClose}
        projectName="KS Renovation"
        canAddOrchestra={true}
        onCreateNew={onCreateNew}
        existingItems={existing}
        onAssignExisting={onAssignExisting}
      />,
    );

    expect((screen.getByTestId('workspace-add-to-project-modal-new-orchestra') as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByTestId('workspace-add-to-project-modal-existing-o1')).toBeTruthy();

    fireEvent.click(screen.getByTestId('workspace-add-to-project-modal-existing-p2c'));
    expect(screen.getByTestId('workspace-add-to-project-modal-confirm')).toBeTruthy();
    fireEvent.click(screen.getByTestId('workspace-add-to-project-modal-back'));
    expect(screen.queryByTestId('workspace-add-to-project-modal-confirm')).toBeNull();

    fireEvent.click(screen.getByTestId('workspace-add-to-project-modal-existing-p2c'));
    fireEvent.click(screen.getByTestId('workspace-add-to-project-modal-confirm-move'));
    expect(onAssignExisting).toHaveBeenCalledWith(existing[2]);
  });

  it('renders WorkspaceProjectAccessPopover members and closes WorkspaceModal on Escape', () => {
    const onClose = vi.fn();
    render(
      <WorkspaceProjectAccessPopover
        open
        onClose={onClose}
        projectName="Studio North"
        members={[
          { id: 'm1', name: 'Alice Smith', email: 'alice@example.com', role: 'Owner' },
          { id: 'm2', name: 'Bob Jones', role: 'Editor' },
        ]}
      />,
    );

    expect(screen.getByTestId('workspace-project-access-member-m1')).toBeTruthy();
    expect(screen.getByText('AS')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('passes automated jest-axe accessibility checks for full 4-zone WorkspaceShell + Sidebar Vlad v4 + Stage + Composer', async () => {
    const { container } = render(
      <WorkspaceShell
        rightCollapsed={false}
        rail={
          <WorkspaceRail
            top={
              <>
                <WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" active />
                <WorkspaceRailButton
                  icon={<WorkspaceActivityPulseIcon />}
                  label="Activity"
                  badgeCount={3}
                  badgeVariant="activity"
                />
                <WorkspaceRailButton
                  icon={<WorkspaceBellIcon />}
                  label="Notifications"
                  badgeCount={2}
                  badgeVariant="notifications"
                  bellRattle
                />
              </>
            }
            bottom={
              <>
                <WorkspaceRailCredits amount="120" />
                <WorkspaceRailByoButton />
                <WorkspaceRailAvatar initials="VL" />
              </>
            }
          />
        }
        sidebar={
          <>
            <WorkspaceSidebarHeader onStartNew={() => {}} onSearch={() => {}} />
            <WorkspaceSidebarScroll>
              <WorkspaceSidebarSection id="projects" title="Projects" open onToggle={() => {}} onAdd={() => {}}>
                <WorkspaceProjectRow
                  id="p1"
                  name="Studio North"
                  open
                  onToggle={() => {}}
                  environment="cloud"
                  accessCount={2}
                  onOpenAccess={() => {}}
                  onOpenBoard={() => {}}
                  onOpenSettings={() => {}}
                  onAdd={() => {}}
                >
                  <WorkspaceSubgroupHeader label="Chats" open onClick={() => {}} />
                  <WorkspaceItemRow
                    id="c1"
                    kind="chat"
                    name="Estimate Review"
                    active
                    status="unseen"
                    working
                    onSelect={() => {}}
                    onOpenSettings={() => {}}
                  />
                </WorkspaceProjectRow>
              </WorkspaceSidebarSection>
            </WorkspaceSidebarScroll>
          </>
        }
        rightDrawer={
          <WorkspaceRightDrawer title="Summary" onClose={() => {}}>
            <WorkspaceSummarySection heading="Details">
              <WorkspaceSummaryCard>All tokens synced.</WorkspaceSummaryCard>
            </WorkspaceSummarySection>
          </WorkspaceRightDrawer>
        }
      >
        <WorkspaceTopbar
          breadcrumbs={[{ id: 'b1', label: 'Studio North' }, { id: 'b2', label: 'Estimate Review' }]}
          onToggleSidebar={() => {}}
          onToggleRight={() => {}}
        />
        <WorkspaceStageBody>
          <WorkspaceChatThread>
            <WorkspaceMessage sender="user">Hello Webbee</WorkspaceMessage>
            <WorkspaceMessage sender="assistant">Ready to build.</WorkspaceMessage>
          </WorkspaceChatThread>
        </WorkspaceStageBody>
        <WorkspaceComposerIsland
          value=""
          onChange={() => {}}
          onSubmit={() => {}}
          modes={[{ id: 'default', label: 'Default' }]}
          mode="default"
          onModeChange={() => {}}
          models={[{ id: 'auto', label: 'Auto' }]}
          model="auto"
          onModelChange={() => {}}
          onAttach={() => {}}
          onVoice={() => {}}
          onOpenSettings={() => {}}
        />
      </WorkspaceShell>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('passes automated jest-axe accessibility checks for WorkspaceModal', async () => {
    const { container } = render(
      <WorkspaceModal open onClose={() => {}} title="Create project" description="Name your new workspace project.">
        <p>Dialog body</p>
      </WorkspaceModal>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('WorkspaceComposerIsland exclusive popover contract (strictly 1 active popover)', () => {
  const modes: WorkspaceModeOption[] = [
    { id: 'default', label: 'Default', description: 'Balanced questions and actions.' },
    { id: 'autopilot', label: 'Autopilot', description: 'Autonomous execution.' },
  ];
  const models: WorkspaceModelOption[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'ultra', label: 'Ultra' },
  ];

  it('closes mode/model popover when clicking Settings, Attach, textarea, or opening an external exclusive popover', () => {
    const onOpenSettings = vi.fn();
    const onAttach = vi.fn();

    const Harness: React.FC = () => {
      const [railOpen, setRailOpen] = React.useState(false);
      return (
        <div>
          <button type="button" onClick={() => setRailOpen((v) => !v)} data-testid="toggle-rail-pop">
            Toggle rail popover
          </button>
          <WorkspaceRailPopover
            open={railOpen}
            onClose={() => setRailOpen(false)}
            title="Activity"
            position="top"
            size="md"
            data-testid="test-rail-pop"
          >
            <div>Live runs</div>
          </WorkspaceRailPopover>
          <WorkspaceComposerIsland
            value="hello"
            onChange={() => {}}
            onSubmit={() => {}}
            onAttach={onAttach}
            onOpenSettings={onOpenSettings}
            modes={modes}
            mode="default"
            onModeChange={() => {}}
            models={models}
            model="auto"
            onModelChange={() => {}}
          />
        </div>
      );
    };

    render(<Harness />);

    // Open model menu, then click Settings inside composer -> model menu closes immediately
    fireEvent.click(screen.getByTestId('workspace-composer-model-btn'));
    expect(screen.getByTestId('workspace-composer-model-menu')).toBeTruthy();

    fireEvent.mouseDown(screen.getByTestId('workspace-composer-settings'));
    fireEvent.click(screen.getByTestId('workspace-composer-settings'));
    expect(screen.queryByTestId('workspace-composer-model-menu')).toBeNull();
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    // Open mode menu, then mousedown on textarea inside shellRef -> mode menu closes immediately
    fireEvent.click(screen.getByTestId('workspace-composer-mode-btn'));
    expect(screen.getByTestId('workspace-composer-mode-menu')).toBeTruthy();
    fireEvent.mouseDown(screen.getByTestId('workspace-composer-textarea'));
    expect(screen.queryByTestId('workspace-composer-mode-menu')).toBeNull();

    // Open mode menu, then mousedown on Attach inside shellRef -> mode menu closes immediately
    fireEvent.click(screen.getByTestId('workspace-composer-mode-btn'));
    expect(screen.getByTestId('workspace-composer-mode-menu')).toBeTruthy();
    fireEvent.mouseDown(screen.getByTestId('workspace-composer-attach'));
    expect(screen.queryByTestId('workspace-composer-mode-menu')).toBeNull();

    // Mutual exclusion with WorkspaceRailPopover via global useExclusivePopover bus
    fireEvent.click(screen.getByTestId('workspace-composer-model-btn'));
    expect(screen.getByTestId('workspace-composer-model-menu')).toBeTruthy();
    fireEvent.click(screen.getByTestId('toggle-rail-pop'));
    expect(screen.getByTestId('test-rail-pop')).toBeTruthy();
    expect(screen.queryByTestId('workspace-composer-model-menu')).toBeNull();

    // Opening composer mode menu closes the open rail popover
    fireEvent.click(screen.getByTestId('workspace-composer-mode-btn'));
    expect(screen.getByTestId('workspace-composer-mode-menu')).toBeTruthy();
    expect(screen.queryByTestId('test-rail-pop')).toBeNull();
  });

  it('closes composer popover when a custom external useExclusivePopover consumer opens', () => {
    const ExternalPopover: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
      const ref = React.useRef<HTMLDivElement>(null);
      useExclusivePopover('external-settings', open, onClose, ref);
      return open ? (
        <div ref={ref} data-testid="external-settings-popover">
          Settings body
        </div>
      ) : null;
    };

    const Harness: React.FC = () => {
      const [settingsOpen, setSettingsOpen] = React.useState(false);
      return (
        <div>
          <WorkspaceComposerIsland
            value=""
            onChange={() => {}}
            onSubmit={() => {}}
            models={models}
            model="auto"
            onModelChange={() => {}}
            settingsOpen={settingsOpen}
            onOpenSettings={() => setSettingsOpen((v) => !v)}
          />
          <ExternalPopover open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </div>
      );
    };

    render(<Harness />);
    fireEvent.click(screen.getByTestId('workspace-composer-model-btn'));
    expect(screen.getByTestId('workspace-composer-model-menu')).toBeTruthy();

    // Clicking Settings opens ExternalPopover and closes model menu simultaneously
    fireEvent.click(screen.getByTestId('workspace-composer-settings'));
    expect(screen.getByTestId('external-settings-popover')).toBeTruthy();
    expect(screen.queryByTestId('workspace-composer-model-menu')).toBeNull();

    // Clicking model menu closes ExternalPopover
    fireEvent.click(screen.getByTestId('workspace-composer-model-btn'));
    expect(screen.getByTestId('workspace-composer-model-menu')).toBeTruthy();
    expect(screen.queryByTestId('external-settings-popover')).toBeNull();
  });
});

describe('WorkspaceSpentControl, WorkspaceSummaryMetrics & WorkspaceRailPopover', () => {
  const sampleMetrics = {
    worked: '3h 56m',
    steps: 48,
    tokensIn: '142.8k',
    cache: '98.4k',
    tokensOut: '31.6k',
    credits: '184.6',
  };

  it('exports WorkspaceTopbarSpent alias and renders canonical 6 metric rows + footer in click-pinned popover', () => {
    expect(WorkspaceTopbarSpent).toBe(WorkspaceSpentControl);
    const onShare = vi.fn();

    render(
      <WorkspaceSpentControl
        creditsShort="184.6"
        label="потрачено"
        metrics={sampleMetrics}
        metricLabels={{
          worked: 'Время',
          steps: 'Шаги',
          tokensIn: 'Вход',
          cache: 'Кэш',
          tokensOut: 'Выход',
          credits: 'Кредиты',
        }}
        footer={
          <button type="button" onClick={onShare} data-testid="spent-share-btn">
            Share
          </button>
        }
      />,
    );

    const trigger = screen.getByTestId('workspace-spent-btn');
    expect(trigger.className).toContain('imp-ws-spent-btn');
    expect(trigger.textContent).toContain('184.6');
    expect(trigger.textContent).toContain('потрачено');
    expect(screen.queryByTestId('workspace-spent-popover')).toBeNull();

    // Click pins popover open
    fireEvent.click(trigger);
    const popover = screen.getByTestId('workspace-spent-popover');
    expect(popover).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    expect(screen.getByTestId('workspace-spent-row-worked').textContent).toContain('3h 56m');
    expect(screen.getByTestId('workspace-spent-row-steps').textContent).toContain('48');
    expect(screen.getByTestId('workspace-spent-row-in').textContent).toContain('142.8k');
    expect(screen.getByTestId('workspace-spent-row-cache').textContent).toContain('98.4k');
    expect(screen.getByTestId('workspace-spent-row-out').textContent).toContain('31.6k');
    const creditsRow = screen.getByTestId('workspace-spent-row-credits');
    expect(creditsRow.className).toContain('is-credits');
    expect(creditsRow.textContent).toContain('184.6');

    fireEvent.click(screen.getByTestId('spent-share-btn'));
    expect(onShare).toHaveBeenCalledTimes(1);

    // Escape closes popover
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('workspace-spent-popover')).toBeNull();
  });

  it('renders WorkspaceSummaryMetrics 2-col and 1-col grids with canonical buildWorkspaceMetricRows', () => {
    const rows = buildWorkspaceMetricRows(sampleMetrics);
    expect(rows.map((r) => r.key)).toEqual(['worked', 'steps', 'in', 'cache', 'out', 'credits']);

    const { rerender } = render(<WorkspaceSummaryMetrics metrics={sampleMetrics} />);
    const grid = screen.getByTestId('workspace-summary-metrics');
    expect(grid.className).toContain('imp-ws-summary-metrics');
    expect(screen.getByTestId('workspace-summary-metrics-card-steps').textContent).toContain('48');
    expect(screen.getByTestId('workspace-summary-metrics-card-credits').className).toContain('is-credits');

    rerender(<WorkspaceSummaryMetrics rows={rows} columns={1} />);
    expect(screen.getByTestId('workspace-summary-metrics').className).toContain('imp-ws-summary-metrics--single');
  });

  it('renders WorkspaceRailPopover with position/size classes, header/footer, close button, and outside click', () => {
    const onClose = vi.fn();
    render(
      <div>
        <button type="button" data-testid="outside-el">
          Outside
        </button>
        <WorkspaceRailPopover
          open
          floating
          onClose={onClose}
          title="Account"
          position="bottom"
          size="sm"
          showCloseButton
          closeLabel="Закрыть"
          footer={<span>Signed in</span>}
        >
          <div>Profile options</div>
        </WorkspaceRailPopover>
      </div>,
    );

    const pop = screen.getByTestId('workspace-rail-popover');
    expect(pop.className).toContain('imp-ws-rail-popover');
    expect(pop.className).toContain('imp-ws-rail-popover--bottom');
    expect(pop.className).toContain('imp-ws-rail-popover--sm');
    expect(pop.className).toContain('is-floating');
    expect(screen.getByTestId('workspace-rail-popover-footer').textContent).toContain('Signed in');

    fireEvent.click(screen.getByTestId('workspace-rail-popover-close'));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.mouseDown(screen.getByTestId('outside-el'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders WorkspaceRail apps slot with divider and scrollable group only when apps are provided', () => {
    const { rerender } = render(
      <WorkspaceRail
        top={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" />}
        bottom={<WorkspaceRailAvatar initials="VR" label="Valentin" />}
      />,
    );
    expect(screen.queryByTestId('workspace-rail-apps')).toBeNull();

    // Empty Fragment or empty array must not render a stray divider or scroll group
    rerender(
      <WorkspaceRail
        top={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" />}
        apps={<>{[]}</>}
        bottom={<WorkspaceRailAvatar initials="VR" label="Valentin" />}
      />,
    );
    expect(screen.queryByTestId('workspace-rail-apps')).toBeNull();
    expect(screen.queryByRole('separator')).toBeNull();

    rerender(
      <WorkspaceRail
        top={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" />}
        apps={
          <>
            <WorkspaceRailButton icon={<WorkspaceAgentIcon />} label="Mail" active data-testid="rail-app-mail" />
            <WorkspaceRailButton icon={<WorkspaceAutomationIcon />} label="Notes" data-testid="rail-app-notes" />
          </>
        }
        appsAriaLabel="Установленные приложения"
        bottom={<WorkspaceRailAvatar initials="VR" label="Valentin" />}
      />,
    );

    const appsGroup = screen.getByTestId('workspace-rail-apps');
    expect(appsGroup.className).toContain('imp-ws-rail-scroll');
    expect(appsGroup.className).toContain('imp-ws-rail-apps');
    expect(appsGroup.getAttribute('aria-label')).toBe('Установленные приложения');
    expect(screen.getByTestId('rail-app-mail').className).toContain('is-active');
    expect(screen.getByTestId('rail-app-notes').getAttribute('title')).toBe('Notes');
    expect(screen.getByTestId('rail-app-notes').getAttribute('data-tip')).toBeNull();
    expect(screen.getByRole('button', { name: 'Home' }).getAttribute('data-tip')).toBe('Home');
  });

  it('passes automated jest-axe accessibility checks for SpentControl, SummaryMetrics, RailPopover, and Rail apps', async () => {
    const { container } = render(
      <div>
        <WorkspaceRail
          top={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" active />}
          apps={
            <>
              <WorkspaceRailButton icon={<WorkspaceAgentIcon />} label="Mail" />
              <WorkspaceRailButton icon={<WorkspaceAutomationIcon />} label="Notes" active />
            </>
          }
          bottom={<WorkspaceRailAvatar initials="VR" label="Valentin" />}
        />
        <WorkspaceSpentControl creditsShort="12.4" metrics={sampleMetrics} />
        <WorkspaceSummaryMetrics metrics={sampleMetrics} />
        <WorkspaceRailPopover open onClose={() => {}} title="Activity" position="top" size="md" showCloseButton>
          <div>2 active runs</div>
        </WorkspaceRailPopover>
      </div>,
    );

    fireEvent.click(screen.getByTestId('workspace-spent-btn'));
    expect(await axe(container)).toHaveNoViolations();
  });

  it('preserves full original colors (no grayscale filter) for installed extension icons in src/workspace.css', () => {
    const css = readFileSync(resolve(here, 'workspace.css'), 'utf8');
    expect(css).toMatch(/\.imp-ws-rail-apps\s+\.imp-ws-rail-btn\s+img,\s*\.imp-ws-rail-apps\s+\.imp-ws-rail-btn\s+svg\s*\{[^}]*filter:\s*none/);
    expect(css).not.toMatch(/\.imp-ws-rail-apps\s+\.imp-ws-rail-btn\s+img\s*\{[^}]*grayscale\(/);
  });

  it('omits Start new button in WorkspaceSidebarHeader when onStartNew is not provided', () => {
    const onSearch = vi.fn();
    render(<WorkspaceSidebarHeader onSearch={onSearch} searchLabel="Search workspace" />);
    expect(screen.queryByTestId('workspace-sidebar-header-start')).toBeNull();
    const searchBtn = screen.getByTestId('workspace-sidebar-header-search');
    expect(searchBtn.className).toContain('is-full');
    fireEvent.click(searchBtn);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('supports docked placement in WorkspaceComposerIsland and built-in pins panel in WorkspaceChatOutline', () => {
    const onSelectPin = vi.fn();
    const onRemovePin = vi.fn();
    render(
      <div>
        <WorkspaceComposerIsland
          value="hi"
          onChange={() => {}}
          onSubmit={() => {}}
          placement="docked"
          data-testid="docked-composer"
        />
        <WorkspaceChatOutline
          items={[{ id: 'm1', label: 'Intro', level: 1, time: '12:00' }]}
          activeId="m1"
          pins={[{ id: 'p1', messageId: 'm1', text: 'Important note', time: '12:00' }]}
          onSelectPin={onSelectPin}
          onRemovePin={onRemovePin}
          data-testid="pins-outline"
        />
      </div>,
    );

    const composer = screen.getByTestId('docked-composer');
    expect(composer.className).toContain('is-docked');
    expect(composer.getAttribute('data-placement')).toBe('docked');

    fireEvent.click(screen.getByTestId('pins-outline-pins'));
    expect(screen.getByTestId('pins-outline-pins-list')).toBeTruthy();
    fireEvent.click(screen.getByText('Important note'));
    expect(onSelectPin).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1', messageId: 'm1' }));
    fireEvent.click(screen.getByTestId('pins-outline-pin-remove-p1'));
    expect(onRemovePin).toHaveBeenCalledWith('p1');
  });
});

describe('Variant A parity (Action Center, 2-layer Composer Glow, Voice EQ, Tandem, Chat Outline, Security Center)', () => {
  it('renders 2-group WorkspaceRail Action Center with 8px pulsing dots and shieldWave motion', () => {
    render(
      <WorkspaceRail
        top={<WorkspaceRailButton icon={<WorkspaceHomeIcon />} label="Home" active />}
        actionCenter={
          <>
            <WorkspaceRailButton
              icon={<WorkspaceActivityPulseIcon active />}
              label="Activity"
              badgeDot
              badgeVariant="activity"
              data-testid="ac-activity"
            />
            <WorkspaceRailButton
              icon={<WorkspaceBellIcon />}
              label="Notifications"
              badgeDot
              badgeVariant="notifications"
              bellRattle
              data-testid="ac-notif"
            />
            <WorkspaceRailButton
              icon={<WorkspaceShieldIcon />}
              label="Security Center"
              badgeDot
              badgeVariant="security"
              shieldWave
              data-testid="ac-security"
            />
          </>
        }
        bottom={<WorkspaceRailByoButton />}
      />,
    );

    expect(screen.getByTestId('workspace-rail-action-center')).toBeTruthy();
    expect(screen.getByTestId('ac-activity').querySelector('.imp-ws-rail-badge--dot.imp-ws-rail-badge--activity')).toBeTruthy();
    expect(screen.getByTestId('ac-notif').querySelector('.imp-ws-rail-badge--dot.imp-ws-rail-badge--notifications')).toBeTruthy();
    const secBtn = screen.getByTestId('ac-security');
    expect(secBtn.querySelector('.imp-ws-rail-badge--dot.imp-ws-rail-badge--security')).toBeTruthy();
    expect(secBtn.querySelector('.imp-ws-shield-wave')).toBeTruthy();
  });

  it('renders 2-layer Composer Glow, Voice EQ bars, Tandem bar, and Pair button', () => {
    const onPair = vi.fn();
    const onClear = vi.fn();
    const onVoice = vi.fn();
    render(
      <WorkspaceComposerIsland
        value="Ship Variant A"
        onChange={() => {}}
        onSubmit={() => {}}
        onVoice={onVoice}
        voiceActive
        tandem={{
          agent: { id: 'a2', name: 'QA Auditor', role: 'WCAG & Tests' },
          instructions: 'Verify contrast',
        }}
        onPairAgent={onPair}
        onTandemClear={onClear}
        modes={[
          { id: 'plan', label: 'Plan', description: 'Outline steps first' },
          { id: 'ask', label: 'Ask', description: 'Confirm before changes' },
          { id: 'auto', label: 'Auto', description: 'Balanced autonomy' },
          { id: 'no-asking', label: 'No Asking', description: 'Full autonomous run', danger: true },
        ]}
        mode="no-asking"
      />,
    );

    const shell = screen.getByTestId('workspace-composer-shell');
    expect(shell.className).toContain('is-recording');
    expect(shell.querySelector('.imp-ws-composer-glow-core')).toBeTruthy();
    expect(shell.querySelector('.imp-ws-composer-glow-edge')).toBeTruthy();
    expect(screen.getByTestId('workspace-composer-voice-eq').querySelectorAll('.imp-ws-voice-eq-bar')).toHaveLength(4);
    expect(screen.getByTestId('workspace-composer-mode-btn').className).toContain('is-danger');

    expect(screen.getByTestId('workspace-composer-tandem-bar').textContent).toContain('QA Auditor');
    fireEvent.click(screen.getByTestId('workspace-composer-pair-btn'));
    expect(onPair).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('workspace-composer-tandem-clear'));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('toggles WorkspaceChatOutline between compact bars and expanded Google Docs panel and selects entries', async () => {
    const onSelect = vi.fn();
    const items = [
      { id: 'p1', label: 'Audit tokens', time: '14:02', level: 1 as const },
      { id: 'p2', label: 'OKLCH contrast check', level: 2 as const },
    ];
    const { container } = render(
      <WorkspaceChatOutline items={items} activeId="p1" onSelect={onSelect} />,
    );

    expect(screen.getByTestId('workspace-chat-outline-compact')).toBeTruthy();
    fireEvent.click(screen.getByTestId('workspace-chat-outline-tick-p2'));
    expect(onSelect).toHaveBeenCalledWith(items[1]);

    fireEvent.click(screen.getByTestId('workspace-chat-outline-toggle'));
    expect(screen.getByTestId('workspace-chat-outline-panel')).toBeTruthy();
    expect(screen.getByTestId('workspace-chat-outline-row-p1').getAttribute('aria-current')).toBe('location');
    expect(await axe(container)).toHaveNoViolations();

    fireEvent.click(screen.getByTestId('workspace-chat-outline-close'));
    expect(screen.getByTestId('workspace-chat-outline-compact')).toBeTruthy();
  });

  it('filters, pairs, unpairs agents in WorkspaceTandemPopover and approves/rejects alerts in WorkspaceSecurityCenter with zero axe violations', async () => {
    const onApply = vi.fn();
    const onUnpair = vi.fn();
    const onCloseTandem = vi.fn();
    const onApprove = vi.fn();
    const onReject = vi.fn();

    const agents = [
      { id: 'eng', name: 'Frontend Engineer', role: 'UI Kit' },
      { id: 'sec', name: 'Security Reviewer', role: 'Policy' },
    ];
    const alerts = [
      {
        id: 'sec-1',
        title: 'Approve local token sync',
        description: 'Writes vendor/design-tokens/tokens.css',
        severity: 'critical' as const,
        timestamp: '1m ago',
        source: 'imperal-ui-kit',
      },
    ];

    const tandemView = render(
      <WorkspaceTandemPopover
        open
        onClose={onCloseTandem}
        agents={agents}
        value={{ agent: agents[0], instructions: 'Check parity' }}
        onApply={onApply}
        onUnpair={onUnpair}
      />,
    );

    fireEvent.change(screen.getByTestId('workspace-tandem-popover-search'), { target: { value: 'Security' } });
    fireEvent.click(screen.getByTestId('workspace-tandem-popover-agent-sec'));
    fireEvent.change(screen.getByTestId('workspace-tandem-popover-instructions'), { target: { value: 'Audit badges' } });
    fireEvent.click(screen.getByTestId('workspace-tandem-popover-apply'));
    expect(onApply).toHaveBeenCalledWith({ agent: agents[1], instructions: 'Audit badges' });
    expect(onCloseTandem).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('workspace-tandem-popover-unpair'));
    expect(onUnpair).toHaveBeenCalledTimes(1);
    expect(await axe(tandemView.container)).toHaveNoViolations();
    tandemView.unmount();

    const securityView = render(
      <WorkspaceSecurityCenter
        open
        onClose={() => {}}
        alerts={alerts}
        onApprove={onApprove}
        onReject={onReject}
        showCloseButton
      />,
    );

    expect(screen.getByTestId('workspace-security-center-count').textContent).toBe('1');
    fireEvent.click(screen.getByTestId('workspace-security-center-approve-sec-1'));
    expect(onApprove).toHaveBeenCalledWith(alerts[0]);
    fireEvent.click(screen.getByTestId('workspace-security-center-reject-sec-1'));
    expect(onReject).toHaveBeenCalledWith(alerts[0]);
    expect(await axe(securityView.container)).toHaveNoViolations();
  });
});

describe('WorkspaceComposerIsland scroll clamping, VoiceEqualizer takeover, and SettingsPopover', () => {
  it('enforces soft wrap and clamps horizontal and non-overflowing vertical scroll on the composer textarea', () => {
    const textareaRef = createRef<HTMLTextAreaElement>();
    render(
      <WorkspaceComposerIsland
        value="A very long unbroken token https://example.com/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
        onChange={() => {}}
        onSubmit={() => {}}
        textareaRef={textareaRef}
      />,
    );

    const textarea = textareaRef.current!;
    expect(textarea.getAttribute('wrap')).toBe('soft');
    expect(textarea.style.overflowX).toBe('hidden');
    expect(textarea.style.overflowY).toBe('hidden');

    // Simulate spurious browser horizontal and vertical scroll offsets when not overflowing
    textarea.scrollLeft = 42;
    textarea.scrollTop = 18;
    fireEvent.scroll(textarea);
    expect(textarea.scrollLeft).toBe(0);
    expect(textarea.scrollTop).toBe(0);

    const css = readFileSync(resolve(here, 'workspace.css'), 'utf8');
    expect(css).toMatch(/\.imp-ws-composer-textarea\s*\{[^}]*overflow-x:\s*hidden/);
    expect(css).toMatch(/\.imp-ws-composer-textarea\s*\{[^}]*overflow-wrap:\s*anywhere/);
  });

  it('resamples live WebAudio bands and falls back to ambient pulse when silent or all-zero', () => {
    const silent = resampleVoiceBands([0, 0, 0, 0, 0, 0, 0, 0], 24);
    expect(silent.hasLiveSignal).toBe(false);
    expect(silent.values).toHaveLength(24);
    expect(Math.max(...silent.values)).toBeGreaterThan(0.5);

    const live = resampleVoiceBands([0.1, 0.4, 0.85, 0.3], 16);
    expect(live.hasLiveSignal).toBe(true);
    expect(live.values).toHaveLength(16);
    expect(Math.max(...live.values)).toBeGreaterThan(0.75);

    const { rerender } = render(<WorkspaceVoiceEqualizer bands={[0, 0, 0, 0]} mode="recording" />);
    const eq = screen.getByTestId('workspace-voice-equalizer');
    expect(eq.getAttribute('data-eq-live')).toBe('false');
    expect(eq.className).toContain('is-ambient');
    expect(eq.querySelectorAll('.imp-ws-voice-eq-bar')).toHaveLength(28);

    rerender(<WorkspaceVoiceEqualizer bands={[0.1, 0.5, 0.9, 0.4]} mode="recording" barCount={20} />);
    expect(eq.getAttribute('data-eq-live')).toBe('true');
    expect(eq.className).not.toContain('is-ambient');
    expect(eq.querySelectorAll('.imp-ws-voice-eq-bar')).toHaveLength(20);
  });

  it('switches into studio voice takeover bar with reactive equalizer, timer, and cancel/stop/send controls', async () => {
    const onCancel = vi.fn();
    const onStop = vi.fn();
    const onFinishAndSend = vi.fn();
    const onToggleAutoSend = vi.fn();

    const { container, rerender } = render(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        voice={{
          recording: true,
          elapsedSec: 65,
          bands: [0.2, 0.5, 0.85, 0.7, 0.4, 0.9],
          autoSend: false,
          onCancel,
          onStop,
          onFinishAndSend,
          onToggleAutoSend,
        }}
      />,
    );

    expect(screen.getByTestId('workspace-composer-voice-bar')).toBeTruthy();
    expect(screen.getByTestId('workspace-composer-voice-timer').textContent).toBe('1:05');
    expect(screen.getByTestId('workspace-composer-voice-equalizer').getAttribute('data-eq-live')).toBe('true');
    expect(screen.queryByTestId('workspace-composer-textarea')).toBeNull();

    fireEvent.click(screen.getByTestId('workspace-composer-voice-cancel'));
    fireEvent.click(screen.getByTestId('workspace-composer-voice-stop-draft'));
    fireEvent.click(screen.getByTestId('workspace-composer-voice-send'));
    fireEvent.click(screen.getByTestId('workspace-composer-voice-autosend'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onFinishAndSend).toHaveBeenCalledTimes(1);
    expect(onToggleAutoSend).toHaveBeenCalledTimes(1);

    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        voice={{
          recording: false,
          transcribing: true,
          statusText: 'Recognizing speech…',
        }}
      />,
    );
    expect(screen.getByTestId('workspace-composer-voice-status').textContent).toBe('Recognizing speech…');
    expect(screen.getByTestId('workspace-composer-voice-equalizer').getAttribute('data-eq-mode')).toBe('transcribing');
  });

  it('opens canonical responsive WorkspaceComposerSettingsPopover from gear button and updates all preferences', async () => {
    const onChangeSendShortcut = vi.fn();
    const onChangeVoiceAutoSend = vi.fn();
    const onChangeTtsMode = vi.fn();
    const onChangeTtsSpeed = vi.fn();

    const { container } = render(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        settingsModeBadge="Chat"
        settingsPreferences={{
          sendShortcut: 'enter',
          onChangeSendShortcut,
          voiceAutoSend: false,
          onChangeVoiceAutoSend,
          ttsMode: 'auto',
          onChangeTtsMode,
          ttsSpeed: 1,
          onChangeTtsSpeed,
        }}
        settingsExtraSlot={<button type="button">Clear chat</button>}
      />,
    );

    const gearBtn = screen.getByTestId('workspace-composer-settings');
    expect(gearBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(gearBtn);
    expect(gearBtn.getAttribute('aria-expanded')).toBe('true');

    const popover = screen.getByTestId('workspace-composer-settings-popover');
    expect(popover).toBeTruthy();
    expect(screen.getByText('Chat')).toBeTruthy();
    expect(screen.getByText('Clear chat')).toBeTruthy();

    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-shortcut-mod_enter'));
    expect(onChangeSendShortcut).toHaveBeenCalledWith('mod_enter');

    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-voice-auto-send'));
    expect(onChangeVoiceAutoSend).toHaveBeenCalledWith(true);

    // Preserves 'auto' wire alias when clicking On voice while current wire value is 'auto'
    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-tts-mode-when_spoken'));
    expect(onChangeTtsMode).toHaveBeenCalledWith('auto');

    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-tts-mode-always'));
    expect(onChangeTtsMode).toHaveBeenCalledWith('always');

    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-tts-speed-1.5'));
    expect(onChangeTtsSpeed).toHaveBeenCalledWith(1.5);

    expect(await axe(container)).toHaveNoViolations();

    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-close'));
    expect(screen.queryByTestId('workspace-composer-settings-popover')).toBeNull();
  });

  it('renders WorkspaceComposerSettingsPopover standalone cleanly', () => {
    const onClose = vi.fn();
    render(
      <WorkspaceComposerSettingsPopover
        modeBadge="Agent"
        onClose={onClose}
        preferences={{
          sendShortcut: 'mod_enter',
          onChangeSendShortcut: () => {},
        }}
      />,
    );
    expect(screen.getByTestId('workspace-composer-settings-popover')).toBeTruthy();
    expect(screen.getByText('Agent')).toBeTruthy();
    fireEvent.click(screen.getByTestId('workspace-composer-settings-popover-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('localizes CodeBlock controls cleanly in RU and EN without mixed languages and supports custom labels', () => {
    const { rerender } = render(
      <ImperalUIProvider locale="en">
        <CodeBlock language="ts">{'const x = 1;'}</CodeBlock>
      </ImperalUIProvider>,
    );

    const wrapEn = screen.getByRole('button', { name: 'Toggle word wrap' });
    expect(wrapEn.textContent).toContain('Wrap');
    expect(screen.getByRole('button', { name: 'Copy code' }).textContent).toContain('Copy');
    expect(screen.getByRole('button', { name: 'Pin code block' }).textContent).toContain('Pin');

    rerender(
      <ImperalUIProvider locale="ru">
        <CodeBlock>{'plain line'}</CodeBlock>
      </ImperalUIProvider>,
    );

    expect(screen.getByText('Текст')).toBeTruthy();
    const wrapRu = screen.getByRole('button', { name: 'Перенос строк' });
    expect(wrapRu.textContent).toContain('Перенос');
    expect(screen.getByRole('button', { name: 'Скопировать код' }).textContent).toContain('Копировать');
    const pinRu = screen.getByRole('button', { name: 'Закрепить блок кода' });
    expect(pinRu.textContent).toContain('Закрепить');
    fireEvent.click(pinRu);
    expect(screen.getByRole('button', { name: 'Открепить блок кода' }).textContent).toContain('Закреплено');

    rerender(
      <ImperalUIProvider locale="ru">
        <CodeBlock language="bash" labels={{ copy: 'В буфер', copyTitle: 'Скопировать команду' }}>
          {'echo hi'}
        </CodeBlock>
      </ImperalUIProvider>,
    );
    expect(screen.getByRole('button', { name: 'Скопировать команду' }).textContent).toContain('В буфер');
  });

  it('localizes default labels in workspace components for RU locale while honoring explicit prop overrides', () => {
    render(
      <ImperalUIProvider locale="ru">
        <WorkspaceSearchModal open onClose={() => {}} items={[]} />
        <WorkspaceProjectAccessPopover open onClose={() => {}} projectName="Core" members={[]} />
        <WorkspaceChatOutline
          expanded
          items={[{ id: 'm1', label: 'Первый шаг' }]}
          onTogglePins={() => {}}
        />
        <WorkspaceComposerIsland
          value=""
          onChange={() => {}}
          onSubmit={() => {}}
          settingsPreferences={{ sendShortcut: 'enter', onChangeSendShortcut: () => {} }}
        />
        <WorkspaceSecurityCenter open onClose={() => {}} showCloseButton alerts={[]} />
        <WorkspaceTandemPopover open onClose={() => {}} onApply={() => {}} agents={[]} />
      </ImperalUIProvider>,
    );

    expect(screen.getByText('Поиск по рабочему пространству')).toBeTruthy();
    expect(
      screen.getByPlaceholderText('Поиск по чатам, агентам, проектам, автоматизациям, оркестрам...'),
    ).toBeTruthy();
    expect(screen.getByText('Доступ к проекту')).toBeTruthy();
    expect(screen.getByText('Оглавление чата')).toBeTruthy();
    expect(screen.getByPlaceholderText('Спросите Webbee о чём угодно…')).toBeTruthy();
    expect(screen.getByText('Центр безопасности')).toBeTruthy();
    expect(screen.getByText('Нет ожидающих подтверждений безопасности.')).toBeTruthy();
    expect(screen.getByText('Подключить агента в тандем')).toBeTruthy();

    fireEvent.click(screen.getByTestId('workspace-composer-settings'));
    expect(screen.getByText('Настройки ввода')).toBeTruthy();
    expect(screen.getByText('Отправка сообщения')).toBeTruthy();
  });

  it('portals WorkspaceModal into document.body and closes open composer settings via closeAllPopovers and render-prop settingsExtraSlot', () => {
    const onExternalAction = vi.fn();
    const { container } = render(
      <div style={{ overflow: 'hidden', display: 'none' }} data-testid="clipped-host">
        <WorkspaceSearchModal open onClose={() => {}} items={[]} />
      </div>,
    );

    const backdrop = screen.getByTestId('workspace-search-modal-backdrop');
    expect(backdrop.parentElement).toBe(document.body);
    expect(container.querySelector('[data-testid="workspace-search-modal-backdrop"]')).toBeNull();

    cleanup();

    render(
      <WorkspaceComposerIsland
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        settingsPreferences={{ sendShortcut: 'enter', onChangeSendShortcut: () => {} }}
        settingsExtraSlot={({ close }) => (
          <button
            type="button"
            data-testid="extra-remote-control"
            onClick={() => {
              close();
              onExternalAction();
            }}
          >
            Remote Control
          </button>
        )}
      />,
    );

    fireEvent.click(screen.getByTestId('workspace-composer-settings'));
    expect(screen.getByTestId('workspace-composer-settings-popover')).toBeTruthy();
    fireEvent.click(screen.getByTestId('extra-remote-control'));
    expect(onExternalAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('workspace-composer-settings-popover')).toBeNull();

    fireEvent.click(screen.getByTestId('workspace-composer-settings'));
    expect(screen.getByTestId('workspace-composer-settings-popover')).toBeTruthy();
    act(() => {
      closeAllPopovers();
    });
    expect(screen.queryByTestId('workspace-composer-settings-popover')).toBeNull();
  });

  it('defines light-theme surface borders, elevated modal z-index, and parameterized chat scroll insets in workspace.css', () => {
    const css = readFileSync(resolve(here, 'workspace.css'), 'utf8');
    expect(css).toMatch(/\.imp-ws-modal-backdrop\s*\{[^}]*z-index:\s*120/);
    expect(css).toMatch(/\.imp-ws-chat-scroll\s*\{[^}]*var\(--imp-chat-inset-top/);
    expect(css).toMatch(/\.imp-ws-chat-scroll\s*\{[^}]*var\(--imp-chat-inset-bottom/);
    expect(css).toMatch(/\.imp-ws-chat-scroll\s*\{[^}]*scroll-padding-top:\s*var\(--imp-chat-inset-top/);
    expect(css).toMatch(/\.imp-ws-chat-scroll\s*\{[^}]*scroll-padding-bottom:\s*var\(--imp-chat-inset-bottom/);
    expect(css).toMatch(/\[data-theme="light"\]\s+\.imp-ws-modal/);
    expect(css).toMatch(/\[data-theme="light"\]\s+\.imp-ws-input/);
  });
});
