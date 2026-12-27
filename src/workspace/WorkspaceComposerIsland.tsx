import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useExclusivePopover } from '../parts/lib/popover';
import {
  WorkspaceChevronDownIcon,
  WorkspaceCloseIcon,
  WorkspaceMicIcon,
  WorkspacePlusIcon,
  WorkspaceSendIcon,
  WorkspaceSettingsIcon,
  WorkspaceStopIcon,
  WorkspaceTandemIcon,
} from './icons';
import type {
  WorkspaceComposerGlowBehavior,
  WorkspaceComposerGlowVariant,
  WorkspaceModeOption,
  WorkspaceModelOption,
  WorkspaceTandemConfig,
} from './types';

export interface WorkspaceComposerIslandProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  isStreaming?: boolean;
  disabled?: boolean;
  canSend?: boolean;
  placeholder?: string;
  /** Forwarded ref to the underlying auto-resizing textarea (for desktop focus control). */
  textareaRef?: React.Ref<HTMLTextAreaElement>;
  /** Automatically focuses the textarea when mounted. */
  autoFocus?: boolean;
  onPaste?: React.ClipboardEventHandler<HTMLTextAreaElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
  /** Optional top slot inside the composer box (attachments strip, steering notice, etc.). */
  topSlot?: React.ReactNode;
  /**
   * Optional non-interactive overlay aligned directly over the textarea (e.g. animated typewriter
   * placeholder on marketing surfaces). Rendered with `pointer-events: none` and `aria-hidden`.
   */
  textareaOverlay?: React.ReactNode;
  /**
   * Glow color palette: `'default'` (blue/white workspace tokens) or `'tier'`
   * (Smart / SuperSmart / UltraSmart tier conic-gradient tokens `--imp-tier-*`).
   */
  glowVariant?: WorkspaceComposerGlowVariant;
  /**
   * When the rim & outer blur glow appear:
   * - `'focus'` (default): lifts and glows only while textarea is focused (Desktop / Web Panel).
   * - `'hover-focus'`: lifts and glows on hover or focus.
   * - `'ambient'`: soft rotating glow always visible at rest, intensifying + lifting on hover/focus.
   */
  glowBehavior?: WorkspaceComposerGlowBehavior;
  onAttach?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onVoice?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  voiceActive?: boolean;
  /** Mode selector options. When empty or undefined, the `mode:` button is omitted. */
  modes?: readonly WorkspaceModeOption[];
  mode?: string;
  onModeChange?: (modeId: string) => void;
  modePrefix?: string;
  /** Model selector options. When empty or undefined, the `model:` button is omitted. */
  models?: readonly WorkspaceModelOption[];
  model?: string;
  onModelChange?: (modelId: string) => void;
  modelPrefix?: string;
  onOpenSettings?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  settingsOpen?: boolean;
  /** Optional active Tandem (paired agent) configuration rendered as a bar inside the composer. */
  tandem?: WorkspaceTandemConfig | null;
  onTandemClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onTandemClear?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Optional Pair Another Agent button in the bottom-left bar. */
  onPairAgent?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  pairOpen?: boolean;
  pairLabel?: string;
  pairPrefix?: string;
  clearTandemLabel?: string;
  /** Optional desktop extension controls placed in the bottom-left bar after mode/model/pair. */
  leftExtras?: React.ReactNode;
  /** Optional desktop extension controls placed in the bottom-right bar before settings. */
  rightExtras?: React.ReactNode;
  /** i18n labels with English defaults. */
  attachLabel?: string;
  voiceLabel?: string;
  sendLabel?: string;
  stopLabel?: string;
  settingsLabel?: string;
  composerAriaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
  } else {
    (ref as React.MutableRefObject<T | null>).current = value;
  }
}

/**
 * Floating Composer Island (780px max-width, 20px radius, 200% bottom gradient fade).
 * Features focus lift (-4px), rotating 1px conic-gradient rim and outer blur glow,
 * auto-growing textarea (34–160px), and mutually exclusive rich `mode:` / `model:` menus.
 */
export const WorkspaceComposerIsland: React.FC<WorkspaceComposerIslandProps> = ({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming = false,
  disabled = false,
  canSend,
  placeholder = 'Ask Webbee anything…',
  textareaRef,
  autoFocus = false,
  onPaste,
  onKeyDown,
  topSlot,
  textareaOverlay,
  glowVariant = 'default',
  glowBehavior = 'focus',
  onAttach,
  onVoice,
  voiceActive = false,
  modes,
  mode,
  onModeChange,
  modePrefix = 'mode:',
  models,
  model,
  onModelChange,
  modelPrefix = 'model:',
  onOpenSettings,
  settingsOpen = false,
  tandem = null,
  onTandemClick,
  onTandemClear,
  onPairAgent,
  pairOpen = false,
  pairLabel = 'Pair agent',
  pairPrefix = 'tandem:',
  clearTandemLabel = 'Unpair agent',
  leftExtras,
  rightExtras,
  attachLabel = 'Attach file',
  voiceLabel = 'Voice input',
  sendLabel = 'Send message',
  stopLabel = 'Stop generating',
  settingsLabel = 'Chat settings',
  composerAriaLabel = 'Message composer',
  className,
  'data-testid': testId = 'workspace-composer',
}) => {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const modeAnchorRef = useRef<HTMLDivElement | null>(null);
  const modelAnchorRef = useRef<HTMLDivElement | null>(null);
  const modeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modelBtnRef = useRef<HTMLButtonElement | null>(null);

  const [focused, setFocused] = useState(false);
  const [openMenu, setOpenMenu] = useState<'mode' | 'model' | null>(null);

  const closeModeMenu = useCallback(() => {
    setOpenMenu((cur) => (cur === 'mode' ? null : cur));
  }, []);

  const closeModelMenu = useCallback(() => {
    setOpenMenu((cur) => (cur === 'model' ? null : cur));
  }, []);

  // Strictly 1 active popover across the whole app (Desktop + Web Panel):
  // outside-click is scoped to each popover's own anchor, so clicking Settings / Attach / Voice / textarea
  // immediately closes mode/model, and opening any other popover closes mode/model (and vice versa).
  useExclusivePopover('ws-composer-mode', openMenu === 'mode', closeModeMenu, modeAnchorRef);
  useExclusivePopover('ws-composer-model', openMenu === 'model', closeModelMenu, modelAnchorRef);

  const setMergedTextareaRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      internalRef.current = node;
      assignRef(textareaRef, node);
    },
    [textareaRef],
  );

  // Auto-focus when explicitly requested (e.g. switching chats/agents in desktop)
  useEffect(() => {
    if (autoFocus && !disabled) {
      internalRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  // Auto-resize textarea smoothly between 34px and 160px without showing a scrollbar
  useLayoutEffect(() => {
    const el = internalRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(160, Math.max(34, el.scrollHeight));
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > 160 ? 'auto' : 'hidden';
  }, [value]);

  // Restore focus to the trigger button when Escape closes an open menu
  useEffect(() => {
    if (!openMenu) return;
    const handleEscapeFocus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const closing = openMenu;
        if (closing === 'mode') modeBtnRef.current?.focus();
        if (closing === 'model') modelBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscapeFocus, true);
    return () => {
      document.removeEventListener('keydown', handleEscapeFocus, true);
    };
  }, [openMenu]);

  const hasModes = Boolean(modes && modes.length > 0);
  const hasModels = Boolean(models && models.length > 0);
  const hasBottomBar =
    hasModes ||
    hasModels ||
    Boolean(onPairAgent) ||
    Boolean(leftExtras) ||
    Boolean(rightExtras) ||
    Boolean(onOpenSettings);
  const activeMode = hasModes ? modes!.find((m) => m.id === mode) ?? modes![0] : undefined;
  const activeModel = hasModels ? models!.find((m) => m.id === model) ?? models![0] : undefined;
  const sendEnabled = canSend ?? Boolean(value.trim());

  const handleTextareaKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!disabled && !isStreaming && sendEnabled) {
        onSubmit();
      }
    }
  };

  return (
    <div className={['imp-ws-composer-wrap', className].filter(Boolean).join(' ')} data-testid={testId}>
      <div
        ref={shellRef}
        className={[
          'imp-ws-composer-shell',
          focused ? 'is-focused' : '',
          voiceActive ? 'is-recording' : '',
          glowVariant === 'tier' ? 'imp-ws-composer-shell--tier' : '',
          glowBehavior !== 'focus' ? `imp-ws-composer-shell--glow-${glowBehavior}` : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-glow-variant={glowVariant}
        data-glow-behavior={glowBehavior}
        data-testid={`${testId}-shell`}
      >
        <div className="imp-ws-composer-glow" aria-hidden="true">
          <div className="imp-ws-composer-glow-core" />
          <div className="imp-ws-composer-glow-edge" />
        </div>
        <div className="imp-ws-composer-box" role="region" aria-label={composerAriaLabel}>
          {tandem ? (
            <div className="imp-ws-tandem-bar" data-testid={`${testId}-tandem-bar`}>
              <button
                type="button"
                className="imp-ws-tandem-info"
                onClick={onTandemClick ?? onPairAgent}
                data-testid={`${testId}-tandem-info`}
              >
                {tandem.agent.icon ?? <WorkspaceTandemIcon size={14} />}
                <span className="imp-ws-tandem-text">
                  <strong>{tandem.agent.name}</strong>
                  {tandem.agent.role ? (
                    <span className="imp-ws-tandem-meta"> · {tandem.agent.role}</span>
                  ) : null}
                </span>
              </button>
              {onTandemClear ? (
                <button
                  type="button"
                  className="imp-ws-tandem-clear"
                  aria-label={clearTandemLabel}
                  title={clearTandemLabel}
                  onClick={onTandemClear}
                  data-testid={`${testId}-tandem-clear`}
                >
                  <WorkspaceCloseIcon size={13} />
                </button>
              ) : null}
            </div>
          ) : null}
          {topSlot ? <div className="imp-ws-composer-slot">{topSlot}</div> : null}

          <div className="imp-ws-composer-top">
            {onAttach ? (
              <button
                type="button"
                className="imp-ws-composer-icon-btn"
                aria-label={attachLabel}
                title={attachLabel}
                disabled={disabled}
                onClick={onAttach}
                data-testid={`${testId}-attach`}
              >
                <WorkspacePlusIcon size={18} />
              </button>
            ) : null}

            <div className="imp-ws-composer-input-wrap">
              <textarea
                ref={setMergedTextareaRef}
                rows={1}
                className="imp-ws-composer-textarea"
                value={value}
                disabled={disabled}
                placeholder={placeholder}
                aria-label={placeholder}
                onChange={(e) => onChange(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onPaste={onPaste}
                onKeyDown={handleTextareaKeyDown}
                data-testid={`${testId}-textarea`}
              />
              {textareaOverlay ? (
                <div
                  className="imp-ws-composer-textarea-overlay"
                  aria-hidden="true"
                  data-testid={`${testId}-textarea-overlay`}
                >
                  {textareaOverlay}
                </div>
              ) : null}
            </div>

            {onVoice ? (
              <button
                type="button"
                className={['imp-ws-composer-icon-btn', voiceActive ? 'is-active is-recording' : '']
                  .filter(Boolean)
                  .join(' ')}
                aria-label={voiceLabel}
                aria-pressed={voiceActive}
                title={voiceLabel}
                disabled={disabled}
                onClick={onVoice}
                data-testid={`${testId}-voice`}
              >
                {voiceActive ? (
                  <span className="imp-ws-voice-eq" aria-hidden="true" data-testid={`${testId}-voice-eq`}>
                    <i className="imp-ws-voice-eq-bar" />
                    <i className="imp-ws-voice-eq-bar" />
                    <i className="imp-ws-voice-eq-bar" />
                    <i className="imp-ws-voice-eq-bar" />
                  </span>
                ) : (
                  <WorkspaceMicIcon size={18} />
                )}
              </button>
            ) : null}

            {isStreaming && onStop ? (
              <button
                type="button"
                className="imp-ws-composer-send-btn is-stop"
                aria-label={stopLabel}
                title={stopLabel}
                onClick={onStop}
                data-testid={`${testId}-stop`}
              >
                <WorkspaceStopIcon size={13} />
              </button>
            ) : (
              <button
                type="button"
                className={['imp-ws-composer-send-btn', voiceActive ? 'is-recording' : '']
                  .filter(Boolean)
                  .join(' ')}
                aria-label={sendLabel}
                title={sendLabel}
                disabled={disabled || !sendEnabled}
                onClick={onSubmit}
                data-testid={`${testId}-send`}
              >
                <WorkspaceSendIcon size={17} />
              </button>
            )}
          </div>

          {hasBottomBar ? (
            <div className="imp-ws-composer-bottom" data-testid={`${testId}-bottom`}>
            <div className="imp-ws-composer-controls">
              {hasModes && activeMode ? (
                <div ref={modeAnchorRef} className="imp-ws-popover-anchor">
                  <button
                    ref={modeBtnRef}
                    type="button"
                    className={['imp-ws-select-btn', activeMode.danger ? 'is-danger' : '']
                      .filter(Boolean)
                      .join(' ')}
                    aria-haspopup="menu"
                    aria-expanded={openMenu === 'mode'}
                    onClick={() => setOpenMenu((cur) => (cur === 'mode' ? null : 'mode'))}
                    data-testid={`${testId}-mode-btn`}
                  >
                    <span className="imp-ws-select-prefix">{modePrefix}</span>
                    <span className="imp-ws-select-value">{activeMode.label}</span>
                    <WorkspaceChevronDownIcon size={12} />
                  </button>

                  {openMenu === 'mode' ? (
                    <div
                      className="imp-ws-popover imp-ws-composer-popover is-rich-menu"
                      role="menu"
                      aria-label={modePrefix}
                      data-testid={`${testId}-mode-menu`}
                    >
                      {modes!.map((opt) => {
                        const selected = opt.id === activeMode.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            className={[
                              'imp-ws-menu-option',
                              selected ? 'is-selected' : '',
                              opt.danger ? 'is-danger' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            onClick={() => {
                              onModeChange?.(opt.id);
                              setOpenMenu(null);
                              modeBtnRef.current?.focus();
                            }}
                            data-testid={`${testId}-mode-option-${opt.id}`}
                          >
                            <span className="imp-ws-menu-badge">{opt.label}</span>
                            {opt.description ? (
                              <span className="imp-ws-menu-desc">{opt.description}</span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {hasModels && activeModel ? (
                <div ref={modelAnchorRef} className="imp-ws-popover-anchor">
                  <button
                    ref={modelBtnRef}
                    type="button"
                    className="imp-ws-select-btn"
                    aria-haspopup="menu"
                    aria-expanded={openMenu === 'model'}
                    onClick={() => setOpenMenu((cur) => (cur === 'model' ? null : 'model'))}
                    data-testid={`${testId}-model-btn`}
                  >
                    <span className="imp-ws-select-prefix">{modelPrefix}</span>
                    <span className="imp-ws-select-value">{activeModel.label}</span>
                    <WorkspaceChevronDownIcon size={12} />
                  </button>

                  {openMenu === 'model' ? (
                    <div
                      className="imp-ws-popover imp-ws-composer-popover"
                      role="menu"
                      aria-label={modelPrefix}
                      data-testid={`${testId}-model-menu`}
                    >
                      {models!.map((opt) => {
                        const selected = opt.id === activeModel.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            className={['imp-ws-menu-option', selected ? 'is-selected' : '']
                              .filter(Boolean)
                              .join(' ')}
                            onClick={() => {
                              onModelChange?.(opt.id);
                              setOpenMenu(null);
                              modelBtnRef.current?.focus();
                            }}
                            data-testid={`${testId}-model-option-${opt.id}`}
                          >
                            <span className="imp-ws-menu-badge">{opt.label}</span>
                            {opt.description ? (
                              <span className="imp-ws-menu-desc">{opt.description}</span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {onPairAgent ? (
                <button
                  type="button"
                  className={['imp-ws-select-btn', tandem ? 'is-paired' : '']
                    .filter(Boolean)
                    .join(' ')}
                  aria-haspopup="dialog"
                  aria-expanded={pairOpen}
                  onClick={(e) => {
                    setOpenMenu(null);
                    onPairAgent(e);
                  }}
                  data-testid={`${testId}-pair-btn`}
                >
                  <span className="imp-ws-select-icon" aria-hidden="true">
                    <WorkspaceTandemIcon size={13.5} />
                  </span>
                  {tandem ? (
                    <>
                      <span className="imp-ws-select-prefix">{pairPrefix}</span>
                      <span className="imp-ws-select-value">{tandem.agent.name}</span>
                    </>
                  ) : (
                    <span className="imp-ws-select-value">{pairLabel}</span>
                  )}
                </button>
              ) : null}

              {leftExtras}
            </div>

            <div className="imp-ws-composer-controls">
              {rightExtras}
              {onOpenSettings ? (
                <button
                  type="button"
                  className={['imp-ws-icon-btn', settingsOpen ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={settingsLabel}
                  aria-expanded={settingsOpen}
                  title={settingsLabel}
                  onClick={(e) => {
                    setOpenMenu(null);
                    onOpenSettings(e);
                  }}
                  data-testid={`${testId}-settings`}
                >
                  <WorkspaceSettingsIcon size={16} />
                </button>
              ) : null}
            </div>
          </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
