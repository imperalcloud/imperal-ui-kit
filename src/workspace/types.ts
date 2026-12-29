import type { ReactNode } from 'react';

/** Five canonical sidebar sections (Files intentionally excluded per Variant A + Sidebar Vlad v4). */
export type WorkspaceSectionId = 'chats' | 'agents' | 'projects' | 'automations' | 'orchestra';

/** Item types rendered inside global sections and project subgroups (4 non-project kinds). */
export type WorkspaceItemKind = 'chat' | 'agent' | 'automation' | 'orchestra';

/** Canonical subgroup order inside an expanded project. */
export const WORKSPACE_PROJECT_SUBGROUP_ORDER: readonly WorkspaceItemKind[] = [
  'agent',
  'automation',
  'chat',
  'orchestra',
] as const;

/** Canonical top-level sidebar section order (5 sections, no Files). */
export const WORKSPACE_SECTION_ORDER: readonly WorkspaceSectionId[] = [
  'chats',
  'agents',
  'projects',
  'automations',
  'orchestra',
] as const;

/**
 * Live status for sidebar items (4 canonical signals: working, unseen, attention, error).
 * Priority rule: `error` overrides `attention`, `unseen`, and `working`.
 */
export type WorkspaceItemStatus = 'idle' | 'working' | 'unseen' | 'attention' | 'error';

/** Top-level mode tab rendered in the 54px WorkspaceLeftTopBar. */
export interface WorkspaceTopNavTab {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  /** Mode tabs (Chats, Automations, Routines, Space) get raised active state; action tabs (Search) do not. */
  isMode?: boolean;
  onClick?: () => void;
}

/** Project execution environment icon slot (optional). */
export type WorkspaceProjectEnvironment = 'cloud' | 'local';

/** Canonical execution locality for agent rows (aligned with Gateway ICNLI 2.1 live-sessions). */
export type WorkspaceAgentLocality = 'local' | 'remote' | 'cloud';

/** Canonical Coworking / Sharing role shown on shared projects and items. */
export type WorkspaceShareRole = 'owner' | 'manager' | 'decider' | 'editor' | 'viewer';

/** Drag-and-drop drop indicator position relative to a row or folder target. */
export type WorkspaceDropPosition = 'before' | 'after' | 'inside' | null;

/** Badge tone on left rail buttons. */
export type WorkspaceRailBadgeTone = 'activity' | 'notifications' | 'security' | 'neutral';

/** Motion preset for left rail buttons. */
export type WorkspaceRailMotion = 'none' | 'ecg' | 'bell-rattle' | 'shield-wave';

/** Agent candidate for Tandem / Pair Another Agent workflow. */
export interface WorkspaceTandemAgent {
  id: string;
  name: string;
  role?: string;
  icon?: ReactNode;
}

/** Active Tandem pairing configuration shown in the composer bar & popover. */
export interface WorkspaceTandemConfig {
  agent: WorkspaceTandemAgent;
  instructions?: string;
  memberNotes?: Record<string, string>;
}

/** Single entry in the Google Docs-style left-docked Chat Outline. */
export interface WorkspaceOutlineItem {
  id: string;
  label: string;
  time?: string;
  /** 1 = top-level user prompt / section, 2 = sub-heading inside response. */
  level?: 1 | 2;
  active?: boolean;
}

/** Pending approval or security alert item inside WorkspaceSecurityCenter. */
export interface WorkspaceSecurityAlert {
  id: string;
  title: string;
  description?: string;
  severity?: 'critical' | 'warning' | 'info';
  timestamp?: string;
  source?: string;
}

/** Breadcrumb segment in the floating topbar. */
export interface WorkspaceBreadcrumbItem {
  id?: string;
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  current?: boolean;
}

/** Rich option for the Composer `mode:` selector. */
export interface WorkspaceModeOption {
  id: string;
  label: string;
  description?: string;
  /** Highlights option badge & active button in --imp-ws-danger-mode (e.g. "No Asking"). */
  danger?: boolean;
}

/** Option for the Composer `model:` selector. */
export interface WorkspaceModelOption {
  id: string;
  label: string;
  description?: string;
}

/** Default canonical modes from Variant A / Webbee-UX-Principles.md. */
export const DEFAULT_WORKSPACE_MODES: readonly WorkspaceModeOption[] = [
  {
    id: 'default',
    label: 'Default',
    description: 'Balanced mix of clarifying questions and direct execution.',
  },
  {
    id: 'plan',
    label: 'Plan',
    description: 'Proposes a step-by-step plan and waits for approval before acting.',
  },
  {
    id: 'autopilot',
    label: 'Autopilot',
    description: 'Works autonomously while still confirming critical actions.',
  },
  {
    id: 'no-asking',
    label: 'No Asking',
    description: 'Executes every action immediately without confirmation prompts.',
    danger: true,
  },
] as const;

/** Default canonical model tiers from Variant A / Webbee-UX-Principles.md. */
export const DEFAULT_WORKSPACE_MODELS: readonly WorkspaceModelOption[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'smart', label: 'Smart' },
  { id: 'super', label: 'Super' },
  { id: 'ultra', label: 'Ultra' },
] as const;

/** Member row inside WorkspaceProjectAccessPopover. */
export interface WorkspaceAccessMember {
  id: string;
  name: string;
  role?: string;
  email?: string;
  avatar?: ReactNode;
  avatarUrl?: string;
  initials?: string;
}

/** Existing item candidate in WorkspaceAddToProjectModal. */
export interface WorkspaceAddExistingItem {
  id: string;
  name: string;
  kind: WorkspaceItemKind;
  /** Null/undefined means unassigned; string is the current project's display name. */
  sourceProjectName?: string | null;
  sourceProjectId?: string | null;
  icon?: ReactNode;
}

export type WorkspaceExistingItem = WorkspaceAddExistingItem;

/** Search result row in WorkspaceSearchModal. */
export interface WorkspaceSearchItem {
  id: string;
  name: string;
  kind: WorkspaceItemKind | 'project';
  source?: string;
  subtitle?: string;
  icon?: ReactNode;
}

export type WorkspaceSearchResult = WorkspaceSearchItem;

/** Canonical icon kind for session usage metrics in Topbar Spent & Summary Drawer. */
export type WorkspaceMetricIconKind =
  | 'clock'
  | 'steps'
  | 'tokens-in'
  | 'cache'
  | 'tokens-out'
  | 'credits';

/** Single metric row rendered in WorkspaceSpentControl popover and WorkspaceSummaryMetrics grid. */
export interface WorkspaceMetricRow {
  key: string;
  label: string;
  value: string;
  /** Built-in canonical icon kind or custom ReactNode icon. */
  icon?: WorkspaceMetricIconKind | ReactNode;
  /** Highlights the icon in semantic gold (--imp-ws-gold). */
  isCredits?: boolean;
}

/** Structured session usage metrics (convenience alternative to building `rows` manually). */
export interface WorkspaceUsageMetrics {
  worked?: string;
  steps?: string | number;
  tokensIn?: string;
  cache?: string;
  tokensOut?: string;
  credits?: string;
}

/** Customizable i18n labels for canonical structured usage metrics. */
export interface WorkspaceUsageMetricLabels {
  worked?: string;
  steps?: string;
  tokensIn?: string;
  cache?: string;
  tokensOut?: string;
  credits?: string;
}

/** Canonical vertical anchor alignment for WorkspaceRailPopover. */
export type WorkspaceRailPopoverPosition = 'top' | 'bottom';

/** Canonical width preset for WorkspaceRailPopover. */
export type WorkspaceRailPopoverSize = 'sm' | 'md' | 'lg';

/** Pinned message entry rendered inside WorkspaceChatOutline's Pinned Library panel. */
export interface WorkspaceOutlinePin {
  id: string;
  messageId: string;
  text: string;
  author?: string;
  time?: string;
}

/** Layout placement for WorkspaceComposerIsland: 'floating' (overlay) or 'docked' (hard flex bottom boundary). */
export type WorkspaceComposerPlacement = 'floating' | 'docked';

/** Canonical glow color palette for WorkspaceComposerIsland. */
export type WorkspaceComposerGlowVariant = 'default' | 'tier';

/** Canonical activation behavior for WorkspaceComposerIsland focus/hover/ambient glow. */
export type WorkspaceComposerGlowBehavior = 'focus' | 'hover-focus' | 'ambient';

/** Send shortcut preference for WorkspaceComposerIsland settings popover. */
export type WorkspaceComposerSendShortcut = 'enter' | 'mod_enter';

/** Voice reply (TTS) mode for WorkspaceComposerIsland settings popover (`auto` is accepted as an alias for `when_spoken`). */
export type WorkspaceComposerTtsMode = 'off' | 'when_spoken' | 'auto' | 'always';

/** i18n labels for the canonical WorkspaceComposerIsland voice recording bar. */
export interface WorkspaceComposerVoiceLabels {
  cancel?: string;
  stopToDraft?: string;
  finishAndSend?: string;
  transcribing?: string;
  recording?: string;
  autoSend?: string;
  toDraft?: string;
  equalizerAriaLabel?: string;
}

/** Canonical inline voice dictation & equalizer state for WorkspaceComposerIsland. */
export interface WorkspaceComposerVoiceState {
  recording: boolean;
  transcribing?: boolean;
  elapsedSec?: number;
  /** Normalized 0..1 frequency band amplitudes from WebAudio AnalyserNode (any length; auto-resampled). */
  bands?: readonly number[];
  autoSend?: boolean;
  onCancel?: () => void;
  /** Stops recording and inserts transcribed text into the draft. */
  onStop?: () => void;
  /** Stops recording and immediately sends the recognized message. */
  onFinishAndSend?: () => void;
  onToggleAutoSend?: () => void;
  /** Optional custom status text shown while transcribing. */
  statusText?: string;
  labels?: WorkspaceComposerVoiceLabels;
}

/** i18n labels for the canonical WorkspaceComposerSettingsPopover. */
export interface WorkspaceComposerSettingsLabels {
  title?: string;
  close?: string;
  sendShortcut?: string;
  enterSub?: string;
  modEnterSub?: string;
  voiceDictation?: string;
  insertToDraft?: string;
  sendImmediately?: string;
  voiceReplies?: string;
  ttsOff?: string;
  ttsOnVoice?: string;
  ttsAlways?: string;
  voiceSpeed?: string;
}

/** Structured composer preferences rendered inside WorkspaceComposerSettingsPopover. */
export interface WorkspaceComposerSettingsPreferences {
  sendShortcut?: WorkspaceComposerSendShortcut;
  onChangeSendShortcut?: (mode: WorkspaceComposerSendShortcut) => void;
  voiceAutoSend?: boolean;
  onChangeVoiceAutoSend?: (autoSend: boolean) => void;
  ttsMode?: WorkspaceComposerTtsMode;
  onChangeTtsMode?: (mode: WorkspaceComposerTtsMode) => void;
  ttsSpeed?: number;
  onChangeTtsSpeed?: (speed: number) => void;
  speedOptions?: readonly number[];
  labels?: WorkspaceComposerSettingsLabels;
}
