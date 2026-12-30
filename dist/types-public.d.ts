interface UINode {
    /** Stable identity across declarative refreshes. */
    id?: string;
    /** Optional explicit React reconciliation key. */
    key?: string;
    /** Bump to deliberately reset state without changing identity. */
    revision?: string | number;
    type: string;
    props: Record<string, unknown>;
}
interface UIAction {
    action: 'call' | 'navigate' | 'send' | 'open';
    function?: string;
    params?: Record<string, unknown>;
    path?: string;
    message?: string;
    url?: string;
}
type ViewSkeletonVariant = 'auto' | 'list' | 'table' | 'form' | 'metrics' | 'kv' | 'markdown' | 'timeline' | 'card';
type ViewPriority = 'critical' | 'normal' | 'deferred';
interface ViewSkeletonHint {
    variant?: ViewSkeletonVariant;
    rows?: number | null;
    columns?: number | null;
    height?: string | null;
}
interface DeferredLoadContext {
    id: string;
    priority: ViewPriority;
    signal: AbortSignal;
}
type OnLoadDeferredFn = (action: UIAction, context: DeferredLoadContext) => Promise<UINode | null | undefined>;
interface UploadedFileRef {
    client_id: string;
    file_ref: string;
    name: string;
    size: number;
    mime_type: string;
}
interface UploadFilesContext {
    accept?: string;
    maxSizeMb?: number;
    paramName: string;
    uploadMode: 'file_ref' | 'base64';
    signal?: AbortSignal;
}
type OnUploadFilesFn = (files: Array<{
    client_id: string;
    file: File;
}>, context: UploadFilesContext) => Promise<UploadedFileRef[]>;
type ActionHandler = (action: UIAction) => void | Promise<void>;
type UIComponent = React.FC<{
    node: UINode;
    onAction?: ActionHandler;
}>;
interface ListItemData {
    id: string;
    title: string;
    subtitle?: string;
    meta?: string;
    avatar?: UINode;
    badge?: UINode;
    selected?: boolean;
    on_click?: UIAction;
}
interface Column {
    key: string;
    label: string;
    sortable?: boolean;
    width?: string;
    editable?: boolean;
    edit_type?: 'toggle' | 'text' | 'number';
}
interface ChartDataPoint {
    name: string;
    [key: string]: string | number;
}

export type { ActionHandler, ChartDataPoint, Column, DeferredLoadContext, ListItemData, OnLoadDeferredFn, OnUploadFilesFn, UIAction, UIComponent, UINode, UploadFilesContext, UploadedFileRef, ViewPriority, ViewSkeletonHint, ViewSkeletonVariant };
