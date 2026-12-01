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

export type { ActionHandler, ChartDataPoint, Column, ListItemData, UIAction, UIComponent, UINode };
