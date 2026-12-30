type ImperalEffectsMode = 'on' | 'off' | 'auto';
type LowPowerReason = 'reduced-motion' | 'save-data' | 'low-cpu' | 'low-memory';
interface LowPowerDetection {
    lowPower: boolean;
    reasons: LowPowerReason[];
}
interface LowPowerEnv {
    reducedMotion?: boolean;
    saveData?: boolean;
    hardwareConcurrency?: number;
    deviceMemory?: number;
}
/**
 * Canonical hardware & accessibility check for automatic visual-effects disablement.
 * SSR-safe; accepts optional overrides for deterministic testing or native host probes.
 */
declare function detectLowPowerHardware(env?: LowPowerEnv): LowPowerDetection;
/** Resolve whether visual effects should be disabled for a given mode. */
declare function shouldDisableEffects(mode?: ImperalEffectsMode, env?: LowPowerEnv): boolean;
/** Check whether canonical `data-effects="off"` or alias `data-reduce-effects="true"` is active in the DOM. */
declare function isEffectsDisabledInDom(el?: Element | null): boolean;
/**
 * Apply canonical `data-effects` and `data-reduce-effects` attributes to `<html>` (or a target element).
 * Returns true when effects are disabled.
 */
declare function applyEffectsMode(mode: ImperalEffectsMode, target?: HTMLElement | null, env?: LowPowerEnv): boolean;
/**
 * React hook returning whether visual effects are currently disabled.
 * - When `mode` is `'off'` -> always true; `'on'` -> always false.
 * - When `mode` is `'auto'` -> detects low-power hardware & listens to `prefers-reduced-motion`.
 * - When `mode` is omitted -> observes `data-effects="off"` / `data-reduce-effects="true"` on `<html>`.
 */
declare function useEffectsDisabled(mode?: ImperalEffectsMode): boolean;

export { type ImperalEffectsMode as I, type LowPowerDetection as L, type LowPowerEnv as a, type LowPowerReason as b, applyEffectsMode as c, detectLowPowerHardware as d, isEffectsDisabledInDom as i, shouldDisableEffects as s, useEffectsDisabled as u };
