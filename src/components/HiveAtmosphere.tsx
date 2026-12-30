import React, { useEffect, useRef } from 'react';
import { useImperalUI } from '../ImperalUIProvider';
import { useEffectsDisabled } from '../effects';

/**
 * HiveAtmosphere - the Imperal hive backdrop, one source for imperal.io, the panel and Webbee Desktop.
 * A static monogram comb; bioluminescent packets ride its ribs (CSS offset-path, compositor only), sparse
 * cells breathe, a soft light follows the pointer. Decorative, SSR-safe, pauses when the page is hidden,
 * trims itself on weak machines and honours prefers-reduced-motion. Colours live in hive-atmosphere.css:
 * a fixed brand scene (the same dark hive everywhere), not a themed surface.
 */
type Tier = 'blue' | 'gold' | 'ultra' | 'mint';

const ROUTES: { d: string; dur: number; delay: number; tier: Tier; size?: 'sm' | 'md' | 'lg' }[] = [
  { d: 'M0 0 L45 45 L90 0 L135 45 L180 90 L225 45 L270 90 L315 135 L360 90 L405 45 L450 0', dur: 11.3, delay: -1.7, tier: 'blue', size: 'md' },
  { d: 'M900 90 L855 45 L810 90 L765 135 L720 90 L675 45 L630 90 L585 135 L540 180 L495 135', dur: 13.7, delay: -4.2, tier: 'gold', size: 'md' },
  { d: 'M0 180 L45 135 L90 180 L135 225 L180 180 L225 135 L270 180 L315 225 L360 270 L405 225', dur: 9.7, delay: -2.8, tier: 'ultra', size: 'sm' },
  { d: 'M1080 270 L1035 225 L990 270 L945 315 L900 270 L855 225 L810 270 L765 315 L720 360', dur: 14.9, delay: -6.1, tier: 'blue', size: 'lg' },
  { d: 'M180 360 L225 315 L270 360 L315 405 L360 360 L405 315 L450 360 L495 405 L540 450', dur: 12.1, delay: -3.4, tier: 'mint', size: 'sm' },
  { d: 'M0 540 L45 495 L90 450 L135 495 L180 450 L225 405 L270 450 L315 495 L360 540', dur: 15.7, delay: -8.3, tier: 'gold', size: 'md' },
  { d: 'M630 630 L675 585 L720 540 L765 585 L810 540 L855 495 L900 540 L945 585 L990 630', dur: 10.9, delay: -5.0, tier: 'ultra', size: 'sm' },
  { d: 'M360 90 L405 135 L450 90 L495 135 L540 90 L585 45 L630 0', dur: 8.9, delay: -1.1, tier: 'blue', size: 'sm' },
  { d: 'M0 0 L180 180 L270 90 L450 270 L540 180 L720 360', dur: 16.3, delay: -7.5, tier: 'blue', size: 'lg' },
  { d: 'M900 0 L720 180 L630 90 L450 270 L360 180 L180 360', dur: 17.9, delay: -9.2, tier: 'gold', size: 'md' },
  { d: 'M180 720 L360 540 L450 630 L630 450 L720 540 L900 360', dur: 19.1, delay: -11.4, tier: 'mint', size: 'sm' },
  { d: 'M1260 180 L1080 360 L990 270 L810 450 L720 360 L540 540', dur: 14.3, delay: -2.3, tier: 'ultra', size: 'md' },
];

const CELLS: { cx: number; cy: number; dur: number; delay: number; tier: Tier }[] = [
  { cx: 135, cy: 135, dur: 7.9, delay: -1.2, tier: 'blue' },
  { cx: 315, cy: 225, dur: 11.3, delay: -4.7, tier: 'gold' },
  { cx: 585, cy: 135, dur: 9.7, delay: -2.9, tier: 'ultra' },
  { cx: 855, cy: 225, dur: 13.1, delay: -6.4, tier: 'mint' },
  { cx: 225, cy: 405, dur: 10.3, delay: -3.8, tier: 'gold' },
  { cx: 495, cy: 315, dur: 14.7, delay: -8.1, tier: 'blue' },
  { cx: 765, cy: 405, dur: 8.3, delay: -5.5, tier: 'ultra' },
  { cx: 1035, cy: 315, dur: 12.7, delay: -1.9, tier: 'blue' },
  { cx: 405, cy: 585, dur: 15.1, delay: -9.6, tier: 'mint' },
  { cx: 945, cy: 495, dur: 10.7, delay: -7.2, tier: 'gold' },
];

export interface HiveAtmosphereProps {
  className?: string;
  /** 'fixed' covers the viewport (a page backdrop); 'absolute' fills the nearest positioned parent. */
  position?: 'fixed' | 'absolute';
  /** 'calm' = the imperal.io page budget (6 packets); 'rich' = all 12, for a hero or the sign-in portal. */
  density?: 'calm' | 'rich';
  /** Explicitly disable all HiveAtmosphere SVG/animation/pointer-glow work (flat obsidian backdrop only). */
  disabled?: boolean;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

export function HiveAtmosphere({ className, position = 'fixed', density = 'calm', disabled }: HiveAtmosphereProps) {
  const hiveRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const patternId = `imp-hive-${React.useId().replace(/:/g, '')}`;
  const ui = useImperalUI();
  const domEffectsDisabled = useEffectsDisabled();
  const effectsOff = Boolean(disabled || ui.effectsDisabled || domEffectsDisabled);

  useEffect(() => {
    if (typeof window === 'undefined' || effectsOff) return;
    const hive = hiveRef.current;
    if (!hive) return;
    const reduced = prefersReducedMotion();

    const onVisibility = () => hive.classList.toggle('imp-hive-paused', document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    onVisibility();

    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowPower =
      Boolean(nav.connection?.saveData) ||
      (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) ||
      (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4);
    if (lowPower) hive.dataset.lowGpu = 'true';
    if (reduced) hive.dataset.reduced = 'true';

    if (!reduced) {
      hive.querySelectorAll<HTMLElement | SVGElement>('[data-organic-node]').forEach((node, idx) => {
        const base = parseFloat(node.getAttribute('data-base-dur') || '10');
        const jitter = ((Math.sin(idx * 12.9898 + Date.now() * 0.0001) + 1) * 0.5 - 0.5) * 1.8;
        const phase = -((idx * 3.7 + (Date.now() % 7000) / 1000) % base);
        node.style.setProperty('--dur', `${(base + jitter).toFixed(2)}s`);
        node.style.setProperty('--delay', `${phase.toFixed(2)}s`);
      });
    }

    let raf = 0;
    let mx = 0;
    let my = 0;
    const glow = glowRef.current;
    const fine = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("[data-suppress-global-glow='true']")) {
        if (glow) glow.dataset.active = 'false';
        return;
      }
      mx = e.clientX;
      my = e.clientY;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (glow) {
            glow.style.setProperty('--mx', `${mx}px`);
            glow.style.setProperty('--my', `${my}px`);
            glow.dataset.active = 'true';
          }
        });
      }
    };
    const enableGlow = !reduced && fine;
    if (enableGlow) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (enableGlow) window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [effectsOff]);

  if (effectsOff) {
    return (
      <div aria-hidden className={['imperal-ui', className].filter(Boolean).join(' ')} style={{ display: 'contents' }}>
        <div
          ref={hiveRef}
          data-density={density}
          data-position={position}
          data-effects="off"
          data-reduced="true"
          className="imp-hive imp-hive--disabled"
        />
      </div>
    );
  }

  return (
    <div aria-hidden className={['imperal-ui', className].filter(Boolean).join(' ')} style={{ display: 'contents' }}>
      <div ref={hiveRef} data-density={density} data-position={position} className="imp-hive">
        <div className="imp-hive-light-a" />
        <div className="imp-hive-light-b" />
        <svg className="imp-hive-lattice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={patternId} width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="scale(1.5)">
              <path className="imp-hive-net" d="M30 30 L0 0 M30 30 L60 0 M30 30 L0 60 M30 30 L60 60" strokeWidth="0.8" fill="none" />
              <polygon className="imp-hive-node" points="39,30 34.5,37.79 25.5,37.79 21,30 25.5,22.21 34.5,22.21" fill="none" strokeWidth="0.9" />
              <polygon className="imp-hive-node-inner" points="34.5,30 32.25,33.897 27.75,33.897 25.5,30 27.75,26.103 32.25,26.103" fill="none" strokeWidth="0.75" />
              <circle className="imp-hive-stud" cx="30" cy="30" r="1.4" />
              <g className="imp-hive-corner" fill="none" strokeWidth="0.85">
                <polygon points="6,0 3,5.196 -3,5.196 -6,0 -3,-5.196 3,-5.196" />
                <polygon points="66,0 63,5.196 57,5.196 54,0 57,-5.196 63,-5.196" />
                <polygon points="6,60 3,65.196 -3,65.196 -6,60 -3,54.804 3,54.804" />
                <polygon points="66,60 63,65.196 57,65.196 54,60 57,54.804 63,54.804" />
              </g>
              <g className="imp-hive-corner-stud">
                <circle cx="0" cy="0" r="1.0" />
                <circle cx="60" cy="0" r="1.0" />
                <circle cx="0" cy="60" r="1.0" />
                <circle cx="60" cy="60" r="1.0" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
          <g fill="none">
            {CELLS.map((cell, i) => (
              <g
                key={i}
                data-organic-node
                data-base-dur={cell.dur}
                data-tier={cell.tier}
                className="imp-hive-cell"
                transform={`translate(${cell.cx}, ${cell.cy})`}
                style={{ ['--dur' as string]: `${cell.dur}s`, ['--delay' as string]: `${cell.delay}s` }}
              >
                <polygon points="13.5,0 6.75,11.69 -6.75,11.69 -13.5,0 -6.75,-11.69 6.75,-11.69" strokeWidth="1.1" />
                <polygon points="6.75,0 3.375,5.845 -3.375,5.845 -6.75,0 -3.375,-5.845 3.375,-5.845" strokeWidth="0.9" />
                <circle cx="0" cy="0" r="2.1" className="imp-hive-cell-core" />
              </g>
            ))}
          </g>
        </svg>
        <div className="imp-hive-wash" />
        <div className="imp-hive-vignette" />
        <div ref={glowRef} className="imp-hive-glow" data-active="false" />
        <div className="imp-hive-traffic">
          {ROUTES.map((r, i) => (
            <span
              key={i}
              data-organic-node
              data-base-dur={r.dur}
              data-tier={r.tier}
              data-size={r.size ?? 'md'}
              className="imp-hive-packet"
              style={{ ['offsetPath' as string]: `path("${r.d}")`, ['--dur' as string]: `${r.dur}s`, ['--delay' as string]: `${r.delay}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
