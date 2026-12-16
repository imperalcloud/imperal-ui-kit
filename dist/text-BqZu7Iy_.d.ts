import * as React from 'react';
import { ReactNode } from 'react';

type ThemeMode = 'dark' | 'light' | 'system';
/** 'auto' or a language code (one file per language in src/locales, lib/i18n) */
type LanguageMode = string;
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
interface AgentSession {
    id: string;
    title: string;
    mode?: AgentMode | string;
    status?: 'active' | 'idle' | 'stopped' | 'running' | 'completed' | 'paused';
    created_at?: string;
    updated_at?: string;
    surface?: string;
    model?: string;
    slot_id?: string;
    repo_key?: string;
}
interface WorkspaceProject {
    id: string;
    name: string;
    path: string;
    repo_key: string;
    git_branch?: string | null;
    last_opened: number;
}
interface DirEntry {
    name: string;
    path: string;
    rel_path: string;
    is_dir: boolean;
    size: number;
    extension?: string | null;
}
interface FileReadResult {
    path: string;
    rel_path: string;
    content: string;
    size: number;
    line_count: number;
    language: string;
    truncated: boolean;
}
interface SearchMatch {
    rel_path: string;
    line: number;
    text: string;
}
interface GitStatusEntry {
    path: string;
    code: string;
    staged: boolean;
    unstaged: boolean;
    untracked: boolean;
}
interface GitStatusInfo {
    is_repo: boolean;
    branch: string;
    ahead: number;
    behind: number;
    clean: boolean;
    entries: GitStatusEntry[];
}
/** One repository's share of what an agent changed (Rust agent_changes) */
interface RepoChanges {
    path: string;
    rel: string;
    branch: string;
    files: GitStatusEntry[];
    commits: Array<{
        hash: string;
        when: number;
        subject: string;
    }>;
    /** the commits are the latest ones, made before the agent began */
    before_agent?: boolean;
}
interface GitCommitItem {
    hash: string;
    short_hash: string;
    author: string;
    date: string;
    subject: string;
}
interface LiveTodoItem {
    id?: string;
    n: number;
    content: string;
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'blocked';
    blocked_on?: string;
    kind?: 'parent_goal' | 'task' | 'interrupt' | 'subtask';
    level?: {
        have?: number;
        need?: number;
        words?: string;
    };
    waits_for?: string;
    answered?: string;
    depends_on?: number[];
    waiting_on_deps?: number[];
}
interface AgentStreamEvent {
    run_id?: string;
    session_id?: string;
    type?: string;
    event_type?: string;
    kind?: string;
    task_id?: string;
    req_id?: string;
    tool?: string;
    args?: Record<string, unknown>;
    ok?: boolean;
    text?: string;
    delta?: string;
    content?: string;
    answer?: string;
    message?: string;
    error?: string;
    diff?: string;
    summary?: string;
    result?: {
        ok?: boolean;
        content?: string;
        diff?: string;
        summary?: string;
        [key: string]: unknown;
    };
    tokens?: number;
    credits?: number;
    todos?: LiveTodoItem[];
    raw?: Record<string, unknown>;
    phase?: string;
    mode?: string;
    proof?: unknown;
    proof_mode?: string;
    ends_run?: boolean;
    late?: boolean;
    reason?: string;
    attach?: {
        task_id?: string | null;
        last_id?: string | null;
        kind?: string;
    } | null;
    answered_by?: string;
    tier?: string;
    awaits_reply?: boolean;
    kernel_notes?: string[];
    reasoning?: string;
    thought?: string;
    output?: string;
    status?: string;
    call_id?: string;
    name?: string;
    arguments?: Record<string, unknown>;
    function?: string;
    duration_ms?: number;
}
interface AgentTimelineItem {
    id: string;
    /** the kernel's own id of this answer / turn (message_id or task_id of its frame), shown on hover to copy */
    serverId?: string;
    kind: 'user' | 'assistant' | 'thinking' | 'tool' | 'confirm' | 'diff' | 'note' | 'error' | 'guide' | 'status' | 'plan' | 'agent_out';
    text?: string;
    timestamp: string | number;
    tool?: string;
    args?: Record<string, unknown>;
    ok?: boolean;
    summary?: string;
    output?: string;
    diff?: string;
    /** where a changed file is (repo, branch, path inside it; or the full path outside git) */
    place?: FilePlace;
    places?: FilePlace[];
    reasoning?: string;
    durationMs?: number;
    phase?: string;
    req_id?: string;
    session_id?: string;
    resolved?: 'approved' | 'denied';
    streaming?: boolean;
    /** a person's line handed to the agent while it worked (taken into the running turn) */
    midTurn?: boolean;
    /** an answer the kernel checked: true = every claim backed, false = some not (one word under it, owner 12-06) */
    checked?: boolean;
    /** the kernel's own notes on this answer, shown only on hover */
    details?: string;
    /** what this turn cost, shown only on hover under the answer */
    usageLine?: string;
    /** a message Webbee sent to another agent: to whom */
    to?: string;
    /** the turn stopped for a reason the kernel names (final.stop_reason, kernel c1a1df6b): credits_exhausted,
     *  spend_limit, account_deactivated, user_stop - shown as a notice with what to do, not as an answer */
    stopReason?: string;
}
interface PendingConfirm {
    req_id: string;
    tool: string;
    summary?: string;
    args?: Record<string, unknown>;
}
type AgentEventPayload = AgentStreamEvent;
type ShareResourceType = 'conversation' | 'project' | 'agent' | 'account';
type ShareGranteeKind = 'user' | 'agent';
type ShareRight = 'view' | 'work' | 'decide' | 'manage';
type ShareDirection = 'outgoing' | 'incoming';
interface ShareRecipientSummary {
    id: string;
    label: string;
    kind: ShareGranteeKind;
    right?: ShareRight | string | null;
}
interface ConversationShareSummary {
    shared: boolean;
    count: number;
    direction?: 'outgoing' | 'incoming' | 'both' | string | null;
    recipients: ShareRecipientSummary[];
}
interface CloudShareRecord {
    id: string;
    resource_type: ShareResourceType;
    resource_id: string;
    resource_label?: string | null;
    grantee_kind: ShareGranteeKind;
    grantee_id: string;
    grantee_label?: string | null;
    right: ShareRight;
    constraints?: Record<string, unknown> | null;
    expires_at?: string | null;
    granted_by?: string | null;
    granted_by_label?: string | null;
    responsible_user?: string | null;
    direction?: ShareDirection | string | null;
    status?: 'active' | 'pending' | 'revoked' | 'expired' | string | null;
    created_at?: string | null;
    updated_at?: string | null;
}
interface CloudAgency {
    agency_id: string;
    display_name: string;
    domain?: string | null;
    settings?: Record<string, unknown> | null;
    created_at?: string | null;
}
interface CloudRole {
    id: string;
    name: string;
    display_name: string;
    default_scopes?: string[];
    confirmation_policy?: string | null;
    is_system?: boolean;
}
interface ConversationInfo {
    id: string;
    title: string;
    room_id: string;
    room_name: string;
    surface: string;
    updated_at: string;
    message_count: number;
    last_message_preview?: string | null;
    status?: string | null;
    pinned?: boolean;
    archived?: boolean;
    project_id?: string | null;
    share_summary?: ConversationShareSummary | null;
}
interface RoomInfo {
    id: string;
    name: string;
    kind: string;
    conversation_count: number;
    conversations: ConversationInfo[];
}
interface RoomsListResponse {
    rooms: RoomInfo[];
    conversations: ConversationInfo[];
    total: number;
    source_endpoint: string;
}
type ConversationSummary = ConversationInfo;
type RoomGroup = RoomInfo;
type RoomsSnapshot = RoomsListResponse;
interface ConversationNextStep {
    n?: number | null;
    label: string;
    send?: string;
    text?: string;
}
interface ConversationMessage {
    id: string;
    role: string;
    content: string;
    created_at: string;
    surface?: string | null;
    model?: string | null;
    next_steps?: Array<string | ConversationNextStep> | null;
    suggestions?: Array<string | ConversationNextStep> | null;
    attachments?: ChatAttachmentRef[] | null;
    metadata?: Record<string, unknown> | null;
    /** the whole message as the gateway sent it (id, time, ledger and charge fields) */
    raw?: Record<string, unknown> | null;
}
interface ChatSendResponse {
    ok: boolean;
    status?: number;
    message_id?: string | null;
    assistant_message_id?: string | null;
    workflow_id?: string | null;
    surface?: string | null;
    ts?: unknown;
    error?: string | null;
}
interface AgentRoomNode {
    id: string;
    kind: 'session' | 'automation' | string;
    surface?: string;
    name?: string;
    title?: string;
    state: 'work' | 'wait' | 'fail' | 'idle' | string;
    task?: string;
    done?: number;
    all?: number;
    need?: string;
    needs?: string[];
    error?: string;
    project?: string;
    moved_at?: number;
    online?: boolean;
    mode?: string;
    label?: string;
    control?: Record<string, unknown>;
}
interface AgentRoomLink {
    id: string;
    from: string;
    to: string;
    about?: string;
    expects?: 'answer' | 'check' | string;
    at?: number;
}
interface AgentsRoomSnapshot {
    ok: boolean;
    building: boolean;
    version: number;
    built_at?: number;
    age_s?: number;
    fresh?: boolean;
    first?: boolean;
    nodes: AgentRoomNode[];
    links: AgentRoomLink[];
    counts?: Record<string, number>;
}
interface AgentBoardPair {
    id: string;
    a: string;
    b: string;
    name?: string;
    goal?: string;
}
interface AgentBoard {
    id: string;
    name: string;
    goal?: string;
    color: 'blue' | 'violet' | 'green' | 'amber' | 'red' | 'gray' | string;
    agents: Record<string, {
        x: number;
        y: number;
    }>;
    pairs: AgentBoardPair[];
}
interface AgentsBoardsResponse {
    ok: boolean;
    version: number;
    boards: AgentBoard[];
    names: Record<string, string>;
}
interface AgentsBoardSaveResult {
    ok: boolean;
    conflict: boolean;
    status: number;
    version?: number | null;
    boards?: AgentBoard[] | null;
    names?: Record<string, string> | null;
    error?: string | null;
}
type AgentNode = AgentRoomNode;
type AgentLink = AgentRoomLink;
type AgentsRoomResponse = AgentsRoomSnapshot;
type SaveAgentsBoardsResponse = AgentsBoardSaveResult;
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
interface SystemResourcesInfo {
    total_memory_mb: number;
    available_memory_mb: number;
    cpu_cores: number;
    os: string;
    arch: string;
    configured_memory_limit_mb: number;
}
interface DesktopInfo {
    app_name: string;
    version: string;
    platform: string;
    panel_url: string;
    mode: string;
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
interface CloudByollmModelsResponse {
    models: CloudByollmModelItem[];
    count: number;
    slot: string;
    errors: Record<string, string>;
}
interface CloudByollmTestRequest {
    provider: string;
    api_key?: string;
    base_url?: string;
    model?: string;
    check_structured_output?: boolean;
    /** main | fast | reasoning | checker (or the *_model / answer_checker names); default main */
    slot?: string;
}
interface CloudByollmTestResponse {
    ok: boolean;
    error_code?: string;
    message?: string;
    hint?: string;
    latency_ms?: number;
    provider?: string;
    model?: string;
    key_hint?: string;
    models_count?: number;
    models?: CloudByollmModelItem[];
    tools_supported?: boolean;
    structured_output_supported?: boolean;
    slot?: string;
}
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
interface OpenRouterOAuthStartResponse {
    authorize_url: string;
    auth_url?: string;
    state: string;
    expires_in: number;
}
interface OpenRouterOAuthExchangeResponse {
    ok: boolean;
    connected: boolean;
    provider: string;
    auth_mode: string;
    key_hint: string;
    models_count: number;
    models: CloudByollmModelItem[];
    config: CloudByollmConfig;
}
interface OAuthLoopbackSession {
    session_id: string;
    callback_url: string;
    port: number;
}
interface OAuthLoopbackResult {
    ok: boolean;
    code?: string | null;
    state?: string | null;
    error?: string | null;
}
interface VoiceOption {
    id: string;
    label: string;
    language?: string;
    gender?: string;
}
interface VoiceReplyPref {
    reply_mode: 'off' | 'always' | 'when_spoken' | string;
    voice?: string;
}
interface AutomationItem {
    id: string;
    user_id?: string;
    tenant_id?: string;
    prompt: string;
    trigger_filter?: Record<string, unknown> | string | null;
    actions?: unknown[];
    interpretation?: Record<string, unknown> | string | null;
    cooldown_seconds?: number;
    max_per_hour?: number;
    max_iterations?: number;
    status: 'active' | 'paused' | string;
    notify_mode?: string;
    created_at?: string;
    updated_at?: string;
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
interface ChatAttachment {
    id: string;
    name: string;
    path?: string;
    size: number;
    mime?: string;
    previewText?: string;
}
interface ChatAttachmentRef {
    file_id: string;
    name: string;
    mime_type?: string;
    size?: number;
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
interface MarketplaceListResponse {
    apps: MarketplaceApp[];
    total: number;
    page: number;
    per_page: number;
    pages: number;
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
interface MarketplaceReview {
    id?: string;
    review_id?: string;
    user_id?: string;
    author_name?: string;
    author_nickname?: string;
    nickname?: string;
    rating: number;
    title?: string;
    comment?: string;
    body?: string;
    verified?: boolean;
    verified_install?: boolean;
    created_at?: string;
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
type OrchestraRole = 'master' | 'leads' | 'checks' | 'helps';
type OrchestraRoomActOp = 'open' | 'join' | 'leave' | 'order';
interface OrchestraRoomMember {
    session: string;
    role: OrchestraRole | string;
    joined_at?: string;
    reports_to?: string | null;
}
interface OrchestraRoom {
    id: string;
    name?: string;
    goal?: string;
    board?: string;
    members?: OrchestraRoomMember[];
    order?: string[];
}
interface OrchestraSessionRoomEntry {
    room: string;
    name?: string;
    role: OrchestraRole | string;
    reports_to?: string | null;
}
interface OrchestraRoomsHttpResult {
    status: number;
    ok: boolean;
    version: number;
    rooms: OrchestraRoom[];
    conflict?: boolean;
    detail?: unknown;
    error?: string | null;
}
interface OrchestraSessionRoomsHttpResult {
    status: number;
    ok: boolean;
    version: number;
    in: OrchestraSessionRoomEntry[];
    detail?: unknown;
    error?: string | null;
}
interface OrchestraRoomActPayload {
    op: OrchestraRoomActOp;
    room: string;
    version: number;
    name?: string;
    goal?: string;
    board?: string;
    session?: string;
    role?: OrchestraRole;
    order?: string[];
}
interface OrchestraRoomState {
    sessionId: string;
    available: boolean | null;
    version: number;
    inRooms: OrchestraSessionRoomEntry[];
    rooms: OrchestraRoom[];
    error: string;
}
type FileBusScope = 'chat' | 'extension' | 'workspace' | 'shared' | (string & {});
interface FileRef {
    file_id: string;
    name: string;
    mime: string;
    /** Backwards-compatible alias synced with `mime`. */
    mime_type?: string;
    size: number;
    sha256?: string | null;
    scope?: FileBusScope;
    url?: string | null;
    source_app?: string | null;
    conversation_id?: string | null;
    created_at?: string | null;
}
type FileBusMode = 'bus' | 'legacy' | 'error';
interface FileBusUploadResult {
    ok: boolean;
    status: number;
    mode: FileBusMode;
    unsupported?: boolean;
    payment_required?: boolean;
    file: FileRef | null;
    error?: string | null;
}
interface FileBusListResult {
    ok: boolean;
    status: number;
    unsupported: boolean;
    files: FileRef[];
    error?: string | null;
}
interface FileBusGetResult {
    ok: boolean;
    status: number;
    unsupported: boolean;
    file: FileRef | null;
    error?: string | null;
}
interface FileBusContentResult {
    ok: boolean;
    status: number;
    unsupported: boolean;
    file_id: string;
    name?: string | null;
    mime: string;
    size: number;
    data_base64: string;
    error?: string | null;
}
interface FileBusSignedUrlResult {
    ok: boolean;
    status: number;
    unsupported: boolean;
    file_id: string;
    url: string | null;
    expires_at?: string | null;
    error?: string | null;
}
interface FileBusDeleteResult {
    ok: boolean;
    status: number;
    unsupported: boolean;
    deleted_id: string | null;
    error?: string | null;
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

export { type CloudByollmTestResponse as $, type AgentUsage as A, type ByollmSlotKey as B, type CloudByollmConfig as C, type DesktopEnabledModules as D, type ExtensionApp as E, type FilePlace as F, type AgentsRoomSnapshot as G, type AnswerCheckerMode as H, type InstalledExtensionItem as I, type AutomationItem as J, type ChatAttachment as K, type ChatAttachmentRef as L, type McpServerConfig as M, type NavSection as N, type ChatSendResponse as O, type CloudAgency as P, type CloudByollmAnswerCheckerSlot as Q, type ReasoningEffort as R, type CloudByollmModelCapabilities as S, TextProvider as T, type UserAccount as U, type CloudByollmModelPricing as V, type WorkspaceProject as W, type CloudByollmModelSlot as X, type CloudByollmModelsResponse as Y, type CloudByollmProviderState as Z, type CloudByollmTestRequest as _, type DesktopSettings as a, hasText as a$, type CloudRole as a0, type CloudShareRecord as a1, type ConversationInfo as a2, type ConversationMessage as a3, type ConversationNextStep as a4, type ConversationShareSummary as a5, type ConversationSummary as a6, type DesktopInfo as a7, type DirEntry as a8, type ExtensionPanelSlotConfig as a9, type OrchestraRole as aA, type OrchestraRoom as aB, type OrchestraRoomActOp as aC, type OrchestraRoomActPayload as aD, type OrchestraRoomMember as aE, type OrchestraRoomState as aF, type OrchestraRoomsHttpResult as aG, type OrchestraSessionRoomEntry as aH, type OrchestraSessionRoomsHttpResult as aI, type PendingConfirm as aJ, type RepoChanges as aK, type RoomGroup as aL, type RoomInfo as aM, type RoomsListResponse as aN, type RoomsSnapshot as aO, type SaveAgentsBoardsResponse as aP, type SearchMatch as aQ, type ShareDirection as aR, type ShareGranteeKind as aS, type ShareRecipientSummary as aT, type ShareResourceType as aU, type ShareRight as aV, type SystemResourcesInfo as aW, type ThemeMode as aX, type VoiceOption as aY, type VoiceReplyPref as aZ, currentLocale as a_, type ExtensionUiManifest as aa, FALLBACK_LOCALE as ab, type FileBusContentResult as ac, type FileBusDeleteResult as ad, type FileBusGetResult as ae, type FileBusListResult as af, type FileBusMode as ag, type FileBusScope as ah, type FileBusSignedUrlResult as ai, type FileBusUploadResult as aj, type FileReadResult as ak, type FileRef as al, type GitCommitItem as am, type GitStatusEntry as an, type GitStatusInfo as ao, type LanguageMode as ap, type LiveTodoItem as aq, type MarketplaceApp as ar, type MarketplaceListResponse as as, type MarketplaceReview as at, type MarketplaceToolInfo as au, type ModelTier as av, type OAuthLoopbackResult as aw, type OAuthLoopbackSession as ax, type OpenRouterOAuthExchangeResponse as ay, type OpenRouterOAuthStartResponse as az, type MarketplaceCategoryCount as b, textGroup as b0, translate as b1, tx as b2, txCount as b3, txOr as b4, type TextSource as c, type TxParams as d, type CloudByollmProviderId as e, type CloudByollmModelsConfig as f, type CloudByollmUpdatePayload as g, type CloudByollmModel as h, type FallbackMode as i, type CloudByollmModelItem as j, type UsageSplit as k, type AgentBoard as l, type AgentBoardPair as m, type AgentEventPayload as n, type AgentLink as o, type AgentMode as p, type AgentNode as q, type AgentRoomLink as r, setTextSource as s, type AgentRoomNode as t, type AgentSession as u, type AgentStreamEvent as v, type AgentTimelineItem as w, type AgentsBoardSaveResult as x, type AgentsBoardsResponse as y, type AgentsRoomResponse as z };
