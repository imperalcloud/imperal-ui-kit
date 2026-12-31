import type { OnUploadFilesFn, ViewPriority, ViewSkeletonHint } from '../types';

/**
 * Canonical Zero-Worker ViewSpec & CommandResult contract types,
 * strictly aligned 1-to-1 with `imperal-sdk v6.21.0`:
 * - `contracts/view_spec.schema.json`
 * - `contracts/command_result.schema.json`
 */

export const VIEW_LAYOUTS = [
  'list',
  'detail',
  'table',
  'form',
  'dashboard',
  'markdown',
  'timeline',
  'empty',
] as const;
export type ViewLayout = (typeof VIEW_LAYOUTS)[number];

export const VIEW_BLOCK_KINDS = [
  'markdown',
  'table',
  'list',
  'form',
  'metrics',
  'kv',
  'timeline',
  'empty',
] as const;
export type ViewBlockKind = (typeof VIEW_BLOCK_KINDS)[number];

export const VIEW_COLUMN_KINDS = [
  'text',
  'number',
  'badge',
  'date',
  'link',
  'code',
  'boolean',
  'currency',
] as const;
export type ViewColumnKind = (typeof VIEW_COLUMN_KINDS)[number];

export const VIEW_COLUMN_ALIGNS = ['left', 'center', 'right'] as const;
export type ViewColumnAlign = (typeof VIEW_COLUMN_ALIGNS)[number];

export const VIEW_FIELD_KINDS = [
  'text',
  'textarea',
  'number',
  'select',
  'checkbox',
  'toggle',
  'date',
  'secret',
  'file_ref',
  'email',
  'url',
] as const;
export type ViewFieldKind = (typeof VIEW_FIELD_KINDS)[number];

export const VIEW_ACTION_VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const;
export type ViewActionVariant = (typeof VIEW_ACTION_VARIANTS)[number];

export const VIEW_ACTION_SCOPES = ['global', 'row', 'selection'] as const;
export type ViewActionScope = (typeof VIEW_ACTION_SCOPES)[number];

export const VIEW_SOURCE_KINDS = [
  'store',
  'query',
  'command',
  'static',
  'signal',
  'secret_status',
] as const;
export type ViewSourceKind = (typeof VIEW_SOURCE_KINDS)[number];

export const VIEW_REFRESH_MODES = ['manual', 'on_signal', 'on_command', 'interval'] as const;
export type ViewRefreshMode = (typeof VIEW_REFRESH_MODES)[number];

export const VIEW_PRIORITIES = ['critical', 'normal', 'deferred'] as const;

export const VIEW_SKELETON_VARIANTS = [
  'auto',
  'list',
  'table',
  'form',
  'metrics',
  'kv',
  'markdown',
  'timeline',
  'card',
] as const;

export const COMMAND_RESULT_FIELDS = [
  'ok',
  'message',
  'data',
  'error',
  'refresh_views',
  'navigate_to',
  'emit_signals',
  'file_refs',
  'effects',
] as const;

export interface ViewSource {
  kind: ViewSourceKind;
  collection?: string | null;
  command?: string | null;
  signal_key?: string | null;
  filters?: Record<string, unknown>;
  sort?: string | null;
  limit?: number | null;
  data?: unknown;
}

export interface ViewColumn {
  key: string;
  label: string;
  kind?: ViewColumnKind;
  width?: string | null;
  sortable?: boolean;
  align?: ViewColumnAlign;
}

export interface ViewFieldOption {
  value?: string | number | boolean;
  label?: string;
  [key: string]: unknown;
}

export interface ViewField {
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

export interface ViewAction {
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

export interface ViewBlock {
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

export interface ViewSpec {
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

export interface CommandEffect {
  type?: string;
  kind?: string;
  message?: string;
  title?: string;
  variant?: 'info' | 'success' | 'warn' | 'warning' | 'error' | 'danger';
  [key: string]: unknown;
}

export interface CommandResult {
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

export interface ViewSourceFetchContext {
  viewId: string;
  blockId?: string;
  priority: ViewPriority;
  signal: AbortSignal;
}

export interface ViewCommandContext {
  viewId: string;
  blockId?: string;
  actionId?: string;
  row?: Record<string, unknown>;
  selection?: Record<string, unknown>[];
}

export type OnFetchViewSourceFn = (
  source: ViewSource,
  context: ViewSourceFetchContext,
) => Promise<unknown>;

export type OnExecuteViewCommandFn = (
  command: string,
  params: Record<string, unknown>,
  context: ViewCommandContext,
) => Promise<CommandResult | void> | CommandResult | void;

export type OnViewNavigateFn = (url: string, context: { viewId: string; source: 'action' | 'command_result' | 'link' }) => void;

export type OnViewRefreshFn = (viewIds: string[]) => void;

export type OnViewEmitSignalsFn = (signals: Record<string, unknown>) => void;

export type OnViewFileRefsFn = (fileRefs: string[]) => void;

export interface ViewFileOpenMeta {
  viewId: string;
  blockId?: string;
  name?: string;
  mimeType?: string;
}

/** Host callback to open a File Bus artifact by `file_id` / `file_ref`. */
export type OnViewFileOpenFn = (fileId: string, meta: ViewFileOpenMeta) => void;

/**
 * Unified client-side action callback (supports billing actions like `__topup__`,
 * `__checkout__`, or custom host actions without breaking `onExecuteCommand`).
 * Return a `CommandResult` to apply effects/refresh/navigation, `true` to mark
 * handled without falling through to `onExecuteCommand`, or `false`/`void` to let
 * `onExecuteCommand` handle `action.command` if configured.
 */
export type OnViewActionFn = (
  action: ViewAction,
  context: ViewCommandContext & {
    params: Record<string, unknown>;
    formValues?: Record<string, unknown>;
  },
) => Promise<CommandResult | boolean | void> | CommandResult | boolean | void;

export type ViewTableResponsiveMode = 'auto' | 'table' | 'cards';

export type OnViewUploadFilesFn = OnUploadFilesFn;
