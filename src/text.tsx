import type { ReactNode } from 'react';
import EN from './texts.en.json';

/**
 * The words of the kit's shell and work pieces. The host gives its own translator once (TextProvider or
 * setTextSource), keyed as its language files are; the kit's English shows for a key the host does not know.
 * A text may carry {name} placeholders, filled from the params.
 */
export type TxParams = Record<string, string | number | null | undefined>;
export interface TextSource {
  /** the language on screen, e.g. "en", "ru" */
  locale?: string;
  t: (key: string, params?: TxParams) => string;
  tCount?: (key: string, count: number, params?: TxParams) => string;
}

export const FALLBACK_LOCALE = 'en';
const ENGLISH = EN as Record<string, string>;
let source: TextSource | null = null;

export function setTextSource(next: TextSource | null): void {
  source = next;
}

export function currentLocale(): string {
  return source?.locale || FALLBACK_LOCALE;
}

function fill(text: string, params?: TxParams): string {
  return params ? text.replace(/\{(\w+)\}/g, (all, name: string) => (params[name] != null ? String(params[name]) : all)) : text;
}

/** a host answer counts only when it is a text: not the key itself, nor the key with a form ("homeFeed.x.other") */
function usable(key: string, got: string | undefined | null): got is string {
  return Boolean(got) && got !== key && !(got as string).startsWith(`${key}.`);
}

function fromHost(key: string, params?: TxParams): string | null {
  const got = source?.t(key, params);
  return usable(key, got) ? got : null;
}

/** a text in the given language: the host's for the language on screen, else English, else `fallback`, else the key */
export function translate(locale: string, key: string, params?: TxParams, fallback?: string): string {
  if (locale !== FALLBACK_LOCALE || currentLocale() === FALLBACK_LOCALE) {
    const got = fromHost(key, params);
    if (got) return got;
  }
  const text = ENGLISH[key];
  return typeof text === 'string' ? fill(text, params) : (fallback ?? key);
}

export function hasText(locale: string, key: string): boolean {
  return (locale === currentLocale() && fromHost(key) !== null) || key in ENGLISH;
}

export function tx(key: string, params?: TxParams): string {
  return translate(currentLocale(), key, params);
}

export function txOr(key: string, fallback: string): string {
  return translate(currentLocale(), key, undefined, fallback);
}

export function txCount(key: string, count: number, params?: TxParams): string {
  const got = source?.tCount?.(key, count, params);
  if (usable(key, got)) return got;
  let form = 'other';
  try {
    form = new Intl.PluralRules(FALLBACK_LOCALE).select(count);
  } catch {
    /* never */
  }
  const all = { count, ...params };
  return translate(FALLBACK_LOCALE, `${key}.${form}` in ENGLISH ? `${key}.${form}` : `${key}.other`, all);
}

/** the texts under `prefix` as one object nested by their dots ({title, tabs: {all, ...}}) */
export function textGroup<T = Record<string, unknown>>(locale: string, prefix: string): T {
  const out: Record<string, unknown> = {};
  for (const full of Object.keys(ENGLISH).filter((k) => k.startsWith(prefix))) {
    const parts = full.slice(prefix.length).split('.');
    let node = out;
    for (const part of parts.slice(0, -1)) node = (node[part] ??= {}) as Record<string, unknown>;
    node[parts[parts.length - 1]] = translate(locale, full);
  }
  return out as T;
}

/** Gives the kit the host's translator; re-render it when the language changes. */
export function TextProvider({ locale, t, tCount, children }: TextSource & { children?: ReactNode }) {
  setTextSource({ locale, t, tCount });
  return <>{children}</>;
}
