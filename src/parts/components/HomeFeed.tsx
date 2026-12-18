import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppWindow, Bell, CircleHelp, CreditCard, KeyRound, LogIn, Share2, Workflow, type LucideIcon } from 'lucide-react';
import type { BellNotification, BellTarget } from '../lib/api';
import type { BellSource } from './NotificationBell';
import { relativeTime } from './NotificationBell';
import { CHART_SERIES, CHART_TOOLTIP_STYLE } from '../../components/chartTokens';
import { currentLocale, tx, txCount } from '../lib/i18n';

/**
 * The home feed (owner 12-18: "like a social network of our ecosystem, but insanely clear, needed and pleasant,
 * alive, for any person"): the parts HiveHome shows under the greeting - the spend in four quiet numbers with a thin
 * 30-day chart, and the live bell records as friendly cards. One column, the calm sidebar v4 look: small caps labels,
 * no heavy frames, kit tokens only.
 */

export interface HomeSpend {
  totals: { today: number; yesterday: number; month: number; all: number | null };
  series: { day: string; credits: number }[];
  /** when set, the four numbers open the person's billing on a click, Enter or Space */
  onOpen?: () => void;
}

export type HomeOpenTarget = BellTarget & { kind: string };

/** the small caps label of a home section (the sidebar v4 group label's look) */
export const HomeSectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-0.5 text-[9px] leading-none font-medium uppercase tracking-[0.12em] text-muted">{children}</div>
);

/** credits said plainly: two decimals under 100, whole numbers above */
export function formatCredits(n: number): string {
  try {
    return new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 2 }).format(n);
  } catch {
    return String(n);
  }
}

/** "YYYY-MM-DD" as a short local day ("Dec 17"), the day itself, never shifted by the time zone */
export function formatDay(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  if (!m) return day;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  try {
    return new Intl.DateTimeFormat(currentLocale(), { month: 'short', day: 'numeric' }).format(date);
  } catch {
    return day;
  }
}

/** a record counts as unseen when the gateway says so, else when it sits inside the source's unseen count */
export function isUnseen(item: BellNotification, index: number, unseen: number): boolean {
  return item.seen === undefined ? index < unseen : !item.seen;
}

/** the unseen records of kind automation with status failed */
export function countFailedAutomations(items: BellNotification[], unseen: number): number {
  return items.filter((it, i) => it.kind === 'automation' && it.status === 'failed' && isUnseen(it, i, unseen)).length;
}

/**
 * The one summary line under the greeting: what waits for the person and which automations failed, joined by " · ".
 * Null when there is nothing to report (the home then says something calm).
 */
export function homeSummaryParts(waiting: number, failedAutomations: number): string | null {
  const parts: string[] = [];
  if (waiting > 0) parts.push(txCount('homeFeed.summary_agents_wait', waiting));
  if (failedAutomations > 0) parts.push(txCount('homeFeed.summary_automations_failed', failedAutomations));
  return parts.length ? parts.join(' · ') : null;
}

// ---------------------------------------------------------------- spend

const SPEND_KEYS = [
  ['today', 'homeFeed.spend_today'],
  ['yesterday', 'homeFeed.spend_yesterday'],
  ['month', 'homeFeed.spend_month'],
  ['all', 'homeFeed.spend_all'],
] as const;

const skeleton = 'rounded-lg bg-card animate-pulse motion-reduce:animate-none';

/** the thin bars of the last 30 days; the day and its credits show on hover, focus or tap */
export const SpendChart: React.FC<{ series: HomeSpend['series'] }> = ({ series }) => {
  const days = series.slice(-30);
  const [active, setActive] = useState<number | null>(null);
  const barRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const max = days.reduce((m, d) => Math.max(m, d.credits), 0);
  const total = days.reduce((s, d) => s + d.credits, 0);
  if (days.length === 0) return null;
  const focusIndex = active ?? days.length - 1;
  const move = (to: number) => {
    const i = Math.max(0, Math.min(days.length - 1, to));
    setActive(i);
    barRefs.current[i]?.focus();
  };
  const tipAt = active === null ? 0 : (active + 0.5) / days.length;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="group"
        aria-label={tx('homeFeed.chart_label', { days: days.length })}
        data-testid="home-spend-chart"
        className="relative flex items-end gap-px h-12"
        onMouseLeave={() => setActive(null)}
      >
        {days.map((d, i) => {
          const pct = max > 0 ? Math.max(d.credits > 0 ? 8 : 3, (d.credits / max) * 100) : 3;
          return (
            <button
              key={d.day}
              ref={(el) => { barRefs.current[i] = el; }}
              type="button"
              tabIndex={i === focusIndex ? 0 : -1}
              aria-label={tx('homeFeed.chart_day', { day: formatDay(d.day), credits: formatCredits(d.credits) })}
              data-testid="home-spend-bar"
              className="flex-1 h-full flex items-end focus-ring"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') { e.preventDefault(); move(i - 1); }
                else if (e.key === 'ArrowRight') { e.preventDefault(); move(i + 1); }
              }}
            >
              <span
                aria-hidden="true"
                className="block w-full rounded-sm"
                style={{
                  height: `${pct}%`,
                  background: active === i ? CHART_SERIES[0] : `color-mix(in srgb, ${CHART_SERIES[0]} 45%, transparent)`,
                }}
              />
            </button>
          );
        })}
        {active !== null && days[active] && (
          <div
            role="status"
            data-testid="home-spend-tip"
            className="absolute bottom-full mb-1 pointer-events-none whitespace-nowrap px-2 py-0.5"
            style={{
              ...CHART_TOOLTIP_STYLE,
              left: `${tipAt * 100}%`,
              transform: tipAt < 0.15 ? 'translateX(-10%)' : tipAt > 0.85 ? 'translateX(-90%)' : 'translateX(-50%)',
            }}
          >
            {tx('homeFeed.chart_day', { day: formatDay(days[active].day), credits: formatCredits(days[active].credits) })}
          </div>
        )}
      </div>
      <div className="text-2xs text-subtle px-0.5">
        {tx('homeFeed.chart_total', { days: days.length, credits: formatCredits(total) })}
      </div>
    </div>
  );
};

/** a spend amount with its unit, so a bare number never reads as money: "13,157 credits" */
export function spendCredits(n: number): string {
  return txCount('homeFeed.spend_credits', n, { count: formatCredits(n) });
}

/** the four numbers; with spend.onOpen the block is one button to the billing (the chart keeps its own bars) */
const SpendNumbers: React.FC<{ spend: HomeSpend }> = ({ spend }) => {
  const list = (
    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {SPEND_KEYS.filter(([key]) => key !== 'all' || spend.totals.all != null).map(([key, label]) => (
        <div key={key} data-testid={`home-spend-${key}`} className="flex flex-col gap-1 px-0.5 min-w-0">
          <dt className="text-2xs text-subtle truncate">{tx(label)}</dt>
          <dd className="text-lg font-semibold text-body tabular-nums truncate">{spendCredits(spend.totals[key] ?? 0)}</dd>
        </div>
      ))}
    </dl>
  );
  const open = spend.onOpen;
  if (!open) return list;
  return (
    <div
      role="button"
      tabIndex={0}
      data-testid="home-spend-open"
      title={tx('homeFeed.open_billing')}
      aria-label={tx('homeFeed.open_billing')}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      className="-mx-2 rounded-xl px-2 py-1 cursor-pointer hover:bg-card transition-colors motion-reduce:transition-none focus-ring"
    >
      {list}
    </div>
  );
};

/** four quiet numbers (all time hides when the host does not know it) and the 30-day bars; null spend = a skeleton */
export const SpendSection: React.FC<{ spend: HomeSpend | null }> = ({ spend }) => (
  <section data-testid="home-spend" aria-busy={spend === null} className="flex flex-col gap-3">
    <HomeSectionLabel>{tx('homeFeed.spend')}</HomeSectionLabel>
    {spend === null ? (
      <div data-testid="home-spend-skeleton" className="flex flex-col gap-3" aria-label={tx('homeFeed.spend_loading')}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => <div key={i} className={`h-10 ${skeleton}`} />)}
        </div>
        <div className={`h-12 ${skeleton}`} />
      </div>
    ) : (
      <>
        <SpendNumbers spend={spend} />
        <SpendChart series={spend.series} />
      </>
    )}
  </section>
);

// ---------------------------------------------------------------- the live feed

const PAGE = 20;

const KIND_ICONS: Record<string, LucideIcon> = {
  sign_in_request: LogIn,
  device_key: KeyRound,
  decision: CircleHelp,
  automation: Workflow,
  billing: CreditCard,
  share: Share2,
  app: AppWindow,
};

const keyOf = (it: BellNotification) => (it.seq != null ? `s${it.seq}` : it.id ? `i${it.id}` : `t${it.timestamp}|${it.message}`);

export interface BellFeedState {
  items: BellNotification[];
  unseen: number;
  available: boolean;
  error: string | null;
  loaded: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => void;
}

/**
 * The bell's records for the home: the first page on mount and again whenever the source's subscribe says the records
 * changed; "Show more" asks the page before the last record's seq. Never marks anything seen (that is the bell's).
 */
export function useBellFeed(source: BellSource | undefined): BellFeedState {
  const [items, setItems] = useState<BellNotification[]>([]);
  const [unseen, setUnseen] = useState(0);
  const [available, setAvailable] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const itemsRef = useRef<BellNotification[]>([]);
  itemsRef.current = items;

  const loadFirst = useCallback(async () => {
    if (!source || source.enabled === false) return;
    try {
      const res = await source.list(PAGE);
      const first = res.items;
      const seen = new Set(first.map(keyOf));
      const lowest = first.length ? first[first.length - 1].seq : undefined;
      // the older pages already shown stay under the fresh first page
      const older = lowest == null ? [] : itemsRef.current.filter((it) => it.seq != null && it.seq < lowest && !seen.has(keyOf(it)));
      setItems([...first, ...older]);
      setUnseen(res.unseen);
      setAvailable(res.available);
      setError(null);
      if (older.length === 0) setHasMore(first.length >= PAGE && first[first.length - 1]?.seq != null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoaded(true);
    }
  }, [source]);

  useEffect(() => {
    void loadFirst();
  }, [loadFirst]);

  useEffect(() => {
    if (!source || source.enabled === false || !source.subscribe) return;
    const unsubscribe = source.subscribe(() => void loadFirst());
    return () => { if (typeof unsubscribe === 'function') unsubscribe(); };
  }, [source, loadFirst]);

  const loadMore = useCallback(() => {
    const last = itemsRef.current[itemsRef.current.length - 1];
    if (!source || last?.seq == null) return;
    setLoadingMore(true);
    source
      .list(PAGE, { before: last.seq })
      .then((res) => {
        const have = new Set(itemsRef.current.map(keyOf));
        const fresh = res.items.filter((it) => !have.has(keyOf(it)));
        setItems([...itemsRef.current, ...fresh]);
        // a source without paging answers the first page again: nothing new = nothing more
        setHasMore(fresh.length > 0 && res.items.length >= PAGE);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoadingMore(false));
  }, [source]);

  return { items, unseen, available, error, loaded, hasMore, loadingMore, loadMore };
}

/** one bell record as a friendly card: an icon by kind, one plain sentence, a relative time; a tap opens its target */
export const FeedCard: React.FC<{
  item: BellNotification;
  unseen: boolean;
  now: Date;
  onOpenTarget?: (target: HomeOpenTarget) => void;
}> = ({ item, unseen, now, onOpenTarget }) => {
  const kind = item.kind || 'app';
  const Icon = KIND_ICONS[kind] ?? Bell;
  const failed = item.status === 'failed';
  const sentence = item.title || item.body || item.message;
  const inner = (
    <>
      <span
        data-testid="home-feed-icon"
        data-kind={kind}
        className={`h-8 w-8 shrink-0 rounded-full bg-card inline-flex items-center justify-center ${failed ? 'text-danger' : 'text-muted'}`}
        title={tx(`homeFeed.kind_${KIND_ICONS[kind] ? kind : 'other'}`)}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 flex flex-col gap-0.5">
        <span className="text-[13px] text-body line-clamp-2 break-words">{sentence}</span>
        <span className="text-2xs text-subtle">{relativeTime(item.timestamp, now.getTime())}</span>
      </span>
      {unseen && (
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" role="img" aria-label={tx('homeFeed.unseen')} />
      )}
    </>
  );
  const row = 'flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left';
  return (
    <li data-testid="home-feed-card" data-kind={kind}>
      {onOpenTarget ? (
        <button type="button" className={`${row} hover:bg-card transition-colors motion-reduce:transition-none focus-ring`} onClick={() => onOpenTarget({ ...item.target, kind })}>
          {inner}
        </button>
      ) : (
        <div className={row}>{inner}</div>
      )}
    </li>
  );
};

/** the live feed section: the records, a quiet empty or error line, and "Show more" while older pages exist */
export const FeedSection: React.FC<{
  feed: BellFeedState;
  now: Date;
  onOpenTarget?: (target: HomeOpenTarget) => void;
}> = ({ feed, now, onOpenTarget }) => (
  <section data-testid="home-feed" className="flex flex-col gap-2">
    <HomeSectionLabel>{tx('homeFeed.feed')}</HomeSectionLabel>
    {!feed.available ? (
      <div className="px-0.5 text-xs text-subtle">{tx('homeFeed.feed_unavailable')}</div>
    ) : feed.error && feed.items.length === 0 ? (
      <div className="px-0.5 text-xs text-subtle">{tx('homeFeed.feed_error')}</div>
    ) : feed.loaded && feed.items.length === 0 ? (
      <div className="px-0.5 text-xs text-subtle">{tx('homeFeed.feed_empty')}</div>
    ) : (
      <ul className="flex flex-col -mx-2">
        {feed.items.map((it, i) => (
          <FeedCard key={keyOf(it)} item={it} unseen={isUnseen(it, i, feed.unseen)} now={now} onOpenTarget={onOpenTarget} />
        ))}
      </ul>
    )}
    {feed.hasMore && (
      <button
        type="button"
        data-testid="home-feed-more"
        disabled={feed.loadingMore}
        onClick={feed.loadMore}
        data-size="xs"
        className="button-ghost self-start"
      >
        {feed.loadingMore ? tx('homeFeed.loading_more') : tx('homeFeed.show_more')}
      </button>
    )}
  </section>
);
