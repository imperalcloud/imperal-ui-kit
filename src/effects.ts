import { useEffect, useState } from 'react';

export type ImperalEffectsMode = 'on' | 'off' | 'auto';

export type LowPowerReason = 'reduced-motion' | 'save-data' | 'low-cpu' | 'low-memory';

export interface LowPowerDetection {
  lowPower: boolean;
  reasons: LowPowerReason[];
}

export interface LowPowerEnv {
  reducedMotion?: boolean;
  saveData?: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
}

/**
 * Canonical hardware & accessibility check for automatic visual-effects disablement.
 * SSR-safe; accepts optional overrides for deterministic testing or native host probes.
 */
export function detectLowPowerHardware(env?: LowPowerEnv): LowPowerDetection {
  const reasons: LowPowerReason[] = [];

  const reducedMotion =
    env?.reducedMotion ??
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reducedMotion) reasons.push('reduced-motion');

  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } })
      : undefined;

  const saveData = env?.saveData ?? Boolean(nav?.connection?.saveData);
  if (saveData) reasons.push('save-data');

  const cores = env?.hardwareConcurrency ?? nav?.hardwareConcurrency;
  if (typeof cores === 'number' && cores > 0 && cores <= 4) reasons.push('low-cpu');

  const mem = env?.deviceMemory ?? nav?.deviceMemory;
  if (typeof mem === 'number' && mem > 0 && mem <= 4) reasons.push('low-memory');

  return { lowPower: reasons.length > 0, reasons };
}

/** Resolve whether visual effects should be disabled for a given mode. */
export function shouldDisableEffects(mode: ImperalEffectsMode = 'auto', env?: LowPowerEnv): boolean {
  if (mode === 'off') return true;
  if (mode === 'on') return false;
  return detectLowPowerHardware(env).lowPower;
}

/** Check whether canonical `data-effects="off"` or alias `data-reduce-effects="true"` is active in the DOM. */
export function isEffectsDisabledInDom(el?: Element | null): boolean {
  if (el?.closest?.('[data-effects="off"], [data-reduce-effects="true"]')) return true;
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  if (!root) return false;
  return (
    root.getAttribute('data-effects') === 'off' ||
    root.getAttribute('data-reduce-effects') === 'true'
  );
}

/**
 * Apply canonical `data-effects` and `data-reduce-effects` attributes to `<html>` (or a target element).
 * Returns true when effects are disabled.
 */
export function applyEffectsMode(
  mode: ImperalEffectsMode,
  target?: HTMLElement | null,
  env?: LowPowerEnv,
): boolean {
  const disabled = shouldDisableEffects(mode, env);
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!el) return disabled;
  if (disabled) {
    el.setAttribute('data-effects', 'off');
    el.setAttribute('data-reduce-effects', 'true');
  } else {
    el.setAttribute('data-effects', 'on');
    el.removeAttribute('data-reduce-effects');
  }
  return disabled;
}

/** Alias for `applyEffectsMode`. */
export const applyEffectsAttribute = applyEffectsMode;

/**
 * React hook returning whether visual effects are currently disabled.
 * - When `mode` is `'off'` -> always true; `'on'` -> always false.
 * - When `mode` is `'auto'` -> detects low-power hardware & listens to `prefers-reduced-motion`.
 * - When `mode` is omitted -> observes `data-effects="off"` / `data-reduce-effects="true"` on `<html>`.
 */
export function useEffectsDisabled(mode?: ImperalEffectsMode): boolean {
  const compute = () =>
    mode !== undefined ? shouldDisableEffects(mode) : isEffectsDisabledInDom();

  const [disabled, setDisabled] = useState<boolean>(compute);

  useEffect(() => {
    setDisabled(compute());
    if (typeof window === 'undefined') return;

    if (mode === 'auto' && typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => setDisabled(shouldDisableEffects('auto'));
      mql.addEventListener?.('change', onChange);
      return () => mql.removeEventListener?.('change', onChange);
    }

    if (mode === undefined && typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
      const root = document.documentElement;
      if (!root) return;
      const obs = new MutationObserver(() => setDisabled(isEffectsDisabledInDom()));
      obs.observe(root, { attributes: true, attributeFilter: ['data-effects', 'data-reduce-effects'] });
      return () => obs.disconnect();
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return disabled;
}
