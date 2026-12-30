import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useExclusivePopover } from '../parts/lib/popover';
import { useWorkspaceLocale, wsPick } from './i18n';
import {
  WorkspaceChevronDownIcon,
  WorkspaceCloseIcon,
  WorkspaceLoaderIcon,
  WorkspaceMicIcon,
  WorkspacePlusIcon,
  WorkspaceSendIcon,
  WorkspaceSettingsIcon,
  WorkspaceStopIcon,
  WorkspaceTandemIcon,
  WorkspaceTrashIcon,
} from './icons';
import {
  WorkspaceComposerSettingsPopover,
  type WorkspaceComposerSettingsExtraSlot,
} from './WorkspaceComposerSettingsPopover';
import { WorkspaceVoiceEqualizer } from './WorkspaceVoiceEqualizer';
import type {
  WorkspaceComposerGlowBehavior,
  WorkspaceComposerGlowVariant,
  WorkspaceComposerPlacement,
  WorkspaceComposerSettingsPreferences,
  WorkspaceComposerVoiceState,
  WorkspaceModeOption,
  WorkspaceModelOption,
  WorkspaceTandemConfig,
} from './types';

function formatVoiceTimer(seconds?: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? (seconds as number) : 0));
  const mm = Math.floor(safe / 60);
  const ss = safe % 60;
  return `${mm}:${ss < 10 ? '0' : ''}${ss}`;
}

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
   * Layout placement of the composer wrap:
   * - `'floating'` (default): absolute bottom overlay with 150% gradient fade.
   * - `'docked'`: flex bottom block with a solid canvas boundary (Desktop 4173 parity, no text slides underneath).
   */
  placement?: WorkspaceComposerPlacement;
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
  /**
   * Canonical inline voice recording & transcription state.
   * When `voice.recording` or `voice.transcribing` is true, the top row switches seamlessly
   * into the studio voice takeover bar with live timer, full-width reactive WorkspaceVoiceEqualizer,
   * and cancel / stop-to-draft / finish-and-send controls.
   */
  voice?: WorkspaceComposerVoiceState;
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
  /** Default open state for the built-in canonical settings popover (uncontrolled mode). */
  defaultSettingsOpen?: boolean;
  /** Open-state change callback for the built-in canonical settings popover. */
  onSettingsOpenChange?: (open: boolean) => void;
  /**
   * Structured preferences rendered inside the built-in canonical WorkspaceComposerSettingsPopover.
   * When provided (or when `settingsExtraSlot` / `settingsContent` is passed), clicking the gear
   * opens the responsive, viewport-safe popover directly above the composer box.
   */
  settingsPreferences?: WorkspaceComposerSettingsPreferences;
  /** Extra scenario actions rendered at the bottom of the built-in settings popover. Supports a render prop receiving `{ close }`. */
  settingsExtraSlot?: WorkspaceComposerSettingsExtraSlot;
  /** Full custom body rendered inside the built-in settings popover shell. */
  settingsContent?: React.ReactNode;
  /** Optional mode badge shown in the built-in settings popover header (e.g. "Chat" / "Agent"). */
  settingsModeBadge?: string;
  /** Optional desktop extension controls placed in the bottom-left bar after mode/model. */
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
  placeholder,
  textareaRef,
  autoFocus = false,
  onPaste,
  onKeyDown,
  topSlot,
  textareaOverlay,
  placement = 'floating',
  glowVariant = 'default',
  glowBehavior = 'focus',
  onAttach,
  onVoice,
  voiceActive = false,
  voice,
  modes,
  mode,
  onModeChange,
  modePrefix = 'mode:',
  models,
  model,
  onModelChange,
  modelPrefix = 'model:',
  onOpenSettings,
  settingsOpen,
  defaultSettingsOpen = false,
  onSettingsOpenChange,
  settingsPreferences,
  settingsExtraSlot,
  settingsContent,
  settingsModeBadge,
  tandem = null,
  onTandemClick,
  onTandemClear,
  onPairAgent,
  pairOpen = false,
  pairLabel,
  pairPrefix = 'tandem:',
  clearTandemLabel,
  leftExtras,
  rightExtras,
  attachLabel,
  voiceLabel,
  sendLabel,
  stopLabel,
  settingsLabel,
  composerAriaLabel,
  className,
  'data-testid': testId = 'workspace-composer',
}) => {
  const locale = useWorkspaceLocale();
  const resolvedPlaceholder = placeholder ?? wsPick(locale, 'Ask Webbee anything…', 'Спросите Webbee о чём угодно…');
  const resolvedPairLabel = pairLabel ?? wsPick(locale, 'Pair agent', 'Подключить агента');
  const resolvedClearTandemLabel = clearTandemLabel ?? wsPick(locale, 'Unpair agent', 'Отключить агента');
  const resolvedAttachLabel = attachLabel ?? wsPick(locale, 'Attach file', 'Прикрепить файл');
  const resolvedVoiceLabel = voiceLabel ?? wsPick(locale, 'Voice input', 'Голосовой ввод');
  const resolvedSendLabel = sendLabel ?? wsPick(locale, 'Send message', 'Отправить сообщение');
  const resolvedStopLabel = stopLabel ?? wsPick(locale, 'Stop generating', 'Остановить генерацию');
  const resolvedSettingsLabel = settingsLabel ?? wsPick(locale, 'Chat settings', 'Настройки чата');
  const resolvedComposerAriaLabel = composerAriaLabel ?? wsPick(locale, 'Message composer', 'Поле ввода сообщения');
  const voiceLabels = voice?.labels;
  const resolvedVoiceCancel = voiceLabels?.cancel ?? wsPick(locale, 'Cancel recording', 'Отменить запись');
  const resolvedVoiceTranscribing = voiceLabels?.transcribing ?? wsPick(locale, 'Transcribing…', 'Распознавание…');
  const resolvedVoiceAutoSend = voiceLabels?.autoSend ?? wsPick(locale, 'Auto-send', 'Автоотправка');
  const resolvedVoiceToDraft = voiceLabels?.toDraft ?? wsPick(locale, 'To draft', 'В черновик');
  const resolvedVoiceStopToDraft = voiceLabels?.stopToDraft ?? wsPick(locale, 'Stop to draft', 'Остановить в черновик');
  const resolvedVoiceStopRecording = voiceLabels?.stopToDraft ?? wsPick(locale, 'Stop recording', 'Остановить запись');
  const resolvedVoiceFinishAndSend =
    voiceLabels?.finishAndSend ?? wsPick(locale, 'Finish and send voice message', 'Завершить и отправить голосовое');
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const modeAnchorRef = useRef<HTMLDivElement | null>(null);
  const modelAnchorRef = useRef<HTMLDivElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const settingsPanelRef = useRef<HTMLDivElement | null>(null);
  const modeBtnRef = useRef<HTMLButtonElement | null>(null);
  const modelBtnRef = useRef<HTMLButtonElement | null>(null);

  const [focused, setFocused] = useState(false);
  const [openMenu, setOpenMenu] = useState<'mode' | 'model' | null>(null);
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(defaultSettingsOpen);

  const hasBuiltInSettings = Boolean(settingsPreferences || settingsExtraSlot || settingsContent);
  const isSettingsControlled = settingsOpen !== undefined;
  const resolvedSettingsOpen = isSettingsControlled ? Boolean(settingsOpen) : internalSettingsOpen;

  const setSettingsOpenState = useCallback(
    (next: boolean) => {
      if (!isSettingsControlled) {
        setInternalSettingsOpen(next);
      }
      onSettingsOpenChange?.(next);
    },
    [isSettingsControlled, onSettingsOpenChange],
  );

  const closeModeMenu = useCallback(() => {
    setOpenMenu((cur) => (cur === 'mode' ? null : cur));
  }, []);

  const closeModelMenu = useCallback(() => {
    setOpenMenu((cur) => (cur === 'model' ? null : cur));
  }, []);

  const closeSettingsPopover = useCallback(() => {
    setSettingsOpenState(false);
  }, [setSettingsOpenState]);

  const settingsPopoverRootsRef = useRef([settingsBtnRef, settingsPanelRef]);

  // Strictly 1 active popover across the whole app (Desktop + Web Panel + Mobile):
  // outside-click is scoped to each popover's own anchor/panel, so clicking Settings / Attach / Voice / textarea
  // immediately closes mode/model, and opening any other popover closes settings (and vice versa).
  useExclusivePopover('ws-composer-mode', openMenu === 'mode', closeModeMenu, modeAnchorRef);
  useExclusivePopover('ws-composer-model', openMenu === 'model', closeModelMenu, modelAnchorRef);
  useExclusivePopover(
    'ws-composer-settings',
    hasBuiltInSettings && resolvedSettingsOpen,
    closeSettingsPopover,
    settingsPopoverRootsRef.current,
  );

  const setMergedTextareaRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      internalRef.current = node;
      assignRef(textareaRef, node);
    },
    [textareaRef],
  );

  const isVoiceRecording = Boolean(voice?.recording);
  const isVoiceTranscribing = Boolean(voice?.transcribing);
  const isVoiceTakeover = isVoiceRecording || isVoiceTranscribing;

  // Auto-focus when explicitly requested (e.g. switching chats/agents in desktop)
  useEffect(() => {
    if (autoFocus && !disabled && !isVoiceTakeover) {
      internalRef.current?.focus();
    }
  }, [autoFocus, disabled, isVoiceTakeover]);

  // Auto-resize textarea cleanly between 34px and 160px with zero horizontal or spurious vertical scrolling.
  const resizeTextarea = useCallback(() => {
    const el = internalRef.current;
    if (!el) return;
    const supportsFieldSizing =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('field-sizing', 'content');

    el.style.height = 'auto';
    const rawHeight = Math.ceil(el.scrollHeight);
    if (!supportsFieldSizing) {
      const clamped = Math.min(160, Math.max(34, rawHeight));
      el.style.height = `${clamped}px`;
    }
    const needsVerticalScroll = rawHeight > 162;
    el.style.overflowY = needsVerticalScroll ? 'auto' : 'hidden';
    el.style.overflowX = 'hidden';
    if (!needsVerticalScroll && el.scrollTop !== 0) {
      el.scrollTop = 0;
    }
    if (el.scrollLeft !== 0) {
      el.scrollLeft = 0;
    }
  }, []);

  useLayoutEffect(() => {
    resizeTextarea();
  }, [value, isVoiceTakeover, resizeTextarea]);

  useEffect(() => {
    const el = internalRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      resizeTextarea();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, [isVoiceTakeover, resizeTextarea]);

  // Restore focus to the trigger button when Escape closes an open menu or built-in settings popover
  useEffect(() => {
    if (!openMenu && !(hasBuiltInSettings && resolvedSettingsOpen)) return;
    const handleEscapeFocus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const closing = openMenu;
        if (closing === 'mode') modeBtnRef.current?.focus();
        if (closing === 'model') modelBtnRef.current?.focus();
        if (!closing && hasBuiltInSettings && resolvedSettingsOpen) {
          settingsBtnRef.current?.focus();
        }
      }
    };
    document.addEventListener('keydown', handleEscapeFocus, true);
    return () => {
      document.removeEventListener('keydown', handleEscapeFocus, true);
    };
  }, [openMenu, hasBuiltInSettings, resolvedSettingsOpen]);

  const hasModes = Boolean(modes && modes.length > 0);
  const hasModels = Boolean(models && models.length > 0);
  const hasSettingsTrigger = Boolean(onOpenSettings || hasBuiltInSettings);
  const hasBottomBar =
    hasModes ||
    hasModels ||
    Boolean(onPairAgent) ||
    Boolean(leftExtras) ||
    Boolean(rightExtras) ||
    hasSettingsTrigger;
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
    <div
      className={['imp-ws-composer-wrap', placement === 'docked' ? 'is-docked' : '', className]
        .filter(Boolean)
        .join(' ')}
      data-placement={placement}
      data-testid={testId}
    >
      <div
        ref={shellRef}
        className={[
          'imp-ws-composer-shell',
          focused ? 'is-focused' : '',
          voiceActive || isVoiceRecording ? 'is-recording' : '',
          isVoiceTranscribing ? 'is-transcribing' : '',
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
        <div className="imp-ws-composer-box" role="region" aria-label={resolvedComposerAriaLabel}>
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
                  aria-label={resolvedClearTandemLabel}
                  title={resolvedClearTandemLabel}
                  onClick={onTandemClear}
                  data-testid={`${testId}-tandem-clear`}
                >
                  <WorkspaceCloseIcon size={13} />
                </button>
              ) : null}
            </div>
          ) : null}
          {hasBuiltInSettings && resolvedSettingsOpen ? (
            <div
              ref={settingsPanelRef}
              className="imp-ws-settings-popover-anchor"
              data-testid={`${testId}-settings-popover-wrap`}
            >
              <WorkspaceComposerSettingsPopover
                preferences={settingsPreferences}
                extraSlot={settingsExtraSlot}
                modeBadge={settingsModeBadge}
                onClose={closeSettingsPopover}
                data-testid={`${testId}-settings-popover`}
              >
                {settingsContent}
              </WorkspaceComposerSettingsPopover>
            </div>
          ) : null}

          {topSlot ? <div className="imp-ws-composer-slot">{topSlot}</div> : null}

          {isVoiceTakeover && voice ? (
            <div
              className={[
                'imp-ws-voice-bar',
                isVoiceTranscribing ? 'is-transcribing' : 'is-recording',
              ].join(' ')}
              data-testid={`${testId}-voice-bar`}
            >
              {isVoiceRecording && !isVoiceTranscribing && voice.onCancel ? (
                <button
                  type="button"
                  className="imp-ws-composer-icon-btn imp-ws-voice-cancel-btn"
                  aria-label={resolvedVoiceCancel}
                  title={resolvedVoiceCancel}
                  onClick={voice.onCancel}
                  data-testid={`${testId}-voice-cancel`}
                >
                  <WorkspaceTrashIcon size={16} />
                </button>
              ) : null}

              <div className="imp-ws-voice-status">
                {isVoiceTranscribing ? (
                  <>
                    <WorkspaceLoaderIcon size={15} className="imp-ws-voice-spinner" />
                    <span className="imp-ws-voice-status-text" data-testid={`${testId}-voice-status`}>
                      {voice.statusText ?? resolvedVoiceTranscribing}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="imp-ws-voice-rec-dot" aria-hidden="true" />
                    <span className="imp-ws-voice-timer" data-testid={`${testId}-voice-timer`}>
                      {formatVoiceTimer(voice.elapsedSec)}
                    </span>
                  </>
                )}
              </div>

              <div className="imp-ws-voice-eq-track">
                <WorkspaceVoiceEqualizer
                  bands={voice.bands}
                  mode={isVoiceTranscribing ? 'transcribing' : 'recording'}
                  ariaLabel={voiceLabels?.equalizerAriaLabel}
                  data-testid={`${testId}-voice-equalizer`}
                />
              </div>

              {isVoiceRecording && !isVoiceTranscribing ? (
                <div className="imp-ws-voice-actions">
                  {voice.onToggleAutoSend ? (
                    <button
                      type="button"
                      className={['imp-ws-voice-mode-pill', voice.autoSend ? 'is-active' : '']
                        .filter(Boolean)
                        .join(' ')}
                      onClick={voice.onToggleAutoSend}
                      aria-pressed={Boolean(voice.autoSend)}
                      data-testid={`${testId}-voice-autosend`}
                    >
                      {voice.autoSend ? resolvedVoiceAutoSend : resolvedVoiceToDraft}
                    </button>
                  ) : null}

                  {voice.onStop && voice.onFinishAndSend ? (
                    <button
                      type="button"
                      className="imp-ws-composer-icon-btn imp-ws-voice-stop-btn"
                      aria-label={resolvedVoiceStopToDraft}
                      title={resolvedVoiceStopToDraft}
                      onClick={voice.onStop}
                      data-testid={`${testId}-voice-stop-draft`}
                    >
                      <WorkspaceStopIcon size={13} />
                    </button>
                  ) : null}

                  {voice.onFinishAndSend || voice.onStop ? (
                    <button
                      type="button"
                      className="imp-ws-composer-send-btn"
                      aria-label={
                        voice.onFinishAndSend
                          ? resolvedVoiceFinishAndSend
                          : resolvedVoiceStopRecording
                      }
                      title={
                        voice.onFinishAndSend
                          ? resolvedVoiceFinishAndSend
                          : resolvedVoiceStopRecording
                      }
                      onClick={voice.onFinishAndSend ?? voice.onStop}
                      data-testid={`${testId}-voice-send`}
                    >
                      {voice.onFinishAndSend ? (
                        <WorkspaceSendIcon size={17} />
                      ) : (
                        <WorkspaceStopIcon size={14} />
                      )}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="imp-ws-composer-top">
              {onAttach ? (
                <button
                  type="button"
                  className="imp-ws-composer-icon-btn"
                  aria-label={resolvedAttachLabel}
                  title={resolvedAttachLabel}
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
                  wrap="soft"
                  className="imp-ws-composer-textarea"
                  value={value}
                  disabled={disabled}
                  placeholder={resolvedPlaceholder}
                  aria-label={resolvedPlaceholder}
                  onChange={(e) => {
                    onChange(e.target.value);
                    resizeTextarea();
                  }}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    if (el.scrollLeft !== 0) {
                      el.scrollLeft = 0;
                    }
                    if (el.style.overflowY === 'hidden' && el.scrollTop !== 0) {
                      el.scrollTop = 0;
                    }
                  }}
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
                  aria-label={resolvedVoiceLabel}
                  aria-pressed={voiceActive}
                  title={resolvedVoiceLabel}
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
                  aria-label={resolvedStopLabel}
                  title={resolvedStopLabel}
                  onClick={onStop}
                  data-testid={`${testId}-stop`}
                >
                  <WorkspaceStopIcon size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className={['imp-ws-composer-send-btn', voiceActive ? 'is-recording' : ''].filter(Boolean).join(' ')}
                  aria-label={resolvedSendLabel}
                  title={resolvedSendLabel}
                  disabled={disabled || !sendEnabled}
                  onClick={onSubmit}
                  data-testid={`${testId}-send`}
                >
                  <WorkspaceSendIcon size={17} />
                </button>
              )}
            </div>
          )}

          {hasBottomBar ? (
            <div className="imp-ws-composer-bottom" data-testid={`${testId}-bottom`}>
            <div className="imp-ws-composer-controls imp-ws-composer-controls--start" data-testid={`${testId}-controls-start`}>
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
                    <span className="imp-ws-select-value">{resolvedPairLabel}</span>
                  )}
                </button>
              ) : null}

              {leftExtras}
            </div>

            {rightExtras || hasSettingsTrigger ? (
              <div className="imp-ws-composer-controls imp-ws-composer-controls--end" data-testid={`${testId}-controls-end`}>
                {rightExtras}
                {hasSettingsTrigger ? (
                  <button
                    ref={settingsBtnRef}
                    type="button"
                    className={['imp-ws-icon-btn', resolvedSettingsOpen ? 'is-active' : '']
                      .filter(Boolean)
                      .join(' ')}
                    aria-label={resolvedSettingsLabel}
                    aria-haspopup={hasBuiltInSettings ? 'dialog' : undefined}
                    aria-expanded={resolvedSettingsOpen}
                    title={resolvedSettingsLabel}
                    onClick={(e) => {
                      setOpenMenu(null);
                      if (hasBuiltInSettings) {
                        setSettingsOpenState(!resolvedSettingsOpen);
                      }
                      onOpenSettings?.(e);
                    }}
                    data-testid={`${testId}-settings`}
                  >
                    <WorkspaceSettingsIcon size={16} />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
