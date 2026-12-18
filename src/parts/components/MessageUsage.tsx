import React from 'react';
import { Info } from 'lucide-react';
import { tx, txCount } from '../lib/i18n';

/**
 * What one answer cost and used, as the money door counted it. Every field is optional: the hint shows only the
 * lines whose data came. `charged: false` = the charge is not counted yet.
 */
export interface MessageUsageData {
  /** what the person paid for this answer, in credits */
  credits?: number;
  /** the model work part (also the price when `credits` is absent) */
  turn_credits?: number;
  function_credits?: number;
  kernel_credits?: number;
  service_credits?: number;
  /** tokens the model read that it had not seen before */
  fresh_in?: number;
  /** tokens the model read again from its cache */
  cache_read?: number;
  cache_write?: number;
  /** tokens of the answer */
  out?: number;
  charged?: boolean;
}

const has = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const fmt = (n: number) => n.toLocaleString();
const creditsText = (n: number) => txCount('usage.credits', n, { count: fmt(n) });

/** The price of the answer: `credits`, else `turn_credits`. */
export function usagePrice(u: MessageUsageData): number | undefined {
  return has(u.credits) ? u.credits : has(u.turn_credits) ? u.turn_credits : undefined;
}

/** The hint's lines in plain words, only those with data (owner 12-18: no number under a message without its meaning). */
export function usageHintLines(u: MessageUsageData): string[] {
  const lines: string[] = [];
  const price = usagePrice(u);
  if (u.charged === false) lines.push(tx('usage.pending_hint'));
  else if (price !== undefined) lines.push(tx('usage.charged', { credits: creditsText(price) }));
  const parts = (
    [
      ['usage.part_model', u.turn_credits],
      ['usage.part_functions', u.function_credits],
      ['usage.part_kernel', u.kernel_credits],
      ['usage.part_service', u.service_credits],
    ] as const
  ).filter(([, v]) => has(v));
  // a lone model part equal to the price says nothing new
  if (parts.length > 1 || (parts.length === 1 && (parts[0][0] !== 'usage.part_model' || parts[0][1] !== price))) {
    lines.push(parts.map(([key, v]) => tx(key, { credits: fmt(v as number) })).join(' · '));
  }
  let tokens = false;
  if (has(u.fresh_in) || has(u.cache_read)) {
    const fresh = u.fresh_in ?? 0;
    const cache = u.cache_read ?? 0;
    const total = fmt(fresh + cache);
    lines.push(cache > 0 ? tx('usage.read_split', { total, fresh: fmt(fresh), cache: fmt(cache) }) : tx('usage.read', { total }));
    if (cache > 0) lines.push(tx('usage.cache_meaning'));
    tokens = true;
  }
  const tail: string[] = [];
  if (has(u.cache_write) && u.cache_write > 0) tail.push(tx('usage.cache_written', { count: fmt(u.cache_write) }));
  if (has(u.out)) tail.push(txCount('usage.answer_length', u.out, { count: fmt(u.out) }));
  if (tail.length) {
    lines.push(tail.join(' · '));
    tokens = true;
  }
  if (tokens) lines.push(tx('usage.tokens_vs_credits'));
  return lines;
}

/**
 * Under an answer: only the price ("28 credits", "charging…" while it is counted), with an info hint on hover,
 * keyboard focus and tap that says what the numbers mean. One part for the chat line and the agent pane.
 * The hint sits over the content (absolute), so opening it moves nothing.
 */
export const MessageUsage: React.FC<{ usage: MessageUsageData; className?: string }> = ({ usage, className }) => {
  const [open, setOpen] = React.useState(false);
  const [pinned, setPinned] = React.useState(false);
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const hintId = React.useId();
  const lines = usageHintLines(usage);
  const price = usagePrice(usage);
  const pending = usage.charged === false;
  const footnote = tx('usage.tokens_vs_credits');

  React.useEffect(() => {
    if (!pinned) return;
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setPinned(false);
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [pinned]);

  if (!pending && price === undefined && lines.length === 0) return null;
  const label = pending ? tx('usage.pending') : price !== undefined ? creditsText(price) : '';
  const close = () => {
    setPinned(false);
    setOpen(false);
  };

  return (
    <span ref={rootRef} data-testid="message-usage" className={`relative inline-flex ${className ?? ''}`}>
      <button
        type="button"
        data-testid="message-usage-trigger"
        aria-describedby={lines.length ? hintId : undefined}
        aria-label={label ? undefined : tx('usage.what_it_means')}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && !pinned && setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={close}
        onClick={() => {
          const next = !pinned;
          setPinned(next);
          setOpen(next);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
        }}
        className="inline-flex items-center gap-0.5 cursor-pointer tabular-nums hover:text-body transition-colors"
      >
        {label}
        {lines.length > 0 && <Info aria-hidden="true" className="h-2.5 w-2.5 opacity-60" />}
      </button>
      {lines.length > 0 && (
        <span
          id={hintId}
          role="tooltip"
          data-testid="message-usage-hint"
          hidden={!open}
          className="tooltip-pad absolute bottom-full left-0 z-[var(--imp-z-popover,60)] rounded-lg border border-hair bg-raised px-2.5 py-1.5 text-xs text-body shadow-xl whitespace-nowrap"
        >
          {lines.map((line, i) => (
            <span key={i} className={line === footnote ? 'block text-muted' : 'block'}>
              {line}
            </span>
          ))}
        </span>
      )}
    </span>
  );
};
