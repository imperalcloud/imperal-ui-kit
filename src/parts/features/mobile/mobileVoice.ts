/** The voice playback speeds every surface offers. */
export const VOICE_SPEED_OPTIONS = [1, 1.2, 1.5, 2, 2.5] as const;
export type VoicePlaybackSpeed = (typeof VOICE_SPEED_OPTIONS)[number];
export const DEFAULT_VOICE_SPEED: VoicePlaybackSpeed = 1.2;

export function normalizeVoiceSpeed(raw: unknown): VoicePlaybackSpeed {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_VOICE_SPEED;
  let best: VoicePlaybackSpeed = DEFAULT_VOICE_SPEED;
  let bestDiff = Infinity;
  for (const opt of VOICE_SPEED_OPTIONS) {
    const diff = Math.abs(opt - num);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = opt;
    }
  }
  return best;
}

export function formatVoiceSpeed(speed: number): string {
  const normalized = normalizeVoiceSpeed(speed);
  return Number.isInteger(normalized) ? `${normalized}x` : `${normalized.toFixed(1)}x`;
}

