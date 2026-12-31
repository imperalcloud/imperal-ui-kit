import React__default, { RefObject } from 'react';
import { F as FilePlace } from './index-Bzuu4Obf.js';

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
    /** structured attachments returned by a tool call (e.g. generate_image, generate_voice, create_file) */
    attachments?: Array<Record<string, unknown>>;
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

type ChatMessageSurface = 'web' | 'desktop' | 'ios' | 'terminal' | 'telegram' | 'automation' | 'mcp' | (string & {});
/** Resolves a canonical surface identifier (e.g. `ios`, `desktop`, `web`) to a localized badge label. */
declare function formatChatSurfaceLabel(surface?: ChatMessageSurface | null): string;
interface ChatMessageMetaBarProps {
    /** Author name or role label for Coworking v2 shared threads (e.g. "Valentin", "Webbee"). */
    authorLabel?: string;
    /** Surface badge identifier or display label (e.g. "web", "desktop", "ios", "terminal", "telegram", "automation"). */
    surfaceBadge?: ChatMessageSurface;
    /** Optional custom metadata slot (e.g. room role pill, timestamp, or verification icon). */
    metaSlot?: React__default.ReactNode;
    /** Horizontal alignment inside the chat column (`end` for user messages, `start` for assistant/agent). */
    align?: 'start' | 'end';
    className?: string;
    testId?: string;
}
/**
 * Compact Coworking v2 author + surface metadata strip rendered above a message bubble.
 * Strictly wraps and truncates cleanly inside 375px viewports without ever causing horizontal overflow.
 */
declare const ChatMessageMetaBar: React__default.FC<ChatMessageMetaBarProps>;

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
    /** Coworking v2: author display label shown above the bubble in shared threads */
    authorLabel?: string;
    /** Coworking v2: origin surface badge (web, desktop, ios, terminal, telegram, automation, mcp) */
    surfaceBadge?: ChatMessageSurface;
    /** Coworking v2: optional custom metadata slot rendered alongside authorLabel and surfaceBadge */
    metaSlot?: React__default.ReactNode;
    /** what sits inside the bubble after the text (attachments) */
    extra?: React__default.ReactNode;
    /** a person's message: replaces the plain text (e.g. the folder note) */
    userContent?: React__default.ReactNode;
    /** the line under the bubble (where, when, details) and anything after it (suggested replies); since 0.13.2 it
     *  stands in one row after the copy and read-aloud actions */
    footer?: React__default.ReactNode;
    /** extra action icon buttons placed inline next to Copy & Speak inside the message actions bar */
    actionsExtra?: React__default.ReactNode;
    /** the last answer of the chat: its actions stay in sight (others show on hover, focus and always on touch) */
    isLast?: boolean;
    onHoverChange?: (hovered: boolean) => void;
    testId?: string;
}
declare const DEFAULT_USER_RADIUS = "rounded-2xl rounded-br-sm";
declare const DEFAULT_ASSISTANT_RADIUS = "rounded-2xl rounded-bl-sm";
declare const ChatBubble: React__default.FC<ChatBubbleProps>;

type ChatFeedLayout = 'standard' | 'workspace' | 'full';
type ChatFeedDensity = 'compact' | 'default' | 'roomy';
interface ChatFeedItemWrapperProps {
    children: React__default.ReactNode;
    className?: string;
    testId?: string;
}
declare const ChatFeedItemWrapper: React__default.FC<ChatFeedItemWrapperProps>;
interface ChatAttachmentChipItem {
    id: string;
    name: string;
    meta?: string;
    icon?: React__default.ReactNode;
    href?: string;
    onClick?: () => void;
    title?: string;
    testId?: string;
}
interface ChatAttachmentChipsProps {
    items: readonly ChatAttachmentChipItem[];
    /** `wrap` (default) wraps cleanly onto multiple lines; `scroll` enables strictly local horizontal scroll. */
    overflow?: 'wrap' | 'scroll';
    align?: 'start' | 'end';
    className?: string;
    testId?: string;
}
declare const ChatAttachmentChips: React__default.FC<ChatAttachmentChipsProps>;
type ChatAutomationStatus = 'running' | 'completed' | 'failed' | 'queued';
interface ChatAutomationCardProps {
    title: string;
    status: ChatAutomationStatus;
    statusLabel?: string;
    summary?: string;
    time?: string;
    duration?: string;
    meta?: React__default.ReactNode;
    action?: {
        label: string;
        onClick: () => void;
    };
    children?: React__default.ReactNode;
    className?: string;
    testId?: string;
}
declare const ChatAutomationCard: React__default.FC<ChatAutomationCardProps>;
interface ChatSystemMessageProps {
    text: string;
    /** `divider` renders a centered date/session rule; `notice` renders a quiet subtle notice pill. */
    variant?: 'divider' | 'notice';
    icon?: React__default.ReactNode;
    className?: string;
    testId?: string;
}
declare const ChatSystemMessage: React__default.FC<ChatSystemMessageProps>;
interface ChatStreamingIndicatorProps {
    label?: string;
    className?: string;
    testId?: string;
}
declare const ChatStreamingIndicator: React__default.FC<ChatStreamingIndicatorProps>;
interface ChatFeedSkeletonProps {
    rows?: number;
    className?: string;
    testId?: string;
}
declare const ChatFeedSkeleton: React__default.FC<ChatFeedSkeletonProps>;
type ChatFeedItem = ({
    id: string;
    kind: 'message';
} & Omit<ChatBubbleProps, 'testId'> & {
    testId?: string;
}) | {
    id: string;
    kind: 'agent';
    content: string;
    time?: string;
    direction?: 'in' | 'out';
    to?: string;
} | {
    id: string;
    kind: 'guide';
    text: string;
    phase?: string;
    live?: boolean;
    compact?: boolean;
} | {
    id: string;
    kind: 'activity';
    entries: ActivityGroupEntry[];
    running?: boolean;
    defaultOpen?: boolean;
    compact?: boolean;
    variant?: 'cards' | 'terminal';
} | ({
    id: string;
    kind: 'automation';
} & ChatAutomationCardProps) | ({
    id: string;
    kind: 'system';
} & ChatSystemMessageProps) | {
    id: string;
    kind: 'error';
    text: string;
    action?: {
        label: string;
        onClick: () => void;
    };
    onDismiss?: () => void;
    inFeed?: boolean;
} | {
    id: string;
    kind: 'custom';
    render: () => React__default.ReactNode;
};
interface ChatFeedProps {
    /** Declarative feed items (optional — compose freely via `children` or combine both). */
    items?: readonly ChatFeedItem[];
    /** Optional custom renderer override for any declarative item (return `undefined` to fall back to default). */
    renderItem?: (item: ChatFeedItem, index: number) => React__default.ReactNode | undefined;
    /** Composable feed content (ChatBubble, AgentMessageCard, GuideDialogueMessage, AgentActivityGroup, etc.). */
    children?: React__default.ReactNode;
    /** Column width preset: `standard` (700px), `workspace` (780px), or `full` (100%). */
    layout?: ChatFeedLayout;
    /** Vertical spacing density between messages. */
    density?: ChatFeedDensity;
    /** Add top inset for floating WorkspaceTopbar overlays. */
    insetTop?: boolean;
    /** Add bottom inset for floating WorkspaceComposerIsland overlays. */
    insetBottom?: boolean;
    /** Enable mobile env(safe-area-inset-*) padding for iOS / notched viewport containers. */
    safeArea?: boolean;
    /** External scroll container ref (combined seamlessly with internal stick-to-bottom tracking). */
    scrollRef?: React__default.RefObject<HTMLDivElement | null>;
    /** Conversation / thread identity key — changing it resets auto-scroll to the newest message. */
    resetKey?: unknown;
    /** Keep scroll pinned to bottom while streaming or growing (default: true). */
    stickToBottom?: boolean;
    /** Show a floating "Jump to latest" pill when scrolled away from the bottom (default: true). */
    showJumpToBottom?: boolean;
    jumpToBottomLabel?: string;
    /** Optional scroll event observer. */
    onScroll?: React__default.UIEventHandler<HTMLDivElement>;
    /** Pagination: older messages available above the current view. */
    hasMore?: boolean;
    loadingMore?: boolean;
    onLoadMore?: () => void;
    loadMoreLabel?: string;
    /** Initial thread loading skeleton state. */
    loading?: boolean;
    skeletonRows?: number;
    /** Rendered when there are no items and no children (and not loading). */
    emptyState?: React__default.ReactNode;
    /** Optional slot above messages inside the reading column (e.g. pinned context / room banner). */
    headerSlot?: React__default.ReactNode;
    /** Optional slot below messages inside the reading column (e.g. pending decision cards, reply box). */
    footerSlot?: React__default.ReactNode;
    /** Active assistant streaming indicator at the bottom of the feed. */
    streaming?: boolean | ChatStreamingIndicatorProps;
    /** Inline feed error banner rendered at the bottom of the feed. */
    error?: string | {
        text: string;
        action?: {
            label: string;
            onClick: () => void;
        };
        onDismiss?: () => void;
    } | null;
    ariaLabel?: string;
    className?: string;
    scrollClassName?: string;
    columnClassName?: string;
    testId?: string;
}
/**
 * Canonical Adaptive Chat Feed shared across Imperal Panel, Webbee Desktop, and Webbee iOS/Mobile.
 *
 * Enforces strict zero-horizontal-overflow geometry down to 375px viewports:
 * the feed, column, bubbles, agent cards, markdown text, inline code, and URLs wrap cleanly,
 * while horizontal scrolling is contained strictly inside `<pre>` code blocks and `<table>` wrappers.
 */
declare const ChatFeed: React__default.FC<ChatFeedProps>;

/**
 * Close every currently open exclusive popover across the app (e.g. when a host action
 * inside `settingsExtraSlot` opens a modal, or when a `WorkspaceModal` mounts).
 */
declare function closeAllPopovers(): void;
declare function useExclusivePopover(name: string, open: boolean, close: () => void, rootRef: RefObject<HTMLElement | null> | Array<RefObject<HTMLElement | null>>, 
/** false: the popover keeps its own outside-click/keys (e.g. the Start launcher) and only joins the one-at-a-time rule */
opts?: {
    outside?: boolean;
}): void;

export { type DeviceApproveResponse as A, type DeviceDenyResponse as B, type ConfirmationGate as C, type DecisionRequestOptions as D, type ActiveSession as E, type ActivityGroupEntry as F, type GateDecision as G, AgentActivityGroup as H, type CanonicalAgentState as I, ChatBubble as J, type ChatBubbleProps as K, type ConfirmationDecideResponse as L, DEFAULT_ASSISTANT_RADIUS as M, DEFAULT_USER_RADIUS as N, type OrchestraAgentSession as O, type FunctionCallDetails as P, FunctionCallRow as Q, GuideDialogueMessage as R, type RevokeOthersResponse as S, type SessionDeviceKey as T, type SessionRevokeResponse as U, type VerificationSectionErrors as V, type UnifiedFunctionCall as W, type VerificationSection as X, type VerificationSnapshot as Y, extractToolPreview as Z, type ChatAttachmentChipItem as a, ChatAttachmentChips as b, type ChatAttachmentChipsProps as c, ChatAutomationCard as d, type ChatAutomationCardProps as e, type ChatAutomationStatus as f, ChatFeed as g, type ChatFeedDensity as h, type ChatFeedItem as i, ChatFeedItemWrapper as j, type ChatFeedItemWrapperProps as k, type ChatFeedLayout as l, type ChatFeedProps as m, ChatFeedSkeleton as n, type ChatFeedSkeletonProps as o, ChatMessageMetaBar as p, type ChatMessageMetaBarProps as q, type ChatMessageSurface as r, ChatStreamingIndicator as s, type ChatStreamingIndicatorProps as t, ChatSystemMessage as u, type ChatSystemMessageProps as v, closeAllPopovers as w, formatChatSurfaceLabel as x, useExclusivePopover as y, type OrchestraRoomSummary as z };
