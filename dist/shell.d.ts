import * as React from 'react';
import React__default from 'react';
import { N as NavSection, D as DesktopEnabledModules, U as UserAccount, a as DesktopSettings, W as WorkspaceProject, C as CloudByollmConfig, M as McpServerConfig, E as ExtensionApp, I as InstalledExtensionItem, b as MarketplaceCategoryCount } from './index-Bzuu4Obf.js';
export { H as HiveAtmosphere, a as HiveAtmosphereProps } from './HiveAtmosphere-B-psmej5.js';
export { B as BellChangeEvent, a as BellNotification, b as BellSource, c as BellTarget, N as NotificationBell, T as TextProvider, d as TextSource, e as TxParams, r as relativeTime, s as setTextSource } from './text-B1ecsHBA.js';
import { UINode } from './types-public.js';

type Attrs = Record<string, string>;
interface HeaderBarProps {
    /** the left cluster: app menu, version, where you are */
    left: React__default.ReactNode;
    /** the right cluster: updates, who answers, the tray */
    right: React__default.ReactNode;
    rootRef?: React__default.Ref<HTMLDivElement>;
    /** the host's own window markers: the frame, the places that drag the window, the places that must not */
    frameAttrs?: Attrs;
    dragAttrs?: Attrs;
    noDragAttrs?: Attrs;
}
/**
 * The top bar's frame (kit-ready, owner 12-16 "one ecosystem"): left cluster, a free middle to grab the window by,
 * right cluster. What sits in the clusters, and how a window is dragged on this system, is the host's.
 */
declare const HeaderBar: React__default.FC<HeaderBarProps>;

interface NavRailProps {
    /** the apps pinned by hand, in their order (the host resolves the account's pins against what is installed) */
    pinnedApps: Array<{
        id: string;
        name: string;
    }>;
    /** the pinned app open now, if any */
    activeAppId?: string | null;
    /** the Start launcher is open */
    startOpen: boolean;
    /** Start's key on this system (⌘K on a Mac, Ctrl+K elsewhere) */
    startShortcut: string;
    onHome: () => void;
    onOpenApp: (appId: string) => void;
    onToggleStart: () => void;
    /** the mark on Start: an agency's own logo on a white-label host; the Imperal mark when left out */
    startMark?: React__default.ReactNode;
    /** Start's tooltip name next to that mark (an agency's name); "Start" when left out */
    startLabel?: string;
}
/**
 * The rail as in the Panel (owner 12-16): Home on top, then only the apps pinned by hand, Start at the bottom.
 * Presentational (kit-ready, owner 12-16 "one ecosystem"): the host says what is pinned and what each press does.
 */
declare const NavRail: React__default.FC<NavRailProps>;

interface DesktopNavItem {
    id: NavSection;
    labelKey: string;
    shortcut: string;
    group: 'space' | 'ecosystem';
    moduleKey?: keyof DesktopEnabledModules;
}
declare const DESKTOP_NAV_ITEMS: DesktopNavItem[];
interface DesktopWalletSummary {
    balance: number;
    plan: string;
    status: string;
    cap: number;
    included_tokens: number;
}
interface DesktopShellContextValue {
    user: UserAccount;
    wallet?: DesktopWalletSummary | null;
    refreshWallet?: () => Promise<void>;
    settings: DesktopSettings;
    resolvedTheme: 'dark' | 'light';
    activeNav: NavSection;
    setActiveNav: (nav: NavSection) => void;
    activeExtAppId?: string | null;
    openExtApp?: (appId: string) => void;
    /** pin an app to the rail or unpin it - the account's pinned_apps, as in the Panel (lib/pinnedApps) */
    togglePinnedApp?: (appId: string) => Promise<void>;
    startLauncherOpen?: boolean;
    setStartLauncherOpen?: React__default.Dispatch<React__default.SetStateAction<boolean>>;
    toggleStartLauncher?: () => void;
    openBilling?: () => void;
    openWizard?: () => void;
    openSettingsSection?: (section: 'account' | 'ai' | 'devices' | 'appearance' | 'voice' | 'machine' | 'connection' | 'servers') => void;
    settingsSection?: 'account' | 'ai' | 'devices' | 'appearance' | 'voice' | 'machine' | 'connection' | 'servers';
    hintVisible?: boolean;
    onToggleHint?: () => void;
    onDismissHint?: () => void;
    mobileNavOpen: boolean;
    setMobileNavOpen: React__default.Dispatch<React__default.SetStateAction<boolean>>;
    activeProject: WorkspaceProject | null;
    setActiveProject: (project: WorkspaceProject | null) => void;
    agentStatus: {
        running: boolean;
        waiting: boolean;
    };
    setAgentStatus: (status: {
        running: boolean;
        waiting: boolean;
    }) => void;
    newChatSignal: number;
    triggerNewChat: () => void;
    onToggleTheme: () => void;
    onToggleSidebar: () => void;
    onOpenCloudPanel: () => void;
    onSaveSettings: (next: DesktopSettings) => Promise<void>;
    onPatchSettings: (patch: Partial<DesktopSettings>) => void;
    onResetSettings: () => Promise<void>;
    onLogout: () => void;
    cloudByollm?: CloudByollmConfig | null;
    setCloudByollm?: React__default.Dispatch<React__default.SetStateAction<CloudByollmConfig | null>>;
    mcpServers: McpServerConfig[];
    setMcpServers: React__default.Dispatch<React__default.SetStateAction<McpServerConfig[]>>;
    apps: ExtensionApp[];
    setApps: React__default.Dispatch<React__default.SetStateAction<ExtensionApp[]>>;
    activeSessionId?: string | null;
    setActiveSessionId?: (sessionId: string | null) => void;
    orchestraFooter?: React__default.ReactNode;
}
declare const DesktopShellProvider: React__default.FC<{
    value: DesktopShellContextValue;
    children: React__default.ReactNode;
}>;
declare function useDesktopShell(): DesktopShellContextValue;
declare function useOptionalDesktopShell(): DesktopShellContextValue | null;

/** Where the launcher's data comes from: the host's (the desktop through its own commands, the panel through the
 *  gateway) - the launcher itself calls nothing (kit-ready, owner 12-16 "one ecosystem"). */
interface StartLauncherSource {
    /** the person's installed apps */
    loadInstalled: () => Promise<InstalledExtensionItem[]>;
    /** one page of the store, most installed first */
    loadStorePage: (page: number, perPage: number) => Promise<{
        apps?: ExtensionApp[];
        total?: number;
    }>;
    /** install an app for the person */
    install: (appId: string) => Promise<unknown>;
}
/** Exactly what the launcher reads from its host. The desktop's shell context satisfies it as it is; another host
 *  (the Panel) passes its own, with no desktop settings, projects or servers to fake. */
type StartLauncherHost = Pick<DesktopShellContextValue, 'apps' | 'setApps' | 'resolvedTheme' | 'startLauncherOpen' | 'setStartLauncherOpen' | 'openExtApp' | 'togglePinnedApp' | 'setActiveNav'> & {
    /** only the pins are read; the desktop's full user fits as it is */
    user: {
        pinned_apps?: string[] | null;
    } | null;
} & Partial<Pick<DesktopShellContextValue, 'openBilling' | 'triggerNewChat' | 'onToggleTheme' | 'onOpenCloudPanel' | 'openSettingsSection'>>;
/** The launcher's built-in actions, by id: a host may keep only some of them (StartLauncher `actions`). */
type StartLauncherActionId = 'new-chat' | 'nav-conversations' | 'nav-agents' | 'nav-apps' | 'nav-automations' | 'nav-billing' | 'nav-settings' | 'nav-servers' | 'toggle-theme' | 'open-panel';
interface StartLauncherProps {
    source: StartLauncherSource;
    /** the built-in actions this host has, in the launcher's order; all when left out */
    actions?: StartLauncherActionId[];
    /** show the actions' key hints: only a host that binds those keys (the desktop) shows them; true when left out */
    shortcuts?: boolean;
    /** this surface's own words for an action's description (the Panel has no local agents, for one) */
    descriptions?: Partial<Record<StartLauncherActionId, string>>;
    /** this surface's own words for an action's title (the Panel's chats are just "Conversations") */
    titles?: Partial<Record<StartLauncherActionId, string>>;
    /** this surface's name for the group of its own actions and system apps; "System & Desktop" when left out */
    systemLabel?: string;
}
/** Gives the launcher a narrow host without a whole DesktopShellProvider. */
declare const StartLauncherHostProvider: React__default.FC<{
    value: StartLauncherHost;
    children: React__default.ReactNode;
}>;
declare const StartLauncher: React__default.FC<StartLauncherProps>;

interface RailTooltipProps {
    label: string;
    shortcut?: string;
    description?: string;
    side?: 'right' | 'top' | 'bottom';
    children: React__default.ReactElement;
}
/**
 * Lightweight hover/focus hint styled with Imperal UI Kit tooltip tokens
 * (`--imp-tooltip-*`, `.tooltip-pad`). Renders via a portal at fixed viewport
 * coordinates so it is never clipped by a narrow scrollable sidebar rail.
 */
declare const RailTooltip: React__default.FC<RailTooltipProps>;

/**
 * The one icon of an installed app (extension), everywhere in the desktop: the rail's pins, the Start launcher and
 * the kit's app icons (ImperalUIProvider appIconRenderer). Drawn as the Panel draws it (lib/appIconSvg): the store's
 * SVG inline, coloured by the theme's text - light in the dark theme, dark in the light one (owner 12-16). The app's
 * initials when it has no icon.
 */
declare function AppIcon({ appId, name, className, fallbackClassName, }: {
    appId: string;
    name?: string;
    className?: string;
    fallbackClassName?: string;
}): React.JSX.Element;

interface ImperalLogoProps {
    className?: string;
    size?: number;
    title?: string;
}
/**
 * Official Imperal geometric mark (exact paths from imperal.io/public/imperal-logo.svg).
 * Uses currentColor so it adapts cleanly across dark/light themes and primary buttons.
 */
declare const ImperalLogo: React__default.FC<ImperalLogoProps>;
interface WebbeeLogoProps {
    className?: string;
    alt?: string;
}
/**
 * Official Webbee Desktop app icon (from public/icons/webbee.png).
 */
declare const WebbeeLogo: React__default.FC<WebbeeLogoProps>;

interface PortalStageProps {
    /** 'splash' = full-height centered loading/welcome entrance; 'auth' = scrollable centered sign-in card stage. */
    variant?: 'splash' | 'auth';
    /** Passed to HiveAtmosphere; defaults to 'rich' for 'splash' and 'calm' for 'auth'. */
    density?: 'calm' | 'rich';
    /** 'fixed' fills the viewport; 'absolute' fills the nearest positioned container (useful for previews/embeds). */
    position?: 'fixed' | 'absolute';
    /** Soft radial focus veil behind auth cards; defaults to true for 'auth' and false for 'splash'. */
    veil?: boolean;
    /** Optional top bar slot (e.g. desktop frameless drag region / macOS titlebar spacer). */
    header?: React__default.ReactNode;
    /** Quiet brand footnote at the bottom of the stage. Defaults to "© Imperal, Inc."; pass null or false to omit. */
    footnote?: React__default.ReactNode;
    children?: React__default.ReactNode;
    className?: string;
    bodyClassName?: string;
    'data-testid'?: string;
}
/**
 * Canonical Lit Hive entrance stage (Loading / Welcome / Login) shared across imperal.io,
 * Web Panel, Webbee Desktop, and Mobile.
 *
 * Always establishes a self-contained dark obsidian scope (`data-theme="dark"`) backed by
 * `@imperal/design-tokens` v0.11.1+ nested-dark rules so host light themes never leak into
 * Lit Hive screens, cards, inputs, or hairlines.
 */
declare const PortalStage: React__default.FC<PortalStageProps>;
interface PortalLoaderProps {
    /** Outer diameter of the hexagonal loader in px (default: 168). */
    size?: number;
    /** Imperal mark size in px (default: scaled proportionally from 72px at size=168). */
    logoSize?: number;
    /** Accessible title for the Imperal mark (default: "Imperal"). */
    title?: string;
    className?: string;
    'data-testid'?: string;
}
/**
 * Canonical Lit Hive hexagonal entrance loader: the Imperal mark inside a flat-top hexagon
 * with dual counter-orbiting blue->honey light beams and a breathing core glow.
 * Pure SVG + CSS (compositor only), respects `prefers-reduced-motion`.
 */
declare const PortalLoader: React__default.FC<PortalLoaderProps>;
interface PortalDotsProps {
    className?: string;
    'data-testid'?: string;
}
/** Three-dot pulsing activity indicator paired with PortalStatus (replaces generic spinners). */
declare const PortalDots: React__default.FC<PortalDotsProps>;
interface PortalStatusProps {
    children: React__default.ReactNode;
    /** Append animated PortalDots after the status copy. */
    dots?: boolean;
    /** Secondary / lower-emphasis status styling. */
    muted?: boolean;
    className?: string;
    'data-testid'?: string;
}
/** Single-line Lit Hive status row rendered beneath PortalLoader. */
declare const PortalStatus: React__default.FC<PortalStatusProps>;
interface PortalCardProps {
    children: React__default.ReactNode;
    /** Render the 1px hive-blue -> honey top rim accent (default: true). */
    showRim?: boolean;
    /** Suppress HiveAtmosphere global pointer glow while hovering the card (default: true). */
    suppressGlobalGlow?: boolean;
    className?: string;
    'data-testid'?: string;
}
/** Frosted obsidian glass card for Lit Hive welcome/login screens, self-scoped to dark tokens. */
declare const PortalCard: React__default.FC<PortalCardProps>;
interface PortalEmblemProps {
    /** Outer container size in px (default: 72). */
    size?: number;
    /** Imperal mark size in px (default: 52). */
    logoSize?: number;
    /** Accessible title for the default Imperal mark. */
    title?: string;
    /** Optional custom emblem content replacing the default ImperalLogo. */
    children?: React__default.ReactNode;
    className?: string;
    'data-testid'?: string;
}
/** Glowing Imperal emblem header used at the top of PortalCard auth screens. */
declare const PortalEmblem: React__default.FC<PortalEmblemProps>;

/** "⌘K", "Ctrl+K", "⌘,", "Shift+Tab" -> the keys one by one. */
declare function splitShortcut(shortcut: string): string[];
/**
 * A shortcut as separate keys (owner 12-12: "две разные таблеточки, как две кнопки, а не текст в одной"):
 * ⌘ K, Ctrl K - each key its own small cap.
 */
declare const KeyCaps: React__default.FC<{
    shortcut: string;
    className?: string;
}>;

declare function useSectionOpen(id: string): [boolean, () => void];
/** The one action of a section header: an icon-only "+" (owner 12-16: one create action, not "📁 New" here,
 * "+ New" there and "+ Add" elsewhere; 12-18 v4: no text on the button). The label is its accessible name, the
 * title says it in full. It shows on header hover or keyboard focus, always on touch. */
interface SidebarSectionAction {
    label: string;
    title: string;
    onClick: () => void;
    testId?: string;
}
/**
 * v4 (12-18): no chevron at rest - a small up chevron shows only while an open header is hovered; a muted icon,
 * the title in body colour, no count badge (`count` is still accepted and ignored), the "+" on hover.
 */
declare const SidebarSectionHeader: React__default.FC<{
    icon?: React__default.ReactNode;
    title: string;
    hint?: string;
    /** accepted for older hosts; the v4 header shows no count */
    count?: number;
    open?: boolean;
    onToggle?: () => void;
    badge?: React__default.ReactNode;
    extra?: React__default.ReactNode;
    action?: SidebarSectionAction;
}>;
/** A divided block of a sidebar: a hairline above every section but the first with 10 px on both sides of it;
 * what is under the header starts 16 px in (the header itself stays at the edge). */
declare const sidebarSectionClass = "flex flex-col gap-0.5 py-2.5 ps-4 [&>.imp-sb-head]:-ms-4 border-t divide-hairline first:border-t-0 first:pt-1";
/** One row of a sidebar list (chat, agent, room): no box, radius 8, soft grey hover, a dark blue tint when chosen
 * (its text and type icon then near white). */
declare const sidebarRowClass: (active: boolean) => string;
/** A group label inside a project (AGENTS / AUTOMATIONS / CHATS ...): small spaced capitals, no line. */
declare const SidebarGroupLabel: React__default.FC<{
    label: string;
    title?: string;
}>;
/** What a sidebar section says when it is empty: quiet text, no frame. */
declare const sidebarEmptyClass = "px-2.5 py-1.5 text-xs text-subtle leading-relaxed";
/**
 * The top of every sidebar (Chats, Coworking, Agents): one primary action of the screen + small icon buttons.
 * Same height as the page bar on the right (PAGE_BAR_H), so both lines meet (owner 12-13: one layout, not a mix).
 */
declare const PAGE_BAR_H = "h-14";
declare const sidebarIconButtonClass = "h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg bg-card hover:bg-raised text-muted hover:text-body transition-colors disabled:opacity-50";
declare const SidebarTop: React__default.FC<{
    primary?: {
        label: string;
        icon?: React__default.ReactNode;
        title: string;
        onClick: () => void;
        testId?: string;
    };
    children?: React__default.ReactNode;
}>;
/** The bar on top of the work area right of a sidebar: title + one-line hint on the left, actions on the right. */
declare const PageBar: React__default.FC<{
    title: React__default.ReactNode;
    hint?: React__default.ReactNode;
    leading?: React__default.ReactNode;
    actions?: React__default.ReactNode;
}>;

/**
 * One project row for every list of projects (owner 12-12: "единый стиль"; 12-16: calm; 12-18: v4): folder, name,
 * who it is shared with - and on the right only + (a new chat or agent in it) and the gear (invite, rename, delete,
 * which asks first; the chats stay). Rename and the delete question live inside the row.
 * v4: no chevron - a click on the row opens or closes it (the folder is its keyboard door: a button with
 * aria-expanded), a click on the name selects it; + and the gear keep their place but show only on hover or focus.
 */
declare const ProjectRow: React__default.FC<{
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
}>;

/**
 * The kit's button for the app's own handlers. The kit's DButton runs only a node's `on_click` action: a node
 * without one renders a button that does nothing (owner 12-16: none of the project space's buttons worked).
 * This wrapper always gives it the action and routes it to `onPress`, so a kit button here can never be dead.
 */
declare const KitButton: React__default.FC<{
    id: string;
    label: string;
    onPress: () => void;
    icon?: string;
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    fullWidth?: boolean;
    disabled?: boolean;
}>;

/** the badge itself (kit-ready): the host says the state, how many messages wait, and what "check now" does */
declare const ConnectionBadgeView: React__default.FC<{
    state: 'online' | 'offline' | string;
    waiting: number;
    onCheck: () => void;
}>;

type CloudSyncState = 'cloud' | 'fallback' | 'error' | null | undefined;
/** One sync state for several stores (projects, access, files): the worst one wins, the first reason is shown. */
declare function combineSync(parts: Array<{
    mode: CloudSyncState;
    error?: string | null;
}>): {
    mode: CloudSyncState;
    error: string | null;
};
/**
 * The one cloud-sync status of the desktop (owner 12-12: "облачная синхронизация везде правильно"): the same words,
 * colours and meaning in Coworking, the access window and chat projects.
 * - synced: everything is in Imperal Cloud and on all the person's devices;
 * - not synced: kept on this device only, with the cloud's own reason, and it syncs by itself when the cloud answers;
 * - checking: while the first answer is on its way.
 */
declare const CloudSyncBadge: React__default.FC<{
    mode: CloudSyncState;
    error?: string | null;
    /** what is being synced, in words (a tx text) */
    what?: string;
    onRetry?: () => void;
    compact?: boolean;
    testId?: string;
}>;

/** An app's icon as the host loads it: the SVG markup (drawn in currentColor), loading, or none. */
type IconState = {
    status: 'loading';
} | {
    status: 'svg';
    svg: string;
} | {
    status: 'missing';
};
/**
 * The host's icon store (it fetches the store's SVG, once per app): `get` returns the icon's state now - the same
 * object while nothing changed - and `subscribe` calls back when it changes. The kit reads it with
 * useSyncExternalStore, so the host calls no hooks of its own inside it. Without one every app shows its initials.
 */
interface AppIconSource {
    get: (appId: string) => IconState;
    subscribe: (appId: string, onChange: () => void) => () => void;
}
declare const AppIconSourceContext: React.Context<AppIconSource>;
/**
 * The cleaned SVG markup, its root coloured by the text around it; null when nothing usable is left. The kit cleans
 * every icon itself before it is inlined, whatever the host did: no host can put a script into the page through it.
 */
declare function sanitizeAppIconSvg(text: string): string | null;
declare function useAppIconSvg(appId: string): IconState;

type LaunchpadTab = 'my_apps' | 'store';
interface LaunchpadDesktopAction {
    id: string;
    label: string;
    description: string;
    shortcut?: string;
    icon: 'chat' | 'coworking' | 'agents' | 'apps' | 'automations' | 'billing' | 'settings' | 'new_chat' | 'theme' | 'panel';
    keywords?: string[];
    onRun: () => void;
}
type LaunchpadItem = {
    kind: 'app';
    key: string;
    app: InstalledExtensionItem;
    categoryKey: string;
    categoryLabel: string;
} | {
    kind: 'system';
    key: string;
    action: LaunchpadDesktopAction;
    categoryKey: 'system';
    categoryLabel: string;
};
interface LaunchpadSection {
    id: string;
    title: string;
    kind: 'category' | 'other' | 'system';
    items: LaunchpadItem[];
}
interface LaunchpadCategoryPill {
    id: string;
    label: string;
    count: number;
}
declare function normalizeLaunchpadCategory(raw?: string | null): string;
declare function formatLaunchpadCategoryLabel(categoryKey: string): string;
/**
 * Mirrors Imperal Panel's `launchpad-sections.ts` (`buildSections`):
 * 1. Categorised installed apps in stable category order
 * 2. Uncategorised apps ("Other")
 * 3. System apps & Desktop workspace commands ("System & Desktop")
 */
declare function buildLaunchpadSections(installedApps: InstalledExtensionItem[], desktopActions: LaunchpadDesktopAction[], opts: {
    query?: string;
    categoryFilter?: string;
    /** the host's own name for the system group (the Panel says "Panel"); the kit's text when left out */
    systemLabel?: string;
}): LaunchpadSection[];
/**
 * Flattens all sections into a single ordered item list for continuous
 * ArrowUp / ArrowDown / Enter keyboard cursor navigation.
 */
declare function flattenLaunchpadSections(sections: LaunchpadSection[]): LaunchpadItem[];
declare function buildMyAppsCategoryPills(installedApps: InstalledExtensionItem[], desktopActionsCount: number, systemLabel?: string): LaunchpadCategoryPill[];
declare function buildStoreCategoryPills(catalog: ExtensionApp[]): LaunchpadCategoryPill[];

type AppLike = {
    app_id?: string | null;
    id?: string | null;
};
/**
 * Returns true if an app record represents a system, internal, hidden, private,
 * unlisted or non-published app that must NOT appear in the Marketplace catalog.
 */
declare function isSystemOrHiddenMarketplaceApp(app: AppLike | null | undefined): boolean;
/**
 * Filters a Marketplace catalog page/list to exclude system and hidden apps,
 * preserving order and deduplicating by `app_id`.
 */
declare function filterMarketplaceCatalogApps<T extends AppLike>(apps: T[]): T[];
declare function isHiddenMarketplaceCategory(cat: MarketplaceCategoryCount | null | undefined): boolean;
declare function filterMarketplaceCategories(categories: MarketplaceCategoryCount[]): MarketplaceCategoryCount[];
/**
 * Reconciles raw `/v1/me/extensions` items with the Marketplace catalog so the
 * Installed tab displays only actually installed / user-owned extensions
 * (typically ~30+ apps) rather than the full 300+ platform registry.
 *
 * Works cleanly both BEFORE and AFTER gateway-side `/v1/me/extensions` filtering:
 * - Drops platform meta-apps (`marketplace`, etc.) and explicitly hidden items.
 * - Drops any item explicitly marked `is_installed: false` / `installed: false`.
 * - When an item also exists in `marketplaceCatalog` with `is_installed === false`
 *   and the user is not its owner (`is_owner !== true`) and `/v1/me/extensions`
 *   did not explicitly mark it `installed: true`, it is excluded as an
 *   uninstalled catalog entry.
 * - Enriches matched installed items with richer catalog metadata (category,
 *   icon, display_name, description) when missing from `/v1/me/extensions`.
 */
declare function reconcileInstalledExtensions(rawExtensions: InstalledExtensionItem[], marketplaceCatalog?: ExtensionApp[]): InstalledExtensionItem[];
/**
 * Merges a newly fetched page of Marketplace apps into an existing cached
 * catalog array without shrinking the cache to a single page.
 */
declare function mergeMarketplaceCatalogApps(existing: ExtensionApp[], incoming: ExtensionApp[]): ExtensionApp[];
/**
 * Extracts a declarative UI root node from an extension call response
 * supporting top-level `ui`, nested `data.ui`, and `result.ui`.
 */
declare function extractDeclarativeUiNode(res: Record<string, unknown> | null | undefined): UINode | null;

export { AppIcon, type AppIconSource, AppIconSourceContext, CloudSyncBadge, type CloudSyncState, ConnectionBadgeView, DESKTOP_NAV_ITEMS, type DesktopNavItem, type DesktopShellContextValue, DesktopShellProvider, type DesktopWalletSummary, HeaderBar, type HeaderBarProps, type IconState, ImperalLogo, KeyCaps, KitButton, type LaunchpadCategoryPill, type LaunchpadDesktopAction, type LaunchpadItem, type LaunchpadSection, type LaunchpadTab, NavRail, type NavRailProps, PAGE_BAR_H, PageBar, PortalCard, type PortalCardProps, PortalDots, type PortalDotsProps, PortalEmblem, type PortalEmblemProps, PortalLoader, type PortalLoaderProps, PortalStage, type PortalStageProps, PortalStatus, type PortalStatusProps, ProjectRow, RailTooltip, type RailTooltipProps, SidebarGroupLabel, type SidebarSectionAction, SidebarSectionHeader, SidebarTop, StartLauncher, type StartLauncherActionId, type StartLauncherHost, StartLauncherHostProvider, type StartLauncherProps, type StartLauncherSource, WebbeeLogo, buildLaunchpadSections, buildMyAppsCategoryPills, buildStoreCategoryPills, combineSync, extractDeclarativeUiNode, filterMarketplaceCatalogApps, filterMarketplaceCategories, flattenLaunchpadSections, formatLaunchpadCategoryLabel, isHiddenMarketplaceCategory, isSystemOrHiddenMarketplaceApp, mergeMarketplaceCatalogApps, normalizeLaunchpadCategory, reconcileInstalledExtensions, sanitizeAppIconSvg, sidebarEmptyClass, sidebarIconButtonClass, sidebarRowClass, sidebarSectionClass, splitShortcut, useAppIconSvg, useDesktopShell, useOptionalDesktopShell, useSectionOpen };
