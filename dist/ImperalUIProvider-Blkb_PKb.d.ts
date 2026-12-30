import React__default, { ReactNode } from 'react';
import { UIComponent, ActionHandler, UIAction, OnLoadDeferredFn, OnUploadFilesFn } from './types-public.js';
import { I as ImperalEffectsMode } from './effects-Bq9ZzMLg.js';

interface AppIconRenderProps {
    appId: string;
    displayName: string;
    className: string;
}
type AppIconRenderer = (props: AppIconRenderProps) => ReactNode;
/** Configure host-specific app icon resolution without coupling the kit to a panel alias. */
declare function configureAppIconRenderer(renderer: AppIconRenderer | null): void;
declare const DAppIcon: UIComponent;

type ImperalTheme = 'light' | 'dark' | 'system';
type ImperalDirection = 'ltr' | 'rtl' | 'auto';

interface ImperalMessages {
    close: string;
    cancel: string;
    confirm: string;
    submit: string;
    submitting: string;
    retry: string;
    loading: string;
    noData: string;
    openMenu: string;
    imageUnavailable: string;
    sectionFailed: string;
    uploadFailed: string;
    more: string;
    statusWork: string;
    statusWait: string;
    statusIdle: string;
    statusFail: string;
    commandPlaceholder: string;
    noMatches: string;
    toggleSidebar: string;
    togglePanel: string;
    openCommandBar: string;
    buildingCanvas: string;
    loadMore: string;
    send: string;
    sending: string;
    attachFile: string;
    toolStep: string;
    noteItem: string;
    agentMessage: string;
    humanOnly: string;
    moneyGate: string;
    diffTruncated: string;
    confirmAction: string;
    zoomIn: string;
    zoomOut: string;
    fitView: string;
    autoLayout: string;
    removePair: string;
    automationKind: string;
    online: string;
    offline: string;
    emptyCanvas: string;
    offBoard: string;
    nodesCount: string;
    linksCount: string;
    pairGroup: string;
    dialog: string;
    selectedCount: string;
    clear: string;
    clearSearch: string;
    selectAllRows: string;
    selectRow: string;
    previousPage: string;
    nextPage: string;
    prev: string;
    next: string;
    page: string;
    of: string;
    rows: string;
    searchPlaceholder: string;
}
interface ImperalUIConfig {
    theme?: ImperalTheme;
    locale: string;
    direction: ImperalDirection;
    /** Visual effects mode ('on' | 'off' | 'auto'). Undefined follows documentElement attributes. */
    effects?: ImperalEffectsMode;
    /** Resolved flag indicating whether visual effects (blur, glow, shadows, animations) are disabled. */
    effectsDisabled?: boolean;
    messages: ImperalMessages;
    onAction?: ActionHandler;
    onConfirm?: (message: string) => boolean | Promise<boolean>;
    onError?: (error: unknown, context: {
        nodeType?: string;
        action?: UIAction;
    }) => void;
    onLoadDeferred?: OnLoadDeferredFn;
    onUploadFiles?: OnUploadFilesFn;
    appIconRenderer?: AppIconRenderer;
    /** Embedded previews keep focus semantics but must not lock the host document scroll. */
    contained?: boolean;
}
interface ActionState {
    pending: boolean;
    error: unknown | null;
    run: (action: UIAction) => Promise<boolean>;
    clearError: () => void;
}
interface ImperalUIProviderProps {
    children: React__default.ReactNode;
    theme?: ImperalTheme;
    locale?: string;
    direction?: ImperalDirection;
    /** Visual effects mode: 'off' disables all blur/glow/shadows/animations; 'auto' detects weak hardware. */
    effects?: ImperalEffectsMode;
    messages?: Partial<ImperalMessages>;
    onAction?: ActionHandler;
    onConfirm?: ImperalUIConfig['onConfirm'];
    onError?: ImperalUIConfig['onError'];
    onLoadDeferred?: OnLoadDeferredFn;
    onUploadFiles?: OnUploadFilesFn;
    appIconRenderer?: AppIconRenderer;
    contained?: boolean;
    className?: string;
    asChild?: boolean;
}
declare function ImperalUIProvider({ children, theme, locale, direction, effects, messages, onAction, onConfirm, onError, onLoadDeferred, onUploadFiles, appIconRenderer, contained, className, asChild, }: ImperalUIProviderProps): React__default.JSX.Element;
declare function ImperalUIRoot(props: ImperalUIProviderProps): React__default.JSX.Element;
declare function useImperalUI(): ImperalUIConfig;
declare function useUIAction(localHandler?: ActionHandler): ActionState;

export { type AppIconRenderProps as A, DAppIcon as D, type ImperalDirection as I, type ImperalMessages as a, type ImperalTheme as b, type ImperalUIConfig as c, ImperalUIProvider as d, type ImperalUIProviderProps as e, ImperalUIRoot as f, useUIAction as g, type AppIconRenderer as h, configureAppIconRenderer as i, useImperalUI as u };
