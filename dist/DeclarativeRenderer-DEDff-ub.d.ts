import { UINode, ActionHandler, OnLoadDeferredFn, OnUploadFilesFn } from './types-public.js';
import React__default from 'react';
import { e as ImperalUIProviderProps } from './ImperalUIProvider-D5MpRnJd.js';

type OnConfirmFn = (message: string) => boolean | Promise<boolean>;
declare const OnConfirmContext: React__default.Context<OnConfirmFn>;
declare function useOnConfirm(): OnConfirmFn;
interface DeclarativeRendererProps {
    node: UINode | null | undefined;
    onAction?: ActionHandler;
    onConfirm?: OnConfirmFn;
    onLoadDeferred?: OnLoadDeferredFn;
    onUploadFiles?: OnUploadFilesFn;
    root?: boolean;
    theme?: ImperalUIProviderProps['theme'];
    locale?: string;
    direction?: ImperalUIProviderProps['direction'];
}
declare function DeclarativeRenderer({ node, onAction, onConfirm, onLoadDeferred, onUploadFiles, root, theme, locale, direction }: DeclarativeRendererProps): React__default.JSX.Element | null;
declare function renderChildren(children: UINode | UINode[] | undefined | null, onAction?: ActionHandler): React__default.ReactNode;

export { type DeclarativeRendererProps as D, OnConfirmContext as O, DeclarativeRenderer as a, type OnConfirmFn as b, renderChildren as r, useOnConfirm as u };
