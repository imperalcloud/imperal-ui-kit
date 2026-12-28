import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExclusivePopover } from '../parts/lib/popover';
import { useWorkspaceLocale, wsPick } from './i18n';
import {
  WorkspaceAgentIcon,
  WorkspaceMicIcon,
  WorkspaceSearchIcon,
  WorkspaceTandemIcon,
} from './icons';
import type { WorkspaceTandemAgent, WorkspaceTandemConfig } from './types';

export interface WorkspaceTandemPopoverProps {
  open: boolean;
  onClose: () => void;
  agents: readonly WorkspaceTandemAgent[];
  value?: WorkspaceTandemConfig | null;
  onApply: (config: WorkspaceTandemConfig) => void;
  onUnpair?: () => void;
  /** Optional voice-dictation hook for the shared instructions field. */
  onVoiceInstructions?: () => void;
  voiceRecording?: boolean;
  /** Optional trigger element ref excluded from outside-click detection. */
  anchorRef?: React.RefObject<HTMLElement | null>;
  title?: string;
  searchPlaceholder?: string;
  instructionsLabel?: string;
  instructionsPlaceholder?: string;
  unpairLabel?: string;
  cancelLabel?: string;
  applyLabel?: string;
  emptyLabel?: string;
  voiceLabel?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Canonical Pair Another Agent (Tandem) Popover (Webbee Desktop UX `index.html`).
 * Synchronized with `useExclusivePopover` so strictly one popover stays open.
 */
export const WorkspaceTandemPopover: React.FC<WorkspaceTandemPopoverProps> = ({
  open,
  onClose,
  agents,
  value = null,
  onApply,
  onUnpair,
  onVoiceInstructions,
  voiceRecording = false,
  anchorRef,
  title,
  searchPlaceholder,
  instructionsLabel,
  instructionsPlaceholder,
  unpairLabel,
  cancelLabel,
  applyLabel,
  emptyLabel,
  voiceLabel,
  className,
  'data-testid': testId = 'workspace-tandem-popover',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedTitle = title ?? wsPick(locale, 'Pair another agent', 'Подключить агента в тандем');
  const resolvedSearchPlaceholder = searchPlaceholder ?? wsPick(locale, 'Search agents...', 'Поиск агентов...');
  const resolvedInstructionsLabel = instructionsLabel ?? wsPick(locale, 'Shared instructions', 'Общие инструкции');
  const resolvedInstructionsPlaceholder =
    instructionsPlaceholder ??
    wsPick(
      locale,
      'Describe how these agents should collaborate...',
      'Опишите, как агенты должны работать вместе...',
    );
  const resolvedUnpairLabel = unpairLabel ?? wsPick(locale, 'Unpair', 'Отключить');
  const resolvedCancelLabel = cancelLabel ?? wsPick(locale, 'Cancel', 'Отмена');
  const resolvedApplyLabel = applyLabel ?? wsPick(locale, 'Pair agent', 'Подключить');
  const resolvedEmptyLabel = emptyLabel ?? wsPick(locale, 'No matching agents', 'Подходящих агентов нет');
  const resolvedVoiceLabel = voiceLabel ?? wsPick(locale, 'Voice', 'Голос');
  const popRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(value?.agent.id ?? null);
  const [instructions, setInstructions] = useState(value?.instructions ?? '');

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedId(value?.agent.id ?? agents[0]?.id ?? null);
      setInstructions(value?.instructions ?? '');
    }
  }, [open, value, agents]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const roots = useMemo(
    () => (anchorRef ? [popRef, anchorRef] : popRef),
    [anchorRef],
  );

  useExclusivePopover('ws-tandem-popover', open, handleClose, roots);

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter((a) => `${a.name} ${a.role ?? ''}`.toLowerCase().includes(q));
  }, [agents, query]);

  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === selectedId) ?? null,
    [agents, selectedId],
  );

  if (!open) return null;

  return (
    <div
      ref={popRef}
      className={['imp-ws-pair-popover', className].filter(Boolean).join(' ')}
      role="dialog"
      aria-label={resolvedTitle}
      data-testid={testId}
    >
      <div className="imp-ws-pair-head">
        <div className="imp-ws-pair-title-wrap">
          <WorkspaceTandemIcon size={15} />
          <span className="imp-ws-pair-title">{resolvedTitle}</span>
        </div>
        {value && onUnpair ? (
          <button
            type="button"
            className="imp-ws-pair-unpair"
            onClick={() => {
              onUnpair();
              onClose();
            }}
            data-testid={`${testId}-unpair`}
          >
            {resolvedUnpairLabel}
          </button>
        ) : null}
      </div>

      <div className="imp-ws-pair-search-wrap">
        <WorkspaceSearchIcon size={14} />
        <input
          type="search"
          className="imp-ws-pair-search-input"
          value={query}
          placeholder={resolvedSearchPlaceholder}
          aria-label={resolvedSearchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
          data-testid={`${testId}-search`}
        />
      </div>

      <div className="imp-ws-pair-scroll">
        <div className="imp-ws-pair-agent-list" role="listbox" aria-label={resolvedTitle}>
          {filteredAgents.length === 0 ? (
            <div className="imp-ws-pair-empty" data-testid={`${testId}-empty`}>
              {resolvedEmptyLabel}
            </div>
          ) : (
            filteredAgents.map((agent) => {
              const isSelected = agent.id === selectedId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={['imp-ws-pair-agent-item', isSelected ? 'is-selected' : '']
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setSelectedId(agent.id)}
                  data-testid={`${testId}-agent-${agent.id}`}
                >
                  <span className="imp-ws-pair-agent-left">
                    {agent.icon ?? <WorkspaceAgentIcon size={15} />}
                    <span className="imp-ws-pair-agent-meta">
                      <span className="imp-ws-pair-agent-name">{agent.name}</span>
                      {agent.role ? (
                        <span className="imp-ws-pair-agent-role">{agent.role}</span>
                      ) : null}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="imp-ws-pair-divider" role="separator" />

        <div className="imp-ws-pair-config">
          <div className="imp-ws-pair-field">
            <div className="imp-ws-pair-field-head">
              <label className="imp-ws-pair-field-label" htmlFor={`${testId}-instructions`}>
                {resolvedInstructionsLabel}
              </label>
              {onVoiceInstructions ? (
                <button
                  type="button"
                  className={['imp-ws-pair-voice-btn', voiceRecording ? 'is-recording' : '']
                    .filter(Boolean)
                    .join(' ')}
                  aria-pressed={voiceRecording}
                  onClick={onVoiceInstructions}
                  data-testid={`${testId}-voice`}
                >
                  <WorkspaceMicIcon size={12.5} />
                  <span>{resolvedVoiceLabel}</span>
                </button>
              ) : null}
            </div>
            <textarea
              id={`${testId}-instructions`}
              className="imp-ws-pair-textarea"
              value={instructions}
              placeholder={resolvedInstructionsPlaceholder}
              onChange={(e) => setInstructions(e.target.value)}
              data-testid={`${testId}-instructions`}
            />
          </div>
        </div>
      </div>

      <div className="imp-ws-pair-foot">
        <button
          type="button"
          className="imp-ws-pair-cancel-btn"
          onClick={onClose}
          data-testid={`${testId}-cancel`}
        >
          {resolvedCancelLabel}
        </button>
        <button
          type="button"
          className="imp-ws-btn imp-ws-btn--primary"
          disabled={!selectedAgent}
          onClick={() => {
            if (!selectedAgent) return;
            onApply({
              agent: selectedAgent,
              instructions: instructions.trim() || undefined,
            });
            onClose();
          }}
          data-testid={`${testId}-apply`}
        >
          {resolvedApplyLabel}
        </button>
      </div>
    </div>
  );
};
