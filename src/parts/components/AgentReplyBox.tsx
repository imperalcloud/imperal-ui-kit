import React, { useState } from 'react';
import { Check, CheckCircle2, HelpCircle, Loader2, Send, ShieldCheck, X } from 'lucide-react';
import { Button, Input } from '../../controls';
import type { ConfirmationGate, DecisionRequestOptions, GateDecision } from '../features/verification/types';
import { needsDeviceRelease } from '../lib/gateRules';
import { tx } from '../lib/i18n';
import { gateOptions } from './DecisionCard';

export type AgentReplyStatus = 'idle' | 'busy' | 'sent' | 'error';

export type AgentReplySendResult =
  | boolean
  | void
  | {
      ok?: boolean;
      error?: string;
      message?: string;
    };

export type AgentReplyDecideHandler = (
  confirmationId: string,
  decision: GateDecision,
  options?: DecisionRequestOptions
) => Promise<{ ok: boolean; panelOnly?: boolean; alreadyResolved?: boolean; error?: string }>;

export interface AgentReplyBoxProps {
  /** Agent session id (used for data attributes and optional context). */
  sessionId?: string;
  /** Sends a quick reply or steering instruction to the agent. */
  onSend?: (text: string) => Promise<AgentReplySendResult> | AgentReplySendResult;
  /** Optional question / waiting prompt shown above the input. */
  waitingFor?: string | null;
  /** Optional quick-choice option pills (at most 6 rendered). */
  options?: readonly string[];
  /** Optional pending confirmation gate attached to this agent card. */
  pendingGate?: ConfirmationGate | null;
  /** Optional decision handler when `pendingGate` is present. */
  onDecideGate?: AgentReplyDecideHandler;
  /** Whether this surface can release a human-only gate locally. */
  canReleaseHere?: boolean;
  /** Opens the panel / pending control queue when a gate requires panel release. */
  onOpenPendingControl?: () => void;
  /** Optional controlled external status (falls back to internal send lifecycle). */
  status?: AgentReplyStatus;
  /** Optional status message shown under the input (used for error or sent confirmation). */
  statusMessage?: string | null;
  /** External busy flag. */
  busy?: boolean;
  /** Disables the input and send action. */
  disabled?: boolean;
  /** Read-only view: cannot steer this session from here. */
  readOnly?: boolean;
  /** Reason shown when `readOnly` is true. */
  readOnlyReason?: string;
  /** Input placeholder override. */
  placeholder?: string;
  /** Send button aria-label / title override. */
  sendLabel?: string;
  /** Called right after a reply or gate decision completes successfully. */
  onSent?: () => void;
  className?: string;
  testId?: string;
}

/**
 * Compact inline quick-reply / steer box rendered inside an expanded `UnifiedSessionsHub` agent card.
 * Purely presentational: all network/store actions are delegated through `onSend` and `onDecideGate`.
 */
export const AgentReplyBox: React.FC<AgentReplyBoxProps> = ({
  sessionId,
  onSend,
  waitingFor,
  options,
  pendingGate,
  onDecideGate,
  canReleaseHere = false,
  onOpenPendingControl,
  status: controlledStatus,
  statusMessage,
  busy: externalBusy = false,
  disabled = false,
  readOnly = false,
  readOnlyReason,
  placeholder,
  sendLabel,
  onSent,
  className = '',
  testId = 'agent-reply-box',
}) => {
  const [draft, setDraft] = useState('');
  const [internalStatus, setInternalStatus] = useState<AgentReplyStatus>('idle');
  const [internalMessage, setInternalMessage] = useState<string | null>(null);

  const effectiveStatus: AgentReplyStatus =
    controlledStatus ?? (externalBusy ? 'busy' : internalStatus);
  const isBusy = externalBusy || effectiveStatus === 'busy';
  const isDisabled = disabled || isBusy;

  const feedbackText = statusMessage ?? internalMessage;

  const gate = pendingGate ?? null;
  const gateChoices = gate ? gateOptions(gate) : [];
  const mergedOptions = (options && options.length > 0 ? options : gateChoices).slice(0, 6);
  const isQuestionGate = Boolean(
    gate && (gate.kind === 'question' || gate.kind === 'answer' || gate.kind === 'input')
  );
  const panelOnlyGate = Boolean(gate && needsDeviceRelease(gate) && !canReleaseHere);
  const gatePrompt = gate?.summary || gate?.action || null;
  const promptText = waitingFor || gatePrompt;

  const sendText = async (raw: string) => {
    const text = raw.trim();
    if (!text || isDisabled || !onSend) return;

    setInternalStatus('busy');
    setInternalMessage(null);
    try {
      const result = await onSend(text);
      if (result === false) {
        setInternalStatus('error');
        setInternalMessage(tx('agentReplyBox.could_not_send'));
        return;
      }
      if (result && typeof result === 'object' && result.ok === false) {
        setInternalStatus('error');
        setInternalMessage(result.error || tx('agentReplyBox.could_not_send'));
        return;
      }
      setDraft('');
      setInternalStatus('sent');
      const okMsg =
        result && typeof result === 'object' && result.message
          ? result.message
          : tx('agentReplyBox.sent');
      setInternalMessage(okMsg);
      onSent?.();
    } catch (err) {
      setInternalStatus('error');
      setInternalMessage(
        err instanceof Error && err.message ? err.message : tx('agentReplyBox.could_not_send')
      );
    }
  };

  const decideGate = async (decision: GateDecision, answerText?: string) => {
    if (!gate || !onDecideGate || isDisabled) return;
    const trimmed = answerText?.trim();
    if (decision === 'answer' && !trimmed) return;

    setInternalStatus('busy');
    setInternalMessage(null);
    try {
      const res = await onDecideGate(gate.confirmation_id, decision, {
        actionId: gate.action_id,
        answer: decision === 'answer' ? trimmed : undefined,
      });
      if (res.alreadyResolved) {
        setInternalStatus('sent');
        setInternalMessage(tx('decisionCard.already_decided_on_another_device'));
        onSent?.();
        return;
      }
      if (res.panelOnly) {
        setInternalStatus('error');
        setInternalMessage(
          canReleaseHere
            ? tx('decisionCard.the_cloud_does_not_take')
            : tx('decisionCard.this_is_allowed_only_in')
        );
        return;
      }
      if (!res.ok) {
        setInternalStatus('error');
        setInternalMessage(res.error || tx('agentReplyBox.could_not_send'));
        return;
      }
      setDraft('');
      setInternalStatus('sent');
      setInternalMessage(
        decision === 'approve'
          ? tx('agentReplyBox.approved')
          : decision === 'reject'
            ? tx('agentReplyBox.rejected')
            : tx('agentReplyBox.sent')
      );
      onSent?.();
    } catch (err) {
      setInternalStatus('error');
      setInternalMessage(
        err instanceof Error && err.message ? err.message : tx('agentReplyBox.could_not_send')
      );
    }
  };

  const handleSubmit = (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text) return;
    if (gate && isQuestionGate && onDecideGate && !panelOnlyGate) {
      void decideGate('answer', text);
      return;
    }
    void sendText(text);
  };

  if (readOnly) {
    return (
      <div
        data-testid={testId}
        data-session-id={sessionId}
        className={`rounded-[var(--imp-radius-sm)] bg-card px-2.5 py-2 text-2xs text-muted ${className}`.trim()}
      >
        {readOnlyReason || tx('agentReplyBox.read_only')}
      </div>
    );
  }

  const inputPlaceholder =
    placeholder ??
    (promptText ? tx('agentReplyBox.answer_placeholder') : tx('agentReplyBox.steer_placeholder'));
  const resolvedSendLabel = sendLabel ?? tx('agentReplyBox.send');
  const canSubmit = Boolean(
    draft.trim() && !isDisabled && (onSend || (gate && isQuestionGate && onDecideGate && !panelOnlyGate))
  );

  return (
    <div
      data-testid={testId}
      data-session-id={sessionId}
      data-status={effectiveStatus}
      className={`flex flex-col gap-2 min-w-0 ${className}`.trim()}
    >
      {promptText && (
        <div className="flex items-start gap-1.5 rounded-[var(--imp-radius-sm)] bg-warning/10 px-2.5 py-1.5 text-2xs text-warning min-w-0">
          {gate && !isQuestionGate ? (
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <HelpCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span className="leading-snug min-w-0 break-words">{promptText}</span>
        </div>
      )}

      {gate && !isQuestionGate && (
        <div className="flex flex-wrap items-center gap-1.5">
          {panelOnlyGate ? (
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-2xs text-muted">
                {tx('decisionCard.this_is_allowed_only_in')}
              </span>
              {onOpenPendingControl && (
                <Button size="xs" variant="secondary" onClick={onOpenPendingControl}>
                  {tx('agentReplyBox.open_panel')}
                </Button>
              )}
            </div>
          ) : (
            onDecideGate && (
              <>
                <Button
                  size="xs"
                  variant="primary"
                  disabled={isDisabled}
                  onClick={() => void decideGate('approve')}
                  leading={<Check className="h-3 w-3" aria-hidden="true" />}
                  data-testid={`${testId}-approve`}
                >
                  {tx('agentReplyBox.approve')}
                </Button>
                <Button
                  size="xs"
                  variant="danger"
                  disabled={isDisabled}
                  onClick={() => void decideGate('reject')}
                  leading={<X className="h-3 w-3" aria-hidden="true" />}
                  data-testid={`${testId}-reject`}
                >
                  {tx('agentReplyBox.reject')}
                </Button>
              </>
            )
          )}
        </div>
      )}

      {mergedOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1" data-testid={`${testId}-options`}>
          {mergedOptions.map((option) => (
            <button
              key={option}
              type="button"
              disabled={isDisabled}
              onClick={() => handleSubmit(option)}
              className="rounded-full surface border border-hair px-2 py-0.5 text-2xs font-medium text-body hover:bg-card transition-colors disabled:opacity-55"
            >
              {option}
            </button>
          ))}
        </div>
      )}

      {(onSend || (gate && isQuestionGate && onDecideGate && !panelOnlyGate)) && (
        <form
          className="flex items-center gap-1.5 min-w-0"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <Input
            size="sm"
            value={draft}
            disabled={isDisabled}
            invalid={effectiveStatus === 'error'}
            placeholder={inputPlaceholder}
            aria-label={inputPlaceholder}
            data-testid={`${testId}-input`}
            onChange={(e) => {
              setDraft(e.target.value);
              if (internalStatus !== 'idle') {
                setInternalStatus('idle');
                setInternalMessage(null);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            className="flex-1 min-w-0 text-xs"
          />
          <Button
            type="submit"
            size="xs"
            variant="primary"
            disabled={!canSubmit}
            aria-label={resolvedSendLabel}
            title={resolvedSendLabel}
            data-testid={`${testId}-send`}
            className="shrink-0"
          >
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="sr-only">{resolvedSendLabel}</span>
          </Button>
        </form>
      )}

      {effectiveStatus === 'error' && feedbackText && (
        <div
          role="alert"
          data-testid={`${testId}-error`}
          className="text-2xs text-danger leading-snug"
        >
          {feedbackText}
        </div>
      )}

      {effectiveStatus === 'sent' && feedbackText && (
        <div
          role="status"
          aria-live="polite"
          data-testid={`${testId}-sent`}
          className="inline-flex items-center gap-1 text-2xs text-success leading-snug"
        >
          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{feedbackText}</span>
        </div>
      )}
    </div>
  );
};
