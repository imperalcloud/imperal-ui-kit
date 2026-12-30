// Declarative UI type system — JSON → React renderer contract

export interface UINode {
  /** Stable identity across declarative refreshes. */
  id?: string;
  /** Optional explicit React reconciliation key. */
  key?: string;
  /** Bump to deliberately reset state without changing identity. */
  revision?: string | number;
  type: string;
  props: Record<string, unknown>;
}

export interface UIAction {
  action: 'call' | 'navigate' | 'send' | 'open';
  function?: string;
  params?: Record<string, unknown>;
  path?: string;
  message?: string;
  url?: string;
}

export type ViewSkeletonVariant =
  | 'auto'
  | 'list'
  | 'table'
  | 'form'
  | 'metrics'
  | 'kv'
  | 'markdown'
  | 'timeline'
  | 'card';

export type ViewPriority = 'critical' | 'normal' | 'deferred';

export interface ViewSkeletonHint {
  variant?: ViewSkeletonVariant;
  rows?: number | null;
  columns?: number | null;
  height?: string | null;
}

export interface DeferredLoadContext {
  id: string;
  priority: ViewPriority;
  signal: AbortSignal;
}

export type OnLoadDeferredFn = (
  action: UIAction,
  context: DeferredLoadContext,
) => Promise<UINode | null | undefined>;

export interface UploadedFileRef {
  client_id: string;
  file_ref: string;
  name: string;
  size: number;
  mime_type: string;
}

export interface UploadFilesContext {
  accept?: string;
  maxSizeMb?: number;
  paramName: string;
  uploadMode: 'file_ref' | 'base64';
  signal?: AbortSignal;
}

export type OnUploadFilesFn = (
  files: Array<{ client_id: string; file: File }>,
  context: UploadFilesContext,
) => Promise<UploadedFileRef[]>;

export type ActionHandler = (action: UIAction) => void | Promise<void>;

export type UIComponent = React.FC<{
  node: UINode;
  onAction?: ActionHandler;
}>;

// Common prop shapes shared across components

export interface ChildrenProps {
  children?: UINode[];
}

export interface ListItemData {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  avatar?: UINode;
  badge?: UINode;
  selected?: boolean;
  on_click?: UIAction;
}

export interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  editable?: boolean;
  edit_type?: 'toggle' | 'text' | 'number';
}

export interface ChartDataPoint {
  name: string;
  [key: string]: string | number;
}
