import React from 'react';
import { WebbeeAvatar } from './WebbeeAvatar';
import { DecisionCard } from './DecisionCard';
import { IdChip } from './IdChip';
import { HiveCell, stateWord, type Resident } from './HiveResidents';
import type { ConfirmationGate, DecisionRequestOptions, GateDecision } from '../features/verification/types';
import { tx, txCount } from '../lib/i18n';
import { CHAT_COLUMN } from './chatLayout';
import type { BellSource } from './NotificationBell';
import {
  FeedSection,
  HomeSectionLabel,
  SpendSection,
  countFailedAutomations,
  homeSummaryParts,
  useBellFeed,
  type HomeOpenTarget,
  type HomeSpend,
} from './HomeFeed';

export * from './HomeFeed';

/** "Good morning, Ann" by the hour of the given clock */
export function homeGreeting(name: string, now = new Date()): string {
  const h = now.getHours();
  const part = tx(
    h < 5 ? 'hiveHome.good_night' : h < 12 ? 'hiveHome.good_morning' : h < 18 ? 'hiveHome.good_afternoon' : 'hiveHome.good_evening'
  );
  return name ? `${part}, ${name}` : part;
}

/** One line of what is going on now, said plainly (who waits first, then who works) */
export function hiveStatusLine(residents: Resident[], gates: number): string {
  const waiting = residents.filter((r) => r.state === 'wait').length + gates;
  const working = residents.filter((r) => r.state === 'work');
  if (waiting > 0) {
    return waiting === 1 ? tx('hiveHome.one_thing_waits_for_your_answer') : txCount('hiveHome.things_wait_for_your_answer', waiting);
  }
  if (working.length > 0) {
    const w = working[0];
    const more = working.length > 1 ? tx('hiveHome.and_n_more', { n: working.length - 1 }) : '';
    const liveDetail = w.thought || w.commentary || w.line;
    return liveDetail
      ? tx('hiveHome.name_is_working_on', { name: w.name, line: liveDetail, more })
      : tx('hiveHome.name_is_working', { name: w.name, more });
  }
  return tx('hiveHome.everyone_is_resting_tell_me');
}

/** how many waiting cards the home shows before "Show all N" (owner 12-18: the home stays short) */
const COMPACT = 2;

/** one agent that waits: its name, one line of what it waits for, and the reply box only after "Answer" is tapped */
const WaitingCard: React.FC<{
  resident: Resident;
  replyOpen: boolean;
  onToggleReply: () => void;
  renderReplyBox?: (sessionId: string) => React.ReactNode;
}> = ({ resident: r, replyOpen, onToggleReply, renderReplyBox }) => {
  const canReply = Boolean(r.sessionId && renderReplyBox);
  return (
    <div
      data-testid="hive-waiting-card"
      className="flex flex-wrap items-start gap-3 rounded-xl bg-[var(--imp-status-wait-bg)] px-3 py-2.5"
    >
      <HiveCell resident={r} size={30} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {r.onOpen ? (
            <button
              type="button"
              onClick={r.onOpen}
              className="text-[13px] font-semibold text-body truncate hover:text-primary hover:underline text-left"
              title={`${r.fullName || r.name} - ${tx('hiveHome.open_this_agent')}`}
            >
              {r.name}
            </button>
          ) : (
            <span className="text-[13px] font-semibold text-body truncate" title={r.fullName || r.name}>{r.name}</span>
          )}
          {r.sessionId && <IdChip id={r.sessionId} className="shrink-0" />}
        </div>
        <div data-testid="hive-waiting-line" className="text-xs text-muted truncate" title={r.line || undefined}>
          {r.line || stateWord(r.state)}
        </div>
        {/* answered right here, the same box as the top bar's (owner 12-14), opened by a tap (owner 12-18) */}
        {canReply && replyOpen && <div className="mt-2">{renderReplyBox?.(r.sessionId as string)}</div>}
      </div>
      {(canReply || (!r.sessionId && r.onOpen)) && (
        <button
          type="button"
          data-testid="hive-waiting-answer"
          aria-expanded={canReply ? replyOpen : undefined}
          onClick={canReply ? onToggleReply : r.onOpen}
          data-size="xs"
          className="button-base button-primary shrink-0"
        >
          {tx('hiveHome.answer')}
        </button>
      )}
    </div>
  );
};

/**
 * The home of the hive (owner 12-14): Webbee in the centre - a greeting and what is going on now - and right under
 * it what waits for the person's yes. The person's field to talk to her stays where it always is, at the bottom.
 * v0.14.0 (owner 12-18) grows it into the home feed: a summary line, the spend, the live bell feed. Every new part
 * shows only when its prop is given, so a host that passes none sees the home as before.
 * v0.14.1 (owner 12-18): greeting, spend, then the 2 most urgent waiting cards with "Show all N", then the feed.
 */
export const HiveHome: React.FC<{
  userName: string;
  /** this device can release a person-only decision itself */
  canReleaseHere?: boolean;
  /** the reply box under a resident that waits for an answer (the host's own, it talks to the agent) */
  renderReplyBox?: (sessionId: string) => React.ReactNode;
  residents: Resident[];
  gates: ConfirmationGate[];
  busyGateId?: string | null;
  onDecide?: (
    confirmationId: string,
    decision: GateDecision,
    options?: DecisionRequestOptions
  ) => Promise<{ ok: boolean; panelOnly?: boolean; alreadyResolved?: boolean; error?: string }>;
  /** inside a project: the project's own start - its name, who works in it, only its agents' questions */
  project?: { name: string; agents: number; people: number } | null;
  /** the name in the greeting ("Good morning, Ann"); default userName */
  greetingName?: string;
  /** the person's spend in credits; null = still loading (a quiet skeleton); absent = no spend section */
  spend?: HomeSpend | null;
  /** the bell's own source: the home shows its records as the live feed; absent = no feed */
  feed?: BellSource;
  /** a feed card was tapped: open its target (an app, a link, a share, an automation rule) */
  onOpenTarget?: (target: HomeOpenTarget) => void;
  /** the clock of the greeting and the relative times (tests); default the real time */
  now?: () => Date;
}> = ({ userName, residents, gates, busyGateId, onDecide, project, canReleaseHere = false, renderReplyBox, greetingName, spend, feed, onOpenTarget, now }) => {
  const waiting = residents.filter((r) => r.state === 'wait');
  const webbeeWorks = residents.some((r) => r.kind === 'webbee' && r.state === 'work');
  const count = gates.length + waiting.length;
  const feedState = useBellFeed(feed);
  const clock = now ? now() : new Date();
  // a host that gives any home feed prop gets the home feed's line: what waits and what failed, else who works,
  // else a calm word; a host that gives none keeps the line as before
  const homeFeedMode = feed !== undefined || greetingName !== undefined || spend !== undefined;
  const summary = homeFeedMode ? homeSummaryParts(count, feed ? countFailedAutomations(feedState.items, feedState.unseen) : 0) : null;
  const working = residents.some((r) => r.state === 'work');
  const line = summary ?? (homeFeedMode && !working ? tx('homeFeed.summary_calm') : hiveStatusLine(residents, gates.length));
  const [showAll, setShowAll] = React.useState(false);
  const [replyFor, setReplyFor] = React.useState<string | null>(null);
  // most urgent first: the decisions only the person can make, then the agents that have waited longest
  const byWait = [...waiting].sort((x, y) => (x.movedAt ?? Infinity) - (y.movedAt ?? Infinity));
  const entries: Array<{ gate: ConfirmationGate; resident?: undefined } | { gate?: undefined; resident: Resident }> = [
    ...gates.map((gate) => ({ gate })),
    ...byWait.map((resident) => ({ resident })),
  ];
  const shown = showAll ? entries : entries.slice(0, COMPACT);
  return (
    <div data-testid="hive-home" className={`${CHAT_COLUMN} px-3 sm:px-4 py-6 sm:py-10 flex flex-col gap-6`}>
      <div className="flex flex-col items-center text-center gap-2.5">
        <div
          className="rounded-full p-1"
          style={{ boxShadow: `0 0 0 2px ${webbeeWorks ? 'var(--imp-status-work-ink)' : 'var(--imp-color-border-subtle)'}` }}
        >
          <WebbeeAvatar size="lg" pulsing={webbeeWorks} />
        </div>
        <div className="text-[21px] font-semibold text-body">
          {project ? (tx('hiveHome.where_do_we_start_in', { name: project.name })) : homeGreeting(greetingName ?? userName, clock)}
        </div>
        <div className="text-[13px] text-muted">
          {project
            ? tx('hiveHome.everyone_in_the_project_sees', { people: project.people, agents: project.agents })
            : line}
        </div>
      </div>

      {spend !== undefined && <SpendSection spend={spend} />}

      {count > 0 && (
        <div data-testid="hive-waiting" className="flex flex-col gap-2">
          <HomeSectionLabel>
            {tx('hiveHome.waiting_for_you')} · {count}
          </HomeSectionLabel>
          {shown.map((e) =>
            e.gate ? (
              <DecisionCard key={e.gate.confirmation_id} gate={e.gate} busy={busyGateId === e.gate.confirmation_id} onDecide={onDecide} size="large" canReleaseHere={canReleaseHere} />
            ) : (
              <WaitingCard
                key={e.resident.id}
                resident={e.resident}
                replyOpen={replyFor === e.resident.sessionId}
                onToggleReply={() => setReplyFor((cur) => (cur === e.resident.sessionId ? null : e.resident.sessionId ?? null))}
                renderReplyBox={renderReplyBox}
              />
            )
          )}
          {count > COMPACT && (
            <button
              type="button"
              data-testid="hive-waiting-all"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
              data-size="xs"
              className="button-ghost self-start"
            >
              {showAll ? tx('hiveHome.show_fewer') : tx('hiveHome.show_all', { count })}
            </button>
          )}
        </div>
      )}

      {feed && <FeedSection feed={feedState} now={clock} onOpenTarget={onOpenTarget} />}
    </div>
  );
};
