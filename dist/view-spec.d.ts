import React__default from 'react';
import { ViewPriority, OnUploadFilesFn, ViewSkeletonHint } from './types-public.js';

/**
 * Canonical Zero-Worker ViewSpec & CommandResult contract types,
 * strictly aligned 1-to-1 with `imperal-sdk v6.21.0`:
 * - `contracts/view_spec.schema.json`
 * - `contracts/command_result.schema.json`
 */
declare const VIEW_LAYOUTS: readonly ["list", "detail", "table", "form", "dashboard", "markdown", "timeline", "empty"];
type ViewLayout = (typeof VIEW_LAYOUTS)[number];
declare const VIEW_BLOCK_KINDS: readonly ["markdown", "table", "list", "form", "metrics", "kv", "timeline", "empty"];
type ViewBlockKind = (typeof VIEW_BLOCK_KINDS)[number];
declare const VIEW_COLUMN_KINDS: readonly ["text", "number", "badge", "date", "link", "code", "boolean", "currency"];
type ViewColumnKind = (typeof VIEW_COLUMN_KINDS)[number];
declare const VIEW_COLUMN_ALIGNS: readonly ["left", "center", "right"];
type ViewColumnAlign = (typeof VIEW_COLUMN_ALIGNS)[number];
declare const VIEW_FIELD_KINDS: readonly ["text", "textarea", "number", "select", "checkbox", "toggle", "date", "secret", "file_ref", "email", "url"];
type ViewFieldKind = (typeof VIEW_FIELD_KINDS)[number];
declare const VIEW_ACTION_VARIANTS: readonly ["primary", "secondary", "ghost", "danger"];
type ViewActionVariant = (typeof VIEW_ACTION_VARIANTS)[number];
declare const VIEW_ACTION_SCOPES: readonly ["global", "row", "selection"];
type ViewActionScope = (typeof VIEW_ACTION_SCOPES)[number];
declare const VIEW_SOURCE_KINDS: readonly ["store", "query", "command", "static", "signal", "secret_status"];
type ViewSourceKind = (typeof VIEW_SOURCE_KINDS)[number];
declare const VIEW_REFRESH_MODES: readonly ["manual", "on_signal", "on_command", "interval"];
type ViewRefreshMode = (typeof VIEW_REFRESH_MODES)[number];
declare const VIEW_PRIORITIES: readonly ["critical", "normal", "deferred"];
interface ViewSource {
    kind: ViewSourceKind;
    collection?: string | null;
    command?: string | null;
    signal_key?: string | null;
    filters?: Record<string, unknown>;
    sort?: string | null;
    limit?: number | null;
    data?: unknown;
}
interface ViewColumn {
    key: string;
    label: string;
    kind?: ViewColumnKind;
    width?: string | null;
    sortable?: boolean;
    align?: ViewColumnAlign;
}
interface ViewFieldOption {
    value?: string | number | boolean;
    label?: string;
    [key: string]: unknown;
}
interface ViewField {
    name: string;
    label: string;
    kind?: ViewFieldKind;
    required?: boolean;
    placeholder?: string;
    description?: string;
    default?: unknown;
    options?: ViewFieldOption[];
    readonly?: boolean;
}
interface ViewAction {
    id: string;
    label: string;
    command?: string | null;
    navigate?: string | null;
    params?: Record<string, unknown>;
    variant?: ViewActionVariant;
    icon?: string | null;
    shortcut?: string | null;
    confirm?: string | null;
    destructive?: boolean;
    scope?: ViewActionScope;
}
interface ViewBlock {
    id: string;
    kind: ViewBlockKind;
    title?: string | null;
    source?: ViewSource | null;
    columns?: ViewColumn[];
    fields?: ViewField[];
    actions?: ViewAction[];
    template?: string | null;
    empty_text?: string | null;
    priority?: ViewPriority;
    skeleton?: ViewSkeletonHint | null;
}
interface ViewSpec {
    schema_version?: 1;
    view_id: string;
    title: string;
    subtitle?: string | null;
    description?: string | null;
    slot?: string;
    icon?: string | null;
    layout?: ViewLayout;
    source?: ViewSource | null;
    columns?: ViewColumn[];
    fields?: ViewField[];
    actions?: ViewAction[];
    blocks?: ViewBlock[];
    refresh?: ViewRefreshMode;
    refresh_signals?: string[];
    refresh_interval_sec?: number | null;
    empty_state?: string | null;
    max_lines?: number | null;
    center_overlay?: boolean;
    default_width?: number | null;
    min_width?: number | null;
    max_width?: number | null;
    priority?: ViewPriority;
    skeleton?: ViewSkeletonHint | null;
}
interface CommandEffect {
    type?: string;
    kind?: string;
    message?: string;
    title?: string;
    variant?: 'info' | 'success' | 'warn' | 'warning' | 'error' | 'danger';
    [key: string]: unknown;
}
interface CommandResult {
    ok?: boolean;
    message?: string;
    data?: unknown;
    error?: string | null;
    refresh_views?: string[];
    navigate_to?: string | null;
    emit_signals?: Record<string, unknown>;
    file_refs?: string[];
    effects?: CommandEffect[];
}
interface ViewSourceFetchContext {
    viewId: string;
    blockId?: string;
    priority: ViewPriority;
    signal: AbortSignal;
}
interface ViewCommandContext {
    viewId: string;
    blockId?: string;
    actionId?: string;
    row?: Record<string, unknown>;
    selection?: Record<string, unknown>[];
}
type OnFetchViewSourceFn = (source: ViewSource, context: ViewSourceFetchContext) => Promise<unknown>;
type OnExecuteViewCommandFn = (command: string, params: Record<string, unknown>, context: ViewCommandContext) => Promise<CommandResult | void> | CommandResult | void;
type OnViewNavigateFn = (url: string, context: {
    viewId: string;
    source: 'action' | 'command_result' | 'link';
}) => void;
type OnViewRefreshFn = (viewIds: string[]) => void;
type OnViewEmitSignalsFn = (signals: Record<string, unknown>) => void;
type OnViewFileRefsFn = (fileRefs: string[]) => void;
interface ViewFileOpenMeta {
    viewId: string;
    blockId?: string;
    name?: string;
    mimeType?: string;
}
/** Host callback to open a File Bus artifact by `file_id` / `file_ref`. */
type OnViewFileOpenFn = (fileId: string, meta: ViewFileOpenMeta) => void;
/**
 * Unified client-side action callback (supports billing actions like `__topup__`,
 * `__checkout__`, or custom host actions without breaking `onExecuteCommand`).
 * Return a `CommandResult` to apply effects/refresh/navigation, `true` to mark
 * handled without falling through to `onExecuteCommand`, or `false`/`void` to let
 * `onExecuteCommand` handle `action.command` if configured.
 */
type OnViewActionFn = (action: ViewAction, context: ViewCommandContext & {
    params: Record<string, unknown>;
    formValues?: Record<string, unknown>;
}) => Promise<CommandResult | boolean | void> | CommandResult | boolean | void;
type ViewTableResponsiveMode = 'auto' | 'table' | 'cards';
type OnViewUploadFilesFn = OnUploadFilesFn;

interface ViewSpecRendererProps {
    spec: ViewSpec;
    /** Optional preloaded/static data for the root view (skips root source fetch when provided). */
    initialData?: unknown;
    /** Optional preloaded/static data keyed by block id (skips that block's source fetch). */
    initialBlockData?: Record<string, unknown>;
    /** Host callback to hydrate ViewSource (`store | query | command | static | signal | secret_status`). */
    onFetchSource?: OnFetchViewSourceFn;
    /** Alias for `onFetchSource` (Desktop / Mobile convenience). */
    fetcher?: OnFetchViewSourceFn;
    /** Host callback to execute `@ext.command` actions and return structured `CommandResult`. */
    onExecuteCommand?: OnExecuteViewCommandFn;
    /**
     * Unified client-side action callback (supports `__topup__`, `__checkout__`, or custom host actions).
     * Runs before `onExecuteCommand`; if it returns `CommandResult` or `true`, command dispatch is considered handled.
     */
    onAction?: OnViewActionFn;
    /** Host navigation handler (called ONLY after strict URL validation). */
    onNavigate?: OnViewNavigateFn;
    /** Host callback to open a File Bus artifact (`file_id` / `file_ref`). */
    onFileOpen?: OnViewFileOpenFn;
    /** Host callback invoked when `CommandResult.refresh_views` requests refreshing view IDs. */
    onRefreshViews?: OnViewRefreshFn;
    /** Host callback invoked when `CommandResult.emit_signals` carries signal updates. */
    onEmitSignals?: OnViewEmitSignalsFn;
    /** Host callback invoked when `CommandResult.file_refs` returns generated/updated FileRefs. */
    onFileRefs?: OnViewFileRefsFn;
    /** Host upload handler for `kind: "file_ref"` fields (no base64 in JSON). */
    onUploadFiles?: OnViewUploadFilesFn;
    /** Optional host confirmation dialog for actions with `confirm` or `destructive: true`. */
    onConfirm?: (message: string, action: ViewAction) => Promise<boolean> | boolean;
    /** External signal epoch or map; changing a subscribed signal in `spec.refresh_signals` triggers re-hydration. */
    signalValues?: Record<string, unknown>;
    /** Table responsive rendering mode (`auto` switches to cards at <= 640px). */
    responsiveTables?: ViewTableResponsiveMode;
    className?: string;
}
/**
 * Canonical Zero-Worker ViewSpecRenderer (strictly aligned with `imperal-sdk v6.21.0`).
 *
 * Shared by Web Panel, Webbee Desktop, and Mobile without forks:
 * - Instant 0ms structural skeletons (`ViewSkeleton`) per view & per block
 * - Priority-ordered hydration (`critical -> normal -> deferred`) with AbortSignal cancellation
 * - Structured `CommandResult` execution (`refresh_views`, `navigate_to`, `emit_signals`, `file_refs`, `effects`)
 * - Fail-closed URL validation (`https://`, `http://`, `/...`, `mailto:`, `tel:` only)
 * - File uploads strictly via `onUploadFiles` host hook (zero base64 in JSON)
 */
declare const ViewSpecRenderer: React__default.FC<ViewSpecRendererProps>;

/**
 * Strict URL validation for Zero-Worker ViewSpec (`ViewAction.navigate`,
 * `CommandResult.navigate_to`, and `ViewColumn` `kind: "link"`).
 *
 * Allows ONLY:
 * - `https://...`
 * - `http://...`
 * - Relative single-slash paths `/...` (rejects protocol-relative `//...`)
 * - `mailto:...`
 * - `tel:...`
 *
 * Explicitly blocks `javascript:`, `data:`, `vbscript:`, `file:`, `blob:`,
 * protocol-relative `//`, and control characters / whitespace obfuscation.
 */
declare function sanitizeSafeNavigationUrl(raw: unknown): string | null;
declare function isSafeNavigationUrl(raw: unknown): boolean;

export { type CommandEffect, type CommandResult, type OnExecuteViewCommandFn, type OnFetchViewSourceFn, type OnViewActionFn, type OnViewEmitSignalsFn, type OnViewFileOpenFn, type OnViewFileRefsFn, type OnViewNavigateFn, type OnViewRefreshFn, type OnViewUploadFilesFn, VIEW_ACTION_SCOPES, VIEW_ACTION_VARIANTS, VIEW_BLOCK_KINDS, VIEW_COLUMN_ALIGNS, VIEW_COLUMN_KINDS, VIEW_FIELD_KINDS, VIEW_LAYOUTS, VIEW_PRIORITIES, VIEW_REFRESH_MODES, VIEW_SOURCE_KINDS, type ViewAction, type ViewActionScope, type ViewActionVariant, type ViewBlock, type ViewBlockKind, type ViewColumn, type ViewColumnAlign, type ViewColumnKind, type ViewCommandContext, type ViewField, type ViewFieldKind, type ViewFileOpenMeta, type ViewLayout, type ViewRefreshMode, type ViewSource, type ViewSourceFetchContext, type ViewSourceKind, type ViewSpec, ViewSpecRenderer, type ViewSpecRendererProps, type ViewTableResponsiveMode, isSafeNavigationUrl, sanitizeSafeNavigationUrl };
