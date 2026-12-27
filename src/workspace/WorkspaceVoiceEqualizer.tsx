import React, { useMemo } from 'react';

export interface WorkspaceVoiceEqualizerProps {
  /** Normalized 0..1 amplitude values per frequency band from WebAudio AnalyserNode. */
  bands?: readonly number[];
  /** Number of bars to render across the track (default: 28 for lush desktop/mobile scaling). */
  barCount?: number;
  /** Visual state of the equalizer. */
  mode?: 'recording' | 'transcribing' | 'speaking' | 'idle';
  /** Accessible label for assistive technologies. */
  ariaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

const DEFAULT_ENVELOPE = [
  0.22, 0.34, 0.48, 0.62, 0.42, 0.78, 0.92, 0.68,
  0.54, 0.86, 0.96, 0.74, 0.58, 0.88, 0.94, 0.76,
  0.62, 0.84, 0.72, 0.52, 0.66, 0.80, 0.56, 0.44,
  0.58, 0.46, 0.34, 0.24,
] as const;

/**
 * Resamples an arbitrary-length WebAudio AnalyserNode band array onto `barCount` bars
 * using linear interpolation + gentle perceptual lift so quiet speech stays visibly alive.
 */
export function resampleVoiceBands(
  bands: readonly number[] | undefined,
  barCount: number,
): { values: number[]; hasLiveSignal: boolean } {
  const safeCount = Math.max(8, Math.min(64, Math.floor(barCount)));
  const clean: number[] = [];
  if (bands && bands.length > 0) {
    for (let i = 0; i < bands.length; i += 1) {
      const raw = bands[i];
      clean.push(Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0);
    }
  }

  let peak = 0;
  let min = 1;
  for (let i = 0; i < clean.length; i += 1) {
    if (clean[i] > peak) peak = clean[i];
    if (clean[i] < min) min = clean[i];
  }
  // Treat flat/all-zero/near-silent arrays as ambient so CSS breathing keeps the bar visibly alive
  // until real microphone amplitude crosses the noise floor.
  const hasLiveSignal = clean.length > 0 && peak > 0.06 && (peak - min > 0.02 || peak > 0.25);

  const values = new Array<number>(safeCount);
  if (!hasLiveSignal) {
    for (let i = 0; i < safeCount; i += 1) {
      const envIdx = Math.floor((i / safeCount) * DEFAULT_ENVELOPE.length);
      values[i] = DEFAULT_ENVELOPE[envIdx] ?? 0.35;
    }
    return { values, hasLiveSignal: false };
  }

  const last = clean.length - 1;
  for (let i = 0; i < safeCount; i += 1) {
    const t = safeCount > 1 ? i / (safeCount - 1) : 0;
    const pos = t * last;
    const lo = Math.floor(pos);
    const hi = Math.min(last, lo + 1);
    const frac = pos - lo;
    const interp = clean[lo] * (1 - frac) + clean[hi] * frac;
    // Perceptual curve + gentle edge taper so outer bars frame the waveform cleanly
    const distFromCenter = Math.abs(t - 0.5) * 2;
    const taper = 1 - distFromCenter * distFromCenter * 0.28;
    const lifted = Math.pow(interp, 0.72) * taper;
    values[i] = Math.max(0.1, Math.min(1, lifted));
  }
  return { values, hasLiveSignal: true };
}

/**
 * Studio-grade, full-width reactive equalizer for WorkspaceComposerIsland voice recording
 * and transcription states. Driven by real WebAudio AnalyserNode bands when audio is active,
 * with a calm CSS pulse fallback during silent pauses or before the first audio frame arrives.
 */
export const WorkspaceVoiceEqualizer: React.FC<WorkspaceVoiceEqualizerProps> = ({
  bands,
  barCount = 28,
  mode = 'recording',
  ariaLabel,
  className,
  'data-testid': testId = 'workspace-voice-equalizer',
}) => {
  const { values, hasLiveSignal } = useMemo(
    () => resampleVoiceBands(bands, barCount),
    [bands, barCount],
  );

  const isAmbientPulse =
    (mode === 'recording' && !hasLiveSignal) || mode === 'speaking';

  const resolvedAriaLabel =
    ariaLabel ??
    (mode === 'transcribing'
      ? 'Transcribing voice input'
      : mode === 'speaking'
        ? 'Audio playback equalizer'
        : 'Voice recording equalizer');

  return (
    <div
      role="status"
      aria-live="off"
      aria-label={resolvedAriaLabel}
      data-testid={testId}
      data-eq-mode={mode}
      data-eq-live={hasLiveSignal ? 'true' : 'false'}
      className={[
        'imp-ws-voice-eq',
        `imp-ws-voice-eq--${mode}`,
        isAmbientPulse ? 'is-ambient' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {values.map((amp, idx) => {
        const heightPct = Math.round(16 + amp * 84);
        const opacity =
          mode === 'idle'
            ? 0.4
            : mode === 'transcribing'
              ? 0.78
              : Math.min(1, 0.48 + amp * 0.52);
        return (
          <span
            key={idx}
            className="imp-ws-voice-eq-bar"
            style={
              {
                height: `${heightPct}%`,
                opacity,
                '--imp-ws-eq-delay': `${(idx % 9) * 85}ms`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
