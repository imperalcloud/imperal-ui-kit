import React from 'react';
import { HiveAtmosphere } from './HiveAtmosphere';
import { ImperalLogo } from '../parts/components/BrandIcons';

export interface PortalStageProps {
  /** 'splash' = full-height centered loading/welcome entrance; 'auth' = scrollable centered sign-in card stage. */
  variant?: 'splash' | 'auth';
  /** Passed to HiveAtmosphere; defaults to 'rich' for 'splash' and 'calm' for 'auth'. */
  density?: 'calm' | 'rich';
  /** 'fixed' fills the viewport; 'absolute' fills the nearest positioned container (useful for previews/embeds). */
  position?: 'fixed' | 'absolute';
  /** Soft radial focus veil behind auth cards; defaults to true for 'auth' and false for 'splash'. */
  veil?: boolean;
  /** Optional top bar slot (e.g. desktop frameless drag region / macOS titlebar spacer). */
  header?: React.ReactNode;
  /** Quiet brand footnote at the bottom of the stage. Defaults to "© Imperal, Inc."; pass null or false to omit. */
  footnote?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  'data-testid'?: string;
}

/**
 * Canonical Lit Hive entrance stage (Loading / Welcome / Login) shared across imperal.io,
 * Web Panel, Webbee Desktop, and Mobile.
 *
 * Always establishes a self-contained dark obsidian scope (`data-theme="dark"`) backed by
 * `@imperal/design-tokens` v0.11.1+ nested-dark rules so host light themes never leak into
 * Lit Hive screens, cards, inputs, or hairlines.
 */
export const PortalStage: React.FC<PortalStageProps> = ({
  variant = 'splash',
  density,
  position = 'fixed',
  veil,
  header,
  footnote = '© Imperal, Inc.',
  children,
  className,
  bodyClassName,
  'data-testid': testId = 'portal-stage',
}) => {
  const resolvedDensity = density ?? (variant === 'auth' ? 'calm' : 'rich');
  const showVeil = veil ?? variant === 'auth';
  const showFootnote = footnote !== null && footnote !== false && footnote !== '';

  return (
    <div className="imperal-ui" style={{ display: 'contents' }}>
      <div
        data-testid={testId}
        data-theme="dark"
        data-variant={variant}
        data-position={position}
        className={['imp-portal-stage', className].filter(Boolean).join(' ')}
      >
        <HiveAtmosphere density={resolvedDensity} position={position} />
        {showVeil ? (
          <div className="imp-portal-veil" data-position={position} aria-hidden="true" />
        ) : null}
        {header ? <div className="imp-portal-header">{header}</div> : null}
        <div className={['imp-portal-body', bodyClassName].filter(Boolean).join(' ')}>
          {children}
        </div>
        {showFootnote ? <p className="imp-portal-footnote">{footnote}</p> : null}
      </div>
    </div>
  );
};

export interface PortalLoaderProps {
  /** Outer diameter of the hexagonal loader in px (default: 168). */
  size?: number;
  /** Imperal mark size in px (default: scaled proportionally from 72px at size=168). */
  logoSize?: number;
  /** Accessible title for the Imperal mark (default: "Imperal"). */
  title?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Canonical Lit Hive hexagonal entrance loader: the Imperal mark inside a flat-top hexagon
 * with dual counter-orbiting blue->honey light beams and a breathing core glow.
 * Pure SVG + CSS (compositor only), respects `prefers-reduced-motion`.
 */
export const PortalLoader: React.FC<PortalLoaderProps> = ({
  size = 168,
  logoSize,
  title = 'Imperal',
  className,
  'data-testid': testId = 'portal-loader',
}) => {
  const beamId = `imp-portal-beam-${React.useId().replace(/:/g, '')}`;
  const r = size / 2;
  const resolvedLogoSize = logoSize ?? Math.max(24, Math.round(size * (72 / 168)));
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${(r + (r - 8) * Math.cos(a)).toFixed(2)},${(r + (r - 8) * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

  return (
    <div className="imperal-ui" style={{ display: 'contents' }}>
      <div
        className={['imp-portal-loader', className].filter(Boolean).join(' ')}
        style={{ width: size, height: size }}
        aria-hidden="true"
        data-testid={testId}
      >
        <div className="imp-portal-loader-glow" />
        <svg className="imp-portal-loader-svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <linearGradient id={beamId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" className="imp-portal-loader-beam-stop-0" />
              <stop offset="45%" className="imp-portal-loader-beam-stop-1" />
              <stop offset="100%" className="imp-portal-loader-beam-stop-2" />
            </linearGradient>
          </defs>
          <polygon className="imp-portal-loader-ring" points={pts} fill="none" strokeWidth="1.2" />
          <polygon
            className="imp-portal-loader-beam"
            points={pts}
            fill="none"
            stroke={`url(#${beamId})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            pathLength={100}
          />
          <polygon
            className="imp-portal-loader-beam imp-portal-loader-beam-2"
            points={pts}
            fill="none"
            stroke={`url(#${beamId})`}
            strokeWidth="1.4"
            strokeLinecap="round"
            pathLength={100}
          />
        </svg>
        <ImperalLogo
          className="imp-portal-loader-mark"
          size={resolvedLogoSize}
          title={title}
        />
      </div>
    </div>
  );
};

export interface PortalDotsProps {
  className?: string;
  'data-testid'?: string;
}

/** Three-dot pulsing activity indicator paired with PortalStatus (replaces generic spinners). */
export const PortalDots: React.FC<PortalDotsProps> = ({
  className,
  'data-testid': testId = 'portal-dots',
}) => (
  <span className="imperal-ui" style={{ display: 'contents' }}>
    <span
      className={['imp-portal-dots', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      data-testid={testId}
    >
      <span />
      <span />
      <span />
    </span>
  </span>
);

export interface PortalStatusProps {
  children: React.ReactNode;
  /** Append animated PortalDots after the status copy. */
  dots?: boolean;
  /** Secondary / lower-emphasis status styling. */
  muted?: boolean;
  className?: string;
  'data-testid'?: string;
}

/** Single-line Lit Hive status row rendered beneath PortalLoader. */
export const PortalStatus: React.FC<PortalStatusProps> = ({
  children,
  dots = false,
  muted = false,
  className,
  'data-testid': testId = 'portal-status',
}) => (
  <div className="imperal-ui" style={{ display: 'contents' }}>
    <div
      role="status"
      aria-live="polite"
      className={['imp-portal-status', muted ? 'imp-portal-status-muted' : '', className]
        .filter(Boolean)
        .join(' ')}
      data-testid={testId}
    >
      <span>{children}</span>
      {dots ? <PortalDots /> : null}
    </div>
  </div>
);

export interface PortalCardProps {
  children: React.ReactNode;
  /** Render the 1px hive-blue -> honey top rim accent (default: true). */
  showRim?: boolean;
  /** Suppress HiveAtmosphere global pointer glow while hovering the card (default: true). */
  suppressGlobalGlow?: boolean;
  className?: string;
  'data-testid'?: string;
}

/** Frosted obsidian glass card for Lit Hive welcome/login screens, self-scoped to dark tokens. */
export const PortalCard: React.FC<PortalCardProps> = ({
  children,
  showRim = true,
  suppressGlobalGlow = true,
  className,
  'data-testid': testId = 'portal-card',
}) => (
  <div className="imperal-ui" style={{ display: 'contents' }}>
    <div
      data-theme="dark"
      data-suppress-global-glow={suppressGlobalGlow ? 'true' : undefined}
      className={['imp-portal-card', className].filter(Boolean).join(' ')}
      data-testid={testId}
    >
      {showRim ? <div className="imp-portal-card-rim" aria-hidden="true" /> : null}
      {children}
    </div>
  </div>
);

export interface PortalEmblemProps {
  /** Outer container size in px (default: 72). */
  size?: number;
  /** Imperal mark size in px (default: 52). */
  logoSize?: number;
  /** Accessible title for the default Imperal mark. */
  title?: string;
  /** Optional custom emblem content replacing the default ImperalLogo. */
  children?: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

/** Glowing Imperal emblem header used at the top of PortalCard auth screens. */
export const PortalEmblem: React.FC<PortalEmblemProps> = ({
  size = 72,
  logoSize = 52,
  title = 'Imperal',
  children,
  className,
  'data-testid': testId = 'portal-emblem',
}) => (
  <div className="imperal-ui" style={{ display: 'contents' }}>
    <div
      className={['imp-portal-emblem', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
      data-testid={testId}
    >
      {children ?? <ImperalLogo className="relative" size={logoSize} title={title} />}
    </div>
  </div>
);
