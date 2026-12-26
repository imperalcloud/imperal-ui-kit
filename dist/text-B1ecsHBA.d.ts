import * as React from 'react';
import React__default, { ReactNode } from 'react';

/** The types the pieces share with the host's gateway client. */
interface BellNotification {
    message: string;
    timestamp: string;
    extension_id: string;
    channel: string;
    chips: Array<{
        label: string;
        kind: string;
        value?: number;
    }>;
    status?: string;
    /** the record's place in the person's feed: the next page is asked with before = the last seq */
    seq?: number;
    id?: string;
    /** sign_in_request | device_key | decision | automation | billing | share | app (other words: a plain notice) */
    kind?: string;
    title?: string;
    body?: string;
    /** what a tap opens */
    target?: BellTarget;
    seen?: boolean;
}
/** where a bell record leads: an app, a link, a shared item or an automation rule */
interface BellTarget {
    app_id?: string;
    url?: string;
    share?: object;
    rule_id?: number;
}

/** "just now", "5 min ago", "2 h ago", "3 d ago", else the date (the panel's bell wording). */
declare function relativeTime(iso: string, now?: number): string;
/**
 * The bell, as in the panel (owner 12-12): the same records and the same "seen" mark as the panel, a badge with the
 * unseen count, polled every 30 s and on open; a new record plays the Webbee sound when sound is on. The sound
 * switch sits in the bell's own header, where notifications are (owner: "в удобном месте").
 */
/** where the bell's records come from (the host: the desktop's gateway client, the panel's) */
interface BellChangeEvent {
    action?: string;
    unseen?: number;
    all?: boolean;
    ids?: string[];
}
interface BellSource {
    /** the newest records first; options.before = a record's seq asks for the page older than it (the home feed's
     * "Show more"). A source without paging ignores it: the feed then shows no more than the first page. */
    list: (limit: number, options?: {
        before?: number;
    }) => Promise<{
        available: boolean;
        items: BellNotification[];
        unseen: number;
    }>;
    markSeen: () => Promise<unknown>;
    /** a new record arrived while the sound is on */
    onNewArrived?: () => void;
    /** the unseen count changed (the desktop puts it on the app's icon) */
    onUnseenChange?: (unseen: number) => void;
    /** false: show nothing from a server (preview) */
    enabled?: boolean;
    /** a live source (an event stream): call onChange when the records may have changed, the bell reloads at once;
     * pass `{ action: 'seen', all, unseen, ids }` to sync read state instantly without playing a notification sound.
     * returns the cleanup the bell calls on unmount or when the source changes. Polling stays as a safety net. */
    subscribe?: (onChange: (event?: BellChangeEvent) => void) => () => void;
}
declare const NotificationBell: React__default.FC<{
    source: BellSource;
    soundOn: boolean;
    onToggleSound: (next: boolean) => void;
    /** owned by the header: one card of the header is open at a time (owner 12-12) */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}>;

/**
 * The words of the kit's shell and work pieces. The host gives its own translator once (TextProvider or
 * setTextSource), keyed as its language files are; the kit's English shows for a key the host does not know.
 * A text may carry {name} placeholders, filled from the params.
 */
type TxParams = Record<string, string | number | null | undefined>;
interface TextSource {
    /** the language on screen, e.g. "en", "ru" */
    locale?: string;
    t: (key: string, params?: TxParams) => string;
    tCount?: (key: string, count: number, params?: TxParams) => string;
}
declare const FALLBACK_LOCALE = "en";
declare function setTextSource(next: TextSource | null): void;
declare function currentLocale(): string;
/** a text in the given language: the host's for the language on screen, else English, else `fallback`, else the key */
declare function translate(locale: string, key: string, params?: TxParams, fallback?: string): string;
declare function hasText(locale: string, key: string): boolean;
declare function tx(key: string, params?: TxParams): string;
declare function txOr(key: string, fallback: string): string;
declare function txCount(key: string, count: number, params?: TxParams): string;
/** the texts under `prefix` as one object nested by their dots ({title, tabs: {all, ...}}) */
declare function textGroup<T = Record<string, unknown>>(locale: string, prefix: string): T;
/** Gives the kit the host's translator; re-render it when the language changes. */
declare function TextProvider({ locale, t, tCount, children }: TextSource & {
    children?: ReactNode;
}): React.JSX.Element;

export { type BellChangeEvent as B, FALLBACK_LOCALE as F, NotificationBell as N, TextProvider as T, type BellNotification as a, type BellSource as b, type BellTarget as c, type TextSource as d, type TxParams as e, currentLocale as f, translate as g, hasText as h, tx as i, txCount as j, txOr as k, relativeTime as r, setTextSource as s, textGroup as t };
