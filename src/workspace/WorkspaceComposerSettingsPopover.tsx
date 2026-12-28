import React from 'react';
import {
  DEFAULT_VOICE_SPEED,
  VOICE_SPEED_OPTIONS,
  formatVoiceSpeed,
  normalizeVoiceSpeed,
} from '../parts/features/mobile/mobileVoice';
import { closeAllPopovers } from '../parts/lib/popover';
import { useWorkspaceLocale, wsPick } from './i18n';
import {
  WorkspaceCloseIcon,
  WorkspaceMicIcon,
  WorkspaceReturnIcon,
  WorkspaceVolumeIcon,
  WorkspaceVolumeOffIcon,
} from './icons';
import type {
  WorkspaceComposerSettingsPreferences,
  WorkspaceComposerTtsMode,
} from './types';

export type WorkspaceComposerSettingsExtraSlot =
  | React.ReactNode
  | ((helpers: { close: () => void }) => React.ReactNode);

export interface WorkspaceComposerSettingsPopoverProps {
  /** Structured composer preferences (Send shortcut, Voice dictation, TTS replies, Voice speed). */
  preferences?: WorkspaceComposerSettingsPreferences;
  /** Optional scenario-specific extra actions rendered below a subtle divider. Supports a render prop receiving `{ close }`. */
  extraSlot?: WorkspaceComposerSettingsExtraSlot;
  /** Optional full custom content (replaces default preference sections when provided). */
  children?: React.ReactNode;
  /** Optional close handler (renders a compact dismiss button in the header). */
  onClose?: () => void;
  /** Optional badge shown next to the title (e.g. "Chat" / "Agent"). */
  modeBadge?: string;
  className?: string;
  'data-testid'?: string;
}

function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
}

/**
 * Canonical responsive Composer Settings popover for Desktop, Web Panel, and Mobile.
 * Uses equal-width CSS grid segmented controls, viewport-safe width clamping (375px+),
 * and strictly `--imp-ws-*` semantic tokens so elements never wrap or misalign on narrow screens.
 */
export const WorkspaceComposerSettingsPopover: React.FC<WorkspaceComposerSettingsPopoverProps> = ({
  preferences,
  extraSlot,
  children,
  onClose,
  modeBadge,
  className,
  'data-testid': testId = 'workspace-composer-settings-popover',
}) => {
  const locale = useWorkspaceLocale();
  const labels = preferences?.labels;
  const modKey = isMacPlatform() ? '⌘↵' : 'Ctrl+↵';

  const resolvedTitle = labels?.title ?? wsPick(locale, 'Composer settings', 'Настройки ввода');
  const resolvedClose = labels?.close ?? wsPick(locale, 'Close settings', 'Закрыть настройки');
  const resolvedSendShortcut = labels?.sendShortcut ?? wsPick(locale, 'Send shortcut', 'Отправка сообщения');
  const resolvedEnterSub = labels?.enterSub ?? wsPick(locale, 'Shift+↵ newline', 'Shift+↵ перенос');
  const resolvedModEnterSub = labels?.modEnterSub ?? wsPick(locale, '↵ newline', '↵ перенос');
  const resolvedVoiceDictation = labels?.voiceDictation ?? wsPick(locale, 'Voice dictation', 'Голосовой ввод');
  const resolvedInsertToDraft = labels?.insertToDraft ?? wsPick(locale, 'Insert to draft', 'В черновик');
  const resolvedSendImmediately = labels?.sendImmediately ?? wsPick(locale, 'Send immediately', 'Сразу отправлять');
  const resolvedVoiceReplies = labels?.voiceReplies ?? wsPick(locale, 'Voice replies (TTS)', 'Голосовые ответы (TTS)');
  const resolvedTtsOff = labels?.ttsOff ?? wsPick(locale, 'Off', 'Выкл');
  const resolvedTtsOnVoice = labels?.ttsOnVoice ?? wsPick(locale, 'On voice', 'На голос');
  const resolvedTtsAlways = labels?.ttsAlways ?? wsPick(locale, 'Always', 'Всегда');
  const resolvedVoiceSpeed = labels?.voiceSpeed ?? wsPick(locale, 'Voice speed', 'Скорость речи');

  const handleExtraClose = () => {
    onClose?.();
    closeAllPopovers();
  };
  const resolvedExtraSlot =
    typeof extraSlot === 'function' ? extraSlot({ close: handleExtraClose }) : extraSlot;

  const speedOptions =
    preferences?.speedOptions && preferences.speedOptions.length > 0
      ? preferences.speedOptions
      : VOICE_SPEED_OPTIONS;
  const activeSpeed =
    preferences?.ttsSpeed !== undefined
      ? normalizeVoiceSpeed(preferences.ttsSpeed)
      : DEFAULT_VOICE_SPEED;

  const rawTtsMode = preferences?.ttsMode;
  const normalizedTtsMode: 'off' | 'when_spoken' | 'always' | undefined =
    rawTtsMode === 'auto' ? 'when_spoken' : rawTtsMode;

  const emitTtsMode = (next: 'off' | 'when_spoken' | 'always') => {
    if (!preferences?.onChangeTtsMode) return;
    // Preserve 'auto' wire value if the consumer uses 'auto' instead of 'when_spoken'
    const wireValue: WorkspaceComposerTtsMode =
      next === 'when_spoken' && rawTtsMode === 'auto' ? 'auto' : next;
    preferences.onChangeTtsMode(wireValue);
  };

  return (
    <div
      role="dialog"
      aria-label={resolvedTitle}
      data-testid={testId}
      className={['imp-ws-settings-popover', className ?? ''].filter(Boolean).join(' ')}
    >
      <div className="imp-ws-settings-header">
        <div className="imp-ws-settings-title-wrap">
          <span className="imp-ws-settings-title">{resolvedTitle}</span>
          {modeBadge ? <span className="imp-ws-settings-badge">{modeBadge}</span> : null}
        </div>
        {onClose ? (
          <button
            type="button"
            className="imp-ws-settings-close"
            aria-label={resolvedClose}
            title={resolvedClose}
            onClick={onClose}
            data-testid={`${testId}-close`}
          >
            <WorkspaceCloseIcon size={14} />
          </button>
        ) : null}
      </div>

      <div className="imp-ws-settings-body">
        {children ?? (
          <>
            {preferences?.onChangeSendShortcut ? (
              <div className="imp-ws-settings-section">
                <span className="imp-ws-settings-label">
                  <WorkspaceReturnIcon size={12} />
                  <span>{resolvedSendShortcut}</span>
                </span>
                <div className="imp-ws-seg imp-ws-seg--2" role="radiogroup" aria-label={resolvedSendShortcut}>
                  {(
                    [
                      ['enter', 'Enter', resolvedEnterSub],
                      ['mod_enter', modKey, resolvedModEnterSub],
                    ] as const
                  ).map(([val, title, sub]) => {
                    const active = (preferences.sendShortcut ?? 'enter') === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`${testId}-shortcut-${val}`}
                        className={['imp-ws-seg-btn', 'imp-ws-seg-btn--stacked', active ? 'is-active' : '']
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => preferences.onChangeSendShortcut?.(val)}
                      >
                        <span className="imp-ws-seg-main">{title}</span>
                        <span className="imp-ws-seg-sub">{sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {preferences?.onChangeVoiceAutoSend ? (
              <div className="imp-ws-settings-section">
                <span className="imp-ws-settings-label">
                  <WorkspaceMicIcon size={12} />
                  <span>{resolvedVoiceDictation}</span>
                </span>
                <div className="imp-ws-seg imp-ws-seg--2" role="radiogroup" aria-label={resolvedVoiceDictation}>
                  {(
                    [
                      [false, resolvedInsertToDraft],
                      [true, resolvedSendImmediately],
                    ] as const
                  ).map(([auto, label]) => {
                    const active = Boolean(preferences.voiceAutoSend) === auto;
                    return (
                      <button
                        key={String(auto)}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`${testId}-voice-auto-${auto ? 'send' : 'draft'}`}
                        className={['imp-ws-seg-btn', active ? 'is-active' : ''].filter(Boolean).join(' ')}
                        onClick={() => preferences.onChangeVoiceAutoSend?.(auto)}
                      >
                        <span className="imp-ws-seg-main">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {preferences?.onChangeTtsMode ? (
              <div className="imp-ws-settings-section">
                <span className="imp-ws-settings-label">
                  {normalizedTtsMode === 'off' ? (
                    <WorkspaceVolumeOffIcon size={12} />
                  ) : (
                    <WorkspaceVolumeIcon size={12} />
                  )}
                  <span>{resolvedVoiceReplies}</span>
                </span>
                <div className="imp-ws-seg imp-ws-seg--3" role="radiogroup" aria-label={resolvedVoiceReplies}>
                  {(
                    [
                      ['off', resolvedTtsOff],
                      ['when_spoken', resolvedTtsOnVoice],
                      ['always', resolvedTtsAlways],
                    ] as const
                  ).map(([val, label]) => {
                    const active = (normalizedTtsMode ?? 'off') === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`${testId}-tts-mode-${val}`}
                        className={['imp-ws-seg-btn', active ? 'is-active' : ''].filter(Boolean).join(' ')}
                        onClick={() => emitTtsMode(val)}
                      >
                        <span className="imp-ws-seg-main">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {preferences?.onChangeTtsSpeed ? (
              <div className="imp-ws-settings-section">
                <div className="imp-ws-settings-label-row">
                  <span className="imp-ws-settings-label">
                    <span>{resolvedVoiceSpeed}</span>
                  </span>
                  <span className="imp-ws-settings-value">{formatVoiceSpeed(activeSpeed)}</span>
                </div>
                <div
                  className="imp-ws-seg imp-ws-seg--5"
                  role="radiogroup"
                  aria-label={resolvedVoiceSpeed}
                >
                  {speedOptions.map((spd) => {
                    const active = activeSpeed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`${testId}-tts-speed-${spd}`}
                        className={['imp-ws-seg-btn', 'imp-ws-seg-btn--mono', active ? 'is-active' : '']
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => preferences.onChangeTtsSpeed?.(spd)}
                      >
                        <span className="imp-ws-seg-main">{formatVoiceSpeed(spd)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </>
        )}

        {resolvedExtraSlot ? <div className="imp-ws-settings-extra">{resolvedExtraSlot}</div> : null}
      </div>
    </div>
  );
};
