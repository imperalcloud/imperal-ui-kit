import React__default, { RefObject } from 'react';
import { F as FilePlace, h as CloudByollmProviderId, C as CloudByollmConfig, R as ReasoningEffort, i as CloudByollmModelsConfig, j as CloudByollmUpdatePayload, k as CloudByollmModel, l as FallbackMode, m as ByollmSlotKey, n as CloudByollmModelItem, B as BellNotification, d as BellTarget, c as BellSource, A as AgentUsage, o as UsageSplit } from './text-CPvht7vY.js';
export { p as AgentBoard, q as AgentBoardPair, t as AgentEventPayload, u as AgentLink, v as AgentMode, w as AgentNode, x as AgentRoomLink, y as AgentRoomNode, z as AgentSession, G as AgentStreamEvent, H as AgentTimelineItem, J as AgentsBoardSaveResult, K as AgentsBoardsResponse, L as AgentsRoomResponse, O as AgentsRoomSnapshot, P as AnswerCheckerMode, Q as AutomationItem, S as ChatAttachment, V as ChatAttachmentRef, X as ChatSendResponse, Y as CloudAgency, Z as CloudByollmAnswerCheckerSlot, _ as CloudByollmModelCapabilities, $ as CloudByollmModelPricing, a0 as CloudByollmModelSlot, a1 as CloudByollmModelsResponse, a2 as CloudByollmProviderState, a3 as CloudByollmTestRequest, a4 as CloudByollmTestResponse, a5 as CloudRole, a6 as CloudShareRecord, a7 as ConversationInfo, a8 as ConversationMessage, a9 as ConversationNextStep, aa as ConversationShareSummary, ab as ConversationSummary, D as DesktopEnabledModules, ac as DesktopInfo, a as DesktopSettings, ad as DirEntry, E as ExtensionApp, ae as ExtensionPanelSlotConfig, af as ExtensionUiManifest, ag as FALLBACK_LOCALE, ah as FileBusContentResult, ai as FileBusDeleteResult, aj as FileBusGetResult, ak as FileBusListResult, al as FileBusMode, am as FileBusScope, an as FileBusSignedUrlResult, ao as FileBusUploadResult, ap as FileReadResult, aq as FileRef, ar as GitCommitItem, as as GitStatusEntry, at as GitStatusInfo, I as InstalledExtensionItem, au as LanguageMode, av as LiveTodoItem, aw as MarketplaceApp, b as MarketplaceCategoryCount, ax as MarketplaceListResponse, ay as MarketplaceReview, az as MarketplaceToolInfo, M as McpServerConfig, aA as ModelTier, N as NavSection, aB as OAuthLoopbackResult, aC as OAuthLoopbackSession, aD as OpenRouterOAuthExchangeResponse, aE as OpenRouterOAuthStartResponse, aF as OrchestraRole, aG as OrchestraRoom, aH as OrchestraRoomActOp, aI as OrchestraRoomActPayload, aJ as OrchestraRoomMember, aK as OrchestraRoomState, aL as OrchestraRoomsHttpResult, aM as OrchestraSessionRoomEntry, aN as OrchestraSessionRoomsHttpResult, aO as PendingConfirm, aP as RepoChanges, aQ as RoomGroup, aR as RoomInfo, aS as RoomsListResponse, aT as RoomsSnapshot, aU as SaveAgentsBoardsResponse, aV as SearchMatch, aW as ShareDirection, aX as ShareGranteeKind, aY as ShareRecipientSummary, aZ as ShareResourceType, a_ as ShareRight, a$ as SystemResourcesInfo, T as TextProvider, f as TextSource, b0 as ThemeMode, g as TxParams, U as UserAccount, b1 as VoiceOption, b2 as VoiceReplyPref, W as WorkspaceProject, b3 as currentLocale, b4 as hasText, s as setTextSource, b5 as textGroup, b6 as translate, b7 as tx, b8 as txCount, b9 as txOr } from './text-CPvht7vY.js';

interface UnifiedFunctionCall {
    id: string;
    tool: string;
    args?: Record<string, unknown>;
    ok?: boolean;
    summary?: string;
    output?: string;
    diff?: string;
    reasoning?: string;
    durationMs?: number;
    /** fetches the call's arguments and output when they were not sent with the step; called once, on the first open */
    loadDetails?: () => Promise<FunctionCallDetails>;
}
/** what loadDetails gives back; a missing field keeps what the call already carries */
interface FunctionCallDetails {
    args?: Record<string, unknown>;
    output?: string;
}
interface ActivityGroupEntry {
    /** the gateway's two ids of one call (v1 call_id, v2 step_id): events of one call meet by them, never by tool name */
    callId?: string;
    stepId?: string;
    id: string;
    kind: 'thinking' | 'tool' | 'guide' | 'status' | 'plan';
    text?: string;
    phase?: string;
    tool?: string;
    args?: Record<string, unknown>;
    ok?: boolean;
    summary?: string;
    output?: string;
    diff?: string;
    place?: FilePlace;
    places?: FilePlace[];
    reasoning?: string;
    durationMs?: number;
    timestamp?: number;
    /** passed to the step's row as is: see UnifiedFunctionCall.loadDetails */
    loadDetails?: () => Promise<FunctionCallDetails>;
}
declare function extractToolPreview(tool: string, args?: Record<string, unknown>, summary?: string): string;
/**
 * Panel-identical Function Call expandable card shared across Chats & Agents (Webbee Code).
 */
declare const FunctionCallRow: React__default.FC<{
    call: UnifiedFunctionCall;
    defaultOpen?: boolean;
    terminal?: boolean;
    stepIndex?: number;
}>;
/**
 * Conversational Guide dialogue bubble rendered directly in the main chat/agent flow
 * (outside the collapsible actions/thoughts trace) so the user feels a live interactive
 * conversation while tools and reasoning run alongside it.
 */
declare const GuideDialogueMessage: React__default.FC<{
    text: string;
    phase?: string;
    live?: boolean;
    compact?: boolean;
}>;
/**
 * Codex-style / compact terminal-style collapsible activity group for all live steps:
 * status phases, thoughts, plan updates, and Function Calls.
 * Guide dialogue beats are rendered separately in the main conversation flow via GuideDialogueMessage.
 * Automatically stays open while running so the user sees every step live in real time,
 * while honoring explicit manual collapse/expand.
 */
declare const AgentActivityGroup: React__default.FC<{
    entries: ActivityGroupEntry[];
    running?: boolean;
    defaultOpen?: boolean;
    compact?: boolean;
    variant?: 'cards' | 'terminal';
}>;

/** One file the agent changed in a turn, with every change it made to it (owner 12-13: "it is not seen when she
 *  creates or edits files" - and "where exactly, in which branch; without git - which file and where"). */
interface FileChange {
    key: string;
    place: FilePlace;
    added: number;
    removed: number;
    created: boolean;
    diffs: string[];
    failed: boolean;
}
interface StepLike {
    kind: string;
    tool?: string;
    ok?: boolean;
    diff?: string;
    place?: FilePlace;
    places?: FilePlace[];
    args?: Record<string, unknown>;
}
/** What a step does, by its tool: the step headline counts these, not "37 actions" */
declare function stepKind(tool?: string): 'change' | 'read' | 'command' | 'other';
/** The files a turn's steps changed, in the order first touched; one row per file, its changes summed */
declare function fileChangesOf(steps: StepLike[]): FileChange[];

/** The files the agent changed in this turn, always in sight (not folded into the steps): where each file is -
 *  repository, branch and path, or the full path outside git - and +added -removed; a click shows the diff. */
declare const ChangedFiles: React__default.FC<{
    changes: FileChange[];
}>;

type FileAttachmentStatus = 'queued' | 'uploading' | 'ready' | 'error';
type FileCategory = 'image' | 'code' | 'document' | 'spreadsheet' | 'archive' | 'audio' | 'video' | 'text' | 'other';
interface FileAttachmentItem {
    id: string;
    name: string;
    size?: number;
    mimeType?: string;
    status?: FileAttachmentStatus;
    progress?: number;
    previewUrl?: string;
    error?: string;
    fileId?: string;
}
interface FileAttachmentStripProps {
    items: FileAttachmentItem[];
    onRemove?: (id: string) => void;
    onRetry?: (id: string) => void;
    onAddMore?: () => void;
    addMoreDisabled?: boolean;
    removeTitle?: string;
    retryTitle?: string;
    testIdPrefix?: string;
    compact?: boolean;
}
declare function formatAttachmentSize(bytes?: number): string;
declare function getFileExtensionLabel(name: string, mimeType?: string): string;
declare function classifyFileCategory(name: string, mimeType?: string): FileCategory;
declare function getCategoryVisualMeta(category: FileCategory): {
    accentVar: string;
    Icon: React__default.FC<{
        className?: string;
    }>;
};
/**
 * Pure browser-safe image thumbnail builder (data URL or object URL fallback).
 * Works across Desktop, Web Panel, and Mobile WebView without platform-specific APIs.
 */
declare function createAttachmentPreviewUrl(file: Blob & {
    name?: string;
}): Promise<string | undefined>;
/**
 * Cross-surface canonical attachment cards strip for UnifiedPromptComposer
 * (Desktop, Web Panel, Coworking, Webbee Code Agents, and Mobile).
 *
 * Purely presentational, 100% `--imp-*` semantic tokens, responsive mobile/desktop layout,
 * typed file badges, image thumbnails, per-file upload progress bars, and retry/remove controls.
 */
declare const FileAttachmentStrip: React__default.FC<FileAttachmentStripProps>;

/** The voice playback speeds every surface offers. */
declare const VOICE_SPEED_OPTIONS: readonly [1, 1.2, 1.5, 2, 2.5];
type VoicePlaybackSpeed = (typeof VOICE_SPEED_OPTIONS)[number];
declare const DEFAULT_VOICE_SPEED: VoicePlaybackSpeed;
declare function normalizeVoiceSpeed(raw: unknown): VoicePlaybackSpeed;
declare function formatVoiceSpeed(speed: number): string;

type UnifiedComposerMode = 'chat' | 'agent';
type UnifiedSendShortcut = 'enter' | 'mod_enter';
type UnifiedTtsReplyMode = 'off' | 'when_spoken' | 'always';
interface UnifiedComposerAttachment {
    id: string;
    name: string;
    size?: number;
    mimeType?: string;
    status?: FileAttachmentStatus;
    progress?: number;
    previewUrl?: string;
    error?: string;
    fileId?: string;
}
interface UnifiedComposerQueueItem {
    id: string;
    text: string;
}
interface UnifiedComposerFeatures {
    voice?: boolean;
    liveVoice?: boolean;
    attachments?: boolean;
    queueWhileRunning?: boolean;
    settingsPopover?: boolean;
}
interface UnifiedComposerVoiceState {
    recording: boolean;
    transcribing?: boolean;
    elapsedSec?: number;
    bands?: number[];
    autoSend?: boolean;
    onToggleRecord: () => void;
    /** Telegram-style send directly while recording (stops & sends recognized speech). */
    onFinishAndSend?: () => void;
    onCancelRecord?: () => void;
    onToggleAutoSend?: () => void;
    recordTitle?: string;
    stopTitle?: string;
    transcribingTitle?: string;
}
interface UnifiedComposerPreferences {
    sendShortcut: UnifiedSendShortcut;
    onChangeSendShortcut: (mode: UnifiedSendShortcut) => void;
    ttsMode?: UnifiedTtsReplyMode;
    onChangeTtsMode?: (mode: UnifiedTtsReplyMode) => void;
    ttsSpeed?: VoicePlaybackSpeed;
    onChangeTtsSpeed?: (speed: VoicePlaybackSpeed) => void;
}
interface UnifiedPromptComposerProps {
    /** Scenario mode: 'chat' for general conversations, 'agent' for Webbee Code / autonomous agents */
    mode?: UnifiedComposerMode;
    /** Feature flags for cross-surface reuse (Desktop, Panel, Mobile) */
    features?: UnifiedComposerFeatures;
    /** Controlled prompt text */
    value: string;
    onChange: (next: string) => void;
    onSubmit: () => void;
    placeholder: string;
    disabled?: boolean;
    /** Whether an assistant/agent turn is currently running (shows Stop button + turns Send into Queue) */
    running?: boolean;
    onStop?: () => void;
    /** Optional external ref to the textarea */
    textareaRef?: React__default.RefObject<HTMLTextAreaElement | null>;
    /** Custom keydown handler; call e.preventDefault() to override default submit */
    onKeyDown?: (e: React__default.KeyboardEvent<HTMLTextAreaElement>) => void;
    /** Attachments strip & file pick/drop/paste support */
    attachments?: UnifiedComposerAttachment[];
    onRemoveAttachment?: (id: string) => void;
    onRetryAttachment?: (id: string) => void;
    onAttachFiles?: (files: FileList) => void;
    onAttachClick?: () => void;
    attachActive?: boolean;
    attachDisabled?: boolean;
    attachTitle?: string;
    removeAttachmentTitle?: string;
    retryAttachmentTitle?: string;
    /** Queued follow-up messages shown above the pill */
    queue?: UnifiedComposerQueueItem[];
    onRemoveQueued?: (id: string) => void;
    onClearQueue?: () => void;
    /** Voice recording & inline equalizer controls */
    voice?: UnifiedComposerVoiceState;
    /** Telegram-grade composer settings (Enter vs Cmd+Enter, TTS reply mode, TTS speed, voice mode) */
    preferences?: UnifiedComposerPreferences;
    /** Optional extra scenario items rendered at the bottom of the Composer Settings popover */
    settingsExtraSlot?: React__default.ReactNode;
    /** Optional slot rendered floating above the pill (e.g. slash suggestions or file dropzone) */
    aboveSlot?: React__default.ReactNode;
    /** Optional inline actions before Mic/Send */
    inlineActionsSlot?: React__default.ReactNode;
    /** Optional live voice action (rendered as canonical Live Voice button when empty on mobile or inline) */
    onOpenLiveVoice?: () => void;
    /** Optional slot rendered to the right outside the pill (overrides default liveVoice button) */
    rightOutsideSlot?: React__default.ReactNode;
    /** Scenario-specific bottom control strip (alias: bottomBarStart/bottomBarEnd or bottomBarLeft/bottomBarRight) */
    bottomBarStart?: React__default.ReactNode;
    bottomBarEnd?: React__default.ReactNode;
    bottomBarLeft?: React__default.ReactNode;
    bottomBarRight?: React__default.ReactNode;
    /** Hide send button when rightOutsideSlot / liveVoice replaces it while empty */
    hideSendWhenEmpty?: boolean;
    /** Localization & labels */
    sendLabel?: string;
    queueLabel?: string;
    stopLabel?: string;
    /** Test ID prefix ('composer' for Chats, 'agent-composer' for Agents) */
    testIdPrefix?: string;
    fieldTestId?: string;
    queueTestId?: string;
}
/**
 * UnifiedPromptComposer — Purely presentational, Telegram-grade canonical prompt field
 * shared across Chats, Webbee Code Agents, Imperal Panel, and Mobile (`@imperal/ui-kit`-ready).
 *
 * Zero direct platform/Tauri calls, zero native `<select>`, 100% semantic `--imp-*` tokens,
 * mobile >= 44px touch targets, IME-safe keyboard handling, and seamless voice takeover mode.
 */
declare const UnifiedPromptComposer: React__default.FC<UnifiedPromptComposerProps>;

interface VoiceEqualizerProps {
    /** Normalized 0..1 amplitude values per frequency band. */
    bands: number[];
    /** Visual variant: compact inline bar for prompt composer, or larger wave for Live Voice overlay. */
    variant?: 'inline' | 'overlay';
    /** Mode color/animation hint. */
    mode?: 'recording' | 'speaking' | 'idle';
    /** Optional className for outer wrapper. */
    className?: string;
    /** Optional test id. */
    testId?: string;
}
/**
 * Live audio equalizer visualizer driven by real WebAudio AnalyserNode spectrum bands.
 * Respects reduced-motion and stays strictly bounded inside its container contour.
 */
declare const VoiceEqualizer: React__default.FC<VoiceEqualizerProps>;

/**
 * Verification Center domain types.
 *
 * Strictly aligned with live Imperal Auth Gateway (`https://auth.imperal.io`) contracts:
 * - Confirmations: GET /v1/confirmations/active, POST /v1/confirmations/{id}/confirm|reject|accept|cancel
 * - Device Flow Approve / Deny: POST /v1/auth/cli/device/approve, POST /v1/auth/cli/device/deny
 * - Sessions: GET /v1/auth/sessions, POST /v1/auth/sessions/{id}/revoke, POST /v1/auth/sessions/revoke-others
 * - Agents & Rooms: GET /v1/agents (fallback /v1/agents/rooms) + GET /v1/agents/live-sessions
 */
type GateDecision = 'approve' | 'reject' | 'answer' | 'confirm' | 'cancel' | 'accept';
interface DecisionRequestOptions {
    actionId?: string;
    answer?: string;
    deviceAssertion?: string;
    /** the one-time number and time the device signed with (spec 5.2) */
    deviceNonce?: string;
    deviceTs?: number;
    deviceKeyKind?: string;
}
type VerificationSection = 'all' | 'approvals' | 'device' | 'sessions' | 'agents';
type CanonicalAgentState = 'work' | 'wait' | 'fail' | 'idle';
interface ConfirmationGate {
    confirmation_id: string;
    action_id?: string;
    action: string;
    kind?: string;
    level?: number;
    code_gate?: boolean;
    app_id?: string;
    params?: Record<string, unknown>;
    user_id: string;
    status: string;
    created_at?: number | string;
    ttl?: number;
    requires_panel_release: boolean;
    requires_device_assertion?: boolean;
    /** Host-derived from requires_panel_release === true per room-nodes-contract-v2 Part 1. */
    human_only: boolean;
    released_via?: string;
    released_at?: number | string;
    summary?: string;
}
interface DeviceApproveResponse {
    ok: boolean;
    status?: string;
    user_code?: string;
    client_name?: string;
    message?: string;
}
interface DeviceDenyResponse {
    ok: boolean;
    status?: string;
    user_code?: string;
    message?: string;
    /** True when the gateway returned 404/405 because /v1/auth/cli/device/deny is not deployed yet. */
    unsupported?: boolean;
}
interface ActiveSession {
    session_id: string;
    device_name?: string;
    surface?: string;
    platform?: string;
    user_agent?: string;
    ip_address?: string;
    created_at?: number | string;
    last_seen_at?: number | string;
    expires_at?: number | string;
    is_current?: boolean;
    scopes?: string[];
    /** this session's device key, as the gateway's session list gives it */
    device_key?: SessionDeviceKey;
}
/**
 * A session's device key (GET /v1/auth/sessions, per session). pending_id is set while the session
 * asks to use a new key to approve actions. expires_in (seconds) is not in the list: only a host that
 * knows it passes it, and only then the expiry shows.
 */
interface SessionDeviceKey {
    has_key?: boolean;
    key_kind?: string;
    device_name?: string;
    pending_id?: string | null;
    expires_in?: number;
}
interface RevokeOthersResponse {
    ok: boolean;
    revoked_count?: number;
}
interface OrchestraAgentSession {
    id: string;
    name?: string;
    title?: string;
    surface?: string;
    state: CanonicalAgentState;
    task?: string;
    project?: string;
    roomName?: string;
    done?: number;
    all?: number;
    progress?: number;
    need?: string;
    needs?: number;
    error?: string;
    moved_at?: number;
    updatedAt?: number;
    online?: boolean;
    mode?: string;
    source?: string;
}
interface OrchestraRoomSummary {
    id: string;
    name: string;
    goal?: string;
    master_session?: string;
    master_session_id?: string;
    member_count?: number;
    /** who is in the room and what each one is doing now (rooms joined with the live agent graph) */
    members?: Array<{
        session: string;
        name: string;
        role: string;
        state: string;
        task?: string;
        moved_at?: number;
    }>;
    working?: number;
    attention?: number;
    last_activity?: number;
}
interface VerificationSectionErrors {
    confirmations?: string;
    sessions?: string;
    agents?: string;
    rooms?: string;
}
interface VerificationSnapshot {
    confirmations: ConfirmationGate[];
    sessions: ActiveSession[];
    agents: OrchestraAgentSession[];
    rooms: OrchestraRoomSummary[];
    /** Unix timestamp in milliseconds when snapshot was fetched. */
    fetchedAt: number;
    errors: VerificationSectionErrors;
}
interface ConfirmationDecideResponse {
    ok: boolean;
    confirmation_id: string;
    status: string;
    decision?: GateDecision;
    released_via?: string;
    released_at?: number | string;
}
interface SessionRevokeResponse {
    ok: boolean;
    session_id?: string;
    revoked_count?: number;
}

declare function gateOptions(gate: ConfirmationGate): string[];
type Decide = (confirmationId: string, decision: GateDecision, options?: DecisionRequestOptions) => Promise<{
    ok: boolean;
    panelOnly?: boolean;
    alreadyResolved?: boolean;
    error?: string;
}>;
/**
 * One "needs your yes" card (owner 12-14: one logic everywhere): the top bar's hub and the home both draw a pending
 * decision with this, and both send it through the same decideConfirmation (/v1/confirmations/{id}/decide).
 */
declare const DecisionCard: React__default.FC<{
    gate: ConfirmationGate;
    busy?: boolean;
    onDecide?: Decide;
    onOpenPendingControl?: () => void;
    size?: 'compact' | 'large';
    /** this device can release a person-only decision itself (the host knows: Touch ID on the Mac app) */
    canReleaseHere?: boolean;
}>;

type SessionsHubTab = 'agents' | 'rooms' | 'tasks' | 'servers';
interface SessionsHubConnectionStatus {
    state: 'connecting' | 'connected' | 'degraded' | 'offline';
    gatewayUrl: string;
    latencyMs: number | null;
    detail?: string | null;
}
interface SessionsHubBackgroundTask {
    id: string;
    title: string;
    status: string;
    kind?: string;
    progress?: number | null;
    started_at?: string | number;
    detail?: string;
    session_id?: string;
    session_title?: string;
    project?: string;
}
interface SessionsHubConnectedSession {
    id: string;
    slot_id?: string;
    repo_key?: string;
    title: string;
    kind?: string;
    status?: string;
    surface?: string;
    terminal_online?: boolean;
}
interface UnifiedSessionsHubProps {
    agents: OrchestraAgentSession[];
    rooms: OrchestraRoomSummary[];
    connectedSessions?: SessionsHubConnectedSession[];
    backgroundTasks?: SessionsHubBackgroundTask[];
    connection?: SessionsHubConnectionStatus;
    /** 'popover' for Desktop/Panel tray, 'sheet' for Mobile bottom sheet, 'page' for full view. */
    variant?: 'popover' | 'sheet' | 'page';
    refreshing?: boolean;
    initialTab?: SessionsHubTab;
    onRefresh?: () => Promise<void> | void;
    onSelectAgent?: (agent: OrchestraAgentSession) => void;
    onAttachConnectedSession?: (session: SessionsHubConnectedSession) => void;
    onOpenAgentsRoom?: (roomId?: string) => void;
    onOpenPendingControl?: () => void;
    /** the Servers tab's "Manage servers" (Settings -> Cloud SSH); without it the tab is not shown */
    onManageServers?: () => void;
    /** changes when the computer's tray asks to open "control from afar" */
    openRemoteSignal?: number;
    pendingAttentionCount?: number;
    pendingConfirmations?: ConfirmationGate[];
    pendingGateId?: string | null;
    onDecideConfirmation?: (confirmationId: string, decision: GateDecision, options?: DecisionRequestOptions) => Promise<{
        ok: boolean;
        panelOnly?: boolean;
        alreadyResolved?: boolean;
        error?: string;
    }>;
    className?: string;
    /** work on this computer: how much runs, how much waits for the person (the Tasks tab's badge and alert) */
    localWork?: {
        running: number;
        held: number;
    };
    /** control from afar: is it on for the account, its one-line summary (null: not set up), a session's own route */
    remote?: {
        accountOn: boolean;
        accountSummary: string | null;
        routeFor: (sessionId: string) => string | null;
    };
    /** the control-from-afar panel, opened from the Agents tab */
    renderRemotePanel?: (onDone: () => void) => React__default.ReactNode;
    /** the Servers tab's content */
    serversPanel?: React__default.ReactNode;
    /** the Tasks tab's content */
    tasksPanel?: React__default.ReactNode;
    /** the answer box in an open agent card */
    renderReplyBox?: (sessionId: string) => React__default.ReactNode;
    /** this device can release a person-only decision itself */
    canReleaseHere?: boolean;
}
interface SurfaceBadgeInfo {
    id: string;
    /** the source's name on screen */
    label: string;
    icon: React__default.ReactNode;
}

declare function resolveEcosystemSurface(raw?: string | null): SurfaceBadgeInfo;
/**
 * UnifiedSessionsHub — Canonical, purely presentational Live Agents, Sessions,
 * Tandem Rooms, Background Tasks, and Cloud OS Connection Hub (`@imperal/ui-kit`-ready).
 *
 * Shared across Desktop System Tray Popover, Imperal Panel, and Mobile Bottom Sheet.
 * Strictly uses semantic `--imp-*` tokens, zero native `<select>`, zero direct Tauri calls,
 * and shows ecosystem surface badges on every active session.
 */
declare const UnifiedSessionsHub: React__default.FC<UnifiedSessionsHubProps>;

type ProviderAvatarId = CloudByollmProviderId;
interface ProviderMeta {
    id: ProviderAvatarId;
    label: string;
    shortLabel: string;
    monogram: string;
    accentBg: string;
    accentText: string;
    primary: boolean;
    recommended?: boolean;
    supportsOAuth?: boolean;
    requiresBaseUrl?: boolean;
    keyPlaceholder?: string;
    consoleUrl?: string;
}
/** a provider's one-line description, in the language on screen */
declare function providerDescription(id: ProviderAvatarId): string;
/** the label of the link to a provider's key console, in the language on screen */
declare function providerConsoleLabel(id: ProviderAvatarId): string;
declare const PRIMARY_PROVIDERS: ProviderMeta[];
declare const SECONDARY_PROVIDERS: ProviderMeta[];
declare const ALL_PROVIDERS: ProviderMeta[];
declare function getProviderMeta(id: string): ProviderMeta | undefined;
declare const EMPTY_CLOUD_CONFIG: CloudByollmConfig;
declare function defaultCloudByollmConfig(): CloudByollmConfig;
/**
 * Safely normalize a raw `/v1/me/llm` payload from the gateway.
 * The server returns `null` for unset optional slots (`fast_model`, `reasoning_model`)
 * and may omit nested keys on fresh accounts; normalizing once prevents UI crashes.
 */
declare function normalizeCloudByollmConfig(raw?: Partial<CloudByollmConfig> | Record<string, unknown> | null): CloudByollmConfig;
/**
 * Build a clean `models` payload for `PUT /v1/me/llm`:
 * unset optional slots send `{ provider: '', model: '', reasoning_effort: 'auto' }`
 * (the gateway skips `null` as "keep existing", so explicit empty strings are required to clear a slot),
 * and platform answer_checker sends only `{ mode: 'platform' }`.
 */
declare function buildCloudByollmModelsPayload(models: CloudByollmModelsConfig): NonNullable<CloudByollmUpdatePayload['models']>;
interface ClientKeyValidation {
    valid: boolean;
    warning?: string;
    error?: string;
}
interface KeyFormatValidationResult {
    ok: boolean;
    cleaned: string;
    message?: string;
    hint?: string;
}
declare function sanitizeCandidateKey(raw: string): string;
declare function validateKeyFormat(provider: CloudByollmProviderId, rawKey: string): KeyFormatValidationResult;
declare function validateClientKeyFormat(provider: CloudByollmProviderId, rawKey: string): ClientKeyValidation;
declare function validateCustomEndpointUrl(url: string): string | null;
declare function validateCustomHttpsUrl(url: string): string | null;
declare function formatContextTokens(tokens?: number): string;
declare function formatModelPrice(model: CloudByollmModel): string;
declare const REASONING_EFFORT_OPTIONS: Array<{
    value: ReasoningEffort;
}>;
/** a reasoning effort's name, in the language on screen */
declare function reasoningEffortLabel(value: ReasoningEffort): string;
/** The platform's one name on every surface (spec step 4: it had seven - "Imperal Cloud", "Platform AI", ...). */
declare const IMPERAL_AI_LABEL = "Imperal AI";
/**
 * Is the person's own key really in use? One rule for every view (header, quick control, settings, tray, phone):
 * switched on, a main model chosen, and that model's provider holds a key. Before, three views each had their own.
 */
declare function isOwnKeyActive(config: CloudByollmConfig | null | undefined): boolean;

interface ByollmQuickTestResult {
    ok: boolean;
    latencyMs?: number | null;
    detail?: string | null;
    hint?: string | null;
    model?: string;
    provider?: string;
}
interface ByollmQuickSlotUpdate {
    provider: string;
    model: string;
    /** Only supplied when the model explicitly supports reasoning; omitted otherwise. */
    reasoningEffort?: ReasoningEffort;
    /** For answer_checker slot: switch between platform and custom mode. */
    checkerMode?: 'platform' | 'custom';
}
/** What the person chose in the quick control and has not saved yet. */
interface ByollmQuickChanges {
    enabled?: boolean;
    fallback?: FallbackMode;
    slots: Partial<Record<ByollmSlotKey, ByollmQuickSlotUpdate>>;
}
interface ByollmQuickControlProps {
    config: CloudByollmConfig | null | undefined;
    /** 'popover' for Desktop/Panel header tray, 'sheet' for Mobile bottom sheet. */
    variant?: 'popover' | 'sheet';
    busy?: boolean;
    error?: string | null;
    errorHint?: string | null;
    /** ONE explicit save of everything chosen (owner 12-13: no option is saved by just clicking it); resolves true
     *  when saved, false when refused (then the choices stay as a draft) */
    onSaveChanges?: (changes: ByollmQuickChanges) => Promise<boolean>;
    onLoadSlotModels?: (slot: ByollmSlotKey, opts?: {
        refresh?: boolean;
    }) => Promise<CloudByollmModelItem[]>;
    onTestSlot?: (slot: ByollmSlotKey, provider: string, model: string) => Promise<ByollmQuickTestResult>;
    onOpenFullSettings?: () => void;
    /** a provider was connected, changed or removed right here (the same ProviderConnectPanel as in Settings) */
    onProviderUpdated?: (next: CloudByollmConfig) => void;
    className?: string;
    /** the providers shown first, and the rest behind "More providers" */
    primaryProviders?: ProviderMeta[];
    secondaryProviders?: ProviderMeta[];
    /** the connect form for a picked provider (the host's, with its own key and sign-in flow) */
    renderConnect?: (meta: ProviderMeta, onClose: () => void) => React__default.ReactNode;
}
/**
 * Purely presentational, `@imperal/ui-kit`-ready BYOLLM Quick Control.
 * Zero direct platform/Tauri/API calls, 100% semantic `--imp-*` tokens,
 * zero native `<select>`, strict gateway `b866bf6` 4-slot + `capabilities.reasoning` compliance.
 */
declare const ByollmQuickControl: React__default.FC<ByollmQuickControlProps>;

/**
 * Who answers: Imperal AI or the person's own key - the ONE switch of the desktop (spec step 4: there were six).
 * Full view in Settings and in the header's quick panel; the same two choices, words and rule everywhere.
 * `active` is byollmMeta.isOwnKeyActive (on + main model + its provider has a key).
 * A click only CHOOSES; nothing changes until Save (owner 12-12: a look at the settings must never switch the
 * engine under a running marathon).
 */
declare const AiEngineSwitch: React__default.FC<{
    active: boolean;
    connectedCount: number;
    busy?: boolean;
    compact?: boolean;
    onChooseImperal: () => void;
    onChooseOwnKey: () => void;
    /** the variant being looked at (true = own key), so the screen can show its settings before Save */
    onPreviewChange?: (ownKey: boolean) => void;
    /** part of a bigger form (owner 12-13: every option is saved by ONE explicit Save): no own Save bar - the form
     *  reads the choice through onPreviewChange and saves it with everything else */
    embedded?: boolean;
    /** changes when the form drops its unsaved changes: the choice goes back to what is saved */
    resetKey?: number;
}>;

type ResolvedLocale = string;
/** the language on screen (the host's, given through TextProvider) */
declare function useI18n(): {
    locale: ResolvedLocale;
};
declare const UiMarkdown: React__default.FC<{
    content: string;
    className?: string;
}>;
declare const UiAlert: React__default.FC<{
    title?: string;
    message: string;
    variant?: 'info' | 'success' | 'warning' | 'error';
    dismissible?: boolean;
}>;
declare const UiEmpty: React__default.FC<{
    title: string;
    description?: string;
    icon?: string;
}>;
declare const UiBadge: React__default.FC<{
    label: string;
    variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
    size?: 'sm' | 'md';
    dot?: boolean;
}>;
declare function isPreviewRuntime(): boolean;
declare function formatUnixRelative(ts?: number | null): string;
declare function formatIsoShort(iso?: string | null): string;
/** The exact moment, date and time, in the person's locale and time zone: "13 Dec 2026, 00:41". */
/** The time under a message (owner 12-14: "Dec 14, 2026 at 02:01 AM" under every line was noise): today - the time;
 *  this year - day, month and time; older - with the year. The exact moment stays in the hover title. */
declare function formatMessageTime(iso?: string | null, now?: Date): string;
declare function formatIsoExact(iso?: string | null): string;

interface VerificationCopy {
    title: string;
    subtitle: string;
    previewBadge: string;
    allClear: string;
    lastUpdated: string;
    refresh: string;
    refreshing: string;
    authRequiredTitle: string;
    authRequiredMessage: string;
    kpi: {
        pendingApprovals: string;
        activeDevices: string;
        liveAgents: string;
    };
    tabs: {
        all: string;
        approvals: string;
        device: string;
        sessions: string;
        agents: string;
    };
    approvals: {
        title: string;
        subtitle: string;
        emptyTitle: string;
        emptyDesc: string;
        moneyBannerTitle: string;
        moneyBannerDesc: string;
        openPanelBtn: string;
        approvedOk: string;
        rejectedOk: string;
        panelOnlyError: string;
        alreadyResolved: string;
    };
    device: {
        title: string;
        subtitle: string;
        inputLabel: string;
        inputPlaceholder: string;
        approveBtn: string;
        approvingBtn: string;
        denyBtn: string;
        denyingBtn: string;
        helperText: string;
        invalidCode: string;
        successTitle: string;
        successDesc: string;
        deniedTitle: string;
        deniedDesc: string;
        denyUnavailable: string;
    };
    sessions: {
        title: string;
        subtitle: string;
        emptyTitle: string;
        emptyDesc: string;
        unknownDevice: string;
        currentBadge: string;
        lastActive: string;
        revokeBtn: string;
        confirmRevokeBtn: string;
        revokeOthersBtn: string;
        confirmRevokeOthersBtn: string;
        cancelBtn: string;
        revokedOk: string;
        revokedOthersOk: string;
    };
    agents: {
        title: string;
        subtitle: string;
        roomsLabel: string;
        emptyTitle: string;
        emptyDescription: string;
        stateWork: string;
        stateWait: string;
        stateFail: string;
        stateIdle: string;
        needsLabel: string;
    };
}
declare function getVerificationCopy(locale: ResolvedLocale): VerificationCopy;

interface DeviceVerifyCardProps {
    copy: VerificationCopy['device'];
    busy?: boolean;
    denying?: boolean;
    compact?: boolean;
    onApprove: (normalizedCode: string) => Promise<DeviceApproveResponse>;
    onDeny?: (normalizedCode: string) => Promise<DeviceDenyResponse>;
    /** who asks to sign in with this code (the host asks the gateway); without it the card shows no asker */
    onLookup?: (normalizedCode: string) => Promise<DeviceAsker>;
}
/** who asks to sign in - shown before "Approve" */
type DeviceAsker = {
    client_kind?: string;
    device_name?: string;
    os_name?: string;
    os_version?: string;
    app_version?: string;
    ip?: string;
    created_at?: string | number;
};
declare const DeviceVerifyCard: React__default.FC<DeviceVerifyCardProps>;

type SecurityCenterTab = 'approvals' | 'device' | 'devices';
interface UnifiedSecurityCenterProps {
    confirmations: ConfirmationGate[];
    sessions: ActiveSession[];
    locale?: ResolvedLocale;
    /** 'popover' for Desktop/Panel tray, 'sheet' for Mobile bottom sheet, 'page' for full view. */
    variant?: 'popover' | 'sheet' | 'page';
    panelUrl?: string;
    pendingGateId: string | null;
    pendingSessionId: string | null;
    revokingOthers: boolean;
    approvingDevice: boolean;
    denyingDevice: boolean;
    refreshing?: boolean;
    errors?: VerificationSectionErrors;
    initialTab?: SecurityCenterTab;
    onRefresh?: () => Promise<void> | void;
    onDecideConfirmation: (confirmationId: string, decision: GateDecision) => Promise<{
        ok: boolean;
        panelOnly?: boolean;
        alreadyResolved?: boolean;
        error?: string;
    }>;
    onApproveDeviceCode: (rawCode: string) => Promise<{
        ok: boolean;
        message?: string;
        error?: string;
    }>;
    onDenyDeviceCode: (rawCode: string) => Promise<{
        ok: boolean;
        message?: string;
        unsupported?: boolean;
        error?: string;
    }>;
    onRevokeSession: (sessionId: string) => Promise<{
        ok: boolean;
        error?: string;
    }>;
    onRevokeOtherSessions: () => Promise<{
        ok: boolean;
        error?: string;
    }>;
    onOpenExternalUrl?: (url: string) => void | Promise<void>;
    onOpenDevicesSettings?: () => void;
    className?: string;
    /** this device can release a person-only decision itself (the host knows: Touch ID on the Mac app) */
    canReleaseHere?: boolean;
    /** who asks to sign in with a device code (the host asks the gateway) */
    onLookupDeviceCode?: DeviceVerifyCardProps['onLookup'];
    /** approves a session's pending device key (its device_key.pending_id); given, the card shows an Approve button */
    onApproveDeviceKey?: (pendingId: string) => Promise<void>;
    /** where a pending device key is approved when there is no onApproveDeviceKey (the panel's devices page) */
    approveDeviceKeyHref?: string;
    /** denies a session's pending device key (its device_key.pending_id); given, the card shows a Deny button */
    onDenyDeviceKey?: (pendingId: string) => Promise<void>;
    /** sign-in requests from new computers, as the gateway lists them; each shows a card at the top of Approvals */
    signInRequests?: SignInRequest[];
    /** approves THIS sign-in request (its request_id) with the code the person typed from the new computer's screen;
     *  the host sends both, so the gateway refuses a code that belongs to another request */
    onApproveSignInRequest?: (requestId: string, userCode: string) => Promise<void>;
    /** denies a sign-in request by its request_id */
    onDenySignInRequest?: (requestId: string) => Promise<void>;
}
/** One sign-in request from a new computer, as the gateway sends it. The gateway never sends the code. */
interface SignInRequest {
    request_id: string;
    client_kind?: string;
    device_name?: string;
    os_name?: string;
    os_version?: string;
    app_version?: string;
    ip?: string;
    /** when the sign-in started (ISO) */
    created_at?: string;
    /** seconds the request lives from created_at */
    expires_in?: number;
}
/**
 * When a sign-in request ends, in ms since the epoch, or null when it does not say. With no created_at the
 * expiry counts from `seenAt`, the moment this page first showed it.
 */
declare function signInRequestExpiresAt(request: SignInRequest, seenAt: number): number | null;
interface SignInRequestCardProps {
    request: SignInRequest;
    /** approves this request (request_id) with the code the person typed - both go to the gateway, which refuses a
     *  code of another request; a thrown Error's message shows on the card. Without it the card is information
     *  only: no code field, no buttons. */
    onApprove?: (requestId: string, userCode: string) => Promise<void> | void;
    /** denies by request_id; a thrown Error's message shows on the card */
    onDeny?: (requestId: string) => Promise<void> | void;
    className?: string;
}
/**
 * One sign-in request from a new computer. The device name is the client's own word, so the card says so and
 * shows beside it the platform, the app, the address, when the sign-in started and the minutes left. The
 * person types the code the new computer shows; the gateway never sends it, so the card never shows one.
 * Approve stays off until a code is typed; Deny needs no code. The card drops itself once the request expires.
 */
declare const SignInRequestCard: React__default.FC<SignInRequestCardProps>;
/** How long the result line of a decision stays in place of its card. */
declare const OUTCOME_MS = 6000;
/**
 * UnifiedSecurityCenter — Canonical, purely presentational Security & Trust entry point
 * shared across Desktop Header Tray, Imperal Panel, and Mobile Bottom Sheet (`@imperal/ui-kit`-ready).
 *
 * Consolidates 2-Step Action Approvals, RFC 8628 Device Pairing Codes, and Trusted Devices
 * into a single cohesive Shield entry point with zero duplicate triggers, zero raw hex,
 * and mobile >= 44px touch targets.
 */
declare const UnifiedSecurityCenter: React__default.FC<UnifiedSecurityCenterProps>;

interface ApprovalsPanelProps {
    /** this device can release a person-only decision itself (the host knows) */
    canReleaseHere?: boolean;
    gates: ConfirmationGate[];
    locale: ResolvedLocale;
    copy: VerificationCopy['approvals'];
    pendingGateId: string | null;
    panelUrl?: string;
    compact?: boolean;
    onDecide: (confirmationId: string, decision: GateDecision) => Promise<{
        ok: boolean;
        panelOnly?: boolean;
        alreadyResolved?: boolean;
        error?: string;
    }>;
    onOpenExternalUrl?: (url: string) => void | Promise<void>;
    /** other things waiting on the person (sign-in requests, new device keys), shown first as items of this block */
    children?: React__default.ReactNode;
    /** how many of them there are: counted in the badge, and the empty state shows only when this and the gates are 0 */
    extraCount?: number;
    /** something else stands in the list (a decision's result line): no empty state under it */
    hideEmpty?: boolean;
}
declare const ApprovalsPanel: React__default.FC<ApprovalsPanelProps>;

interface SessionsPanelProps {
    sessions: ActiveSession[];
    copy: VerificationCopy['sessions'];
    pendingSessionId: string | null;
    revokingOthers: boolean;
    compact?: boolean;
    onRevoke: (sessionId: string) => Promise<{
        ok: boolean;
        error?: string;
    }>;
    onRevokeOthers: () => Promise<{
        ok: boolean;
        error?: string;
    }>;
}
declare const SessionsPanel: React__default.FC<SessionsPanelProps>;

/**
 * One rule for "a confirmation waiting for the person" (owner 12-12: the tray lock was yellow with nothing to see):
 * an open status AND not past its time - a gate whose ttl ran out can no longer be decided and must not count, in
 * the tray, the header badge or the Security Center list alike.
 */
declare function isLiveConfirmation(g: ConfirmationGate, nowMs?: number): boolean;

/** The device-code formatters and the panel address the verification pieces show (the host keeps the calls). */
declare const DEFAULT_PANEL_URL = "https://panel.imperal.io";
declare function normalizeDeviceUserCode(raw: string): string;
declare const normalizeDeviceCode: typeof normalizeDeviceUserCode;
declare function formatDeviceCodeInput(raw: string): string;

/**
 * Copy that pastes clean (owner 12-18: "the cleanest and best in the world"). A message is copied from its own words,
 * never from the page: the HTML is drawn from the Markdown by the same renderer the chat uses, in a detached element,
 * so hover tools, buttons, app classes and the kernel's claim marks never reach the clipboard.
 */
/** The kernel's claim marks ([L1 read], [L3 checked], [unchecked]) are for the kernel's own check, not for reading
 *  (owner 12-06: no kernel debug on chat surfaces) - the check is the one word under the answer. */
declare function withoutClaimMarks(text: string): string;
/** the plain text of a message: its Markdown without claim marks, with \n line ends, trimmed */
declare function messageClipboardText(markdown: string): string;
/** the HTML of a message for the clipboard: headings, lists, links, bold, italic, code, tables - and no class, data-*,
 *  style or control of the app. Returns '' where there is no DOM to draw in. */
declare function messageClipboardHtml(markdown: string): string;
interface CopyMessageOptions {
    /** the person's own message: plain text only (no HTML flavour) */
    plainOnly?: boolean;
}
/**
 * Copy one message: one ClipboardItem with text/html and text/plain, so a rich editor gets headings, lists, links and
 * tables and a plain field gets clean text. Where ClipboardItem or clipboard.write is missing (or refused) the plain
 * text is written alone. Resolves true when something reached the clipboard.
 */
declare function copyMessage(markdown: string, options?: CopyMessageOptions): Promise<boolean>;

/**
 * The one message bubble of every chat (owner 12-13: the agent chat looked like another product - other sizes,
 * other cards). Chats, agents and coworking draw a person's line and Webbee's answer with this component only:
 * the same width, type size, colours, corners, the actions under it (copy, read aloud) and the line beside them.
 */
interface ChatBubbleProps {
    role: 'user' | 'assistant';
    /** the message text: plain for the person, Markdown for Webbee */
    content: string;
    /** a bubble of a run of messages from one speaker: its corners (getBubbleRadius); a single bubble by default.
     *  Since 0.13.0 only the person's bubble has corners - an answer has no frame, the prop is accepted and unused there */
    radiusClass?: string;
    /** Webbee's avatar next to this bubble (the last of a run); the place is kept for the others */
    showAvatar?: boolean;
    /** the assistant's own face in place of Webbee's (a white-label assistant); showAvatar still decides where */
    avatar?: React__default.ReactNode;
    /** space between this bubble and the one before (a new speaker starts further away) */
    gapClass?: string;
    /** read-aloud: on when this bubble is being spoken */
    speaking?: boolean;
    onSpeak?: () => void;
    speakLabel?: string;
    /** what sits above the bubble in the answer column (the kind of message, the steps of the work) */
    above?: React__default.ReactNode;
    /** what sits inside the bubble after the text (attachments) */
    extra?: React__default.ReactNode;
    /** a person's message: replaces the plain text (e.g. the folder note) */
    userContent?: React__default.ReactNode;
    /** the line under the bubble (where, when, details) and anything after it (suggested replies); since 0.13.2 it
     *  stands in one row after the copy and read-aloud actions */
    footer?: React__default.ReactNode;
    /** the last answer of the chat: its actions stay in sight (others show on hover, focus and always on touch) */
    isLast?: boolean;
    onHoverChange?: (hovered: boolean) => void;
    testId?: string;
}
declare const DEFAULT_USER_RADIUS = "rounded-2xl rounded-br-sm";
declare const DEFAULT_ASSISTANT_RADIUS = "rounded-2xl rounded-bl-sm";
declare const ChatBubble: React__default.FC<ChatBubbleProps>;

/** the shape of a message action without its colour: a 24 px high ghost button, no frame, no shadow, no panel */
declare const MESSAGE_ACTION_BASE = "inline-flex h-6 items-center gap-1 rounded-md px-1 text-2xs leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";
/** the quiet look of a message action: a 14 px ghost icon in the subtle text colour, the body colour on hover */
declare const MESSAGE_ACTION = "inline-flex h-6 items-center gap-1 rounded-md px-1 text-2xs leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus text-subtle hover:text-body";
/**
 * Copy one message (owner 12-18): the answer as clean HTML and plain text, the person's own line as plain text only.
 * The icon turns into a check and "Copied" for 1.5 s, read out politely.
 */
declare const CopyMessageButton: React__default.FC<{
    /** the message's own words: Markdown for an answer, plain text for the person */
    content: string;
    plainOnly?: boolean;
    className?: string;
}>;

/**
 * The one set of sizes of everything in a chat (owner 12-14: "sizes in the chat must be ideal ... everything
 * canonical"): Webbee's answers, agents' messages, stop notices and errors share one column; the person's own
 * line is narrower. The feed and its columns keep the whole width of the window (owner 12-12, again 12-16).
 */
/** the one reading column of a chat (owner 12-18: laconic and calm): the feed and the composer share it, so the answers
 *  and the field under them stand on the same 700 px line on the desktop and the panel */
declare const CHAT_COLUMN = "mx-auto w-full max-w-[700px]";
/** Webbee's answer takes the whole chat column with no bubble frame - plain text on the page, like a document (12-18) */
declare const ANSWER_COLUMN = "min-w-0 w-full";
declare const USER_COLUMN = "min-w-0 max-w-[85%]";
/** the gutter where Webbee's avatar stands, kept empty for everything else in her column */
declare const AVATAR_GUTTER = "w-8 shrink-0 hidden sm:flex justify-center mr-1";
/** the person's line runs to the window's right edge, like the answers use the whole width (owner 12-16, later:
 * "not the whole width as it was, only a big gap on the right" - the reading measure is gone) */
declare const USER_ROW_MEASURE = "w-full";
/** one text size for every message body */
declare const MESSAGE_TEXT = "text-[15px] leading-[1.65]";
/** the person's own message: a quiet bubble in the dark blue tint of the chosen sidebar row, not bright primary (12-18) */
declare const USER_BUBBLE = "bg-primary/25 text-body";

/**
 * What kind of message this is, above its bubble - the same icons and names (texts "messageKind.*") on every surface.
 * Colours are token meanings, not hues: a kind is also told apart by its icon and its name. A plain answer has none.
 */
declare const MESSAGE_KINDS: Record<string, {
    icon: string;
    color: string;
}>;
/** The kind from the message as the gateway sent it (type / message_type, top level or metadata). */
declare function messageKind(raw: Record<string, unknown> | null | undefined): string | null;
/** A kind that means the turn failed: its bubble gets a retry. */
declare const isFailedKind: (kind: string | null) => boolean;
declare const MessageKindChip: React__default.FC<{
    kind: string | null;
}>;

/**
 * A message between agents, in Webbee's column like her answers (owner 12-13: incoming ones were heavy blue cards,
 * outgoing ones a grey line with the delivery receipt). Incoming: who, topic, the body. Outgoing (direction "out"):
 * Webbee's own message to `to`. Never the person's bubble. The person sees every agent's message (owner 12-14) - in
 * the answer column, a long one folded to its start; the session id only on hover, the models' own reminder that
 * agent words approve nothing is not shown (it is for the models, not for people).
 */
declare const AgentMessageCard: React__default.FC<{
    content: string;
    time?: string;
    direction?: 'in' | 'out';
    to?: string;
}>;

/**
 * What one answer cost and used, as the money door counted it. Every field is optional: the hint shows only the
 * lines whose data came. `charged: false` = the charge is not counted yet.
 */
interface MessageUsageData {
    /** what the person paid for this answer, in credits */
    credits?: number;
    /** the model work part (also the price when `credits` is absent) */
    turn_credits?: number;
    function_credits?: number;
    kernel_credits?: number;
    service_credits?: number;
    /** tokens the model read that it had not seen before */
    fresh_in?: number;
    /** tokens the model read again from its cache */
    cache_read?: number;
    cache_write?: number;
    /** tokens of the answer */
    out?: number;
    charged?: boolean;
}
/** The price of the answer: `credits`, else `turn_credits`. */
declare function usagePrice(u: MessageUsageData): number | undefined;
/** The hint's lines in plain words, only those with data (owner 12-18: no number under a message without its meaning). */
declare function usageHintLines(u: MessageUsageData): string[];
/**
 * Under an answer: only the price ("28 credits", "charging…" while it is counted), with an info hint on hover,
 * keyboard focus and tap that says what the numbers mean. One part for the chat line and the agent pane.
 * The hint sits over the content (absolute), so opening it moves nothing.
 */
declare const MessageUsage: React__default.FC<{
    usage: MessageUsageData;
    className?: string;
}>;

/** What one answer cost and which one it is, read from the message as the gateway sent it (top level or metadata). */
interface MessageMeta {
    model?: string;
    byollm?: boolean;
    /** @deprecated no longer shown; the hint spells out the tokens from `split` */
    llmTokens?: number;
    credits?: number;
    /** @deprecated no longer shown */
    approx?: boolean;
    serviceCredits?: number;
    /** the parts of the price, when the gateway sends them */
    turnCredits?: number;
    functionCredits?: number;
    kernelCredits?: number;
    /** true once the money door counted it, false while it is still counting, absent for an older message */
    charged?: boolean;
    split?: {
        fresh_in: number;
        cache_read: number;
        cache_write: number;
        out: number;
    };
    messageId?: string;
}
declare function readMessageMeta(raw: Record<string, unknown> | null | undefined, fallbackId?: string): MessageMeta;
/** A message's meta as the one usage part takes it (a zero price of an uncharged older message is left out). */
declare function usageOfMeta(meta: MessageMeta): MessageUsageData;
/**
 * Under an answer: the model (own key marked), the price through MessageUsage (its meaning in the hint) and the
 * message id to copy. Kept for hosts; a new host may put MessageUsage next to its own items.
 * @deprecated use MessageUsage with usageOfMeta(meta) for the price; this row delegates to it.
 */
declare const MessageMetaRow: React__default.FC<{
    meta: MessageMeta;
    inline?: boolean;
}>;

/**
 * The one form of an error in a chat (owner 12-14: errors sized and styled canonically): a short line - what
 * happened - in the answer column; the rest of the text on "Details"; at most one action and a close.
 */
declare const ChatErrorLine: React__default.FC<{
    text: string;
    /** the one thing to do about it (retry, top up, open settings) */
    action?: {
        label: string;
        onClick: () => void;
    };
    onDismiss?: () => void;
    /** in the feed (Webbee's column) or as a line above it */
    inFeed?: boolean;
}>;

interface EmptyAction {
    label: string;
    icon?: React__default.ReactNode;
    onClick: () => void;
    primary?: boolean;
    testId?: string;
}
/**
 * An empty section is never a sentence alone (owner 12-14): it says what goes here in a few words and offers the
 * action that fills it - new chat, create an agent, create a project, add a person, add an agent. Every button
 * calls the one function of its action, the same as everywhere else.
 */
declare const EmptyActions: React__default.FC<{
    hint?: string;
    actions: EmptyAction[];
    testId?: string;
    compact?: boolean;
}>;

/**
 * Who an agent is, said one way on every screen (owner 12-14: the sidebar, the hive and "Add an agent to the project"
 * each guessed on their own - eight "Webbee" rows, bare numbers, cut names). One rule here:
 *  - a person's own chat with Webbee (desktop, panel, Telegram, phone, an automation run) is NOT an agent;
 *  - an agent is named by its own name, else by what it does - no session numbers;
 *  - where it lives: this computer, the cloud, or outside through MCP;
 *  - what it does and when it last moved, in one short line.
 */
interface CloudAgentLike {
    id: string;
    name?: string;
    title?: string;
    surface?: string;
    source?: string;
    task?: string;
    project?: string;
    state?: string;
    need?: string;
    moved_at?: number;
    updatedAt?: number;
}
/** A person's own chat with Webbee or an automation run - not an agent one adds or opens as an agent */
declare function isPersonChat(g: CloudAgentLike): boolean;
declare function agentWhere(g: CloudAgentLike): 'cloud' | 'mcp';
/** A name from words: session numbers and ids out, trailing punctuation off; the row cuts it to its width */
declare function cleanAgentName(raw: string, fallback: string): string;
declare function agentDisplayName(g: CloudAgentLike): string;
/** "2 min", "3 h", "Dec 12" - how long ago it last moved */
declare function sinceWords(sec: number | undefined, nowMs?: number): string;
/** Its state in a word: works / waits for you / failed / free, with how long ago when free */
declare function agentStateWord(state: string | undefined, movedAt: number | undefined): string;
/** One short line under the name: what it does, and where */
declare function agentWhatLine(g: CloudAgentLike): string;

/** What a resident is doing - the kit's four canonical states (work / wait / fail / idle) */
type ResidentState = 'work' | 'wait' | 'fail' | 'idle';
interface Resident {
    id: string;
    name: string;
    kind: 'webbee' | 'agent' | 'person';
    state: ResidentState;
    /** what it does now, or what it waits for - the hover line */
    line?: string;
    onOpen?: () => void;
    /** a cloud agent's session: it can be answered right on its card (/v1/agent/sessions/{id}/inject) */
    sessionId?: string;
    /** the full name, when the shown one is shortened */
    fullName?: string;
    /** its conversation is the one open now */
    active?: boolean;
    /** where it lives: this computer, the cloud, or an outside agent through MCP */
    where?: 'local' | 'cloud' | 'mcp';
    /** when it last moved (seconds or ms) */
    movedAt?: number;
}
declare function stateWord(state: ResidentState): string;
/** A resident as a hive cell: the ring is its state, the face is who it is */
declare const HiveCell: React__default.FC<{
    resident: Resident;
    size?: number;
}>;
/**
 * "Who is with you now" (owner 12-14, the hive: people, Webbee and agents live together) - every resident as a
 * cell, its colour says what it does; a click opens it. The first thing in the sidebar.
 */
declare const HiveResidents: React__default.FC<{
    residents: Resident[];
    onInvite?: () => void;
    max?: number;
}>;

/**
 * The home feed (owner 12-18: "like a social network of our ecosystem, but insanely clear, needed and pleasant,
 * alive, for any person"): the parts HiveHome shows under the greeting - the spend in four quiet numbers with a thin
 * 30-day chart, and the live bell records as friendly cards. One column, the calm sidebar v4 look: small caps labels,
 * no heavy frames, kit tokens only.
 */
interface HomeSpend {
    totals: {
        today: number;
        yesterday: number;
        month: number;
        all: number | null;
    };
    series: {
        day: string;
        credits: number;
    }[];
    /** when set, the four numbers open the person's billing on a click, Enter or Space */
    onOpen?: () => void;
}
type HomeOpenTarget = BellTarget & {
    kind: string;
};
/** the small caps label of a home section (the sidebar v4 group label's look) */
declare const HomeSectionLabel: React__default.FC<{
    children: React__default.ReactNode;
}>;
/** credits said plainly: two decimals under 100, whole numbers above */
declare function formatCredits(n: number): string;
/** "YYYY-MM-DD" as a short local day ("Dec 17"), the day itself, never shifted by the time zone */
declare function formatDay(day: string): string;
/** a record counts as unseen when the gateway says so, else when it sits inside the source's unseen count */
declare function isUnseen(item: BellNotification, index: number, unseen: number): boolean;
/** the unseen records of kind automation with status failed */
declare function countFailedAutomations(items: BellNotification[], unseen: number): number;
/**
 * The one summary line under the greeting: what waits for the person and which automations failed, joined by " · ".
 * Null when there is nothing to report (the home then says something calm).
 */
declare function homeSummaryParts(waiting: number, failedAutomations: number): string | null;
/** the thin bars of the last 30 days; the day and its credits show on hover, focus or tap */
declare const SpendChart: React__default.FC<{
    series: HomeSpend['series'];
}>;
/** a spend amount with its unit, so a bare number never reads as money: "13,157 credits" */
declare function spendCredits(n: number): string;
/** four quiet numbers (all time hides when the host does not know it) and the 30-day bars; null spend = a skeleton */
declare const SpendSection: React__default.FC<{
    spend: HomeSpend | null;
}>;
interface BellFeedState {
    items: BellNotification[];
    unseen: number;
    available: boolean;
    error: string | null;
    loaded: boolean;
    hasMore: boolean;
    loadingMore: boolean;
    loadMore: () => void;
}
/**
 * The bell's records for the home: the first page on mount and again whenever the source's subscribe says the records
 * changed; "Show more" asks the page before the last record's seq. Never marks anything seen (that is the bell's).
 */
declare function useBellFeed(source: BellSource | undefined): BellFeedState;
/** one bell record as a friendly card: an icon by kind, one plain sentence, a relative time; a tap opens its target */
declare const FeedCard: React__default.FC<{
    item: BellNotification;
    unseen: boolean;
    now: Date;
    onOpenTarget?: (target: HomeOpenTarget) => void;
}>;
/** the live feed section: the records, a quiet empty or error line, and "Show more" while older pages exist */
declare const FeedSection: React__default.FC<{
    feed: BellFeedState;
    now: Date;
    onOpenTarget?: (target: HomeOpenTarget) => void;
}>;

/** "Good morning, Ann" by the hour of the given clock */
declare function homeGreeting(name: string, now?: Date): string;
/** One line of what is going on now, said plainly (who waits first, then who works) */
declare function hiveStatusLine(residents: Resident[], gates: number): string;
/**
 * The home of the hive (owner 12-14): Webbee in the centre - a greeting and what is going on now - and right under
 * it what waits for the person's yes. The person's field to talk to her stays where it always is, at the bottom.
 * v0.14.0 (owner 12-18) grows it into the home feed: a summary line, the spend, the live bell feed. Every new part
 * shows only when its prop is given, so a host that passes none sees the home as before.
 * v0.14.1 (owner 12-18): greeting, spend, then the 2 most urgent waiting cards with "Show all N", then the feed.
 */
declare const HiveHome: React__default.FC<{
    userName: string;
    /** this device can release a person-only decision itself */
    canReleaseHere?: boolean;
    /** the reply box under a resident that waits for an answer (the host's own, it talks to the agent) */
    renderReplyBox?: (sessionId: string) => React__default.ReactNode;
    residents: Resident[];
    gates: ConfirmationGate[];
    busyGateId?: string | null;
    onDecide?: (confirmationId: string, decision: GateDecision, options?: DecisionRequestOptions) => Promise<{
        ok: boolean;
        panelOnly?: boolean;
        alreadyResolved?: boolean;
        error?: string;
    }>;
    /** inside a project: the project's own start - its name, who works in it, only its agents' questions */
    project?: {
        name: string;
        agents: number;
        people: number;
    } | null;
    /** the name in the greeting ("Good morning, Ann"); default userName */
    greetingName?: string;
    /** the person's spend in credits; null = still loading (a quiet skeleton); absent = no spend section */
    spend?: HomeSpend | null;
    /** the bell's own source: the home shows its records as the live feed; absent = no feed */
    feed?: BellSource;
    /** a feed card was tapped: open its target (an app, a link, a share, an automation rule) */
    onOpenTarget?: (target: HomeOpenTarget) => void;
    /** the clock of the greeting and the relative times (tests); default the real time */
    now?: () => Date;
}>;

/** Webbee's face next to her answers - the same in chats and in agent feeds (owner 12-12). A white-label assistant
 *  passes its own picture and name (2026-12-17: the panel shows a tenant's own assistant, never Webbee's face). */
declare const WebbeeAvatar: React__default.FC<{
    size?: 'sm' | 'lg';
    pulsing?: boolean;
    src?: string;
    name?: string;
}>;

/**
 * An id shown plainly and copied in one click (owner 12-12: "для агентов везде явно показывать ID, чтобы легко
 * скопировать для шеринга"). Shows the tail when it is long; the whole id is in the tooltip and in the clipboard.
 */
declare const IdChip: React__default.FC<{
    id: string;
    label?: string;
    className?: string;
}>;

declare function useStickToBottom(scrollRef: RefObject<HTMLElement | null>, resetKey: unknown, enabled?: boolean): void;

declare function useExclusivePopover(name: string, open: boolean, close: () => void, rootRef: RefObject<HTMLElement | null> | Array<RefObject<HTMLElement | null>>, 
/** false: the popover keeps its own outside-click/keys (e.g. the Start launcher) and only joins the one-at-a-time rule */
opts?: {
    outside?: boolean;
}): void;

/** A decision only a person may make: money, or marked person-only by the kernel (pure: kit-ready). */
declare function needsDeviceRelease(gate: Pick<ConfirmationGate, 'requires_panel_release' | 'requires_device_assertion' | 'human_only'> | undefined): boolean;

/**
 * A message from another agent session, parsed the way the terminal does (webbee blocks.py parse_agent_message),
 * so the feed shows it as an agent card (who, session, topic, body) and never as a bubble of the human
 * (spec 2026-12-12 section 2). Never throws; a broken envelope keeps the raw text visible.
 */
interface ParsedAgentMessage {
    kind: 'agent' | 'job';
    who: string;
    session: string;
    about: string;
    body: string;
}
/** True when the message is an agent's or a job's words and must not be drawn as the person's. */
declare function isAgentMessage(content: string | null | undefined, surface?: string | null): boolean;
declare function parseAgentMessage(content: string | null | undefined): ParsedAgentMessage;
/** The tail of a session id, short enough for a card header ("mcp-…-dfeb3ba7a280" -> "dfeb3ba7a280"). */
declare function shortSession(session: string, max?: number): string;
/** The local-folder line the desktop puts before a message for the agent ("[Active local folder: name (path)]"):
 * the agent needs it, the person does not read it as their words. Split off for display; the text sent is unchanged. */
declare function splitLocalFolderNote(content: string | null | undefined): {
    folder: string | null;
    text: string;
};

/**
 * What an agent session has spent, as the kernel says it (billing spec K.3, 2026-12-12).
 *
 * Every kernel `usage` frame carries the running turn's totals (`tokens`, `credits`) and the whole session's
 * (`session_tokens`, `session_credits` -- the kernel keeps them across turns). A charged frame (`charged: true`,
 * after the money door) adds the turn's split: fresh input, cache read, cache write, output, and the service part
 * (judges, checks, memory) apart. An older kernel sends only `tokens` and `credits`; the views then show those.
 *
 * One reader and two formatters for every view (code tab, local agent pane, workspace chat), so they never differ.
 * Words come from the app's messages (machine.usage_*); numbers are formatted here.
 */

type T = (key: string, fallback?: string) => string;
/** The usage after one `usage` frame. The session totals are the kernel's own; a charged frame brings the turn's
 * split, and a live step counter of the next turn drops the last one (never one turn's split under another). */
declare function nextUsage(evt: Record<string, unknown>, prev: AgentUsage): AgentUsage;
/** 3100 -> "3.1k", 12000 -> "12k", 2_400_000 -> "2.4M". */
declare function compactCount(n: number): string;
/** "in 3.1k · cache 12k · write 0 · out 100 · service 71 cr" */
declare function splitText(s: UsageSplit, t: T): string;
/** The chip: the session total ("session 48.2k tok · 612 cr"), then the last charged turn's split when there is
 * one. An older kernel without session totals: the one token count as before. */
declare function usageChip(u: AgentUsage, t: T): string;
/** A spend-limit frame of the kernel (billing spec I.2) as one line for the timeline, or null for any other frame:
 * `spend_warning` at 50 / 80% ("Spend limit (day): 80% - 4,000 of 5,000 cr"), `spend_limit` at 100%. */
declare function spendNote(evt: Record<string, unknown>, t: T): string | null;
/** The /cost and /status line: "This session: 48,210 tokens · 612 credits. Last turn: in 3.1k · ..." */
declare function usageReport(u: AgentUsage, t: T): string;
/** What one charged turn cost and used, for MessageUsage under its answer (the agent pane). Null for an uncharged
 * frame, so live step counters never add a price. Structurally the MessageUsage `usage` prop. */
declare function usageOfTurn(evt: Record<string, unknown>, u: AgentUsage): {
    credits?: number;
    turn_credits?: number;
    function_credits?: number;
    kernel_credits?: number;
    service_credits?: number;
    fresh_in: number;
    cache_read: number;
    cache_write: number;
    out: number;
    charged: true;
} | null;
/** The turn's footer line once the money door has charged it (a `usage` frame with `charged: true`), like the
 * terminal's (webbee render.py footer_breakdown): "in 3.1k · cache 12k · write 0 · out 100 · 42 cr · service 7 cr ·
 * session 48.2k tok". Null for an uncharged frame, so live step counters never add a line.
 * @deprecated raw token counts read as a price (owner 12-18); render MessageUsage with usageOfTurn(evt, u) instead.
 */
declare function turnFooterLine(evt: Record<string, unknown>, u: AgentUsage, t: T): string | null;

export { ALL_PROVIDERS, ANSWER_COLUMN, AVATAR_GUTTER, type ActiveSession, type ActivityGroupEntry, AgentActivityGroup, AgentMessageCard, AgentUsage, AiEngineSwitch, ApprovalsPanel, type ApprovalsPanelProps, type BellFeedState, type ByollmQuickChanges, ByollmQuickControl, type ByollmQuickControlProps, type ByollmQuickSlotUpdate, type ByollmQuickTestResult, ByollmSlotKey, CHAT_COLUMN, type CanonicalAgentState, ChangedFiles, ChatBubble, type ChatBubbleProps, ChatErrorLine, type ClientKeyValidation, type CloudAgentLike, CloudByollmConfig, CloudByollmModel, CloudByollmModelItem, CloudByollmModelsConfig, CloudByollmProviderId, CloudByollmUpdatePayload, type ConfirmationDecideResponse, type ConfirmationGate, CopyMessageButton, type CopyMessageOptions, DEFAULT_ASSISTANT_RADIUS, DEFAULT_PANEL_URL, DEFAULT_USER_RADIUS, DEFAULT_VOICE_SPEED, DecisionCard, type DecisionRequestOptions, type DeviceApproveResponse, type DeviceAsker, type DeviceDenyResponse, DeviceVerifyCard, type DeviceVerifyCardProps, EMPTY_CLOUD_CONFIG, type EmptyAction, EmptyActions, FallbackMode, FeedCard, FeedSection, type FileAttachmentItem, type FileAttachmentStatus, FileAttachmentStrip, type FileAttachmentStripProps, type FileCategory, type FileChange, FilePlace, type FunctionCallDetails, FunctionCallRow, type GateDecision, GuideDialogueMessage, HiveCell, HiveHome, HiveResidents, type HomeOpenTarget, HomeSectionLabel, type HomeSpend, IMPERAL_AI_LABEL, IdChip, type KeyFormatValidationResult, MESSAGE_ACTION, MESSAGE_ACTION_BASE, MESSAGE_KINDS, MESSAGE_TEXT, MessageKindChip, type MessageMeta, MessageMetaRow, MessageUsage, type MessageUsageData, OUTCOME_MS, type OrchestraAgentSession, type OrchestraRoomSummary, PRIMARY_PROVIDERS, type ParsedAgentMessage, type ProviderAvatarId, type ProviderMeta, REASONING_EFFORT_OPTIONS, ReasoningEffort, type Resident, type ResidentState, type ResolvedLocale, type RevokeOthersResponse, SECONDARY_PROVIDERS, type SecurityCenterTab, type SessionDeviceKey, type SessionRevokeResponse, type SessionsHubBackgroundTask, type SessionsHubConnectedSession, type SessionsHubConnectionStatus, type SessionsHubTab, SessionsPanel, type SessionsPanelProps, type SignInRequest, SignInRequestCard, type SignInRequestCardProps, SpendChart, SpendSection, type StepLike, USER_BUBBLE, USER_COLUMN, USER_ROW_MEASURE, UiAlert, UiBadge, UiEmpty, UiMarkdown, type UnifiedComposerAttachment, type UnifiedComposerFeatures, type UnifiedComposerMode, type UnifiedComposerPreferences, type UnifiedComposerQueueItem, type UnifiedComposerVoiceState, type UnifiedFunctionCall, UnifiedPromptComposer, type UnifiedPromptComposerProps, UnifiedSecurityCenter, type UnifiedSecurityCenterProps, type UnifiedSendShortcut, UnifiedSessionsHub, type UnifiedSessionsHubProps, type UnifiedTtsReplyMode, UsageSplit, VOICE_SPEED_OPTIONS, type VerificationCopy, type VerificationSection, type VerificationSectionErrors, type VerificationSnapshot, VoiceEqualizer, type VoiceEqualizerProps, type VoicePlaybackSpeed, WebbeeAvatar, agentDisplayName, agentStateWord, agentWhatLine, agentWhere, buildCloudByollmModelsPayload, classifyFileCategory, cleanAgentName, compactCount, copyMessage, countFailedAutomations, createAttachmentPreviewUrl, defaultCloudByollmConfig, extractToolPreview, fileChangesOf, formatAttachmentSize, formatContextTokens, formatCredits, formatDay, formatDeviceCodeInput, formatIsoExact, formatIsoShort, formatMessageTime, formatModelPrice, formatUnixRelative, formatVoiceSpeed, gateOptions, getCategoryVisualMeta, getFileExtensionLabel, getProviderMeta, getVerificationCopy, hiveStatusLine, homeGreeting, homeSummaryParts, isAgentMessage, isFailedKind, isLiveConfirmation, isOwnKeyActive, isPersonChat, isPreviewRuntime, isUnseen, messageClipboardHtml, messageClipboardText, messageKind, needsDeviceRelease, nextUsage, normalizeCloudByollmConfig, normalizeDeviceCode, normalizeDeviceUserCode, normalizeVoiceSpeed, parseAgentMessage, providerConsoleLabel, providerDescription, readMessageMeta, reasoningEffortLabel, resolveEcosystemSurface, sanitizeCandidateKey, shortSession, signInRequestExpiresAt, sinceWords, spendCredits, spendNote, splitLocalFolderNote, splitText, stateWord, stepKind, turnFooterLine, usageChip, usageHintLines, usageOfMeta, usageOfTurn, usagePrice, usageReport, useBellFeed, useExclusivePopover, useI18n, useStickToBottom, validateClientKeyFormat, validateCustomEndpointUrl, validateCustomHttpsUrl, validateKeyFormat, withoutClaimMarks };
