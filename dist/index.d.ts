export { a as DeclarativeRenderer, D as DeclarativeRendererProps, O as OnConfirmContext, b as OnConfirmFn, r as renderChildren, u as useOnConfirm } from './DeclarativeRenderer-DzRV32QL.js';
export { A as AppIconRenderProps, h as AppIconRenderer, D as DAppIcon, I as ImperalDirection, a as ImperalMessages, b as ImperalTheme, c as ImperalUIConfig, d as ImperalUIProvider, e as ImperalUIProviderProps, f as ImperalUIRoot, i as configureAppIconRenderer, u as useImperalUI, g as useUIAction } from './ImperalUIProvider-Blkb_PKb.js';
export { I as ImperalEffectsMode, L as LowPowerDetection, a as LowPowerEnv, b as LowPowerReason, c as applyEffectsMode, d as detectLowPowerHardware, i as isEffectsDisabledInDom, s as shouldDisableEffects, u as useEffectsDisabled } from './effects-Bq9ZzMLg.js';
import { UIComponent, UINode, UIAction, ViewSkeletonHint, ViewSkeletonVariant, ViewPriority } from './types-public.js';
export { ChartDataPoint, Column, ListItemData, OnLoadDeferredFn, OnUploadFilesFn, UploadFilesContext, UploadedFileRef } from './types-public.js';
import React__default from 'react';
export { H as HiveAtmosphere, a as HiveAtmosphereProps } from './HiveAtmosphere-B-psmej5.js';
export { CommandEffect, CommandResult, OnExecuteViewCommandFn, OnFetchViewSourceFn, OnViewEmitSignalsFn, OnViewFileRefsFn, OnViewNavigateFn, OnViewRefreshFn, OnViewUploadFilesFn, VIEW_ACTION_SCOPES, VIEW_ACTION_VARIANTS, VIEW_BLOCK_KINDS, VIEW_COLUMN_ALIGNS, VIEW_COLUMN_KINDS, VIEW_FIELD_KINDS, VIEW_LAYOUTS, VIEW_PRIORITIES, VIEW_REFRESH_MODES, VIEW_SOURCE_KINDS, ViewAction, ViewActionScope, ViewActionVariant, ViewBlock, ViewBlockKind, ViewColumn, ViewColumnAlign, ViewColumnKind, ViewCommandContext, ViewField, ViewFieldKind, ViewLayout, ViewRefreshMode, ViewSource, ViewSourceFetchContext, ViewSourceKind, ViewSpec, ViewSpecRenderer, ViewSpecRendererProps, isSafeNavigationUrl, sanitizeSafeNavigationUrl } from './view-spec.js';
export { A as ActionProgress, F as Field, a as FieldProps, I as InlineError, S as Skeleton, T as ToastProvider, u as useToast } from './primitives-rDLYAT5U.js';

declare function registerComponent(type: string, component: UIComponent): void;
declare function getComponent(type: string): UIComponent | undefined;
declare function hasComponent(type: string): boolean;
declare function listRegistered(): string[];

declare function registerAllComponents(): void;

interface AffordanceItem {
    id: string;
    label: string;
    description?: string;
    primary?: boolean;
    risk?: 'read' | 'write' | 'destructive';
    requires_confirmation?: boolean;
    shortcut?: string;
    payload?: Record<string, any>;
}
interface CognitiveContextData {
    situation?: string;
    urgency?: 'low' | 'normal' | 'elevated' | 'critical';
    attention_budget?: 'glance' | 'focused' | 'investigative';
    modality_hint?: string;
}
interface MorphingStateProps {
    context: string;
    summary: string;
    urgency?: 'low' | 'normal' | 'elevated' | 'critical';
    risk?: 'read' | 'write' | 'destructive';
    details?: string;
    affected_entities?: string[];
    metrics?: Record<string, string | number>;
    affordances?: AffordanceItem[];
    cognitive?: CognitiveContextData;
    projection_hints?: Record<string, any>;
    confirm_label?: string;
    onAction?: (actionId: string, payload?: Record<string, any>) => void;
    className?: string;
}
declare const MorphingCard: React__default.FC<{
    node?: UINode;
    props?: Partial<MorphingStateProps>;
    onAction?: (action: any, payload?: any) => void;
} & Omit<Partial<MorphingStateProps>, 'onAction'>>;

declare const Stack: UIComponent;

declare const Grid: UIComponent;

interface TabDef {
    content?: UINode;
    id: string;
    label: string;
    badge?: number;
    dot_tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
    children?: UINode[];
}
declare const DTabs: UIComponent;

declare const DText: UIComponent;

declare const DBadge: UIComponent;

declare const DAvatar: UIComponent;

declare const DStat: UIComponent;

declare const DList: UIComponent;

declare const DButton: UIComponent;

declare const DIcon: UIComponent;

declare const DCard: UIComponent;

declare const DAlert: UIComponent;

declare const DProgress: UIComponent;

declare const DChart: UIComponent;

declare const DDataTable: UIComponent;

declare const DGraph: UIComponent;

declare const DForm: UIComponent;

declare const DAccordion: UIComponent;

declare const DAudio: UIComponent;

declare const DBulkUpload: UIComponent;

declare const DCode: UIComponent;

declare const DDatePicker: UIComponent;

/**
 * Legacy alias for DModal (SDK `ui.Dialog` -> `ui.Modal`).
 * Keeps full backward compatibility with all Dialog props while inheriting
 * Modal sizing, subtitle, dismissible, and blank-button footer behaviour.
 */
declare const DDialog: UIComponent;

type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
interface ModalProps {
    title?: string;
    subtitle?: string;
    content?: UINode | UINode[] | string;
    children?: UINode[];
    confirm_label?: string;
    cancel_label?: string;
    on_confirm?: UIAction;
    on_close?: UIAction;
    size?: ModalSize | string;
    max_width?: string;
    /**
     * When false, Escape / backdrop click / close button are disabled.
     * Note: `destructive: true` always overrides this to non-dismissible per SDK `ui.Modal` contract.
     */
    dismissible?: boolean;
    /**
     * Strict one-way confirmation (delete/purge/revoke): switches role to `alertdialog`,
     * forces non-dismissible behavior (overrides `dismissible`), and tints confirm with danger fill.
     */
    destructive?: boolean;
    open?: boolean;
}
declare const DModal: UIComponent;

declare const DDivider: UIComponent;

declare const DEmpty: UIComponent;

declare const DError: UIComponent;

declare const DFileUpload: UIComponent;

interface HeaderStatusSummary {
    work: number;
    wait: number;
    idle: number;
    fail: number;
}
interface HeaderBadge {
    label: string;
    tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}
declare const DHeader: UIComponent;

declare const DHtml: UIComponent;

declare const DImage: UIComponent;

declare const DInput: UIComponent;

declare const DKeyValue: UIComponent;

declare const DLink: UIComponent;

declare const DLoading: UIComponent;

declare const DGhost: UIComponent;

interface ViewSkeletonProps {
    /** Structured ViewSkeletonHint from imperal-sdk v6.21.0 or shorthand variant string. */
    hint?: ViewSkeletonHint | ViewSkeletonVariant | null;
    /** Explicit variant override (defaults to hint.variant ?? 'auto'). */
    variant?: ViewSkeletonVariant;
    /** Optional row count (clamped to 1..20). */
    rows?: number;
    /** Optional column count (clamped to 1..8). */
    columns?: number;
    /** Optional safe CSS height (px/rem/em/vh/dvh/%/auto). */
    height?: string;
    /** Optional plain-text heading displayed above the skeleton. */
    title?: string;
    /** Accessible status label (defaults to title or locale loading text). */
    label?: string;
    className?: string;
}
declare function ViewSkeleton({ hint, variant: explicitVariant, rows: explicitRows, columns: explicitColumns, height: explicitHeight, title, label, className, }: ViewSkeletonProps): React__default.JSX.Element;

interface DeferredNodeProps {
    id?: string;
    load?: UIAction;
    skeleton?: ViewSkeletonHint | ViewSkeletonVariant | null;
    priority?: ViewPriority;
    title?: string;
    fallback?: UINode;
}
declare const DDeferred: UIComponent;

declare const DMarkdown: UIComponent;

declare const DMenu: UIComponent;

declare const DMultiSelect: UIComponent;

/**
 * DPage — root container for an extension's declarative UI.
 *
 * Provides consistent outer padding + vertical rhythm via design tokens.
 * Every child element inherits this container context — DText, DList,
 * DCard, DSection should NOT add their own outer padding; they just render
 * their content in the parent's spacing.
 *
 * Tune globally via --imp-page-padding / --imp-page-gap in tokens.css.
 */
declare const DPage: UIComponent;

declare const DRichEditor: UIComponent;

/** A titled group. `collapsible` is part of the public Imperal SDK contract. */
declare const DSection: UIComponent;

declare const DSelect: UIComponent;

declare const DSlideOver: UIComponent;

declare const DSlider: UIComponent;

declare const DStats: UIComponent;

declare const DTagInput: UIComponent;

declare const DTextArea: UIComponent;

interface TimelineItem {
    title: string;
    description?: string;
    time?: string;
    icon?: string;
    color?: 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'gray' | string;
}
interface TimelineStep {
    step_id: string;
    app_id?: string;
    tool?: string;
    intent?: 'read' | 'write' | 'destructive' | string;
    ok?: boolean;
    duration_ms?: number;
    price?: number;
    ts_ms?: number;
}
interface TimelineTurn {
    ref: string;
    finished_at_ms?: number;
    failed_count?: number;
    duration_ms?: number;
    steps: TimelineStep[];
}
interface TaskData {
    task_id: string;
    app_id: string;
    message_preview: string;
    status: 'running' | 'promoted' | 'completed' | 'failed' | 'cancelled' | string;
    progress: number;
    progress_message: string;
    created_at: number;
    completed_at: number | null;
    duration_ms: number | null;
    visible: boolean;
    automation_rule_id?: string;
}
interface ProcessData {
    name: string;
    app_id?: string;
    status: 'running' | 'idle' | 'error' | string;
    last_run: string | null;
    interval: string | null;
    interval_s?: number;
    started_at?: string | null;
    description?: string;
}
interface TimelineProps {
    items?: TimelineItem[];
    turns?: TimelineTurn[];
    active_tasks?: TaskData[];
    processes?: ProcessData[];
    on_cancel_task?: UIAction;
}
declare const DTimeline: UIComponent;

/**
 * ICNLI Fluid Terminal Canvas — DStage Component.
 *
 * An ephemeral generative HUD stage that mounts in the neo-terminal stream
 * and evaporates into a clean terminal audit receipt upon context shift or dismissal.
 */
declare const DStage: UIComponent;

type CanonicalAgentState = 'work' | 'wait' | 'fail' | 'idle';
interface AgentPresenceProps {
    status?: CanonicalAgentState | 'thinking' | 'executing' | 'completed' | 'failed' | 'active' | string;
    action?: string;
    need?: string;
    needs?: number;
    progress?: number | null;
    avatar?: string;
    className?: string;
}
declare const DAgentPresence: UIComponent;

/**
 * Standard system toggle — matches React SettingsModal Toggle exactly.
 * 44×24 px track and 20 px thumb provide a clear state and a touch-safe target.
 */
declare const DToggle: UIComponent;

declare const DCheckbox: UIComponent;

/**
 * Pick exactly ONE option from a small set, with every choice visible.
 *
 * Not built on <Field> for the same reason DCheckbox isn't: Field binds ONE
 * label to ONE control via for/id, and a radio group has N controls. The
 * group's own label is a plain element referenced by aria-labelledby on a
 * role="radiogroup" wrapper — the native pattern — while each option keeps
 * its own for/id pair.
 *
 * Native <input type="radio"> with a shared `name` is used deliberately:
 * arrow-key navigation, the roving tab stop and group semantics come from the
 * browser, correct on every assistive technology, rather than being
 * re-implemented in JavaScript.
 */
declare const DRadioGroup: UIComponent;

declare const DTooltip: UIComponent;

type ToastVariant = 'info' | 'success' | 'warn' | 'error';
interface ToastProps {
    message?: string;
    variant?: ToastVariant | string;
    type?: ToastVariant | string;
    duration?: number;
    title?: string;
    action?: UIAction;
    action_label?: string;
    on_dismiss?: UIAction;
}
declare const DToast: UIComponent;

declare const DTree: UIComponent;

declare const DVideo: UIComponent;

type CanvasState = 'work' | 'wait' | 'fail' | 'idle';
type BoardColor = 'blue' | 'violet' | 'green' | 'amber' | 'red' | 'gray';
interface CanvasPairData {
    id: string;
    a: string;
    b: string;
    name: string;
    goal: string;
}
interface CanvasBoardData {
    id: string;
    name: string;
    goal: string;
    color: BoardColor;
    agents: Record<string, {
        x: number;
        y: number;
    }>;
    pairs: CanvasPairData[];
}
interface CanvasNodeData {
    id: string;
    kind?: 'session' | 'automation';
    surface?: string;
    name?: string;
    title?: string;
    state?: CanvasState;
    task?: string;
    done?: number;
    all?: number;
    need?: string;
    needs?: number;
    error?: string;
    project?: string;
    moved_at?: number;
    online?: boolean;
    mode?: string;
    control?: boolean;
    label?: string;
    x?: number;
    y?: number;
    type?: 'service' | 'database' | 'worker' | 'gateway' | 'custom' | string;
    status?: 'healthy' | 'warning' | 'error' | 'idle' | string;
    metrics?: Record<string, unknown>;
    icon?: string;
    on_click?: UIAction;
}
interface CanvasLinkData {
    id: string;
    from: string;
    to: string;
    about: string;
    expects?: string;
    at: number;
}
interface CanvasEdgeData {
    from: string;
    to: string;
    protocol?: string;
    status?: 'active' | 'congested' | 'failed' | string;
    latency_ms?: number | null;
    animated?: boolean;
}

interface CanvasProps {
    building?: boolean;
    version?: number;
    built_at?: number;
    age_s?: number;
    fresh?: boolean;
    counts?: {
        work: number;
        wait: number;
        idle: number;
        fail: number;
    };
    first?: string[];
    nodes?: CanvasNodeData[];
    links?: CanvasLinkData[];
    /** @deprecated 0.2.6 compatibility alias; use `links` in new trees. */
    edges?: CanvasEdgeData[];
    board?: CanvasBoardData;
    board_version?: number;
    board_names?: Record<string, string>;
    selected_node_id?: string;
    interactive?: boolean;
    show_controls?: boolean;
    height?: number | string;
    /** @deprecated 0.2.6 compatibility prop */
    show_minimap?: boolean;
    className?: string;
    on_node_click?: UIAction;
    on_node_move?: UIAction;
    on_pair_upsert?: UIAction;
    on_pair_delete?: UIAction;
    on_auto_layout?: UIAction;
}

declare const DCanvas: UIComponent;

type WorkspaceViewId = 'talk' | 'canvas' | 'timeline' | 'files';
interface WorkspaceViewDef {
    id: WorkspaceViewId;
    label: string;
    badge?: number;
    disabled?: boolean;
}
interface WorkspaceCommandItem {
    id: string;
    label: string;
    group?: string;
    shortcut?: string;
    action: UIAction;
}
interface WorkspaceCommandBar {
    placeholder?: string;
    items?: WorkspaceCommandItem[];
}
interface WorkspaceShellProps {
    active_view?: WorkspaceViewId;
    views?: WorkspaceViewDef[];
    header?: UINode;
    left_rail?: UINode;
    center?: UINode;
    right_dock?: UINode;
    right_dock_open?: boolean;
    command_bar?: WorkspaceCommandBar;
    on_view_change?: UIAction;
    on_toggle_right_dock?: UIAction;
}
declare const DWorkspaceShell: UIComponent;

type FeedMessageKind = 'request' | 'steer' | 'agent' | 'final' | 'tool' | 'note';
interface FeedMessage {
    id: string;
    seq?: number;
    role: 'user' | 'assistant';
    kind?: FeedMessageKind;
    surface?: string;
    author_name?: string;
    content: string;
    ts: string;
    cards?: UINode[];
}
interface MessageFeedProps {
    conversation_id?: string;
    messages?: FeedMessage[];
    has_more?: boolean;
    next_before_seq?: number | null;
    loading_more?: boolean;
    on_load_more?: UIAction;
}
declare const DMessageFeed: UIComponent;

interface ComposerAttachment {
    name: string;
    size: number;
    type: string;
}
interface MessageComposerProps {
    placeholder?: string;
    disabled?: boolean;
    sending?: boolean;
    allow_attachments?: boolean;
    on_send?: UIAction;
}
declare const DMessageComposer: UIComponent;

type GateDecision = 'confirm' | 'cancel' | 'accept' | 'reject';
interface GateCardProps {
    confirmation_id: string;
    action: string;
    app_id?: string;
    params?: Record<string, unknown>;
    user_id: string;
    status?: string;
    created_at?: number | string;
    ttl?: number;
    requires_panel_release: boolean;
    /** Derived by host from requires_panel_release === true in Part 1. */
    human_only?: boolean;
    released_via?: string;
    released_at?: number | string;
    on_decide?: UIAction;
}
declare const DGateCard: UIComponent;

interface DiffLine {
    kind: 'context' | 'add' | 'del';
    old_line?: number;
    new_line?: number;
    text: string;
}
interface DiffHunk {
    header: string;
    lines: DiffLine[];
}
interface DiffViewProps {
    path: string;
    language?: string;
    additions?: number;
    deletions?: number;
    truncated?: boolean;
    hunks: DiffHunk[];
}
declare const DDiffView: UIComponent;

type ValidationSource = 'author' | 'kernel' | 'host';
type ValidationIssueCode = 'INVALID_NODE' | 'UNKNOWN_TYPE' | 'DEPRECATED_TYPE' | 'DEPRECATED_ALIAS' | 'KERNEL_OWNED_FIELD' | 'FORBIDDEN_CHILD' | 'INVALID_ENUM' | 'INVALID_PROP' | 'UNSAFE_URL' | 'CYCLIC_REFERENCE' | 'MAX_DEPTH_EXCEEDED' | 'MAX_NODES_EXCEEDED';
interface ValidationIssue {
    path: string;
    code: ValidationIssueCode;
    severity: 'error' | 'warning';
    message: string;
    got?: unknown;
    expected?: readonly string[];
    suggestion: string;
}
interface ValidateUITreeOptions {
    /** Who authored this tree. 'author' forbids kernelOwnedFields and deprecated types. */
    source?: ValidationSource;
    /** Strip kernelOwnedFields in the returned sanitized tree when source === 'author'. Default: true. */
    stripKernelOwned?: boolean;
    /** Allow deprecated node types (e.g. 'html') for legacy compatibility. Default: source !== 'author'. */
    allowDeprecated?: boolean;
    /** Maximum tree depth. Default: 24. */
    maxDepth?: number;
    /** Maximum total UINodes. Default: 2000. */
    maxNodes?: number;
}
interface ValidateUITreeResult {
    valid: boolean;
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
    strippedFields: string[];
    sanitized: UINode | null;
    stats: {
        nodeCount: number;
        maxDepth: number;
    };
}
/**
 * Deterministically validates a declarative UINode tree against Part 1 contract
 * (`contracts/imperal-sdk-ui.json`), enforcing known types, nesting rules, enums,
 * URL safety, client event names, and kernel-owned field boundaries.
 */
declare function validateUITree(tree: unknown, options?: ValidateUITreeOptions): ValidateUITreeResult;
/**
 * Convenience helper: returns a cloned UINode tree with all Part 1
 * `kernelOwnedFields` stripped from author-supplied trees.
 */
declare function stripKernelOwnedFields(tree: UINode): {
    node: UINode | null;
    strippedFields: string[];
};

export { type AffordanceItem, type AgentPresenceProps, type BoardColor, type CanonicalAgentState, type CanvasBoardData, type CanvasEdgeData, type CanvasLinkData, type CanvasNodeData, type CanvasPairData, type CanvasProps, type CanvasState, type CognitiveContextData, type ComposerAttachment, DAccordion, DAgentPresence, DAlert, DAudio, DAvatar, DBadge, DBulkUpload, DButton, DCanvas, DCard, DChart, DCheckbox, DCode, DDataTable, DDatePicker, DDeferred, DDialog, DDiffView, DDivider, DEmpty, DError, DFileUpload, DForm, DGateCard, DGhost, DGraph, DHeader, DHtml, DIcon, DImage, DInput, DKeyValue, DLink, DList, DLoading, DMarkdown, DMenu, DMessageComposer, DMessageFeed, DModal, DMultiSelect, DPage, DProgress, DRadioGroup, DRichEditor, DSection, DSelect, DSlideOver, DSlider, DStage, DStat, DStats, DTabs, DTagInput, DText, DTextArea, DTimeline, DToast, DToggle, DTooltip, DTree, DVideo, DWorkspaceShell, type DeferredNodeProps, type DiffHunk, type DiffLine, type DiffViewProps, type FeedMessage, type FeedMessageKind, type GateCardProps, type GateDecision, Grid, type HeaderBadge, type HeaderStatusSummary, type MessageComposerProps, type MessageFeedProps, type ModalProps, type ModalSize, MorphingCard, type MorphingStateProps, type ProcessData, Stack, type TabDef, type TaskData, type TimelineItem, type TimelineProps, type TimelineStep, type TimelineTurn, type ToastProps, type ToastVariant, UIAction, UIComponent, UINode, type ValidateUITreeOptions, type ValidateUITreeResult, type ValidationIssue, type ValidationIssueCode, type ValidationSource, ViewPriority, ViewSkeleton, ViewSkeletonHint, type ViewSkeletonProps, ViewSkeletonVariant, type WorkspaceCommandBar, type WorkspaceCommandItem, type WorkspaceShellProps, type WorkspaceViewDef, type WorkspaceViewId, getComponent, hasComponent, listRegistered, registerAllComponents, registerComponent, stripKernelOwnedFields, validateUITree };
