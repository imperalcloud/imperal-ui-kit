// Local SSR preview server for visual verification of @imperal/ui-kit components
// across dark/light themes and viewports (375 / 768 / 1440px).
// Usage: node examples/preview.mjs [port]   (after `npm run build`)
import http from 'node:http';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DeclarativeRenderer, ImperalUIProvider, ViewSkeleton, ViewSpecRenderer } from '../dist/index.js';
import {
  PortalCard,
  PortalEmblem,
  PortalLoader,
  PortalStage,
  PortalStatus,
} from '../dist/shell.js';
import { Button } from '../dist/controls.js';
import {
  AgentReplyBox,
  ChatAttachmentChips,
  ChatFeed,
  ChatSystemMessage,
  LocalTasksPanel,
  RemoteControlPanel,
  ServersQuickList,
  UnifiedSessionsHub,
} from '../dist/work.js';
import {
  WorkspaceActivityPulseIcon,
  WorkspaceAgentIcon,
  WorkspaceAutomationIcon,
  WorkspaceBellIcon,
  WorkspaceChatIcon,
  WorkspaceChatOutline,
  WorkspaceChatThread,
  WorkspaceComposerIsland,
  WorkspaceHomeIcon,
  WorkspaceItemRow,
  WorkspaceMarketplaceIcon,
  WorkspaceMessage,
  WorkspaceProjectRow,
  WorkspaceRail,
  WorkspaceRailAvatar,
  WorkspaceRailButton,
  WorkspaceRailByoButton,
  WorkspaceRailCredits,
  WorkspaceRailPopover,
  WorkspaceRightDrawer,
  WorkspaceSettingsIcon,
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
  ModularBillingPanel,
  UnifiedChatStage,
  UnifiedMediaGallery,
  WorkspaceSummarySection,
  WorkspaceTopbar,
} from '../dist/workspace.js';

const port = Number(process.argv[2] || 4199);
const css = fs.readFileSync(new URL('../dist/styles.css', import.meta.url), 'utf8');
const workspaceCss = fs.readFileSync(new URL('../dist/workspace.css', import.meta.url), 'utf8');
const T = (content) => ({ type: 'Text', props: { content } });

const showcaseTree = {
  type: 'Stack',
  props: {
    direction: 'column',
    gap: 5,
    children: [
      {
        type: 'Header',
        props: {
          text: 'Imperal UI Kit Showcase',
          subtitle: 'Semantic tokens, dark & light themes, responsive layout & WCAG AA',
          level: 1,
          badges: [
            { label: '64 SDK Types', tone: 'info' },
            { label: 'WCAG AA', tone: 'success' },
          ],
          actions: [
            { type: 'Button', props: { label: 'Primary Action', variant: 'primary' } },
            { type: 'Button', props: { label: 'Secondary', variant: 'secondary' } },
          ],
        },
      },
      {
        type: 'Stats',
        props: {
          columns: 4,
          children: [
            { type: 'Stat', props: { label: 'Visual Types', value: '64', trend: '+2', trend_direction: 'up', color: 'blue' } },
            { type: 'Stat', props: { label: 'Tests Passing', value: '230', trend: '100%', trend_direction: 'up', color: 'green' } },
            { type: 'Stat', props: { label: 'CSS Budget', value: '96 KB', trend: '<120 KB', trend_direction: 'up', color: 'purple' } },
            { type: 'Stat', props: { label: 'Token Leaks', value: '0', trend: 'strict', trend_direction: 'neutral', color: 'gray' } },
          ],
        },
      },
      {
        type: 'Card',
        props: {
          title: 'Semantic Badges, Avatars & Progress',
          subtitle: 'Zero primitive palette classes or raw rgb() literals',
          content: {
            type: 'Stack',
            props: {
              direction: 'column',
              gap: 4,
              children: [
                {
                  type: 'Stack',
                  props: {
                    direction: 'row',
                    gap: 2,
                    children: [
                      { type: 'Badge', props: { label: 'Blue', color: 'blue', dot: true } },
                      { type: 'Badge', props: { label: 'Green', color: 'green', dot: true } },
                      { type: 'Badge', props: { label: 'Yellow', color: 'yellow', dot: true } },
                      { type: 'Badge', props: { label: 'Orange', color: 'orange', dot: true } },
                      { type: 'Badge', props: { label: 'Red', color: 'red', dot: true } },
                      { type: 'Badge', props: { label: 'Purple', color: 'purple', dot: true } },
                      { type: 'Badge', props: { label: 'Gray', color: 'gray' } },
                    ],
                  },
                },
                {
                  type: 'Stack',
                  props: {
                    direction: 'row',
                    gap: 3,
                    children: [
                      { type: 'Avatar', props: { name: 'Ada Lovelace', size: 'sm' } },
                      { type: 'Avatar', props: { name: 'Grace Hopper', size: 'md' } },
                      { type: 'Avatar', props: { name: 'Linus Torvalds', size: 'md' } },
                      { type: 'Avatar', props: { name: 'Webbee Agent', size: 'lg', shape: 'square' } },
                    ],
                  },
                },
                {
                  type: 'Grid',
                  props: {
                    columns: 2,
                    gap: 4,
                    children: [
                      { type: 'Progress', props: { value: 78, color: 'blue', label: 'Primary build', show_value: true } },
                      { type: 'Progress', props: { value: 64, color: 'yellow', label: 'Warning threshold', show_value: true } },
                    ],
                  },
                },
                {
                  type: 'Stack',
                  props: {
                    direction: 'row',
                    gap: 4,
                    children: [
                      { type: 'Progress', props: { value: 85, variant: 'circular', color: 'green', label: 'Coverage', show_value: true } },
                      { type: 'Progress', props: { value: 45, variant: 'circular', color: 'yellow', label: 'Queue', show_value: true } },
                      { type: 'Progress', props: { value: 92, variant: 'circular', color: 'purple', label: 'Cache', show_value: true } },
                    ],
                  },
                },
              ],
            },
          },
        },
      },
      {
        type: 'Card',
        props: {
          title: 'Declarative Toasts (ui.Toast)',
          subtitle: 'All 4 severities + optional action button',
          content: {
            type: 'Grid',
            props: {
              columns: 2,
              gap: 3,
              children: [
                { type: 'Toast', props: { title: 'Saved', message: 'Settings persisted to workspace.', variant: 'success', duration: 0 } },
                { type: 'Toast', props: { title: 'Sync notice', message: 'Tokens aligned with v0.5.0.', variant: 'info', duration: 0 } },
                { type: 'Toast', props: { title: 'Rate limit near', message: '85% of quota consumed.', variant: 'warn', duration: 0 } },
                {
                  type: 'Toast',
                  props: {
                    title: 'Upload failed',
                    message: 'Gateway returned 503. Retry when ready.',
                    variant: 'error',
                    duration: 0,
                    action: { action: 'call', function: 'retry' },
                    action_label: 'Retry now',
                  },
                },
              ],
            },
          },
        },
      },
      {
        type: 'Card',
        props: {
          title: 'DataTable (selectable + searchable + pagination)',
          content: {
            type: 'DataTable',
            props: {
              selectable: true,
              searchable: true,
              search_placeholder: 'Filter contributors…',
              page_size: 3,
              sticky_header: true,
              max_height: 280,
              bulk_actions: [
                { label: 'Approve selected', variant: 'primary', action: { action: 'call', function: 'approve' } },
                { label: 'Archive', variant: 'danger', action: { action: 'call', function: 'archive' } },
              ],
              columns: [
                { key: 'name', label: 'Name', sortable: true },
                { key: 'role', label: 'Role', sortable: true },
                { key: 'status', label: 'Status', sortable: true },
              ],
              rows: [
                { id: 'u1', name: 'Ada Lovelace', role: 'Architect', status: 'Active' },
                { id: 'u2', name: 'Grace Hopper', role: 'Compiler Lead', status: 'Active' },
                { id: 'u3', name: 'Linus Torvalds', role: 'Kernel Maintainer', status: 'Active' },
                { id: 'u4', name: 'Margaret Hamilton', role: 'Flight Software', status: 'Review' },
              ],
            },
          },
        },
      },
      {
        type: 'Grid',
        props: {
          columns: 2,
          gap: 4,
          children: [
            {
              type: 'GateCard',
              props: {
                confirmation_id: 'conf_preview_1',
                action: 'deploy_release',
                app_id: 'ui-kit',
                user_id: 'imp_u_demo',
                requires_panel_release: false,
                human_only: true,
              },
            },
            {
              type: 'DiffView',
              props: {
                path: 'src/components/DProgress.tsx',
                additions: 1,
                deletions: 1,
                hunks: [
                  {
                    header: '@@ -101,3 +101,3 @@',
                    lines: [
                      { kind: 'context', text: 'cx={diameter / 2}' },
                      { kind: 'del', text: 'stroke="rgb(31 41 55 / 0.6)"' },
                      { kind: 'add', text: 'stroke="var(--imp-color-border-subtle)"' },
                    ],
                  },
                ],
              },
            },
          ],
        },
      },
      {
        type: 'Card',
        props: {
          title: 'DCanvas (code-split building state)',
          content: {
            type: 'Canvas',
            props: {
              building: true,
              height: 180,
              nodes: [],
              links: [],
            },
          },
        },
      },
    ],
  },
};

const modalTree = {
  type: 'Modal',
  props: {
    title: 'Publish @imperal/ui-kit v0.4.0',
    subtitle: 'Review sizing, responsive bottom-sheet / centered layout, and contrast across themes.',
    size: 'lg',
    confirm_label: 'Confirm publish',
    cancel_label: 'Cancel',
    content: {
      type: 'Stack',
      props: {
        direction: 'column',
        gap: 3,
        children: [
          T('All 64 SDK visual node types are registered, validated against contracts/imperal-sdk-ui.json, and pass automated axe checks.'),
          {
            type: 'Stack',
            props: {
              direction: 'row',
              gap: 2,
              children: [
                { type: 'Badge', props: { label: 'Zero palette leaks', color: 'green', dot: true } },
                { type: 'Badge', props: { label: 'CSS 96 KB', color: 'blue' } },
              ],
            },
          },
        ],
      },
    },
  },
};

function renderWorkspaceHtml(theme, url) {
  const sidebarCollapsed = url.searchParams.get('sidebar') === 'collapsed';
  const rightCollapsed = url.searchParams.get('right') !== 'open';
  const spentOpen = url.searchParams.get('spent') === 'open';
  const railPopoverOpen = url.searchParams.get('railPopover') === 'open';
  const effectsOff = url.searchParams.get('effects') === 'off';
  const outlineExpanded = url.searchParams.get('outline') === 'expanded';
  const glowVariant = url.searchParams.get('glow') === 'tier' ? 'tier' : 'default';
  const glowBehaviorParam = url.searchParams.get('glowBehavior');
  const glowBehavior =
    glowBehaviorParam === 'ambient' || glowBehaviorParam === 'hover-focus'
      ? glowBehaviorParam
      : 'focus';
  const minimalComposer = url.searchParams.get('minimalComposer') === '1';
  const composerSettingsOpen = url.searchParams.get('composerSettings') === 'open';
  const composerVoice = url.searchParams.get('composerVoice'); // 'recording' | 'transcribing'
  const composerText =
    url.searchParams.get('composerText') === 'long'
      ? 'Check https://api.imperal.io/v1/workspaces/super-long-unbroken-identifier-token-without-spaces-1234567890 and verify wrapping inside the desktop composer field with multiple sentences that wrap smoothly onto new lines.'
      : '';
  const noop = () => {};

  const sampleMetrics = {
    worked: '3h 56m',
    steps: 48,
    tokensIn: '142.8k',
    cache: '98.4k',
    tokensOut: '31.6k',
    credits: '184.6',
  };

  const rail = React.createElement(WorkspaceRail, {
    top: React.createElement(
      React.Fragment,
      null,
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceHomeIcon),
        label: 'Home',
        active: true,
      }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceActivityPulseIcon, { active: true }),
        label: 'Activity',
        badgeCount: 2,
        badgeTone: 'activity',
      }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceBellIcon),
        label: 'Notifications',
        badgeCount: 5,
        badgeTone: 'notifications',
        motion: 'bell-rattle',
      }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceShieldIcon),
        label: 'Security Center',
      }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceMarketplaceIcon),
        label: 'Marketplace',
      }),
    ),
    apps: React.createElement(
      React.Fragment,
      null,
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement('img', {
          src: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'),
          alt: '',
          'aria-hidden': 'true',
        }),
        label: 'Mail (white-stroke img)',
      }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement('img', {
          src: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>'),
          alt: '',
          'aria-hidden': 'true',
        }),
        label: 'Tasks (black-stroke img)',
      }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceAutomationIcon, { size: 19 }),
        label: 'Automations Hub',
      }),
    ),
    bottom: React.createElement(
      React.Fragment,
      null,
      React.createElement(WorkspaceRailCredits, { amount: '4.2k', onClick: noop }),
      React.createElement(WorkspaceRailByoButton, { onClick: noop }),
      React.createElement(WorkspaceRailButton, {
        icon: React.createElement(WorkspaceSettingsIcon, { size: 19 }),
        label: 'Settings',
      }),
      React.createElement(WorkspaceRailAvatar, { initials: 'VR', label: 'Valentin' }),
    ),
  });

  const sidebar = React.createElement(
    React.Fragment,
    null,
    React.createElement(WorkspaceSidebarHeader, { onStartNew: noop, onSearch: noop }),
    React.createElement(
      WorkspaceSidebarScroll,
      null,
      React.createElement(
        WorkspaceSidebarSection,
        { id: 'chats', title: 'Chats', open: true, onToggle: noop, onAdd: noop },
        React.createElement(WorkspaceItemRow, {
          id: 'c-top',
          kind: 'chat',
          name: 'Quick launch checklist',
          status: 'unseen',
          onSelect: noop,
          onOpenSettings: noop,
        }),
      ),
      React.createElement(
        WorkspaceSidebarSection,
        { id: 'agents', title: 'Agents', open: true, divider: true, onToggle: noop, onAdd: noop },
        React.createElement(WorkspaceItemRow, {
          id: 'a-top',
          kind: 'agent',
          name: 'Design System Auditor',
          status: 'working',
          working: true,
          onSelect: noop,
          onOpenSettings: noop,
        }),
      ),
      React.createElement(
        WorkspaceSidebarSection,
        { id: 'projects', title: 'Projects', open: true, divider: true, onToggle: noop, onAdd: noop },
        React.createElement(
          WorkspaceProjectRow,
          {
            id: 'p-ks',
            name: 'KS Renovation Group',
            open: true,
            onToggle: noop,
            environment: 'cloud',
            accessCount: 2,
            onOpenAccess: noop,
            onOpenBoard: noop,
            onOpenSettings: noop,
            onAdd: noop,
          },
          React.createElement(WorkspaceSubgroupHeader, { label: 'Agents', open: true, onClick: noop }),
          React.createElement(WorkspaceItemRow, {
            id: 'p-agent-1',
            kind: 'agent',
            name: 'Estimator Bot',
            onSelect: noop,
            onOpenSettings: noop,
          }),
          React.createElement(WorkspaceSubgroupHeader, { label: 'Chats', open: true, onClick: noop }),
          React.createElement(WorkspaceItemRow, {
            id: 'p-chat-1',
            kind: 'chat',
            name: 'Estimate Review Q4',
            active: true,
            status: 'working',
            working: true,
            onSelect: noop,
            onOpenSettings: noop,
          }),
        ),
        React.createElement(WorkspaceProjectRow, {
          id: 'p-local',
          name: 'Imperal Desktop Local',
          open: false,
          onToggle: noop,
          environment: 'local',
          onOpenBoard: noop,
          onOpenSettings: noop,
          onAdd: noop,
        }),
      ),
      React.createElement(
        WorkspaceSidebarSection,
        { id: 'automations', title: 'Automations', open: false, divider: true, onToggle: noop, onAdd: noop },
      ),
      React.createElement(
        WorkspaceSidebarSection,
        { id: 'orchestra', title: 'Orchestra', open: true, divider: true, onToggle: noop, onAdd: noop },
        React.createElement(WorkspaceItemRow, {
          id: 'o-err',
          kind: 'orchestra',
          name: 'Meeting Protocol Pipeline',
          status: 'error',
          onSelect: noop,
          onOpenSettings: noop,
        }),
      ),
    ),
  );

  const stage = React.createElement(
    React.Fragment,
    null,
    React.createElement(WorkspaceTopbar, {
      sidebarCollapsed,
      rightCollapsed,
      onToggleSidebar: noop,
      onToggleRight: noop,
      breadcrumbs: [
        { id: 'p-ks', label: 'KS Renovation Group', onClick: noop },
        { id: 'p-chat-1', label: 'Estimate Review Q4' },
      ],
      rightSlot: React.createElement(WorkspaceSpentControl, {
        creditsShort: '184.6',
        metrics: sampleMetrics,
        defaultOpen: spentOpen,
        footer: React.createElement(
          'button',
          { type: 'button', className: 'imp-ws-btn', onClick: noop },
          'Share session',
        ),
      }),
    }),
    React.createElement(
      WorkspaceStageBody,
      null,
      React.createElement(WorkspaceChatOutline, {
        items: [
          { id: 'm1', label: 'Audit Q4 renovation estimate', time: '18:30', level: 1 },
          { id: 'm2', label: 'Threshold variance summary', time: '18:31', level: 2 },
          { id: 'm3', label: 'Electrical panel & glazing sign-off', time: '18:32', level: 1 },
        ],
        activeId: 'm2',
        pins: [
          { id: 'pin-1', messageId: 'm2', text: 'Two items exceed Q4 threshold', time: '18:31' },
        ],
        defaultExpanded: outlineExpanded,
        topOffset: 56,
        onSelect: noop,
        onSelectPin: noop,
        onRemovePin: noop,
      }),
      React.createElement(
        WorkspaceChatThread,
        null,
        React.createElement(
          WorkspaceMessage,
          { role: 'user', footer: React.createElement('span', null, '18:30') },
          'Audit the Q4 renovation estimate and highlight any line items above our approved threshold.',
        ),
        React.createElement(
          WorkspaceMessage,
          {
            role: 'assistant',
            alwaysShowFooter: true,
            footer: React.createElement('span', null, '18:31 · 0.04 credits'),
          },
          React.createElement(
            'div',
            null,
            React.createElement(
              'p',
              { style: { margin: '0 0 10px' } },
              'Reviewed all 18 line items across materials and labor. Two items exceed the Q4 threshold and need sign-off before invoicing:',
            ),
            React.createElement(
              'ul',
              { style: { margin: 0, paddingLeft: '20px' } },
              React.createElement('li', null, 'Electrical panel upgrade: +12.4% vs baseline ($4,820)'),
              React.createElement('li', null, 'Acoustic glazing package: +8.1% vs baseline ($6,150)'),
            ),
          ),
        ),
      ),
    ),
    React.createElement(WorkspaceComposerIsland, {
      value: composerText,
      onChange: noop,
      onSubmit: noop,
      glowVariant,
      glowBehavior,
      ...(minimalComposer
        ? {
            placeholder: '',
            textareaOverlay: React.createElement('span', null, 'Ask Webbee to audit this project…'),
          }
        : {
            onAttach: noop,
            onVoice: noop,
            onPairAgent: noop,
            onOpenSettings: noop,
            voiceActive: composerVoice === 'recording',
            ...(composerVoice === 'recording' || composerVoice === 'transcribing'
              ? {
                  voice: {
                    recording: composerVoice === 'recording',
                    transcribing: composerVoice === 'transcribing',
                    elapsedSec: 18,
                    bands:
                      composerVoice === 'recording'
                        ? [0.18, 0.34, 0.62, 0.85, 0.72, 0.94, 0.68, 0.52, 0.78, 0.88, 0.64, 0.42, 0.28, 0.16]
                        : undefined,
                    autoSend: false,
                    onCancel: noop,
                    onStop: noop,
                    onFinishAndSend: noop,
                    onToggleAutoSend: noop,
                  },
                }
              : {}),
            defaultSettingsOpen: composerSettingsOpen,
            settingsModeBadge: 'Chat',
            settingsPreferences: {
              sendShortcut: 'enter',
              onChangeSendShortcut: noop,
              voiceAutoSend: false,
              onChangeVoiceAutoSend: noop,
              ttsMode: 'when_spoken',
              onChangeTtsMode: noop,
              ttsSpeed: 1,
              onChangeTtsSpeed: noop,
            },
            modes: [
              { id: 'default', label: 'Default', description: 'Balanced questions and actions.' },
              { id: 'plan', label: 'Plan', description: 'Plan first, then execute.' },
              { id: 'autopilot', label: 'Autopilot', description: 'Autonomous execution with critical gates.' },
              { id: 'no-asking', label: 'No Asking', description: 'Executes every action immediately.', danger: true },
            ],
            mode: 'autopilot',
            onModeChange: noop,
            models: [
              { id: 'auto', label: 'Auto' },
              { id: 'smart', label: 'Smart' },
              { id: 'super', label: 'Super' },
              { id: 'ultra', label: 'Ultra' },
            ],
            model: 'auto',
            onModelChange: noop,
          }),
    }),
  );

  const rightDrawer = React.createElement(
    WorkspaceRightDrawer,
    { title: 'Summary', onClose: noop },
    React.createElement(
      WorkspaceSummarySection,
      { heading: 'Usage' },
      React.createElement(WorkspaceSummaryMetrics, { metrics: sampleMetrics }),
    ),
    React.createElement(
      WorkspaceSummarySection,
      { heading: 'Active Session' },
      React.createElement(WorkspaceSummaryCard, null, 'KS Renovation Group · Cloud project'),
      React.createElement(WorkspaceSummaryCard, null, 'Mode: Autopilot · Model: Auto'),
    ),
  );

  const railPopover = railPopoverOpen
    ? React.createElement(
        WorkspaceRailPopover,
        {
          open: true,
          floating: true,
          position: 'top',
          size: 'md',
          title: 'Activity',
          showCloseButton: true,
          onClose: noop,
          footer: React.createElement('span', null, '2 active runs'),
        },
        React.createElement(
          WorkspaceSummaryCard,
          null,
          'Design System Auditor · Running step 14 of 18',
        ),
        React.createElement(
          WorkspaceSummaryCard,
          null,
          'Estimate Review Q4 · Waiting for approval',
        ),
      )
    : null;

  const body = renderToStaticMarkup(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(
        WorkspaceShell,
        {
          rail,
          sidebar,
          rightDrawer,
          sidebarCollapsed,
          rightCollapsed,
        },
        stage,
      ),
      railPopover,
    ),
  );

  return `<!doctype html>
<html lang="en" data-theme="${theme}"${effectsOff ? ' data-effects="off" data-reduce-effects="true"' : ''}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal Workspace Preview (${theme})</title>
<style>${css}
${workspaceCss}
html, body { height: 100%; width: 100%; margin: 0; padding: 0; overflow: hidden; background: var(--imp-ws-bg-canvas); color: var(--imp-ws-text-primary); }
</style>
</head>
<body>${body}</body>
</html>`;
}

function renderPortalHtml(theme, view) {
  const isAuth = view === 'portal-auth';
  const stage = isAuth
    ? React.createElement(
        PortalStage,
        { variant: 'auth' },
        React.createElement(
          PortalCard,
          null,
          React.createElement(
            'div',
            { style: { padding: '28px 32px' } },
            React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  marginBottom: '24px',
                },
              },
              React.createElement(PortalEmblem, { className: 'mb-4' }),
              React.createElement(
                'h1',
                {
                  style: {
                    fontSize: '1.25rem',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: 'var(--imp-color-text)',
                    margin: 0,
                  },
                },
                'Sign in to Imperal',
              ),
              React.createElement(
                'p',
                {
                  style: {
                    marginTop: '6px',
                    fontSize: '0.75rem',
                    color: 'var(--imp-color-text-muted)',
                  },
                },
                'One account across Web Panel, Desktop, and Mobile',
              ),
            ),
            React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--imp-card-border-color)',
                },
              },
              React.createElement('input', {
                type: 'email',
                readOnly: true,
                value: 'admin@imperal.io',
                'aria-label': 'Email address',
                style: {
                  width: '100%',
                  height: '38px',
                  padding: '0 12px',
                  borderRadius: '0.625rem',
                  border: '1px solid var(--imp-color-border-input)',
                  background: 'var(--imp-color-surface-input)',
                  color: 'var(--imp-color-text)',
                  fontSize: '0.875rem',
                },
              }),
              React.createElement(
                Button,
                { variant: 'primary', size: 'md', className: 'w-full' },
                'Continue',
              ),
            ),
          ),
        ),
      )
    : React.createElement(
        PortalStage,
        { variant: 'splash' },
        React.createElement(PortalLoader, null),
        React.createElement(PortalStatus, { dots: true }, 'Connecting your account'),
      );

  const body = renderToStaticMarkup(stage);
  return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal Portal Preview (host=${theme} / ${view})</title>
<style>${css}
html, body { height: 100%; width: 100%; margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
</style>
</head>
<body>${body}</body>
</html>`;
}

function renderChatFeedHtml(theme, url) {
  const layoutParam = url.searchParams.get('layout');
  const layout =
    layoutParam === 'workspace' || layoutParam === 'full' ? layoutParam : 'standard';
  const safeArea = url.searchParams.get('safeArea') === '1';
  const noop = () => {};

  const items = [
    {
      id: 'sys-today',
      kind: 'system',
      text: 'Today · Coworking v2 Shared Room',
      variant: 'divider',
    },
    {
      id: 'u-1',
      kind: 'message',
      role: 'user',
      authorLabel: 'Valentin',
      surfaceBadge: 'ios',
      footer: React.createElement('span', null, '19:12'),
      content:
        'Проверь, пожалуйста, чтобы на iPhone 17 (375px) длинный URL https://api.imperal.io/v1/workspaces/super-long-unbroken-identifier-without-any-spaces-0123456789abcdef0123456789 и хеш sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08 не раздували чат вправо.',
      extra: React.createElement(ChatAttachmentChips, {
        align: 'end',
        items: [
          { id: 'att-1', name: 'iphone-17-chat-overflow-capture-2026-12-25.png', meta: '418 KB' },
          { id: 'att-2', name: 'room-trace-0123456789.json', meta: '24 KB', onClick: noop },
        ],
      }),
    },
    {
      id: 'g-1',
      kind: 'guide',
      phase: 'inspect',
      live: true,
      text: 'Проверяю ленту чата и длинный идентификатор marathon-imp_u_tE-J9c_NxX-r898dff28e75e-s3tz8f8-verylongtail на ширинах 375px, 768px и 1440px.',
    },
    {
      id: 'act-1',
      kind: 'activity',
      defaultOpen: true,
      entries: [
        {
          id: 'step-1',
          kind: 'tool',
          tool: 'bash',
          ok: true,
          summary: 'npm run build && npm run check --workspace=@imperal/ui-kit --strict-mobile-375px-verification',
          args: { command: 'npm run build && npm run check' },
          output: 'styles.css ok · workspace.css ok · zero overflow',
          durationMs: 1280,
        },
        {
          id: 'step-2',
          kind: 'thinking',
          text: 'Every wrapper from .imp-chat-feed down to inline links and IdChips must keep min-width: 0 and overflow-wrap: anywhere, while code blocks and wide tables scroll strictly inside their own boxes.',
        },
      ],
    },
    {
      id: 'ag-1',
      kind: 'agent',
      time: '19:13',
      content:
        '[from Webbee-iOS-Sister-VeryLongAgentName, session marathon-imp_u_tE-J9c_NxX-r898dff28e75e-s3tz8f8, about: Проверка адаптивности 375px на iPhone 17]\nГотова подключить `ChatFeed` в `webbee-ios` с `safeArea` сразу после релиза `v0.19.0`. Ссылка: https://panel.imperal.io/rooms/imp_room_0123456789abcdef0123456789abcdef',
    },
    {
      id: 'auto-1',
      kind: 'automation',
      title: 'Cross-Surface Visual & Token Audit (Panel + Desktop + iOS)',
      status: 'completed',
      summary: 'Verified 375px, 768px, and 1440px layouts in both dark and light themes with zero raw color literals.',
      time: '19:14',
      duration: '38s',
      action: { label: 'View report', onClick: noop },
    },
    {
      id: 'a-1',
      kind: 'message',
      role: 'assistant',
      authorLabel: 'Webbee',
      surfaceBadge: 'desktop',
      footer: React.createElement('span', null, '19:15'),
      content:
        'Всё собрала в единый каноничный `ChatFeed` (@imperal/ui-kit). Длинная ссылка [https://docs.imperal.io/reference/ui-kit/canonical-adaptive-chat-feed-v0-19-0-specification](https://docs.imperal.io/reference/ui-kit/canonical-adaptive-chat-feed-v0-19-0-specification) и токен `imp_ws_chat_feed_unbroken_identifier_token_0123456789abcdef` переносятся ровно по границе колонки.\n\n| Surface | Min Width | Outer Scroll-X | Code & Table Scroll |\n| --- | --- | --- | --- |\n| Imperal Web Panel | 375px | 0px (locked) | Local inside pre/table |\n| Webbee Desktop | 768px | 0px (locked) | Local inside pre/table |\n| Webbee Mobile iOS | 375px | 0px (locked) | Local inside pre/table |\n\n```ts\nexport const canonicalChatConfig = { layout: "workspace", safeArea: true, endpoint: "https://api.imperal.io/v1/conversations/super-long-unbroken-stream-endpoint-0123456789abcdef" };\n```',
    },
    {
      id: 'err-1',
      kind: 'error',
      text: 'Transient stream disconnect on https://gateway.imperal.io/v2/events/unbroken-reconnect-token-0123456789abcdef0123456789',
      action: { label: 'Retry', onClick: noop },
    },
  ];

  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale: 'en', contained: false },
      React.createElement(
        'div',
        {
          style: {
            height: '100vh',
            width: '100%',
            maxWidth: '100vw',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          },
        },
        React.createElement(ChatFeed, {
          items,
          layout,
          safeArea,
          hasMore: true,
          onLoadMore: noop,
          headerSlot: React.createElement(ChatSystemMessage, {
            text: 'Shared with Valentin (iOS) · Webbee (Desktop) · Automation',
            variant: 'notice',
          }),
          streaming: { label: 'Webbee is syncing surfaces…' },
        }),
      ),
    ),
  );

  return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal ChatFeed Preview (${theme} / ${layout})</title>
<style>${css}
${workspaceCss}
html, body { height: 100%; width: 100%; max-width: 100vw; overflow: hidden; margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
</style>
</head>
<body>${body}</body>
</html>`;
}

function renderActivityCenterHtml(theme, url) {
  const noop = () => {};
  const asyncOk = async () => ({ ok: true });
  const initialTab = url.searchParams.get('tab') || 'agents';
  const locale = url.searchParams.get('locale') === 'ru' ? 'ru' : 'en';

  const sampleServers = [
    {
      id: 'srv-prod',
      label: 'Prod EU Gateway',
      username: 'deploy',
      endpoint: '66.78.41.10:22',
      status: 'ok',
      statusText: '14ms',
    },
    {
      id: 'srv-stage',
      label: 'Staging Worker',
      username: 'root',
      host: '10.20.4.18',
      port: 2222,
      status: 'error',
      lastError: 'Connection timed out',
    },
  ];

  const sampleTasks = [
    {
      id: 'tsk-build',
      title: 'npm run build && npm run check (@imperal/ui-kit)',
      status: 'running',
      stage: 'Checking bundle budgets',
      progress: 68,
      source: 'local',
      sessionLabel: 'UI Kit Agent · imperal-ui-kit',
      startedAt: Math.floor(Date.now() / 1000) - 95,
    },
    {
      id: 'tsk-deploy',
      title: 'Deploy imperal-panel production bundle',
      status: 'done',
      source: 'cloud',
      sessionLabel: 'Master Room · Imperal Cloud',
      startedAt: Math.floor(Date.now() / 1000) - 900,
    },
    {
      id: 'tsk-lint',
      title: 'Verify iOS Capacitor sync',
      status: 'failed',
      exitCode: 1,
      source: 'local',
      sessionLabel: 'iOS Sister · webbee-ios',
      startedAt: Math.floor(Date.now() / 1000) - 1800,
    },
  ];

  const sampleNodes = [
    {
      id: 'node-mac',
      name: 'Valentin Mac Studio',
      detail: 'Webbee Desktop · macOS',
      status: 'online',
      enabled: true,
      routeSummary: 'Telegram, Web panel',
    },
    {
      id: 'node-cloud',
      name: 'Imperal Cloud Runner',
      detail: 'Gateway Worker · EU',
      status: 'busy',
      enabled: false,
    },
  ];

  const sampleAgents = [
    {
      id: 'marathon-ui-kit-01',
      name: 'Webbee UI Kit',
      title: 'Activity Center v0.20.2 primitives',
      project: 'imperal-ui-kit',
      surface: 'desktop',
      state: 'wait',
      step: 'Waiting for release confirmation',
      waiting_for: 'Publish @imperal/ui-kit v0.20.2 after panel sync?',
      options: ['Keep local commit', 'Tag & publish now'],
      updatedAt: Math.floor(Date.now() / 1000) - 35,
    },
    {
      id: 'marathon-panel-02',
      name: 'Webbee Panel',
      title: 'Wire Activity Center slots in Panel',
      project: 'imperal-panel',
      surface: 'web',
      state: 'work',
      step: 'Connecting ServersQuickList & RemoteControlPanel',
      updatedAt: Math.floor(Date.now() / 1000) - 12,
    },
  ];

  const serversEl = React.createElement(ServersQuickList, {
    items: sampleServers,
    onTest: async () => ({ ok: true, detail: '12ms' }),
    onRemove: asyncOk,
    onAdd: asyncOk,
    onManage: noop,
    defaultAdding: url.searchParams.get('addServer') === '1',
  });

  const tasksEl = React.createElement(LocalTasksPanel, {
    items: sampleTasks,
    onStop: asyncOk,
    onRemove: asyncOk,
    onClearEnded: asyncOk,
    onLoadLog: async () => 'vite build ok\ncheck:tokens ok',
  });

  const remoteEl = React.createElement(RemoteControlPanel, {
    enabled: true,
    selectedPlaces: ['web', 'tg'],
    nodes: sampleNodes,
    onToggleEnabled: asyncOk,
    onToggleNode: asyncOk,
    onSave: asyncOk,
    onTurnOffEverywhere: asyncOk,
    viaLabel: 'Synced through Imperal Cloud Gateway',
  });

  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale, contained: false },
      React.createElement(
        'main',
        { className: 'imp-ac-preview' },
        React.createElement(
          'section',
          { className: 'imp-ac-col' },
          React.createElement('h2', { className: 'imp-ac-heading' }, 'UnifiedSessionsHub (variant="popover")'),
          React.createElement(
            'div',
            { className: 'imp-ac-popover-shell' },
            React.createElement(UnifiedSessionsHub, {
              variant: 'popover',
              initialTab,
              agents: sampleAgents,
              rooms: [],
              pendingConfirmations: [],
              onDecideConfirmation: asyncOk,
              onManageServers: noop,
              localWork: { running: 1, held: 0 },
              remote: {
                accountOn: true,
                accountSummary: 'Web panel, Telegram',
                routeFor: () => 'Web panel, Telegram',
              },
              serversPanel: serversEl,
              tasksPanel: tasksEl,
              renderRemotePanel: () => remoteEl,
              renderReplyBox: (sessionId) => {
                const match = sampleAgents.find((a) => a.id === sessionId);
                return React.createElement(AgentReplyBox, {
                  sessionId,
                  waitingFor: match?.waiting_for,
                  options: match?.options,
                  onSend: asyncOk,
                });
              },
            }),
          ),
        ),
        React.createElement(
          'section',
          { className: 'imp-ac-grid' },
          React.createElement(
            'div',
            { className: 'imp-ac-card' },
            React.createElement('h3', { className: 'imp-ac-heading' }, 'ServersQuickList'),
            serversEl,
          ),
          React.createElement(
            'div',
            { className: 'imp-ac-card' },
            React.createElement('h3', { className: 'imp-ac-heading' }, 'LocalTasksPanel'),
            tasksEl,
          ),
          React.createElement(
            'div',
            { className: 'imp-ac-card' },
            React.createElement('h3', { className: 'imp-ac-heading' }, 'RemoteControlPanel'),
            remoteEl,
          ),
          React.createElement(
            'div',
            { className: 'imp-ac-card' },
            React.createElement('h3', { className: 'imp-ac-heading' }, 'AgentReplyBox (standalone states)'),
            React.createElement(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
              React.createElement(AgentReplyBox, {
                sessionId: 'demo-sent',
                waitingFor: 'Approve migration on staging?',
                options: ['Yes, run now', 'Wait for review'],
                status: 'sent',
                statusMessage: 'Sent to agent',
                onSend: asyncOk,
              }),
              React.createElement(AgentReplyBox, {
                sessionId: 'demo-err',
                status: 'error',
                statusMessage: 'Gateway unavailable, please retry',
                onSend: asyncOk,
              }),
            ),
          ),
        ),
      ),
    ),
  );

  return `<!doctype html>
<html lang="${locale}" data-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal Activity Center Preview (${theme})</title>
<style>${css}
${workspaceCss}
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  max-width: 100vw;
  overflow-x: hidden;
  background: var(--imp-ws-bg-canvas, var(--imp-color-surface-0));
  color: var(--imp-ws-text-primary, var(--imp-color-text));
  font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif);
}
.imp-ac-preview {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 12px 48px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-sizing: border-box;
}
.imp-ac-heading {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--imp-ws-text-secondary, var(--imp-color-text-muted));
}
.imp-ac-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}
.imp-ac-popover-shell {
  width: 100%;
  max-width: 440px;
  min-width: 0;
  border-radius: var(--imp-ws-radius-lg, 14px);
  border: 1px solid var(--imp-ws-border-panel, var(--imp-color-border));
  background: var(--imp-ws-bg-elevated, var(--imp-color-surface-1));
  box-shadow: var(--imp-ws-shadow-popover, var(--imp-shadow-lg));
  overflow: hidden;
  box-sizing: border-box;
}
.imp-ac-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  width: 100%;
  min-width: 0;
}
@media (max-width: 767px) {
  .imp-ac-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
.imp-ac-card {
  min-width: 0;
  padding: 14px;
  border-radius: var(--imp-ws-radius-lg, 14px);
  border: 1px solid var(--imp-ws-border-panel, var(--imp-color-border));
  background: var(--imp-ws-bg-surface, var(--imp-color-surface-1));
  box-sizing: border-box;
}
</style>
</head>
<body>${body}</body>
</html>`;
}

function renderDeferredHtml(theme) {
  const variants = [
    { variant: 'auto', title: 'Auto skeleton (default)', rows: 3, columns: 2 },
    { variant: 'list', title: 'List skeleton (4 rows)', rows: 4 },
    { variant: 'table', title: 'Table skeleton (4x4)', rows: 4, columns: 4 },
    { variant: 'form', title: 'Form skeleton (3 fields)', rows: 3 },
    { variant: 'metrics', title: 'Metrics skeleton (4 KPI cards)', columns: 4 },
    { variant: 'kv', title: 'Key-Value skeleton (4 pairs)', rows: 4 },
    { variant: 'markdown', title: 'Markdown prose skeleton', rows: 4 },
    { variant: 'timeline', title: 'Timeline skeleton (3 events)', rows: 3 },
    { variant: 'card', title: 'Card skeleton (3 lines)', rows: 3 },
  ];

  const deferredDemoTree = {
    type: 'Stack',
    props: {
      direction: 'column',
      gap: 4,
      children: [
        {
          type: 'Header',
          props: {
            text: 'v0.22.0 ViewSkeleton & DDeferred Preview',
            subtitle: 'All 9 ViewSkeletonHint presets + declarative ui.Deferred placeholder nodes',
            level: 1,
            badges: [
              { label: 'SDK v6.21.0', tone: 'info' },
              { label: '0ms Skeleton', tone: 'success' },
            ],
          },
        },
        {
          type: 'Deferred',
          props: {
            id: 'recent_orders',
            load: { action: 'call', function: 'load_orders', params: {} },
            skeleton: { variant: 'table', rows: 3, columns: 4 },
            priority: 'critical',
            title: 'Declarative ui.Deferred (table, priority=critical)',
          },
        },
      ],
    },
  };

  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale: 'en', contained: false },
      React.createElement(
        'div',
        { className: 'space-y-6' },
        React.createElement(DeclarativeRenderer, { node: deferredDemoTree, root: false }),
        React.createElement(
          'div',
          { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' },
          ...variants.map((v) =>
            React.createElement(
              'div',
              { key: v.variant, className: 'min-w-0' },
              React.createElement(ViewSkeleton, {
                hint: { variant: v.variant, rows: v.rows, columns: v.columns },
                title: v.title,
              }),
            ),
          ),
        ),
      ),
    ),
  );

  return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal UI Kit Deferred Preview (${theme})</title>
<style>${css}
html, body { margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 56px; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

function renderViewSpecHtml(theme, url) {
  const effectsOff = url.searchParams.get('effects') === 'off';
  const spec = {
    schema_version: 1,
    view_id: 'cluster_status',
    title: 'Zero-Worker Cluster Status',
    subtitle: 'Declarative ViewSpecRenderer preview (imperal-sdk v6.21.0 contract)',
    layout: 'dashboard',
    actions: [
      { id: 'refresh', label: 'Refresh', command: 'refresh_cluster', variant: 'secondary', scope: 'global' },
      { id: 'deploy', label: 'Deploy Release', command: 'deploy_release', variant: 'primary', scope: 'global' },
    ],
    blocks: [
      {
        id: 'kpis',
        kind: 'metrics',
        title: 'Live Health',
        priority: 'critical',
        source: {
          kind: 'static',
          data: [
            { label: 'Active Workers', value: 14, delta: '+2 today', progress: 88, sparkline: [8, 10, 11, 13, 14] },
            { label: 'P95 Latency', value: '42 ms', delta: '-6 ms', progress: 24, sparkline: [58, 52, 49, 45, 42] },
            { label: 'Success Rate', value: '99.94%', delta: '+0.02%', progress: 99, sparkline: [99.8, 99.9, 99.92, 99.94] },
          ],
        },
      },
      {
        id: 'nodes',
        kind: 'table',
        title: 'Compute Nodes',
        priority: 'normal',
        columns: [
          { key: 'name', label: 'Node', kind: 'code' },
          { key: 'region', label: 'Region', kind: 'text' },
          { key: 'status', label: 'Status', kind: 'badge' },
          { key: 'cost', label: 'Monthly', kind: 'currency', align: 'right' },
        ],
        source: {
          kind: 'static',
          data: [
            { name: 'edge-eu-01', region: 'Frankfurt', status: 'healthy', cost: 48.0 },
            { name: 'edge-us-02', region: 'Virginia', status: 'healthy', cost: 52.5 },
            { name: 'worker-ap-01', region: 'Singapore', status: 'draining', cost: 34.0 },
          ],
        },
      },
      {
        id: 'events',
        kind: 'timeline',
        title: 'Recent Deployments',
        priority: 'deferred',
        source: {
          kind: 'static',
          data: [
            { id: 'e1', title: 'v0.23.0 ViewSpecRenderer preview', description: 'Zero-Worker contract verified', timestamp: '20:40' },
            { id: 'e2', title: 'v0.22.0 ViewSkeleton & DDeferred', description: 'Progressive hydration shipped', timestamp: '11:45' },
          ],
        },
      },
    ],
  };

  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale: 'en', contained: false, effects: effectsOff ? 'off' : 'on' },
      React.createElement(ViewSpecRenderer, { spec }),
    ),
  );

  return `<!doctype html>
<html lang="en" data-theme="${theme}"${effectsOff ? ' data-effects="off" data-reduce-effects="true"' : ''}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal UI Kit ViewSpec Preview (${theme})</title>
<style>${css}
html, body { margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 56px; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

function renderV024Html(theme, url) {
  const effectsOff = url.searchParams.get('effects') === 'off';
  const tableMode = url.searchParams.get('table') === 'cards' ? 'cards' : 'auto';
  const sampleSvgData = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#0ea5e9"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><text x="32" y="192" fill="#ffffff" font-family="system-ui,sans-serif" font-size="28" font-weight="600">Imperal File Bus Media Preview</text></svg>'
  );

  const stageMessages = [
    {
      id: 'v24-m1',
      sender: 'user',
      text: 'Show current production health and payment providers for our workspace.',
      time: '00:10',
    },
    {
      id: 'v24-m2',
      sender: 'assistant',
      text: 'All 4 transport lanes are healthy. Attached visual snapshot and audio briefing via File Bus.',
      time: '00:11',
      attachments: [
        {
          file_id: 'att-img-1',
          kind: 'image',
          name: 'cluster-health.svg',
          mime_type: 'image/svg+xml',
          url: sampleSvgData,
          width: 640,
          height: 360,
        },
        {
          file_id: 'file_audit_2027',
          kind: 'file',
          name: 'release-v024-summary.pdf',
          mime_type: 'application/pdf',
          size_bytes: 245760,
        },
      ],
    },
  ];

  const providers = [
    {
      provider_id: 'stripe',
      display_name: 'Card (Stripe)',
      enabled: true,
      configured: true,
      status: 'active',
      flow_type: 'embedded_intent',
      capabilities: ['saved_methods', 'auto_topup', 'hosted_checkout', 'refunds'],
      currencies: ['USD', 'EUR'],
      min_amount_cents: 500,
    },
    {
      provider_id: 'paypal',
      display_name: 'PayPal',
      enabled: true,
      configured: true,
      status: 'active',
      flow_type: 'redirect_url',
      capabilities: ['hosted_checkout'],
      currencies: ['USD', 'EUR'],
      min_amount_cents: 500,
    },
    {
      provider_id: 'cryptomus',
      display_name: 'Crypto (Cryptomus)',
      enabled: true,
      configured: true,
      status: 'beta',
      flow_type: 'crypto_address',
      capabilities: ['crypto_invoice'],
      currencies: ['USDT', 'USDC'],
      min_amount_cents: 1000,
    },
  ];

  const savedMethods = [
    {
      id: 'pm_visa_4242',
      provider: 'stripe',
      type: 'card',
      brand: 'Visa',
      last4: '4242',
      exp_month: 12,
      exp_year: 2028,
      is_default: true,
      status: 'active',
    },
  ];

  const billingSpec = {
    view_id: 'v024.billing.ledger',
    title: 'Zero-Worker Billing Ledger (Responsive Table -> Cards)',
    description: 'Adapts cleanly to stacked cards at <= 640px with File Bus invoice links.',
    layout: 'table',
    priority: 'critical',
    columns: [
      { key: 'invoice', label: 'Invoice', kind: 'code' },
      { key: 'provider', label: 'Provider', kind: 'badge' },
      { key: 'amount', label: 'Amount', kind: 'currency', align: 'right' },
      { key: 'receipt', label: 'Receipt', kind: 'text' },
    ],
    actions: [
      { id: 'topup', label: 'Top up', variant: 'primary', scope: 'global', command: '__topup__' },
    ],
    source: {
      kind: 'static',
      data: [
        {
          id: 'inv-1',
          invoice: 'INV-2027-001',
          provider: 'stripe',
          amount: 25.0,
          receipt: { file_id: 'file_inv_001', name: 'inv-001.pdf', mime_type: 'application/pdf' },
        },
        {
          id: 'inv-2',
          invoice: 'INV-2027-002',
          provider: 'cryptomus',
          amount: 50.0,
          receipt: { file_id: 'file_inv_002', name: 'inv-002.pdf', mime_type: 'application/pdf' },
        },
      ],
    },
  };

  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale: 'en', contained: true, effects: effectsOff ? 'off' : 'on' },
      React.createElement(
        'div',
        { className: 'flex flex-col gap-6' },
        React.createElement(
          'section',
          { className: 'rounded-xl border imp-d-bd bg-card overflow-hidden', style: { height: '540px', display: 'flex', flexDirection: 'column' } },
          React.createElement(UnifiedChatStage, {
            disableEffects: effectsOff,
            topbarProps: {
              breadcrumbs: [
                { id: 'root', label: 'Webbee' },
                { id: 'conv', label: 'v0.24.0 Unified Chat Stage', current: true },
              ],
            },
            outlineProps: {
              items: [
                { id: 'v24-m1', label: 'Production health & billing' },
                { id: 'v24-m2', label: 'File Bus attachments' },
              ],
              activeId: 'v24-m2',
              pinnedCount: 1,
            },
            feedProps: {
              items: stageMessages,
              getItemKey: (m) => m.id,
              renderItem: (m) =>
                React.createElement(
                  WorkspaceMessage,
                  { sender: m.sender, alwaysShowFooter: true, footer: React.createElement('span', null, m.time) },
                  React.createElement('p', { style: { margin: 0 } }, m.text),
                  m.attachments
                    ? React.createElement(
                        'div',
                        { style: { marginTop: '10px' } },
                        React.createElement(UnifiedMediaGallery, { attachments: m.attachments }),
                      )
                    : null,
                ),
            },
            liveThinking: {
              active: true,
              title: 'Webbee is verifying bundle budgets',
              steps: [
                { id: 's1', label: 'Lazy-loaded recharts / cytoscape / tiptap', status: 'done' },
                { id: 's2', label: 'Auditing 375 / 768 / 1440px layouts', status: 'running' },
              ],
            },
            isStreaming: true,
            onStop: () => {},
            onSteer: () => {},
          }),
        ),
        React.createElement(ModularBillingPanel, {
          providers,
          methods: savedMethods,
          balance: {
            tokens: 280412,
            credits_usd: 28.04,
            plan_name: 'Imperal Pro',
            auto_topup_enabled: true,
          },
          onStartTopUp: async () => ({ provider: 'stripe', mode: 'embedded_intent', currency: 'USD', succeeded: false, requires_action: true }),
          onStartCheckout: async () => ({ provider: 'paypal', mode: 'redirect_url', redirect_url: 'https://paypal.com/checkout', currency: 'USD', succeeded: false, requires_action: true }),
          onOpenPortal: () => {},
        }),
        React.createElement(ViewSpecRenderer, {
          spec: billingSpec,
          responsiveTables: tableMode,
          onFileOpen: () => {},
        }),
      ),
    ),
  );

  return `<!doctype html>
<html lang="en" data-theme="${theme}"${effectsOff ? ' data-effects="off" data-reduce-effects="true"' : ''}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal UI Kit v0.24.0 Showcase (${theme})</title>
<style>${css}
${workspaceCss}
html, body { margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 56px; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

function renderHtml(theme, view, url) {
  if (view === 'v024') return renderV024Html(theme, url);
  if (view === 'deferred') return renderDeferredHtml(theme);
  if (view === 'view-spec') return renderViewSpecHtml(theme, url);
  if (view === 'workspace') return renderWorkspaceHtml(theme, url);
  if (view === 'chat-feed') return renderChatFeedHtml(theme, url);
  if (view === 'activity-center') return renderActivityCenterHtml(theme, url);
  if (view === 'portal-splash' || view === 'portal-auth') return renderPortalHtml(theme, view);
  const tree = view === 'modal' ? modalTree : showcaseTree;
  const body = renderToStaticMarkup(
    React.createElement(
      ImperalUIProvider,
      { theme, locale: 'en', contained: false },
      React.createElement(DeclarativeRenderer, { node: tree, root: false }),
    ),
  );
  return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Imperal UI Kit Preview (${theme} / ${view})</title>
<style>${css}
html, body { margin: 0; padding: 0; background: var(--imp-color-surface-0); color: var(--imp-color-text); font-family: var(--imp-font-sans, system-ui, -apple-system, sans-serif); }
main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 56px; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
  const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
  const view = url.searchParams.get('view') || 'showcase';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(renderHtml(theme, view, url));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`UI_KIT_PREVIEW_READY http://127.0.0.1:${port}`);
});
