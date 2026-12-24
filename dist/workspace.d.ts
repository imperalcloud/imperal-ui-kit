import React__default, { ReactNode } from 'react';
export { u as useExclusivePopover } from './popover-ZZI_kpNM.js';

/** Five canonical sidebar sections (Files intentionally excluded per Variant A + Sidebar Vlad v4). */
type WorkspaceSectionId = 'chats' | 'agents' | 'projects' | 'automations' | 'orchestra';
/** Item types rendered inside global sections and project subgroups (4 non-project kinds). */
type WorkspaceItemKind = 'chat' | 'agent' | 'automation' | 'orchestra';
/** Canonical subgroup order inside an expanded project. */
declare const WORKSPACE_PROJECT_SUBGROUP_ORDER: readonly WorkspaceItemKind[];
/** Canonical top-level sidebar section order (5 sections, no Files). */
declare const WORKSPACE_SECTION_ORDER: readonly WorkspaceSectionId[];
/**
 * Live status for sidebar items.
 * Priority rule: `error` overrides `unseen` and `working`.
 */
type WorkspaceItemStatus = 'idle' | 'working' | 'unseen' | 'error';
/** Project execution environment icon slot (optional). */
type WorkspaceProjectEnvironment = 'cloud' | 'local';
/** Drag-and-drop drop indicator position relative to a row or folder target. */
type WorkspaceDropPosition = 'before' | 'after' | 'inside' | null;
/** Badge tone on left rail buttons. */
type WorkspaceRailBadgeTone = 'activity' | 'notifications' | 'neutral';
/** Motion preset for left rail buttons. */
type WorkspaceRailMotion = 'none' | 'ecg' | 'bell-rattle';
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
/** Canonical glow color palette for WorkspaceComposerIsland. */
type WorkspaceComposerGlowVariant = 'default' | 'tier';
/** Canonical activation behavior for WorkspaceComposerIsland focus/hover/ambient glow. */
type WorkspaceComposerGlowBehavior = 'focus' | 'hover-focus' | 'ambient';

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
declare function renderMetricIcon(kind: WorkspaceMetricIconKind, size?: number): React__default.ReactNode;
declare function renderSectionIcon(section: WorkspaceSectionId, size?: number, open?: boolean): React__default.ReactNode;
declare function renderItemKindIcon(kind: WorkspaceItemKind, size?: number): React__default.ReactNode;
declare function renderProjectEnvironmentIcon(env: WorkspaceProjectEnvironment, size?: number): React__default.ReactNode;

interface WorkspaceShellProps {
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

interface WorkspaceRailProps {
    /** Top navigation icons (Home, Activity, Notifications, Security Center, Marketplace). */
    top?: React__default.ReactNode;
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
 * pulsing Activity/Notifications badges, gold Credits icon, and BYO LLM text.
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
    /** Badge visual tone + pulse animation. */
    badgeVariant?: 'activity' | 'notifications';
    /** Enables subtle bell-rattle motion when unread notifications are present. */
    bellRattle?: boolean;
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
    label?: string;
    tooltip?: string;
    active?: boolean;
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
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
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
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
    onClick?: (e: React__default.MouseEvent<HTMLButtonElement>) => void;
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
    errorTooltip?: string;
    renameLabel?: string;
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

interface WorkspaceRailPopoverProps {
    /** Controls visibility (default: true so it can also wrap content inside an external portal). */
    open?: boolean;
    /** Called on outside click, Escape, close button, or when another exclusive popover opens. */
    onClose?: () => void;
    /** Vertical anchor alignment relative to the left rail (`top` or `bottom`). */
    position?: WorkspaceRailPopoverPosition;
    /** Canonical width preset (`sm`: 280px, `md`: 360px, `lg`: 440px). */
    size?: WorkspaceRailPopoverSize;
    /** Positions the popover beside the left rail automatically; set false when positioned by an external portal. */
    floating?: boolean;
    /** Optional trigger element ref excluded from outside-click detection. */
    anchorRef?: React__default.RefObject<HTMLElement | null>;
    /** Join the global one-popover-at-a-time bus (default: true when `onClose` is provided). */
    exclusive?: boolean;
    /** Diagnostic name passed to `useExclusivePopover`. */
    exclusiveName?: string;
    /** Optional custom header node; overrides `title` / `headerActions`. */
    header?: React__default.ReactNode;
    /** Standard header title rendered when `header` is not provided. */
    title?: React__default.ReactNode;
    /** Optional right-aligned actions in the standard header. */
    headerActions?: React__default.ReactNode;
    /** Renders a close button in the standard header when `onClose` is provided (default: false). */
    showCloseButton?: boolean;
    closeLabel?: string;
    /** Optional footer slot pinned below the scrollable body. */
    footer?: React__default.ReactNode;
    /** ARIA role (default: 'dialog'). */
    role?: React__default.AriaRole;
    ariaLabel?: string;
    children: React__default.ReactNode;
    className?: string;
    bodyClassName?: string;
    style?: React__default.CSSProperties;
    'data-testid'?: string;
}
/**
 * Canonical rich popover container for left-rail panels (Activity, Notifications,
 * Security Center, BYOLLM, Account) shared 1-to-1 across Webbee Desktop and Web Panel.
 * Enforces canonical 12px inner padding, radius, elevated surface, border, and dialog shadow.
 */
declare const WorkspaceRailPopover: React__default.FC<WorkspaceRailPopoverProps>;

export { DEFAULT_WORKSPACE_MODELS, DEFAULT_WORKSPACE_MODES, WORKSPACE_PROJECT_SUBGROUP_ORDER, WORKSPACE_SECTION_ORDER, type WorkspaceAccessMember, WorkspaceActivityPulseIcon, type WorkspaceAddExistingItem, WorkspaceAddToProjectModal, type WorkspaceAddToProjectModalProps, WorkspaceAgentIcon, WorkspaceAutomationIcon, WorkspaceBellIcon, WorkspaceBoardIcon, type WorkspaceBreadcrumbItem, WorkspaceCacheIcon, WorkspaceChatIcon, WorkspaceChatThread, type WorkspaceChatThreadProps, WorkspaceChevronDownIcon, WorkspaceChevronRightIcon, WorkspaceChevronUpIcon, WorkspaceClockIcon, WorkspaceCloseIcon, WorkspaceCloudIcon, WorkspaceCoinIcon, type WorkspaceComposerGlowBehavior, type WorkspaceComposerGlowVariant, WorkspaceComposerIsland, type WorkspaceComposerIslandProps, type WorkspaceDropPosition, WorkspaceErrorTriangleIcon, type WorkspaceExistingItem, WorkspaceFolderIcon, WorkspaceFolderOpenIcon, WorkspaceHomeIcon, type WorkspaceIconProps, type WorkspaceItemKind, WorkspaceItemRow, type WorkspaceItemRowProps, type WorkspaceItemStatus, WorkspaceMarketplaceIcon, WorkspaceMessage, type WorkspaceMessageProps, type WorkspaceMetricIconKind, type WorkspaceMetricRow, WorkspaceMicIcon, WorkspaceModal, type WorkspaceModalProps, type WorkspaceModeOption, type WorkspaceModelOption, WorkspaceMonitorIcon, WorkspaceOrchestraIcon, WorkspacePlusIcon, WorkspaceProjectAccessPopover, type WorkspaceProjectAccessPopoverProps, type WorkspaceProjectEnvironment, WorkspaceProjectRow, type WorkspaceProjectRowProps, WorkspaceRail, WorkspaceRailAvatar, type WorkspaceRailAvatarProps, type WorkspaceRailBadgeTone, WorkspaceRailButton, type WorkspaceRailButtonProps, WorkspaceRailByoButton, type WorkspaceRailByoButtonProps, WorkspaceRailCredits, type WorkspaceRailCreditsProps, WorkspaceRailDivider, type WorkspaceRailMotion, WorkspaceRailPopover, type WorkspaceRailPopoverPosition, type WorkspaceRailPopoverProps, type WorkspaceRailPopoverSize, type WorkspaceRailProps, WorkspaceRightDrawer, type WorkspaceRightDrawerProps, WorkspaceRightDrawerToggleIcon, WorkspaceSearchIcon, type WorkspaceSearchItem, WorkspaceSearchModal, type WorkspaceSearchModalProps, type WorkspaceSearchResult, type WorkspaceSectionId, WorkspaceSendIcon, WorkspaceSettingsIcon, WorkspaceShareIcon, WorkspaceShell, type WorkspaceShellProps, WorkspaceShieldIcon, WorkspaceSidebarHeader, type WorkspaceSidebarHeaderProps, WorkspaceSidebarScroll, type WorkspaceSidebarScrollProps, WorkspaceSidebarSection, type WorkspaceSidebarSectionProps, WorkspaceSidebarToggleIcon, WorkspaceSpentControl, type WorkspaceSpentControlProps, WorkspaceStageBody, type WorkspaceStageBodyProps, WorkspaceStepsIcon, WorkspaceStopIcon, WorkspaceSubgroupHeader, type WorkspaceSubgroupHeaderProps, WorkspaceSummaryCard, type WorkspaceSummaryCardProps, WorkspaceSummaryMetrics, type WorkspaceSummaryMetricsProps, WorkspaceSummarySection, type WorkspaceSummarySectionProps, WorkspaceTokensInIcon, WorkspaceTokensOutIcon, WorkspaceTopbar, type WorkspaceTopbarProps, WorkspaceTopbarSpent, type WorkspaceTopbarSpentProps, type WorkspaceUsageMetricLabels, type WorkspaceUsageMetrics, WorkspaceUsersIcon, buildWorkspaceMetricRows, renderItemKindIcon, renderMetricIcon, renderProjectEnvironmentIcon, renderSectionIcon };
