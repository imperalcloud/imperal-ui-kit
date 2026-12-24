import { RefObject } from 'react';

declare function useExclusivePopover(name: string, open: boolean, close: () => void, rootRef: RefObject<HTMLElement | null> | Array<RefObject<HTMLElement | null>>, 
/** false: the popover keeps its own outside-click/keys (e.g. the Start launcher) and only joins the one-at-a-time rule */
opts?: {
    outside?: boolean;
}): void;

export { useExclusivePopover as u };
