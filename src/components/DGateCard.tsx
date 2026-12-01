'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { UIAction, UIComponent } from '../types';
import { useImperalUI, useUIAction } from '../ImperalUIProvider';

export type GateDecision = 'confirm' | 'cancel' | 'accept' | 'reject';

export interface GateCardProps {
  confirmation_id: string;
  action: string;
  app_id?: string;
  params?: Record<string, unknown>;
  user_id: string;
  status?: string;
  created_at?: number | string;
  ttl?: number;
  requires_panel_release: boolean;
  /** Derived by host from requires_panel_release === true in Part 1. */
  human_only?: boolean;
  released_via?: string;
  released_at?: number | string;
  on_decide?: UIAction;
}

function formatTimestamp(val: number | string | undefined, locale: string): string {
  if (val === undefined || val === null || val === '') return '';
  const date =
    typeof val === 'number'
      ? new Date(val > 1e12 ? val : val * 1000)
      : new Date(val);
  if (Number.isNaN(date.getTime())) return String(val);
  try {
    return date.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return date.toISOString();
  }
}

function formatTtl(ttl: number | undefined, locale: string): string {
  if (typeof ttl !== 'number' || !Number.isFinite(ttl) || ttl <= 0) return '';
  if (ttl < 60) return locale === 'ru' ? `${Math.round(ttl)} сек` : `${Math.round(ttl)}s`;
  const mins = Math.round(ttl / 60);
  return locale === 'ru' ? `${mins} мин` : `${mins}m`;
}

function resolveStatusLabel(
  status: string | undefined,
  locale: string,
): { label: string; tone: 'warning' | 'success' | 'danger' | 'neutral'; pending: boolean } {
  const s = (status ?? '').trim().toLowerCase();
  if (!s || s === 'pending' || s === 'awaiting') {
    return {
      label: locale === 'ru' ? 'Ждёт решения' : 'Pending decision',
      tone: 'warning',
      pending: true,
    };
  }
  if (s === 'released') {
    return {
      label: locale === 'ru' ? 'Одобрено в панели' : 'Released in panel',
      tone: 'success',
      pending: false,
    };
  }
  if (s === 'confirmed' || s === 'accepted' || s === 'approved') {
    return {
      label: locale === 'ru' ? 'Подтверждено' : 'Confirmed',
      tone: 'success',
      pending: false,
    };
  }
  if (s === 'cancelled' || s === 'rejected' || s === 'denied' || s === 'expired') {
    return {
      label:
        s === 'expired'
          ? locale === 'ru'
            ? 'Истекло'
            : 'Expired'
          : locale === 'ru'
            ? 'Отклонено'
            : 'Cancelled',
      tone: 'danger',
      pending: false,
    };
  }
  return { label: status ?? '', tone: 'neutral', pending: false };
}

export const DGateCard: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const actionRunner = useUIAction(onAction);
  const {
    confirmation_id,
    action: actionName,
    app_id,
    params,
    user_id,
    status,
    created_at,
    ttl,
    requires_panel_release = false,
    human_only,
    released_via,
    released_at,
    on_decide,
  } = node.props as unknown as GateCardProps;

  const [paramsOpen, setParamsOpen] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<GateDecision | null>(null);

  const isRu = ui.locale.toLowerCase().startsWith('ru');
  const isHumanOnly = typeof human_only === 'boolean' ? human_only : requires_panel_release === true;
  const statusInfo = resolveStatusLabel(status, isRu ? 'ru' : 'en');
  const hasParams = Boolean(params && Object.keys(params).length > 0);

  const decide = async (decision: GateDecision) => {
    if (!on_decide || actionRunner.pending || !statusInfo.pending) return;
    setPendingDecision(decision);
    try {
      await actionRunner.run({
        ...on_decide,
        params: {
          ...(on_decide.params ?? {}),
          confirmation_id,
          decision,
        },
      });
    } finally {
      setPendingDecision(null);
    }
  };

  const borderTone = requires_panel_release
    ? 'border-[var(--imp-gate-money-border)]'
    : statusInfo.pending
      ? 'border-[var(--imp-gate-border)]'
      : 'border-[var(--imp-color-border-subtle)]';

  const statusPillClass =
    statusInfo.tone === 'success'
      ? 'border-[var(--imp-status-work-border)] bg-[var(--imp-status-work-bg)] text-[var(--imp-status-work-ink)]'
      : statusInfo.tone === 'danger'
        ? 'border-[var(--imp-gate-money-border)] bg-[var(--imp-gate-money-bg)] text-[var(--imp-gate-money-ink)]'
        : statusInfo.tone === 'warning'
          ? 'border-[var(--imp-status-wait-border)] bg-[var(--imp-status-wait-bg)] text-[var(--imp-status-wait-ink)]'
          : 'border-[var(--imp-color-border-subtle)] bg-[var(--imp-color-surface-2)] text-[var(--imp-color-text-muted)]';

  const ttlText = formatTtl(ttl, isRu ? 'ru' : 'en');
  const createdText = formatTimestamp(created_at, isRu ? 'ru' : 'en');
  const releasedAtText = formatTimestamp(released_at, isRu ? 'ru' : 'en');

  return (
    <section
      data-testid={`gatecard-${confirmation_id}`}
      data-requires-panel-release={String(Boolean(requires_panel_release))}
      data-human-only={String(Boolean(isHumanOnly))}
      data-gate-status={statusInfo.pending ? 'pending' : (status ?? 'resolved')}
      aria-label={isRu ? `Ворота подтверждения: ${actionName}` : `Confirmation gate: ${actionName}`}
      className={`rounded-2xl border ${borderTone} bg-[var(--imp-gate-bg)] p-4 text-[var(--imp-color-text)]`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
              requires_panel_release
                ? 'border-[var(--imp-gate-money-border)] bg-[var(--imp-gate-money-bg)] text-[var(--imp-gate-money-ink)]'
                : 'border-[var(--imp-status-wait-border)] bg-[var(--imp-status-wait-bg)] text-[var(--imp-status-wait-ink)]'
            }`}
          >
            {requires_panel_release ? (
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-[var(--imp-color-text)] break-all">
                {actionName}
              </span>
              {app_id && (
                <span className="rounded-md border border-[var(--imp-color-border-subtle)] bg-[var(--imp-color-surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--imp-color-text-muted)]">
                  {app_id}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--imp-color-text-muted)]">
              <span className="font-mono text-[11px]">#{confirmation_id}</span>
              {createdText && <span>· {createdText}</span>}
              {ttlText && statusInfo.pending && (
                <span className="inline-flex items-center gap-1">
                  · <Clock className="h-3 w-3" aria-hidden="true" />
                  {ttlText}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isHumanOnly && (
            <span
              data-testid="gatecard-human-only-badge"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--imp-gate-money-border)] bg-[var(--imp-gate-money-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--imp-gate-money-ink)]"
            >
              <UserCheck className="h-3 w-3" aria-hidden="true" />
              {isRu ? 'Только человек' : 'Human only'}
            </span>
          )}
          <span
            data-testid="gatecard-status-badge"
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusPillClass}`}
          >
            {statusInfo.label}
          </span>
        </div>
      </header>

      {requires_panel_release && (
        <div
          data-testid="gatecard-panel-release-notice"
          className="mt-3 rounded-xl border border-[var(--imp-gate-money-border)] bg-[var(--imp-gate-money-bg)] px-3 py-2 text-xs text-[var(--imp-gate-money-ink)]"
        >
          {isRu
            ? 'Денежное или защищённое действие: одобрение принимается только от чистой сессии человека в панели.'
            : 'Financial or protected action: approval requires an authenticated human panel session.'}
        </div>
      )}

      {hasParams && (
        <div className="mt-3 rounded-xl border border-[var(--imp-color-border-subtle)] bg-[var(--imp-color-surface-2)]">
          <button
            type="button"
            data-testid="gatecard-params-toggle"
            aria-expanded={paramsOpen}
            onClick={() => setParamsOpen((prev) => !prev)}
            className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-xs font-medium text-[var(--imp-color-text-muted)] hover:text-[var(--imp-color-text)]"
          >
            {paramsOpen ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isRu ? 'Параметры действия' : 'Action parameters'} ({Object.keys(params ?? {}).length})
            </span>
          </button>
          {paramsOpen && (
            <pre
              data-testid="gatecard-params-body"
              className="overflow-x-auto border-t border-[var(--imp-color-border-subtle)] px-3 py-2.5 font-mono text-xs text-[var(--imp-color-text)]"
            >
              {JSON.stringify(params, null, 2)}
            </pre>
          )}
        </div>
      )}

      {!statusInfo.pending && (released_via || releasedAtText) && (
        <div
          data-testid="gatecard-release-meta"
          className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--imp-color-text-muted)]"
        >
          {released_via && (
            <span>
              {isRu ? 'Канал решения:' : 'Released via:'}{' '}
              <strong className="font-medium text-[var(--imp-color-text)]">{released_via}</strong>
            </span>
          )}
          {releasedAtText && <span>· {releasedAtText}</span>}
        </div>
      )}

      {statusInfo.pending && on_decide && (
        <footer className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--imp-color-border-subtle)] pt-3">
          <span className="text-[11px] text-[var(--imp-color-text-muted)]">
            {isRu ? `Владелец: ${user_id}` : `Owner: ${user_id}`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="gatecard-cancel"
              disabled={actionRunner.pending}
              aria-busy={pendingDecision === 'cancel'}
              onClick={() => void decide('cancel')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--imp-color-border-subtle)] bg-[var(--imp-color-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--imp-color-text)] transition-colors hover:bg-[var(--imp-color-surface-3)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5 text-[var(--imp-status-fail-ink)]" aria-hidden="true" />
              <span>{isRu ? 'Отклонить' : 'Cancel'}</span>
            </button>
            <button
              type="button"
              data-testid="gatecard-confirm"
              disabled={actionRunner.pending}
              aria-busy={pendingDecision === 'confirm'}
              onClick={() => void decide('confirm')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--imp-color-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--imp-color-text-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRu ? 'Подтвердить' : 'Confirm'}</span>
            </button>
          </div>
        </footer>
      )}

      {Boolean(actionRunner.error) && (
        <div role="alert" className="mt-2 text-xs text-[var(--imp-status-fail-ink)]">
          {actionRunner.error instanceof Error
            ? actionRunner.error.message
            : ui.messages.sectionFailed}
        </div>
      )}
    </section>
  );
};
