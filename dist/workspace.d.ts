import React__default, { ReactNode } from 'react';
export { C as ChatAttachmentChipItem, a as ChatAttachmentChips, b as ChatAttachmentChipsProps, c as ChatAutomationCard, d as ChatAutomationCardProps, e as ChatAutomationStatus, f as ChatFeed, g as ChatFeedDensity, h as ChatFeedItem, i as ChatFeedItemWrapper, j as ChatFeedItemWrapperProps, k as ChatFeedLayout, l as ChatFeedProps, m as ChatFeedSkeleton, n as ChatFeedSkeletonProps, o as ChatMessageMetaBar, p as ChatMessageMetaBarProps, q as ChatMessageSurface, r as ChatStreamingIndicator, s as ChatStreamingIndicatorProps, t as ChatSystemMessage, u as ChatSystemMessageProps, v as closeAllPopovers, w as formatChatSurfaceLabel, x as useExclusivePopover } from './popover-Dt7EzCbH.js';
export { I as ImperalEffectsMode, L as LowPowerDetection, a as LowPowerEnv, b as LowPowerReason, c as applyEffectsMode, d as detectLowPowerHardware, i as isEffectsDisabledInDom, s as shouldDisableEffects, u as useEffectsDisabled } from './effects-Bq9ZzMLg.js';
import './index-Bzuu4Obf.js';

/** Five canonical sidebar sections (Files intentionally excluded per Variant A + Sidebar Vlad v4). */
type WorkspaceSectionId = 'chats' | 'agents' | 'projects' | 'automations' | 'orchestra';
/** Item types rendered inside global sections and project subgroups (4 non-project kinds). */
type WorkspaceItemKind = 'chat' | 'agent' | 'automation' | 'orchestra';
/** Canonical subgroup order inside an expanded project. */
declare const WORKSPACE_PROJECT_SUBGROUP_ORDER: readonly WorkspaceItemKind[];
/** Canonical top-level sidebar section order (5 sections, no Files). */
declare const WORKSPACE_SECTION_ORDER: readonly WorkspaceSectionId[];
/**
 * Live status for sidebar items (4 canonical signals: working, unseen, attention, error).
 * Priority rule: `error` overrides `attention`, `unseen`, and `working`.
 */
type WorkspaceItemStatus = 'idle' | 'working' | 'unseen' | 'attention' | 'error';
/** Top-level mode tab rendered in the 54px WorkspaceLeftTopBar. */
interface WorkspaceTopNavTab {
    id: string;
    label: string;
    icon: ReactNode;
    active?: boolean;
    /** Mode tabs (Chats, Automations, Routines, Space) get raised active state; action tabs (Search) do not. */
    isMode?: boolean;
    onClick?: () => void;
}
/** Project execution environment icon slot (optional). */
type WorkspaceProjectEnvironment = 'cloud' | 'local';
/** Canonical execution locality for agent rows (aligned with Gateway ICNLI 2.1 live-sessions). */
type WorkspaceAgentLocality = 'local' | 'remote' | 'cloud';
/** Canonical Coworking / Sharing role shown on shared projects and items. */
type WorkspaceShareRole = 'owner' | 'manager' | 'decider' | 'editor' | 'viewer';
/** Drag-and-drop drop indicator position relative to a row or folder target. */
type WorkspaceDropPosition = 'before' | 'after' | 'inside' | null;
/** Badge tone on left rail buttons. */
type WorkspaceRailBadgeTone = 'activity' | 'notifications' | 'security' | 'neutral';
/** Motion preset for left rail buttons. */
type WorkspaceRailMotion = 'none' | 'ecg' | 'bell-rattle' | 'shield-wave';
/** Agent candidate for Tandem / Pair Another Agent workflow. */
interface WorkspaceTandemAgent {
    id: string;
    name: string;
    role?: string;
    icon?: ReactNode;
}
/** Active Tandem pairing configuration shown in the composer bar & popover. */
interface WorkspaceTandemConfig {
    agent: WorkspaceTandemAgent;
    instructions?: string;
    memberNotes?: Record<string, string>;
}
/** Single entry in the Google Docs-style left-docked Chat Outline. */
interface WorkspaceOutlineItem {
    id: string;
    label: string;
    time?: string;
    /** 1 = top-level user prompt / section, 2 = sub-heading inside response. */
    level?: 1 | 2;
    active?: boolean;
}
/** Pending approval or security alert item inside WorkspaceSecurityCenter. */
interface WorkspaceSecurityAlert {
    id: string;
    title: string;
    description?: string;
    severity?: 'critical' | 'warning' | 'info';
    timestamp?: string;
    source?: string;
}
/** Breadcrumb segment in the floating topbar. */
interface WorkspaceBreadcrumbItem {
    id?: string;
    label: string;
    icon?: ReactNode;
    onClick?: () => void;
    current?: boolean;
}
/** Rich option for the Composer `mode:` selector. */
interface WorkspaceModeOption {
    id: string;
    label: string;
    description?: string;
    /** Highlights option badge & active button in --imp-ws-danger-mode (e.g. "No Asking"). */
    danger?: boolean;
}
/** Option for the Composer `model:` selector. */
interface WorkspaceModelOption {
    id: string;
    label: string;
    description?: string;
}
/** Default canonical modes from Variant A / Webbee-UX-Principles.md. */
declare const DEFAULT_WORKSPACE_MODES: readonly WorkspaceModeOption[];
/** Default canonical model tiers from Variant A / Webbee-UX-Principles.md. */
declare const DEFAULT_WORKSPACE_MODELS: readonly WorkspaceModelOption[];
/** Member row inside WorkspaceProjectAccessPopover. */
interface WorkspaceAccessMember {
    id: string;
    name: string;
    role?: string;
    email?: string;
    avatar?: ReactNode;
    avatarUrl?: string;
    initials?: string;
}
/** Existing item candidate in WorkspaceAddToProjectModal. */
interface WorkspaceAddExistingItem {
    id: string;
    name: string;
    kind: WorkspaceItemKind;
    /** Null/undefined means unassigned; string is the current project's display name. */
    sourceProjectName?: string | null;
    sourceProjectId?: string | null;
    icon?: ReactNode;
}
type WorkspaceExistingItem = WorkspaceAddExistingItem;
/** Search result row in WorkspaceSearchModal. */
interface WorkspaceSearchItem {
    id: string;
    name: string;
    kind: WorkspaceItemKind | 'project';
    source?: string;
    subtitle?: string;
    icon?: ReactNode;
}
type WorkspaceSearchResult = WorkspaceSearchItem;
/** Canonical icon kind for session usage metrics in Topbar Spent & Summary Drawer. */
type WorkspaceMetricIconKind = 'clock' | 'steps' | 'tokens-in' | 'cache' | 'tokens-out' | 'credits';
/** Single metric row rendered in WorkspaceSpentControl popover and WorkspaceSummaryMetrics grid. */
interface WorkspaceMetricRow {
    key: string;
    label: string;
    value: string;
    /** Built-in canonical icon kind or custom ReactNode icon. */
    icon?: WorkspaceMetricIconKind | ReactNode;
    /** Highlights the icon in semantic gold (--imp-ws-gold). */
    isCredits?: boolean;
}
/** Structured session usage metrics (convenience alternative to building `rows` manually). */
interface WorkspaceUsageMetrics {
    worked?: string;
    steps?: string | number;
    tokensIn?: string;
    cache?: string;
    tokensOut?: string;
    credits?: string;
}
/** Customizable i18n labels for canonical structured usage metrics. */
interface WorkspaceUsageMetricLabels {
    worked?: string;
    steps?: string;
    tokensIn?: string;
    cache?: string;
    tokensOut?: string;
    credits?: string;
}
/** Canonical vertical anchor alignment for WorkspaceRailPopover. */
type WorkspaceRailPopoverPosition = 'top' | 'bottom';
/** Canonical width preset for WorkspaceRailPopover. */
type WorkspaceRailPopoverSize = 'sm' | 'md' | 'lg';
/** Pinned message entry rendered inside WorkspaceChatOutline's Pinned Library panel. */
interface WorkspaceOutlinePin {
    id: string;
    messageId: string;
    text: string;
    author?: string;
    time?: string;
}
/** Layout placement for WorkspaceComposerIsland: 'floating' (overlay) or 'docked' (hard flex bottom boundary). */
type WorkspaceComposerPlacement = 'floating' | 'docked';
/** Canonical glow color palette for WorkspaceComposerIsland. */
type WorkspaceComposerGlowVariant = 'default' | 'tier';
/** Canonical activation behavior for WorkspaceComposerIsland focus/hover/ambient glow. */
type WorkspaceComposerGlowBehavior = 'focus' | 'hover-focus' | 'ambient';
/** Send shortcut preference for WorkspaceComposerIsland settings popover. */
type WorkspaceComposerSendShortcut = 'enter' | 'mod_enter';
/** Voice reply (TTS) mode for WorkspaceComposerIsland settings popover (`auto` is accepted as an alias for `when_spoken`). */
type WorkspaceComposerTtsMode = 'off' | 'when_spoken' | 'auto' | 'always';
/** i18n labels for the canonical WorkspaceComposerIsland voice recording bar. */
interface WorkspaceComposerVoiceLabels {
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
interface WorkspaceComposerVoiceState {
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
interface WorkspaceComposerSettingsLabels {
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
interface WorkspaceComposerSettingsPreferences {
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

interface WorkspaceIconProps extends React__default.SVGProps<SVGSVGElement> {
    size?: number;
}
declare const WorkspaceHomeIcon: React__default.FC<WorkspaceIconProps>;
/**
 * Activity ECG icon with subtle traveling pulse dot along the heartbeat line.
 * Pure monochrome currentColor; respects prefers-reduced-motion via CSS.
 */
declare const WorkspaceActivityPulseIcon: React__default.FC<WorkspaceIconProps & {
    active?: boolean;
}>;
declare const WorkspaceBellIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceShieldIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceMarketplaceIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceCoinIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceSettingsIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspacePlusIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceSearchIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceChevronUpIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceChevronDownIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceChevronRightIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceFolderIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceFolderOpenIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceCloudIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceMonitorIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceUsersIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceBoardIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceChatIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceAgentIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceAutomationIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceOrchestraIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceErrorTriangleIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceSidebarToggleIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceRightDrawerToggleIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceMicIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceSendIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceStopIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceCloseIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceClockIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceStepsIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceTokensInIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceCacheIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceTokensOutIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceShareIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceTandemIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceOutlineIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspacePinIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceSpaceIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceAttentionIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceStoppedCircleIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceTrashIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceLoaderIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceReturnIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceVolumeIcon: React__default.FC<WorkspaceIconProps>;
declare const WorkspaceVolumeOffIcon: React__default.FC<WorkspaceIconProps>;
declare function renderMetricIcon(kind: WorkspaceMetricIconKind, size?: number): React__default.ReactNode;
declare function renderSectionIcon(section: WorkspaceSectionId, size?: number, open?: boolean): React__default.ReactNode;
declare function renderItemKindIcon(kind: WorkspaceItemKind, size?: number): React__default.ReactNode;
declare function renderProjectEnvironmentIcon(env: WorkspaceProjectEnvironment, size?: number): React__default.ReactNode;

interface WorkspaceShellProps {
    /** Optional 54px top navigation strip spanning Zone 1 (Home) + Zone 2 (Search/Chats/Automations/Routines/Space). */
    leftTopBar?: React__default.ReactNode;
    /** Left Zone 1: Icon Rail (50px, 44px compact). */
    rail: React__default.ReactNode;
    /** Left Zone 2: Resizable & collapsible Sidebar (240–480px, default 346px). */
    sidebar: React__default.ReactNode;
    /** Center Zone 3: Main stage (WorkspaceTopbar + content/chat + WorkspaceComposerIsland). */
    children: React__default.ReactNode;
    /** Right Zone 4: Optional collapsible Summary/Inspector drawer (312px). */
    rightDrawer?: React__default.ReactNode;
    /** Controlled sidebar collapsed state. */
    sidebarCollapsed?: boolean;
    onSidebarCollapsedChange?: (collapsed: boolean) => void;
    /** Controlled sidebar width in px (clamped to [minSidebarWidth, maxSidebarWidth]). */
    sidebarWidth?: number;
    defaultSidebarWidth?: number;
    minSidebarWidth?: number;
    maxSidebarWidth?: number;
    onSidebarWidthChange?: (width: number) => void;
    /** Controlled right drawer collapsed state (default: true — collapsed at rest). */
    rightCollapsed?: boolean;
    onRightCollapsedChange?: (collapsed: boolean) => void;
    /** Accessible landmark label for the left sidebar aside. */
    sidebarAriaLabel?: string;
    /** Accessible landmark label for the right summary/inspector aside. */
    rightDrawerAriaLabel?: string;
    /** Accessible label for the sidebar resize handle. */
    resizeLabel?: string;
    /** Accessible label for the backdrop scrim on narrow screens. */
    scrimLabel?: string;
    /** Disables drag-resizing of the sidebar. */
    resizable?: boolean;
    className?: string;
    'data-testid'?: string;
}
/**
 * Canonical 4-zone Webbee Workspace Shell (Variant A):
 * Zone 1: Icon Rail (50px, 44px compact)
 * Zone 2: Resizable / collapsible Sidebar (240–480px, default 346px)
 * Zone 3: Main Stage (floating topbar + scroll content + floating composer)
 * Zone 4: Collapsible Right Summary/Inspector (312px, collapsed by default)
 */
declare const WorkspaceShell: React__default.FC<WorkspaceShellProps>;

interface WorkspaceLeftTopBarProps {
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
/**
 * Canonical 54px Left Top Navigation Bar (1420 / 4173 parity).
 * Spans Zone 1 (50px Home cell) + Zone 2 (sidebar width strip with Search, Chats, Automations, Routines, Space).
 * Stacks vertically into the 50px rail column when `stacked` is true or on narrow viewports.
 */
declare const WorkspaceLeftTopBar: React__default.FC<WorkspaceLeftTopBarProps>;

interface WorkspaceRailProps {
    /** Top navigation icons (Home, Marketplace). */
    top?: React__default.ReactNode;
    /**
     * Optional dedicated Action Center group (Activity, Notifications, Security Center)
     * matching the canonical 2-group left rail in Webbee Desktop UX (`index.html`).
     * Rendered directly beneath `top` with a subtle divider when present.
     */
    actionCenter?: React__default.ReactNode;
    /** Accessible label for the action center group. */
    actionCenterAriaLabel?: string;
    /**
     * Middle scrollable slot for pinned/installed apps (1-to-1 across Webbee Desktop and Web Panel,
     * e.g. populated from `/v1/me/extensions`). Strictly monochrome `currentColor` icons (or
     * auto-desaturated `<img>` icons). Renders a `WorkspaceRailDivider` and `.imp-ws-rail-scroll`
     * container only when at least one renderable child is present (including inside Fragments).
     * Buttons inside `apps` automatically use native `title` tooltips so labels are never clipped
     * by the vertical scroll container.
     */
    apps?: React__default.ReactNode;
    /** Accessible label for the installed apps group when `apps` is rendered. */
    appsAriaLabel?: string;
    /** Bottom footer icons (Credits, BYO LLM, Settings, User Avatar). */
    bottom?: React__default.ReactNode;
    ariaLabel?: string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Zone 1: Left Icon Rail (50px desktop, 44px compact `<=640px`).
 * Shared 1-to-1 by Webbee Desktop and Imperal Web Panel.
 * Pure monochrome `currentColor` chrome with semantic exceptions for
 * pulsing Activity/Notifications/Security badges, gold Credits icon, and BYO LLM text.
 */
declare const WorkspaceRail: React__default.FC<WorkspaceRailProps>;
declare const WorkspaceRailDivider: React__default.FC<{
    className?: string;
}>;
interface WorkspaceRailButtonProps {
    icon: React__default.ReactNode;
    label: string;
    tooltip?: string;
    active?: boolean;
    expanded?: boolean;
    hasPopup?: React__default.AriaAttributes['aria-haspopup'];
    disabled?: boolean;
    /** Optional numeric badge (e.g. active runs or unread notifications). */
    badgeCount?: number;
    /** Renders the canonical 8px pulsing status dot (green/yellow/red) instead of a numeric pill. */
    badgeDot?: boolean;
    /** Badge visual tone + pulse animation (`activity` green, `notifications` yellow, `security` red). */
    badgeVariant?: 'activity' | 'notifications' | 'security';
    /** Enables subtle bell-rattle motion when unread notifications are present. */
    bellRattle?: boolean;
    /** Enables shield-wave alert motion when Security Center has pending approvals/alerts. */
    shieldWave?: boolean;
    /** Optional ref to the underlying button (useful for anchoring WorkspaceRailPopover). */
    buttonRef?: React__default.Ref<HTMLButtonElement>;
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceRailButton: React__default.FC<WorkspaceRailButtonProps>;
interface WorkspaceRailCreditsProps {
    /** Formatted balance string (e.g. "4.2k", "$12.50", "1240"). */
    amount: string;
    /** Optional currency / icon override (defaults to gold coin icon). */
    icon?: React__default.ReactNode;
    label?: string;
    tooltip?: string;
    active?: boolean;
    expanded?: boolean;
    hasPopup?: React__default.AriaAttributes['aria-haspopup'];
    buttonRef?: React__default.Ref<HTMLButtonElement>;
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onPointerEnter?: React__default.PointerEventHandler<HTMLButtonElement>;
    onPointerLeave?: React__default.PointerEventHandler<HTMLButtonElement>;
    className?: string;
    'data-testid'?: string;
}
/** Rail footer Credits control — semantic gold coin icon exception (--imp-ws-gold). */
declare const WorkspaceRailCredits: React__default.FC<WorkspaceRailCreditsProps>;
interface WorkspaceRailByoButtonProps {
    /** Two-line display label (default: "BYO" + "LLM"). */
    topLine?: string;
    bottomLine?: string;
    ariaLabel?: string;
    tooltip?: string;
    active?: boolean;
    expanded?: boolean;
    hasPopup?: React__default.AriaAttributes['aria-haspopup'];
    buttonRef?: React__default.Ref<HTMLButtonElement>;
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onPointerEnter?: React__default.PointerEventHandler<HTMLButtonElement>;
    onPointerLeave?: React__default.PointerEventHandler<HTMLButtonElement>;
    className?: string;
    'data-testid'?: string;
}
/** Rail footer BYO LLM control — animated conic-gradient text exception (--imp-ws-byo-1..6). */
declare const WorkspaceRailByoButton: React__default.FC<WorkspaceRailByoButtonProps>;
interface WorkspaceRailAvatarProps {
    /** Image URL for user avatar; falls back to initials when absent. */
    src?: string;
    initials: string;
    label?: string;
    tooltip?: string;
    active?: boolean;
    expanded?: boolean;
    hasPopup?: React__default.AriaAttributes['aria-haspopup'];
    buttonRef?: React__default.Ref<HTMLButtonElement>;
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onPointerEnter?: React__default.PointerEventHandler<HTMLButtonElement>;
    onPointerLeave?: React__default.PointerEventHandler<HTMLButtonElement>;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceRailAvatar: React__default.FC<WorkspaceRailAvatarProps>;

interface WorkspaceSidebarHeaderProps {
    onStartNew?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onSearch?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    startLabel?: string;
    searchLabel?: string;
    searchTooltip?: string;
    searchButtonRef?: React__default.Ref<HTMLButtonElement>;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSidebarHeader: React__default.FC<WorkspaceSidebarHeaderProps>;
interface WorkspaceSidebarScrollProps {
    children: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSidebarScroll: React__default.FC<WorkspaceSidebarScrollProps>;
interface WorkspaceSidebarSectionProps {
    id: WorkspaceSectionId;
    title: string;
    /** Optional custom icon; defaults to canonical section icon. */
    icon?: React__default.ReactNode;
    open: boolean;
    onToggle: () => void;
    onAdd?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    addLabel?: string;
    /** Renders a 1px divider above this section. */
    divider?: boolean;
    /** Optional muted empty message shown when open and children is empty. */
    emptyLabel?: string;
    /** Canonical pointer-DnD drop-zone id (e.g. 'section:chats'). Applied to body when open, head when collapsed (4173 parity). */
    dropZoneId?: string;
    /** Highlights the section as an active drag-and-drop container target (e.g. dropping an item out of a project). */
    dropActive?: boolean;
    onDragOver?: React__default.DragEventHandler<HTMLElement>;
    onDragLeave?: React__default.DragEventHandler<HTMLElement>;
    onDrop?: React__default.DragEventHandler<HTMLElement>;
    children?: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSidebarSection: React__default.FC<WorkspaceSidebarSectionProps>;
interface WorkspaceProjectRowProps {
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
    onOpenAccess?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    /** Marks an incoming shared project (owned by another person) with a distinct badge and owner attribution. */
    shared?: boolean;
    sharedLabel?: string;
    ownerLabel?: string;
    role?: WorkspaceShareRole | string;
    /** Hover/focus actions strictly in order: Board, Settings, +. */
    onOpenBoard?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    boardActive?: boolean;
    boardExpanded?: boolean;
    onOpenSettings?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onAdd?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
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
    onPointerDown?: React__default.PointerEventHandler<HTMLDivElement>;
    /** Keyboard reorder callbacks (Alt+ArrowUp / Alt+ArrowDown). */
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    /** Drag-and-drop state & handlers (ordering only). */
    draggable?: boolean;
    dragging?: boolean;
    dropPosition?: WorkspaceDropPosition;
    onDragStart?: React__default.DragEventHandler<HTMLDivElement>;
    onDragOver?: React__default.DragEventHandler<HTMLDivElement>;
    onDragLeave?: React__default.DragEventHandler<HTMLDivElement>;
    onDrop?: React__default.DragEventHandler<HTMLDivElement>;
    onDragEnd?: React__default.DragEventHandler<HTMLDivElement>;
    /** Nested project subgroups & item rows rendered when open. */
    children?: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceProjectRow: React__default.FC<WorkspaceProjectRowProps>;
interface WorkspaceSubgroupHeaderProps {
    label: string;
    open?: boolean;
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    tooltip?: string;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSubgroupHeader: React__default.FC<WorkspaceSubgroupHeaderProps>;
interface WorkspaceItemRowProps {
    id: string;
    kind: WorkspaceItemKind;
    name: string;
    /** Optional custom type icon (defaults to monochrome kind icon). */
    icon?: React__default.ReactNode;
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
    onOpenSettings?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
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
    onPointerDown?: React__default.PointerEventHandler<HTMLDivElement>;
    /** Keyboard reorder callbacks (Alt+ArrowUp / Alt+ArrowDown). */
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    /** Drag-and-drop state & handlers. */
    draggable?: boolean;
    dragging?: boolean;
    dropPosition?: WorkspaceDropPosition;
    onDragStart?: React__default.DragEventHandler<HTMLDivElement>;
    onDragOver?: React__default.DragEventHandler<HTMLDivElement>;
    onDragLeave?: React__default.DragEventHandler<HTMLDivElement>;
    onDrop?: React__default.DragEventHandler<HTMLDivElement>;
    onDragEnd?: React__default.DragEventHandler<HTMLDivElement>;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceItemRow: React__default.FC<WorkspaceItemRowProps>;

interface WorkspaceTopbarProps {
    /** Breadcrumb trail in the left slot. */
    breadcrumbs?: readonly WorkspaceBreadcrumbItem[];
    /** Optional custom left content rendered after the sidebar toggle & breadcrumbs. */
    leftSlot?: React__default.ReactNode;
    /** Optional right contextual actions rendered before the right drawer toggle. */
    rightSlot?: React__default.ReactNode;
    /** Controls the left sidebar toggle button. */
    sidebarCollapsed?: boolean;
    onToggleSidebar?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    toggleSidebarLabel?: string;
    /** Controls the right Summary/Inspector toggle button. */
    rightCollapsed?: boolean;
    onToggleRight?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    toggleRightLabel?: string;
    /** Accessible label for the breadcrumb navigation landmark. */
    breadcrumbsAriaLabel?: string;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceTopbar: React__default.FC<WorkspaceTopbarProps>;
interface WorkspaceStageBodyProps {
    children: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceStageBody: React__default.FC<WorkspaceStageBodyProps>;
interface WorkspaceChatThreadProps {
    children: React__default.ReactNode;
    scrollRef?: React__default.Ref<HTMLDivElement>;
    onScroll?: React__default.UIEventHandler<HTMLDivElement>;
    ariaLabel?: string;
    className?: string;
    threadClassName?: string;
    'data-testid'?: string;
}
declare const WorkspaceChatThread: React__default.FC<WorkspaceChatThreadProps>;
interface WorkspaceMessageProps {
    /** Message author (`sender` avoids jsx-a11y/aria-role lint conflicts on custom components). */
    sender?: 'user' | 'assistant';
    /** Alias for `sender` (kept for compatibility with message-role models). */
    role?: 'user' | 'assistant';
    children: React__default.ReactNode;
    /** Quiet footer slot (timestamp, copy, usage) shown on hover / focus-within. */
    footer?: React__default.ReactNode;
    /** Always keep footer visible (e.g. during active confirmation or pinned metadata). */
    alwaysShowFooter?: boolean;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceMessage: React__default.FC<WorkspaceMessageProps>;

type WorkspaceComposerSettingsExtraSlot = React__default.ReactNode | ((helpers: {
    close: () => void;
}) => React__default.ReactNode);
interface WorkspaceComposerSettingsPopoverProps {
    /** Structured composer preferences (Send shortcut, Voice dictation, TTS replies, Voice speed). */
    preferences?: WorkspaceComposerSettingsPreferences;
    /** Optional scenario-specific extra actions rendered below a subtle divider. Supports a render prop receiving `{ close }`. */
    extraSlot?: WorkspaceComposerSettingsExtraSlot;
    /** Optional full custom content (replaces default preference sections when provided). */
    children?: React__default.ReactNode;
    /** Optional close handler (renders a compact dismiss button in the header). */
    onClose?: () => void;
    /** Optional badge shown next to the title (e.g. "Chat" / "Agent"). */
    modeBadge?: string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Canonical responsive Composer Settings popover for Desktop, Web Panel, and Mobile.
 * Uses equal-width CSS grid segmented controls, viewport-safe width clamping (375px+),
 * and strictly `--imp-ws-*` semantic tokens so elements never wrap or misalign on narrow screens.
 */
declare const WorkspaceComposerSettingsPopover: React__default.FC<WorkspaceComposerSettingsPopoverProps>;

interface WorkspaceComposerIslandProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    onStop?: () => void;
    isStreaming?: boolean;
    disabled?: boolean;
    canSend?: boolean;
    placeholder?: string;
    /** Forwarded ref to the underlying auto-resizing textarea (for desktop focus control). */
    textareaRef?: React__default.Ref<HTMLTextAreaElement>;
    /** Automatically focuses the textarea when mounted. */
    autoFocus?: boolean;
    onPaste?: React__default.ClipboardEventHandler<HTMLTextAreaElement>;
    onKeyDown?: React__default.KeyboardEventHandler<HTMLTextAreaElement>;
    /** Optional top slot inside the composer box (attachments strip, steering notice, etc.). */
    topSlot?: React__default.ReactNode;
    /**
     * Optional non-interactive overlay aligned directly over the textarea (e.g. animated typewriter
     * placeholder on marketing surfaces). Rendered with `pointer-events: none` and `aria-hidden`.
     */
    textareaOverlay?: React__default.ReactNode;
    /**
     * Layout placement of the composer wrap:
     * - `'floating'` (default): absolute bottom overlay with 150% gradient fade.
     * - `'docked'`: flex bottom block with a solid canvas boundary (Desktop 4173 parity, no text slides underneath).
     */
    placement?: WorkspaceComposerPlacement;
    /**
     * Glow color palette: `'default'` (blue/white workspace tokens) or `'tier'`
     * (Smart / SuperSmart / UltraSmart tier conic-gradient tokens `--imp-tier-*`).
     */
    glowVariant?: WorkspaceComposerGlowVariant;
    /**
     * When the rim & outer blur glow appear:
     * - `'focus'` (default): lifts and glows only while textarea is focused (Desktop / Web Panel).
     * - `'hover-focus'`: lifts and glows on hover or focus.
     * - `'ambient'`: soft rotating glow always visible at rest, intensifying + lifting on hover/focus.
     */
    glowBehavior?: WorkspaceComposerGlowBehavior;
    onAttach?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onVoice?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    voiceActive?: boolean;
    /**
     * Canonical inline voice recording & transcription state.
     * When `voice.recording` or `voice.transcribing` is true, the top row switches seamlessly
     * into the studio voice takeover bar with live timer, full-width reactive WorkspaceVoiceEqualizer,
     * and cancel / stop-to-draft / finish-and-send controls.
     */
    voice?: WorkspaceComposerVoiceState;
    /** Mode selector options. When empty or undefined, the `mode:` button is omitted. */
    modes?: readonly WorkspaceModeOption[];
    mode?: string;
    onModeChange?: (modeId: string) => void;
    modePrefix?: string;
    /** Model selector options. When empty or undefined, the `model:` button is omitted. */
    models?: readonly WorkspaceModelOption[];
    model?: string;
    onModelChange?: (modelId: string) => void;
    modelPrefix?: string;
    onOpenSettings?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    settingsOpen?: boolean;
    /** Optional active Tandem (paired agent) configuration rendered as a bar inside the composer. */
    tandem?: WorkspaceTandemConfig | null;
    onTandemClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    onTandemClear?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    /** Optional Pair Another Agent button in the bottom-left bar. */
    onPairAgent?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    pairOpen?: boolean;
    pairLabel?: string;
    pairPrefix?: string;
    clearTandemLabel?: string;
    /** Optional desktop extension controls placed in the bottom-left bar after mode/model/pair. */
    /** Default open state for the built-in canonical settings popover (uncontrolled mode). */
    defaultSettingsOpen?: boolean;
    /** Open-state change callback for the built-in canonical settings popover. */
    onSettingsOpenChange?: (open: boolean) => void;
    /**
     * Structured preferences rendered inside the built-in canonical WorkspaceComposerSettingsPopover.
     * When provided (or when `settingsExtraSlot` / `settingsContent` is passed), clicking the gear
     * opens the responsive, viewport-safe popover directly above the composer box.
     */
    settingsPreferences?: WorkspaceComposerSettingsPreferences;
    /** Extra scenario actions rendered at the bottom of the built-in settings popover. Supports a render prop receiving `{ close }`. */
    settingsExtraSlot?: WorkspaceComposerSettingsExtraSlot;
    /** Full custom body rendered inside the built-in settings popover shell. */
    settingsContent?: React__default.ReactNode;
    /** Optional mode badge shown in the built-in settings popover header (e.g. "Chat" / "Agent"). */
    settingsModeBadge?: string;
    /** Optional desktop extension controls placed in the bottom-left bar after mode/model. */
    leftExtras?: React__default.ReactNode;
    /** Optional desktop extension controls placed in the bottom-right bar before settings. */
    rightExtras?: React__default.ReactNode;
    /** i18n labels with English defaults. */
    attachLabel?: string;
    voiceLabel?: string;
    sendLabel?: string;
    stopLabel?: string;
    settingsLabel?: string;
    composerAriaLabel?: string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Floating Composer Island (780px max-width, 20px radius, 200% bottom gradient fade).
 * Features focus lift (-4px), rotating 1px conic-gradient rim and outer blur glow,
 * auto-growing textarea (34–160px), and mutually exclusive rich `mode:` / `model:` menus.
 */
declare const WorkspaceComposerIsland: React__default.FC<WorkspaceComposerIslandProps>;

interface WorkspaceVoiceEqualizerProps {
    /** Normalized 0..1 amplitude values per frequency band from WebAudio AnalyserNode. */
    bands?: readonly number[];
    /** Number of bars to render across the track (default: 28 for lush desktop/mobile scaling). */
    barCount?: number;
    /** Visual state of the equalizer. */
    mode?: 'recording' | 'transcribing' | 'speaking' | 'idle';
    /** Accessible label for assistive technologies. */
    ariaLabel?: string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Resamples an arbitrary-length WebAudio AnalyserNode band array onto `barCount` bars
 * using linear interpolation + gentle perceptual lift so quiet speech stays visibly alive.
 */
declare function resampleVoiceBands(bands: readonly number[] | undefined, barCount: number): {
    values: number[];
    hasLiveSignal: boolean;
};
/**
 * Studio-grade, full-width reactive equalizer for WorkspaceComposerIsland voice recording
 * and transcription states. Driven by real WebAudio AnalyserNode bands when audio is active,
 * with a calm CSS pulse fallback during silent pauses or before the first audio frame arrives.
 */
declare const WorkspaceVoiceEqualizer: React__default.FC<WorkspaceVoiceEqualizerProps>;

interface WorkspaceRightDrawerProps {
    title?: React__default.ReactNode;
    headerActions?: React__default.ReactNode;
    onClose?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
    closeLabel?: string;
    children: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
/**
 * Zone 4: Collapsible Right Summary / Inspector Drawer (312px).
 * Collapsed by default in WorkspaceShell; slides smoothly in 180ms/150ms ease.
 */
declare const WorkspaceRightDrawer: React__default.FC<WorkspaceRightDrawerProps>;
interface WorkspaceSummarySectionProps {
    heading: React__default.ReactNode;
    children: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSummarySection: React__default.FC<WorkspaceSummarySectionProps>;
interface WorkspaceSummaryCardProps {
    children: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSummaryCard: React__default.FC<WorkspaceSummaryCardProps>;

interface WorkspaceModalProps {
    open: boolean;
    onClose: () => void;
    title: React__default.ReactNode;
    description?: React__default.ReactNode;
    closeLabel?: string;
    size?: 'sm' | 'md' | 'lg';
    /** Render into `document.body` via React portal (default: true in browser environments). */
    portal?: boolean;
    children: React__default.ReactNode;
    footer?: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceModal: React__default.FC<WorkspaceModalProps>;
interface WorkspaceSearchModalProps {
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
    children?: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceSearchModal: React__default.FC<WorkspaceSearchModalProps>;
interface WorkspaceAddToProjectModalProps {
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
declare const WorkspaceAddToProjectModal: React__default.FC<WorkspaceAddToProjectModalProps>;
interface WorkspaceProjectAccessPopoverProps {
    open: boolean;
    onClose: () => void;
    projectName: string;
    members: readonly WorkspaceAccessMember[];
    title?: string;
    emptyLabel?: string;
    closeLabel?: string;
    footer?: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
declare const WorkspaceProjectAccessPopover: React__default.FC<WorkspaceProjectAccessPopoverProps>;

/**
 * Converts structured session usage metrics into the canonical 6-row order
 * from Variant A (`Worked`, `Steps`, `Tokens in`, `Cache`, `Tokens out`, `Credits`).
 */
declare function buildWorkspaceMetricRows(metrics: WorkspaceUsageMetrics, labels?: WorkspaceUsageMetricLabels): WorkspaceMetricRow[];
interface WorkspaceSpentControlProps {
    /** Short formatted credits spent value shown on the topbar trigger (e.g. "12.4"). */
    creditsShort: string;
    /** Optional suffix word next to the value (default: "spent"; pass "" to show number only). */
    label?: string;
    /** Explicit metric rows to display inside the popover. Takes precedence over `metrics`. */
    rows?: readonly WorkspaceMetricRow[];
    /** Convenience structured metrics converted via `buildWorkspaceMetricRows`. */
    metrics?: WorkspaceUsageMetrics;
    /** i18n labels when using `metrics`. */
    metricLabels?: WorkspaceUsageMetricLabels;
    /** Optional footer slot inside the popover (e.g. Share button), separated by a subtle divider. */
    footer?: React__default.ReactNode;
    /** Hover open delay in ms (default: 160). Set 0 to open immediately on hover. */
    hoverOpenDelay?: number;
    /** Hover close delay in ms (default: 180). */
    hoverCloseDelay?: number;
    /** Optional controlled open state. */
    open?: boolean;
    /** Initial open state for uncontrolled mode (handy for previews/tests). */
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    ariaLabel?: string;
    popoverAriaLabel?: string;
    className?: string;
    popoverClassName?: string;
    'data-testid'?: string;
}
/**
 * Canonical Topbar Spent control (Variant A):
 * Gold coin icon (--imp-ws-gold) + short credits counter + hover / click-pin usage popover
 * synchronized via `useExclusivePopover` so strictly one popover stays open across the app.
 */
declare const WorkspaceSpentControl: React__default.FC<WorkspaceSpentControlProps>;
type WorkspaceTopbarSpentProps = WorkspaceSpentControlProps;
/** Canonical alias for `WorkspaceSpentControl`. */
declare const WorkspaceTopbarSpent: React__default.FC<WorkspaceSpentControlProps>;
interface WorkspaceSummaryMetricsProps {
    /** Explicit metric rows to render as cards. Takes precedence over `metrics`. */
    rows?: readonly WorkspaceMetricRow[];
    /** Convenience structured metrics converted via `buildWorkspaceMetricRows`. */
    metrics?: WorkspaceUsageMetrics;
    /** i18n labels when using `metrics`. */
    metricLabels?: WorkspaceUsageMetricLabels;
    /** Grid column count (default: 2). */
    columns?: 1 | 2;
    className?: string;
    'data-testid'?: string;
}
/**
 * Canonical 2-column metric cards grid for the top of WorkspaceRightDrawer (Summary).
 * Renders the exact same canonical usage metrics (`Worked`, `Steps`, `Tokens in`, `Cache`,
 * `Tokens out`, `Credits`) with gold coin semantic highlight on `Credits`.
 */
declare const WorkspaceSummaryMetrics: React__default.FC<WorkspaceSummaryMetricsProps>;

type WorkspaceRailPopoverVariant = 'default' | 'island';
interface WorkspaceRailPopoverProps {
    /** Controls visibility (default: true so it can also wrap content inside an external portal). */
    open?: boolean;
    /** Called on outside click, Escape, close button, or when another exclusive popover opens. */
    onClose?: () => void;
    /** Vertical anchor alignment relative to the left rail (`top` or `bottom`). */
    position?: WorkspaceRailPopoverPosition;
    /** Canonical width preset (`sm`: 280px / 256px island, `md`: 360px, `lg`: 440px). */
    size?: WorkspaceRailPopoverSize;
    /** Visual density preset: `default` (standard panel) or `island` (compact 256px hover island). */
    variant?: WorkspaceRailPopoverVariant;
    /** Positions the popover beside the left rail automatically; set false when positioned by an external portal. */
    floating?: boolean;
    /** Render into `document.body` via React portal when floating in browser environments. */
    portal?: boolean;
    /** Optional trigger element ref excluded from outside-click detection (and used when `alignToAnchor` is true). */
    anchorRef?: React__default.RefObject<HTMLElement | null>;
    /** Direct trigger element (alternative to `anchorRef`) for precise anchor-relative positioning. */
    anchorEl?: HTMLElement | null;
    /** Align beside `anchorEl` / `anchorRef` (right + 10px, bottom-aligned, viewport-clamped — 4173 parity). */
    alignToAnchor?: boolean;
    /** Join the global one-popover-at-a-time bus (default: true when `onClose` is provided). */
    exclusive?: boolean;
    /** Diagnostic name passed to `useExclusivePopover`. */
    exclusiveName?: string;
    /** Optional custom header node; overrides `title` / `headerActions`. */
    header?: React__default.ReactNode;
    /** Standard header title. */
    title?: React__default.ReactNode;
    /** Actions rendered on the right side of the standard header. */
    headerActions?: React__default.ReactNode;
    /** Shows a canonical close button in the standard header when `onClose` is provided. */
    showCloseButton?: boolean;
    closeLabel?: string;
    /** Optional footer slot. */
    footer?: React__default.ReactNode;
    ariaLabel?: string;
    role?: 'dialog' | 'menu' | 'region';
    onPointerEnter?: React__default.PointerEventHandler<HTMLDivElement>;
    onPointerLeave?: React__default.PointerEventHandler<HTMLDivElement>;
    children: React__default.ReactNode;
    className?: string;
    style?: React__default.CSSProperties;
    'data-testid'?: string;
}
/**
 * Canonical Rail Popover Container (`WorkspaceRailPopover`).
 *
 * Renders the floating elevated popover shell anchored beside the left rail,
 * while accepting arbitrary inner content (`children`) or structured island slots
 * (`WorkspacePopoverHeader`, `WorkspacePopoverMeta`, `WorkspacePopoverActions`, etc.).
 */
declare const WorkspaceRailPopover: React__default.FC<WorkspaceRailPopoverProps>;
interface WorkspacePopoverHeaderProps {
    title: React__default.ReactNode;
    value?: React__default.ReactNode;
    valueTone?: 'default' | 'gold' | 'accent';
    className?: string;
}
declare const WorkspacePopoverHeader: React__default.FC<WorkspacePopoverHeaderProps>;
declare const WorkspacePopoverMeta: React__default.FC<{
    children: React__default.ReactNode;
    className?: string;
}>;
declare const WorkspacePopoverMetaRow: React__default.FC<{
    label: React__default.ReactNode;
    value: React__default.ReactNode;
    className?: string;
}>;
declare const WorkspacePopoverDivider: React__default.FC<{
    className?: string;
}>;
declare const WorkspacePopoverActions: React__default.FC<{
    children: React__default.ReactNode;
    className?: string;
}>;
interface WorkspacePopoverActionProps extends React__default.ButtonHTMLAttributes<HTMLButtonElement> {
    selected?: boolean;
    danger?: boolean;
    leading?: React__default.ReactNode;
    trailing?: React__default.ReactNode;
}
declare const WorkspacePopoverAction: React__default.FC<WorkspacePopoverActionProps>;
interface UseWorkspaceHoverPopoverOptions<K extends string> {
    /** Delay before opening on mouse hover (default: 90ms — 4173 parity). */
    openDelayMs?: number;
    /** Delay before closing after pointer leaves trigger/popover (default: 160ms — 4173 parity). */
    closeDelayMs?: number;
    /** Optional callback invoked whenever a popover opens (via hover or click). */
    onOpen?: (kind: K) => void;
}
interface WorkspaceHoverPopoverController<K extends string> {
    openKind: K | null;
    pinnedKind: K | null;
    anchorEl: HTMLElement | null;
    open: (kind: K, anchor?: HTMLElement | null, pin?: boolean) => void;
    togglePin: (kind: K, anchor?: HTMLElement | null) => void;
    close: () => void;
    getTriggerProps: (kind: K) => {
        onPointerEnter: (e: React__default.PointerEvent<HTMLElement>) => void;
        onPointerLeave: (e: React__default.PointerEvent<HTMLElement>) => void;
    };
    getPopoverProps: (kind: K) => {
        onPointerEnter: () => void;
        onPointerLeave: () => void;
    };
}
declare function useWorkspaceHoverPopover<K extends string>(options?: UseWorkspaceHoverPopoverOptions<K>): WorkspaceHoverPopoverController<K>;

interface WorkspacePointerDragItem {
    type: 'item' | 'project';
    id: string;
    /** Item kind (e.g. 'chat', 'automation', 'orchestra', 'agent') when `type === 'item'`. */
    kind?: string;
    /** Origin drop-zone identifier (e.g. 'project:p1' or 'section:chats'). */
    originZoneId: string;
}
interface WorkspacePointerDropResult {
    dragged: WorkspacePointerDragItem;
    /** Non-null when dropped onto a different valid `[data-drop-zone]` container. */
    targetZoneId: string | null;
    /** Target sibling item/project ID if dropped over a specific row. */
    targetSiblingId: string | null;
    /** Insertion position relative to `targetSiblingId` (`before` | `after`). */
    position: 'before' | 'after';
}
interface StartWorkspacePointerDragOptions {
    event: React__default.PointerEvent<HTMLElement>;
    /** The visible row element being dragged (used to build the floating `.imp-ws-drag-ghost`). */
    rowEl: HTMLElement;
    /** The reorderable unit element (usually `rowEl` for items, or `.imp-ws-project-block` for projects). */
    unitEl: HTMLElement;
    /** Scrollable sidebar container (`[data-testid="ws-sidebar-scroll"]` or `.imp-ws-sidebar-scroll`). */
    scrollContainerEl: HTMLElement | null;
    item: WorkspacePointerDragItem;
    /** Predicate deciding whether another `[data-drop-zone]` element accepts this dragged item. */
    canDropInZone?: (targetZoneId: string, dragged: WorkspacePointerDragItem) => boolean;
    /** Called once when the user releases the pointer over a valid target. */
    onCommit: (result: WorkspacePointerDropResult) => void;
    /** Movement threshold in px before activating drag (default: 5 — exact 4173 parity). */
    thresholdPx?: number;
    /** Render compact square ghost (e.g. for rail / top-nav icons). */
    compactGhost?: boolean;
}
/**
 * Canonical Imperal Design System pointer-event drag-and-drop controller for Sidebar items
 * and projects (1-to-1 parity with 4173 reference):
 *  - 5px pointer threshold before starting drag (preserves clicks & double-click rename)
 *  - Cloned floating `.imp-ws-drag-ghost` rotated `1.4deg` scaled `1.02`
 *  - Dimmed `.is-drag-source` (opacity 0.28)
 *  - Emerald `.is-drop-zone-valid` & `.is-drop-zone-over` outlines for cross-zone targets
 *  - Crisp `.drop-before` / `.drop-after` insertion bars inside both own and cross-zone lists
 *  - 32px edge auto-scroll at ±9px/frame inside the sidebar scroll container
 *  - Escape / blur / pointercancel safe abort + post-drag click suppression
 */
declare function startWorkspacePointerDrag(options: StartWorkspacePointerDragOptions): void;

interface WorkspaceChatOutlineProps {
    /** Heading / prompt entries rendered in the compact bar track and expanded panel. */
    items: readonly WorkspaceOutlineItem[];
    /** Currently active item id (highlights bar and bolds row). */
    activeId?: string;
    /** Called when the user selects an outline entry to jump to a message/section. */
    onSelect?: (item: WorkspaceOutlineItem) => void;
    /** Controlled expanded state of the Google Docs-style left-docked panel. */
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    /** Optional Pinned Messages button rendered beside the Outline toggle (1420 / 4173 parity). */
    pinnedCount?: number;
    pinsActive?: boolean;
    onTogglePins?: () => void;
    pinsLabel?: string;
    /** Optional built-in Pinned Library entries (renders docked Pins panel 1-to-1 with Desktop). */
    pins?: readonly WorkspaceOutlinePin[];
    /** Called when a pinned entry is clicked inside the docked Pins panel. */
    onSelectPin?: (pin: WorkspaceOutlinePin) => void;
    /** Called when the user removes a pin inside the docked Pins panel. */
    onRemovePin?: (pinId: string) => void;
    /** Accessible / visible header title when expanded. */
    title?: string;
    pinsTitle?: string;
    emptyPinsLabel?: string;
    removePinLabel?: string;
    openLabel?: string;
    closeLabel?: string;
    ariaLabel?: string;
    /** Optional explicit safe top offset (>= chat header height) overriding `--imp-ws-outline-top`. */
    topOffset?: number | string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Canonical Left-Docked Chat Outline & Pinned Library.
 *
 * - Collapsed mode: slim single-line vertical rail below the chat header containing
 *   Outline toggle, explicit separator, Pin toggle with badge, separator, and compact tick bars.
 *   Never overlaps chat text at rest and never shifts the chat column. Hovering or focusing a
 *   single tick floats a preview card ONLY for that one entry.
 * - Expanded mode: floating overlay panel with surface, border, and shadow (`--imp-ws-shadow-dialog`)
 *   docked strictly below the chat header (`--imp-ws-outline-top >= header height`), never shifting chat text.
 */
declare const WorkspaceChatOutline: React__default.FC<WorkspaceChatOutlineProps>;

interface WorkspaceTandemPopoverProps {
    open: boolean;
    onClose: () => void;
    agents: readonly WorkspaceTandemAgent[];
    value?: WorkspaceTandemConfig | null;
    onApply: (config: WorkspaceTandemConfig) => void;
    onUnpair?: () => void;
    /** Optional voice-dictation hook for the shared instructions field. */
    onVoiceInstructions?: () => void;
    voiceRecording?: boolean;
    /** Optional trigger element ref excluded from outside-click detection. */
    anchorRef?: React__default.RefObject<HTMLElement | null>;
    title?: string;
    searchPlaceholder?: string;
    instructionsLabel?: string;
    instructionsPlaceholder?: string;
    unpairLabel?: string;
    cancelLabel?: string;
    applyLabel?: string;
    emptyLabel?: string;
    voiceLabel?: string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Canonical Pair Another Agent (Tandem) Popover (Webbee Desktop UX `index.html`).
 * Synchronized with `useExclusivePopover` so strictly one popover stays open.
 */
declare const WorkspaceTandemPopover: React__default.FC<WorkspaceTandemPopoverProps>;

interface WorkspaceSecurityCenterProps extends Omit<WorkspaceRailPopoverProps, 'children' | 'title'> {
    title?: React__default.ReactNode;
    alerts: readonly WorkspaceSecurityAlert[];
    onApprove?: (alert: WorkspaceSecurityAlert) => void;
    onReject?: (alert: WorkspaceSecurityAlert) => void;
    onInspect?: (alert: WorkspaceSecurityAlert) => void;
    approveLabel?: string;
    rejectLabel?: string;
    emptyLabel?: string;
}
/**
 * Canonical Security Center Rail Popover (Webbee Desktop UX `index.html`).
 * Built on `WorkspaceRailPopover`, showing critical/warning/info approvals and alerts
 * paired with the pulsing red Security rail badge and `shieldWave` motion.
 */
declare const WorkspaceSecurityCenter: React__default.FC<WorkspaceSecurityCenterProps>;

export { DEFAULT_WORKSPACE_MODELS, DEFAULT_WORKSPACE_MODES, type StartWorkspacePointerDragOptions, type UseWorkspaceHoverPopoverOptions, WORKSPACE_PROJECT_SUBGROUP_ORDER, WORKSPACE_SECTION_ORDER, type WorkspaceAccessMember, WorkspaceActivityPulseIcon, type WorkspaceAddExistingItem, WorkspaceAddToProjectModal, type WorkspaceAddToProjectModalProps, WorkspaceAgentIcon, type WorkspaceAgentLocality, WorkspaceAttentionIcon, WorkspaceAutomationIcon, WorkspaceBellIcon, WorkspaceBoardIcon, type WorkspaceBreadcrumbItem, WorkspaceCacheIcon, WorkspaceChatIcon, WorkspaceChatOutline, type WorkspaceChatOutlineProps, WorkspaceChatThread, type WorkspaceChatThreadProps, WorkspaceChevronDownIcon, WorkspaceChevronRightIcon, WorkspaceChevronUpIcon, WorkspaceClockIcon, WorkspaceCloseIcon, WorkspaceCloudIcon, WorkspaceCoinIcon, type WorkspaceComposerGlowBehavior, type WorkspaceComposerGlowVariant, WorkspaceComposerIsland, type WorkspaceComposerIslandProps, type WorkspaceComposerPlacement, type WorkspaceComposerSendShortcut, type WorkspaceComposerSettingsExtraSlot, type WorkspaceComposerSettingsLabels, WorkspaceComposerSettingsPopover, type WorkspaceComposerSettingsPopoverProps, type WorkspaceComposerSettingsPreferences, type WorkspaceComposerTtsMode, type WorkspaceComposerVoiceLabels, type WorkspaceComposerVoiceState, type WorkspaceDropPosition, WorkspaceErrorTriangleIcon, type WorkspaceExistingItem, WorkspaceFolderIcon, WorkspaceFolderOpenIcon, WorkspaceHomeIcon, type WorkspaceHoverPopoverController, type WorkspaceIconProps, type WorkspaceItemKind, WorkspaceItemRow, type WorkspaceItemRowProps, type WorkspaceItemStatus, WorkspaceLeftTopBar, type WorkspaceLeftTopBarProps, WorkspaceLoaderIcon, WorkspaceMarketplaceIcon, WorkspaceMessage, type WorkspaceMessageProps, type WorkspaceMetricIconKind, type WorkspaceMetricRow, WorkspaceMicIcon, WorkspaceModal, type WorkspaceModalProps, type WorkspaceModeOption, type WorkspaceModelOption, WorkspaceMonitorIcon, WorkspaceOrchestraIcon, WorkspaceOutlineIcon, type WorkspaceOutlineItem, type WorkspaceOutlinePin, WorkspacePinIcon, WorkspacePlusIcon, type WorkspacePointerDragItem, type WorkspacePointerDropResult, WorkspacePopoverAction, type WorkspacePopoverActionProps, WorkspacePopoverActions, WorkspacePopoverDivider, WorkspacePopoverHeader, type WorkspacePopoverHeaderProps, WorkspacePopoverMeta, WorkspacePopoverMetaRow, WorkspaceProjectAccessPopover, type WorkspaceProjectAccessPopoverProps, type WorkspaceProjectEnvironment, WorkspaceProjectRow, type WorkspaceProjectRowProps, WorkspaceRail, WorkspaceRailAvatar, type WorkspaceRailAvatarProps, type WorkspaceRailBadgeTone, WorkspaceRailButton, type WorkspaceRailButtonProps, WorkspaceRailByoButton, type WorkspaceRailByoButtonProps, WorkspaceRailCredits, type WorkspaceRailCreditsProps, WorkspaceRailDivider, type WorkspaceRailMotion, WorkspaceRailPopover, type WorkspaceRailPopoverPosition, type WorkspaceRailPopoverProps, type WorkspaceRailPopoverSize, type WorkspaceRailPopoverVariant, type WorkspaceRailProps, WorkspaceReturnIcon, WorkspaceRightDrawer, type WorkspaceRightDrawerProps, WorkspaceRightDrawerToggleIcon, WorkspaceSearchIcon, type WorkspaceSearchItem, WorkspaceSearchModal, type WorkspaceSearchModalProps, type WorkspaceSearchResult, type WorkspaceSectionId, type WorkspaceSecurityAlert, WorkspaceSecurityCenter, type WorkspaceSecurityCenterProps, WorkspaceSendIcon, WorkspaceSettingsIcon, WorkspaceShareIcon, type WorkspaceShareRole, WorkspaceShell, type WorkspaceShellProps, WorkspaceShieldIcon, WorkspaceSidebarHeader, type WorkspaceSidebarHeaderProps, WorkspaceSidebarScroll, type WorkspaceSidebarScrollProps, WorkspaceSidebarSection, type WorkspaceSidebarSectionProps, WorkspaceSidebarToggleIcon, WorkspaceSpaceIcon, WorkspaceSpentControl, type WorkspaceSpentControlProps, WorkspaceStageBody, type WorkspaceStageBodyProps, WorkspaceStepsIcon, WorkspaceStopIcon, WorkspaceStoppedCircleIcon, WorkspaceSubgroupHeader, type WorkspaceSubgroupHeaderProps, WorkspaceSummaryCard, type WorkspaceSummaryCardProps, WorkspaceSummaryMetrics, type WorkspaceSummaryMetricsProps, WorkspaceSummarySection, type WorkspaceSummarySectionProps, type WorkspaceTandemAgent, type WorkspaceTandemConfig, WorkspaceTandemIcon, WorkspaceTandemPopover, type WorkspaceTandemPopoverProps, WorkspaceTokensInIcon, WorkspaceTokensOutIcon, type WorkspaceTopNavTab, WorkspaceTopbar, type WorkspaceTopbarProps, WorkspaceTopbarSpent, type WorkspaceTopbarSpentProps, WorkspaceTrashIcon, type WorkspaceUsageMetricLabels, type WorkspaceUsageMetrics, WorkspaceUsersIcon, WorkspaceVoiceEqualizer, type WorkspaceVoiceEqualizerProps, WorkspaceVolumeIcon, WorkspaceVolumeOffIcon, buildWorkspaceMetricRows, renderItemKindIcon, renderMetricIcon, renderProjectEnvironmentIcon, renderSectionIcon, resampleVoiceBands, startWorkspacePointerDrag, useWorkspaceHoverPopover };
