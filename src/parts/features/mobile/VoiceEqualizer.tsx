import React from 'react';

export interface VoiceEqualizerProps {
  /** Normalized 0..1 amplitude values per frequency band. */
  bands: number[];
  /** Visual variant: compact inline bar for prompt composer, or larger wave for Live Voice overlay. */
  variant?: 'inline' | 'overlay';
  /** Mode color/animation hint. */
  mode?: 'recording' | 'speaking' | 'idle';
  /** Optional className for outer wrapper. */
  className?: string;
  /** Optional test id. */
  testId?: string;
}

const DEFAULT_IDLE_BANDS = [0.18, 0.28, 0.42, 0.56, 0.72, 0.84, 0.84, 0.72, 0.56, 0.42, 0.28, 0.18];

/**
 * Live audio equalizer visualizer driven by real WebAudio AnalyserNode spectrum bands.
 * Respects reduced-motion and stays strictly bounded inside its container contour.
 */
export const VoiceEqualizer: React.FC<VoiceEqualizerProps> = ({
  bands,
  variant = 'inline',
  mode = 'recording',
  className = '',
  testId = 'voice-equalizer',
}) => {
  const clean = bands.map((raw) => (Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0));
  let peak = 0;
  let min = 1;
  for (let i = 0; i < clean.length; i += 1) {
    if (clean[i] > peak) peak = clean[i];
    if (clean[i] < min) min = clean[i];
  }
  const hasLiveSignal = clean.length > 0 && peak > 0.06 && (peak - min > 0.02 || peak > 0.25);
  const safeBands = hasLiveSignal ? clean : DEFAULT_IDLE_BANDS;
  const isAmbient = (mode === 'recording' && !hasLiveSignal) || mode === 'speaking';
  const maxHeightPx = variant === 'overlay' ? 38 : 22;
  const minHeightPx = variant === 'overlay' ? 6 : 4;

  return (
    <div
      data-testid={testId}
      data-eq-live={hasLiveSignal ? 'true' : 'false'}
      role="status"
      aria-live="off"
      aria-label={mode === 'speaking' ? 'Audio playback equalizer' : 'Voice recording equalizer'}
      className={`imp-voice-eq imp-voice-eq--${variant} imp-voice-eq--${mode}${isAmbient ? ' imp-voice-eq--ambient' : ''} ${className}`.trim()}
    >
      {safeBands.map((raw, idx) => {
        const lifted = hasLiveSignal ? Math.min(1, Math.pow(raw, 0.74)) : raw;
        const clamped = Math.max(0.12, Math.min(1, lifted));
        const heightPx = Math.round(minHeightPx + clamped * (maxHeightPx - minHeightPx));
        return (
          <span
            key={idx}
            className="imp-voice-eq-bar"
            style={{
              height: `${heightPx}px`,
              opacity: mode === 'idle' ? 0.45 : Math.min(1, 0.52 + clamped * 0.48),
            }}
          />
        );
      })}
    </div>
  );
};
