'use client';

import React from 'react';
import type { UIComponent } from '../types';
import { useImperalUI } from '../ImperalUIProvider';

export type CanonicalAgentState = 'work' | 'wait' | 'fail' | 'idle';

export interface AgentPresenceProps {
  status?: CanonicalAgentState | 'thinking' | 'executing' | 'completed' | 'failed' | 'active' | string;
  action?: string;
  need?: string;
  needs?: number;
  progress?: number | null;
  avatar?: string;
  className?: string;
}

const CANONICAL_STATES = new Set<string>(['work', 'wait', 'fail', 'idle']);

function normalizeAgentState(raw: string): CanonicalAgentState {
  const s = raw.trim().toLowerCase();
  if (s === 'work' || s === 'thinking' || s === 'executing' || s === 'active') return 'work';
  if (s === 'wait' || s === 'waiting') return 'wait';
  if (s === 'fail' || s === 'failed' || s === 'error') return 'fail';
  return 'idle';
}

const STATE_TONE: Record<CanonicalAgentState, string> = {
  work: 'bg-[var(--imp-status-work-bg)] text-[var(--imp-status-work-ink)] border-[var(--imp-status-work-border)]',
  wait: 'bg-[var(--imp-status-wait-bg)] text-[var(--imp-status-wait-ink)] border-[var(--imp-status-wait-border)]',
  fail: 'bg-[var(--imp-status-fail-bg)] text-[var(--imp-status-fail-ink)] border-[var(--imp-status-fail-border)]',
  idle: 'bg-[var(--imp-status-idle-bg)] text-[var(--imp-status-idle-ink)] border-[var(--imp-status-idle-border)]',
};

const STATE_DOT: Record<CanonicalAgentState, string> = {
  work: 'bg-[var(--imp-status-work-ink)]',
  wait: 'bg-[var(--imp-status-wait-ink)]',
  fail: 'bg-[var(--imp-status-fail-ink)]',
  idle: 'bg-[var(--imp-status-idle-ink)]',
};

export const DAgentPresence: UIComponent = ({ node }) => {
  const ui = useImperalUI();
  const {
    status = 'idle',
    action = '',
    need = '',
    needs,
    progress = null,
    avatar = '🐝',
    className = '',
  } = (node.props || {}) as AgentPresenceProps;

  const rawStatus = String(status || 'idle');
  const canonical = normalizeAgentState(rawStatus);
  const isCanonical = CANONICAL_STATES.has(rawStatus.trim().toLowerCase());

  const humanLabels: Record<CanonicalAgentState, string> = {
    work: ui.messages.statusWork,
    wait: ui.messages.statusWait,
    fail: ui.messages.statusFail,
    idle: ui.messages.statusIdle,
  };

  // Show localized human status for canonical kernel states (work/wait/fail/idle);
  // keep legacy label verbatim (e.g. 'thinking') for 0.2.6 backward compatibility.
  const displayStatus = isCanonical ? humanLabels[canonical] : rawStatus;
  const showNeed = canonical === 'wait' && Boolean(need && need.trim().length > 0);
  const needsCount = typeof needs === 'number' && Number.isFinite(needs) && needs > 0 ? Math.trunc(needs) : 0;

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium backdrop-blur-sm transition-all duration-300 ${STATE_TONE[canonical]} ${className}`}
      data-testid="agent-presence"
      data-state={canonical}
    >
      <span className="select-none text-sm" aria-hidden="true">
        {avatar}
      </span>
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATE_DOT[canonical]} ${
          canonical === 'work' ? 'animate-pulse motion-reduce:animate-none' : ''
        }`}
        aria-hidden="true"
      />
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="font-semibold whitespace-nowrap shrink-0" data-testid="agent-presence-status">
          {displayStatus}
        </span>
        {showNeed ? (
          <span
            data-testid="agent-presence-need"
            className="max-w-[240px] truncate opacity-90"
            title={need}
          >
            — {need}
          </span>
        ) : action ? (
          <span className="max-w-[220px] truncate opacity-80" title={action}>
            — {action}
          </span>
        ) : null}
      </div>
      {needsCount > 0 && (
        <span
          data-testid="agent-presence-needs"
          className="inline-flex items-center rounded-full border border-current/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
        >
          {needsCount}
        </span>
      )}
      {typeof progress === 'number' && Number.isFinite(progress) ? (
        <div className="ml-1 flex items-center gap-1 font-mono text-[10px] tabular-nums opacity-85">
          <span>{Math.round(progress)}%</span>
        </div>
      ) : null}
    </div>
  );
};
