import * as React from 'react';
import { ReactNode } from 'react';

type ThemeMode = 'dark' | 'light' | 'system';
type AgentMode = 'default' | 'plan' | 'autopilot';
type ModelTier = '' | 'webbeesmart' | 'supersmart' | 'ultrasmart';
/** What the money door charged for a turn (billing spec K.3): the kernel's `usage` frame. */
interface UsageSplit {
    fresh_in: number;
    cache_read: number;
    cache_write: number;
    out: number;
    service_credits: number;
}
/** A session's or tab's usage, as the kernel's `usage` frames say it: the running turn's totals, the whole
 * session's totals (the kernel keeps them across turns), and the last charged turn's split. */
interface AgentUsage {
    tokens: number;
    credits: number;
    session_tokens?: number;
    session_credits?: number;
    split?: UsageSplit;
    /** the session's split, summed from every charged turn (in / cache / write / out over the whole session) */
    session_split?: UsageSplit;
}
type NavSection = 'conversation' | 'code' | 'agents' | 'verify' | 'coworking' | 'ops' | 'dev' | 'machine' | 'apps' | 'automations' | 'billing' | 'ext_app' | 'settings' | 'workspace' | 'rooms' | 'ecosystem';
interface DesktopEnabledModules {
    conversations: boolean;
    code: boolean;
    dev: boolean;
    agents: boolean;
    ops: boolean;
    coworking: boolean;
    apps: boolean;
    automations: boolean;
}
interface UserAccount {
    id?: string;
    user_id?: string;
    imperal_id?: string;
    signed_in?: boolean;
    email: string;
    nickname: string;
    /** the name to greet the person by: the first word of attributes.full_name (signup), else attributes.display_name */
    greet_name?: string;
    plan: string;
    plan_status: string;
    plan_renews?: string;
    dev_tier?: string;
    member_since?: string;
    balance?: number;
    balance_tokens?: number;
    /** the account's pinned apps (attributes.pinned_apps of /v1/auth/me), parsed - see lib/pinnedApps */
    pinned_apps?: string[];
}
interface WorkspaceProject {
    id: string;
    name: string;
    path: string;
    repo_key: string;
    git_branch?: string | null;
    last_opened: number;
}
interface DesktopSettings {
    gateway_url: string;
    panel_url: string;
    theme: ThemeMode;
    /** 'auto' or a language code there is a file for in src/locales (lib/i18n) */
    language: string;
    default_agent_mode: AgentMode;
    default_model_tier: ModelTier;
    marathon_mode: boolean;
    show_thinking: boolean;
    show_kernel_notes: boolean;
    auto_approve_reads: boolean;
    terminal_shell: string;
    terminal_font_size: number;
    terminal_scrollback?: number;
    memory_limit_mb?: number;
    /** cache folder; empty = ~/.imperal/cache */
    cache_dir?: string;
    /** how much the cache may take, MB (200..20480) */
    cache_max_mb?: number;
    notify_mirror?: 'off' | 'tg' | 'panel' | 'both';
    editor_font_size: number;
    editor_word_wrap: boolean;
    editor_show_hidden: boolean;
    notifications_desktop: boolean;
    notifications_sound: boolean;
    coding_remote_sync: boolean;
    compact_sidebar: boolean;
    ui_scale?: number;
    history_sidebar_width?: number;
    onboarding_completed?: boolean;
    coworking_module_migrated_v1?: boolean;
    enabled_modules?: DesktopEnabledModules;
}
type CloudByollmProviderId = 'openrouter' | 'anthropic' | 'openai' | 'google' | 'groq' | 'qwen' | 'kimi' | 'zhipu' | 'openai_compatible';
type ReasoningEffort = 'auto' | 'off' | 'low' | 'medium' | 'high';
type FallbackMode = 'platform' | 'error';
type AnswerCheckerMode = 'platform' | 'custom';
type ByollmSlotKey = 'main_model' | 'fast_model' | 'reasoning_model' | 'answer_checker';
interface CloudByollmProviderState {
    has_key: boolean;
    key_hint: string;
    auth_mode: string;
    base_url: string;
    verified_at?: string | null;
    models_count?: number;
}
interface CloudByollmModelSlot {
    provider: string;
    model: string;
    reasoning_effort: ReasoningEffort;
    /** gateway b866bf6: the saved model was found in the user's catalog for this slot (false = not checked) */
    verified?: boolean;
}
interface CloudByollmAnswerCheckerSlot {
    mode: AnswerCheckerMode;
    provider: string;
    model: string;
    reasoning_effort: ReasoningEffort;
    verified_structured_output: boolean;
}
interface CloudByollmModelsConfig {
    main_model: CloudByollmModelSlot;
    fast_model: CloudByollmModelSlot;
    reasoning_model: CloudByollmModelSlot;
    answer_checker: CloudByollmAnswerCheckerSlot;
}
interface CloudByollmConfig {
    enabled: boolean;
    fallback_mode: FallbackMode;
    providers: Record<string, CloudByollmProviderState>;
    models: CloudByollmModelsConfig;
    updated_at?: string | null;
}
interface CloudByollmModelCapabilities {
    tools: boolean;
    tool_choice?: boolean;
    structured_output: boolean;
    reasoning: boolean;
    vision?: boolean;
}
interface CloudByollmModelPricing {
    prompt?: number | null;
    completion?: number | null;
    prompt_per_1m?: number | null;
    completion_per_1m?: number | null;
}
interface CloudByollmModelItem {
    id: string;
    name: string;
    provider: string;
    context_length: number;
    capabilities: CloudByollmModelCapabilities;
    pricing_per_1m?: CloudByollmModelPricing | null;
    created?: number | null;
    /** gateway b866bf6: the slots this model may hold (main_model | fast_model | reasoning_model | answer_checker) */
    eligible_slots?: string[];
    /** present once the live test ran: true = it passed the kernel's own forced tool call, false = it failed */
    verified?: boolean;
}
type CloudByollmModel = CloudByollmModelItem;
interface CloudByollmUpdatePayload {
    enabled?: boolean;
    fallback_mode?: FallbackMode;
    providers?: Record<string, {
        api_key?: string | null;
        base_url?: string | null;
        auth_mode?: string;
        verified_at?: string | null;
        models_count?: number;
    }>;
    models?: {
        main_model?: CloudByollmModelSlot | null;
        fast_model?: CloudByollmModelSlot | null;
        reasoning_model?: CloudByollmModelSlot | null;
        answer_checker?: {
            mode: AnswerCheckerMode;
            provider?: string;
            model?: string;
            reasoning_effort?: ReasoningEffort;
        };
    };
}
interface ExtensionPanelSlotConfig {
    panel_id: string;
    title?: string;
    icon?: string;
    default_width?: number;
    min_width?: number;
    max_width?: number;
    center_overlay?: boolean;
}
interface ExtensionUiManifest {
    panels?: {
        left?: ExtensionPanelSlotConfig;
        center?: ExtensionPanelSlotConfig;
        right?: ExtensionPanelSlotConfig;
        overlay?: ExtensionPanelSlotConfig;
        [slot: string]: ExtensionPanelSlotConfig | undefined;
    };
    refresh?: string;
}
interface InstalledExtensionItem {
    app_id: string;
    name: string;
    description: string;
    icon?: string;
    category?: string;
    enabled: boolean;
    owner_id?: string;
    is_owner?: boolean;
    is_installed?: boolean;
    installed?: boolean;
    is_system?: boolean;
    hidden?: boolean;
    is_hidden?: boolean;
    visibility?: string;
    is_marketplace?: boolean;
    ui?: ExtensionUiManifest;
    tools?: MarketplaceToolInfo[];
}
interface McpServerConfig {
    id: string;
    name: string;
    type?: 'stdio' | 'sse' | 'http';
    command?: string;
    args?: string[];
    url?: string;
    enabled?: boolean;
    status: 'connected' | 'disconnected' | 'error' | 'configured';
    tool_count?: number;
    tools_count?: number;
    tools?: string[];
    last_message?: string;
    env?: Record<string, string>;
    headers?: Record<string, string>;
}
interface MarketplaceToolInfo {
    name: string;
    description?: string;
    price?: number;
}
interface MarketplaceApp {
    app_id: string;
    display_name: string;
    short_description: string;
    description?: string;
    long_description?: string;
    category: string;
    category_id?: string;
    category_name?: string;
    category_icon?: string;
    category_group?: string;
    icon?: string;
    screenshots?: string[];
    website_url?: string;
    support_url?: string;
    git_url?: string;
    pricing_model: string;
    pricing_config?: Record<string, unknown>;
    install_count: number;
    total_actions: number;
    avg_rating: number;
    review_count: number;
    featured: boolean;
    tags: string[];
    developer_id: string;
    developer_name: string;
    developer_nickname?: string;
    developer_email?: string;
    developer_tier?: string;
    developer_apps_count?: number;
    developer_joined?: string;
    tools?: MarketplaceToolInfo[];
    version?: string;
    changelog?: string;
    tool_count?: number;
    price_range?: [number, number] | null;
    is_installed?: boolean | null;
    is_system?: boolean;
    system?: boolean;
    hidden?: boolean;
    is_hidden?: boolean;
    internal?: boolean;
    is_internal?: boolean;
    is_public?: boolean;
    listed?: boolean;
    published?: boolean;
    visibility?: string;
    status?: string;
    created_at: string;
    updated_at?: string;
}
interface MarketplaceCategoryCount {
    category: string;
    count: number;
    name?: string;
    description?: string;
    icon?: string;
    group?: string;
    group_name?: string;
}
interface ExtensionApp extends MarketplaceApp {
    id?: string;
    title?: string;
    name?: string;
    installed?: boolean;
    enabled?: boolean;
    author?: string;
    declarative_ui?: boolean;
    ui?: ExtensionUiManifest;
}
/** Where a file the agent changed is: in git - repository, branch and path inside it; elsewhere - the full path */
interface FilePlace {
    path: string;
    repo?: string;
    repo_root?: string;
    rel?: string;
    branch?: string | null;
}

/**
 * The words of the kit's shell and work pieces. The host gives its own translator once (TextProvider or
 * setTextSource), keyed as its language files are; the kit's English shows for a key the host does not know.
 * A text may carry {name} placeholders, filled from the params.
 */
type TxParams = Record<string, string | number | null | undefined>;
interface TextSource {
    /** the language on screen, e.g. "en", "ru" */
    locale?: string;
    t: (key: string, params?: TxParams) => string;
    tCount?: (key: string, count: number, params?: TxParams) => string;
}
declare const FALLBACK_LOCALE = "en";
declare function setTextSource(next: TextSource | null): void;
declare function currentLocale(): string;
/** a text in the given language: the host's for the language on screen, else English, else `fallback`, else the key */
declare function translate(locale: string, key: string, params?: TxParams, fallback?: string): string;
declare function hasText(locale: string, key: string): boolean;
declare function tx(key: string, params?: TxParams): string;
declare function txOr(key: string, fallback: string): string;
declare function txCount(key: string, count: number, params?: TxParams): string;
/** the texts under `prefix` as one object nested by their dots ({title, tabs: {all, ...}}) */
declare function textGroup<T = Record<string, unknown>>(locale: string, prefix: string): T;
/** Gives the kit the host's translator; re-render it when the language changes. */
declare function TextProvider({ locale, t, tCount, children }: TextSource & {
    children?: ReactNode;
}): React.JSX.Element;

export { type AgentUsage as A, type ByollmSlotKey as B, type CloudByollmConfig as C, type DesktopEnabledModules as D, type ExtensionApp as E, type FilePlace as F, type InstalledExtensionItem as I, type McpServerConfig as M, type NavSection as N, type ReasoningEffort as R, TextProvider as T, type UserAccount as U, type WorkspaceProject as W, type DesktopSettings as a, type MarketplaceCategoryCount as b, type TextSource as c, type TxParams as d, type CloudByollmProviderId as e, type CloudByollmModelsConfig as f, type CloudByollmUpdatePayload as g, type CloudByollmModel as h, type FallbackMode as i, type CloudByollmModelItem as j, type UsageSplit as k, FALLBACK_LOCALE as l, currentLocale as m, hasText as n, translate as o, tx as p, txCount as q, txOr as r, setTextSource as s, textGroup as t };
