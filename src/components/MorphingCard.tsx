// -*- coding: utf-8 -*-
// Copyright (c) 2026 Imperal, Inc.
// Licensed under the AGPL-3.0 License.

import React, { useState } from 'react';
import type { UINode } from '../types';
import { useImperalUI } from '../ImperalUIProvider';

export interface AffordanceItem {
  id: string;
  label: string;
  description?: string;
  primary?: boolean;
  risk?: 'read' | 'write' | 'destructive';
  requires_confirmation?: boolean;
  shortcut?: string;
  payload?: Record<string, any>;
}

export interface CognitiveContextData {
  situation?: string;
  urgency?: 'low' | 'normal' | 'elevated' | 'critical';
  attention_budget?: 'glance' | 'focused' | 'investigative';
  modality_hint?: string;
}

export interface MorphingStateProps {
  context: string;
  summary: string;
  urgency?: 'low' | 'normal' | 'elevated' | 'critical';
  risk?: 'read' | 'write' | 'destructive';
  details?: string;
  affected_entities?: string[];
  metrics?: Record<string, string | number>;
  affordances?: AffordanceItem[];
  cognitive?: CognitiveContextData;
  projection_hints?: Record<string, any>;
  confirm_label?: string;
  onAction?: (actionId: string, payload?: Record<string, any>) => void;
  className?: string;
}

export const MorphingCard: React.FC<{
  node?: UINode;
  props?: Partial<MorphingStateProps>;
  onAction?: (action: any, payload?: any) => void;
} & Omit<Partial<MorphingStateProps>, 'onAction'>> = (allProps) => {
  const ui = useImperalUI();
  const p = ((allProps.node?.props as unknown) as MorphingStateProps) || allProps.props || allProps;
  const onAction = allProps.onAction || p.onAction;
  const {
    context = 'system_intent',
    summary = '',
    urgency = 'normal',
    risk = 'read',
    details = '',
    affected_entities = [],
    metrics = {},
    affordances = [],
    cognitive = {},
    confirm_label,
    className = '',
  } = p;
  const confirmPrefix = confirm_label ?? ui.messages.confirm;

  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [executingId, setExecutingId] = useState<string | null>(null);

  // Dynamic visual styling based on urgency (semantic design tokens, dark & light)
  const urgencyTheme = {
    critical: {
      border: 'border-danger',
      badge: 'bg-[var(--imp-status-fail-bg)] text-[var(--imp-status-fail-ink)] border-[var(--imp-status-fail-border)] animate-pulse',
      icon: '🚨',
      surface: 'bg-card',
    },
    elevated: {
      border: 'border-warning',
      badge: 'bg-[var(--imp-status-wait-bg)] text-[var(--imp-status-wait-ink)] border-[var(--imp-status-wait-border)]',
      icon: '⚡',
      surface: 'bg-card',
    },
    normal: {
      border: 'border-primary',
      badge: 'bg-[var(--imp-status-work-bg)] text-[var(--imp-status-work-ink)] border-[var(--imp-status-work-border)]',
      icon: '🐝',
      surface: 'bg-card',
    },
    low: {
      border: 'border-default',
      badge: 'bg-[var(--imp-status-idle-bg)] text-[var(--imp-status-idle-ink)] border-[var(--imp-status-idle-border)]',
      icon: 'ℹ️',
      surface: 'bg-card',
    },
  }[urgency] || {
    border: 'border-default',
    badge: 'bg-[var(--imp-status-idle-bg)] text-[var(--imp-status-idle-ink)] border-[var(--imp-status-idle-border)]',
    icon: 'ℹ️',
    surface: 'bg-card',
  };

  const handleAffordanceClick = (aff: AffordanceItem) => {
    if (aff.risk === 'destructive' || aff.requires_confirmation) {
      if (confirmingId !== aff.id) {
        setConfirmingId(aff.id);
        return;
      }
    }
    setConfirmingId(null);
    setExecutingId(aff.id);

    if (onAction) {
      let actionToDispatch: any = null;
      const payload = aff.payload || {};

      // If payload is already a valid UIAction (has action: 'call' | 'navigate' | 'open' | 'send')
      if (payload.action && (payload.function || payload.path || payload.url || payload.message)) {
        actionToDispatch = payload;
      } else if (payload.action === 'navigate' && payload.target) {
        actionToDispatch = {
          action: 'call',
          function: '__panel__tools',
          params: { section: payload.target, active: payload.target },
        };
      } else if (payload.function) {
        actionToDispatch = {
          action: 'call',
          function: payload.function,
          params: payload.params || {},
        };
      } else if (aff.id === 'view_users') {
        actionToDispatch = {
          action: 'call',
          function: '__panel__tools',
          params: { section: 'management', active: 'management' },
        };
      } else if (aff.id === 'view_audit') {
        actionToDispatch = {
          action: 'call',
          function: '__panel__tools',
          params: { section: 'audit', active: 'audit' },
        };
      } else if (aff.id === 'review_apps') {
        actionToDispatch = {
          action: 'call',
          function: '__panel__tools',
          params: { section: 'extensions', active: 'extensions' },
        };
      } else if (aff.id === 'review_payouts') {
        actionToDispatch = {
          action: 'call',
          function: '__panel__tools',
          params: { section: 'payouts', active: 'payouts' },
        };
      } else if (payload && Object.keys(payload).length > 0) {
        actionToDispatch = {
          action: 'call',
          function: aff.id,
          params: payload,
        };
      }

      try {
        if (allProps.node && actionToDispatch) {
          const res = (onAction as any)(actionToDispatch);
          if (res && typeof res.then === 'function') {
            res.finally(() => setExecutingId(null));
            return;
          }
        } else {
          // Direct unit test callback: test passes onAction={spy} and expects ('standby', undefined)
          const res = (onAction as any)(aff.id, aff.payload);
          if (res && typeof res.then === 'function') {
            res.finally(() => setExecutingId(null));
            return;
          }
        }
      } catch (err) {
        console.error('[MorphingCard] onAction error:', err);
      }
    }
    setTimeout(() => setExecutingId(null), 800);
  };

  return (
    <div
      className={`relative overflow-hidden surface-raised ${urgencyTheme.surface} ${urgencyTheme.border} p-6 transition-all duration-300 ${className}`}
      data-testid="morphing-card"
      data-urgency={urgency}
      data-risk={risk}
      data-icnli-source={(allProps.node as any)?.source || `morphing:${context}`}
    >
      {/* Dynamic ambient header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-raised text-xl">
            {urgencyTheme.icon}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-muted">{context}</span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${urgencyTheme.badge}`}>
                {urgency}
              </span>
              {risk === 'destructive' && (
                <span className="inline-flex items-center rounded-full border border-[var(--imp-status-fail-border)] bg-[var(--imp-status-fail-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--imp-status-fail-ink)]">
                  destructive
                </span>
              )}
            </div>
            {cognitive.situation && (
              <p className="mt-0.5 font-mono text-[11px] text-subtle">
                mode: {cognitive.situation} {cognitive.attention_budget ? `• ${cognitive.attention_budget}` : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Headline & Body */}
      <div className="my-5">
        <h3 className="text-lg font-semibold leading-snug text-body">{summary}</h3>
        {details && <p className="mt-2 text-sm leading-relaxed text-muted">{details}</p>}
      </div>

      {/* Dynamic Metrics Grid */}
      {Object.keys(metrics).length > 0 && (
        <div className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Object.entries(metrics).map(([key, val]) => (
            <div key={key} className="flex flex-col rounded-xl border border-hair bg-panel p-3">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">{key}</span>
              <span className="mt-1 font-mono text-base font-bold text-body">{val}</span>
            </div>
          ))}
        </div>
      )}

      {/* Affected Entities */}
      {affected_entities.length > 0 && (
        <div className="my-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-subtle">Affected:</span>
          {affected_entities.map((entity, i) => (
            <span
              key={i}
              className="inline-flex items-center rounded-md border border-hair bg-panel px-2 py-0.5 font-mono text-xs text-muted"
            >
              {entity}
            </span>
          ))}
        </div>
      )}

      {/* Dynamic Affordances (Actions Bar) */}
      {affordances.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-hair pt-4">
          {affordances.map((aff) => {
            const isConfirming = confirmingId === aff.id;
            const isExecuting = executingId === aff.id;
            const isDestructive = aff.risk === 'destructive';

            let btnStyle = 'button-secondary';
            if (isDestructive) {
              btnStyle = isConfirming
                ? 'border-danger-fill bg-danger-fill text-on-danger-fill font-bold animate-pulse'
                : 'button-danger';
            } else if (aff.primary) {
              btnStyle = 'border-primary bg-primary text-on-primary font-semibold hover:bg-primary-hover';
            }

            return (
              <button
                key={aff.id}
                type="button"
                onClick={() => handleAffordanceClick(aff)}
                disabled={isExecuting}
                className={`button-base relative text-sm active:scale-[0.98] ${btnStyle}`}
              >
                {isExecuting ? (
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current/25 border-t-current" />
                ) : null}
                <span>{isConfirming ? `${confirmPrefix}: ${aff.label}` : aff.label}</span>
                {aff.shortcut && (
                  <kbd className="ml-1.5 rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted border border-hair">
                    {aff.shortcut}
                  </kbd>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
