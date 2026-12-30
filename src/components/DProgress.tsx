'use client';

import React from 'react';
import type { UIComponent } from '../types';

type ProgressVariant = 'bar' | 'circular';
type ProgressColor = 'blue' | 'green' | 'red' | 'yellow' | 'purple';

const BAR_COLOR_CLASSES: Record<ProgressColor, string> = {
  blue: 'bg-primary',
  green: 'bg-success',
  red: 'bg-danger',
  yellow: 'bg-warning',
  purple: 'bg-accent',
};

export const DProgress: UIComponent = ({ node }) => {
  const {
    value = 0,
    max = 100,
    variant = 'bar',
    color = 'blue',
    label,
    show_value = false,
    size = 'md',
  } = node.props as {
    value?: number;
    max?: number;
    variant?: ProgressVariant;
    color?: ProgressColor;
    label?: string;
    show_value?: boolean;
    size?: 'sm' | 'md' | 'lg';
  };

  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isFinite(value) ? value : 0;
  const pct = Math.min(100, Math.max(0, (safeValue / safeMax) * 100));
  const barColor = BAR_COLOR_CLASSES[color] ?? BAR_COLOR_CLASSES.blue;

  if (variant === 'circular') {
    return <CircularProgress value={pct} color={color} label={label} show_value={show_value} size={size} />;
  }

  const heightClass = size === 'sm' ? 'h-1' : size === 'lg' ? 'h-3' : 'h-2';

  return (
    <div className="flex flex-col gap-1.5">
      {(label || show_value) && (
        <div className="flex items-center justify-between">
          {label && <span className="text-xs imp-d-tx-m">{label}</span>}
          {show_value && (
            <span className="text-xs imp-d-tx-m tabular-nums">{Math.round(pct)}%</span>
          )}
        </div>
      )}
      <div role="progressbar" aria-label={label || 'Progress'} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={Math.min(safeMax, Math.max(0, safeValue))} className={`w-full imp-d-bg-c rounded-full overflow-hidden ${heightClass}`}>
        <div
          className={`${heightClass} ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

// ---- Circular variant ----
const CIRCLE_SIZES: Record<string, number> = { sm: 40, md: 56, lg: 72 };
const STROKE_WIDTHS: Record<string, number> = { sm: 3, md: 4, lg: 5 };

// Same roles as the bar variant (BAR_COLOR_CLASSES), so both variants follow the theme.
const CIRCLE_COLORS: Record<ProgressColor, string> = {
  blue: 'var(--imp-color-primary)',
  green: 'var(--imp-color-success)',
  red: 'var(--imp-color-danger)',
  yellow: 'var(--imp-color-warning)',
  purple: 'var(--imp-color-accent)',
};

interface CircularProps {
  value: number;
  color: ProgressColor;
  label?: string;
  show_value?: boolean;
  size?: string;
}

function CircularProgress({ value, color, label, show_value, size = 'md' }: CircularProps) {
  const diameter = CIRCLE_SIZES[size] ?? 56;
  const stroke = STROKE_WIDTHS[size] ?? 4;
  const r = (diameter - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  const strokeColor = CIRCLE_COLORS[color] ?? CIRCLE_COLORS.blue;

  return (
    <div className="flex flex-col items-center gap-1">
      <div role="progressbar" aria-label={label || 'Progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} className="relative" style={{ width: diameter, height: diameter }}>
        <svg width={diameter} height={diameter} className="-rotate-90">
          <circle
            cx={diameter / 2}
            cy={diameter / 2}
            r={r}
            stroke="var(--imp-ws-border-subtle, var(--imp-color-border-default))"
            strokeWidth={stroke}
            fill="none"
          />
          <circle
            cx={diameter / 2}
            cy={diameter / 2}
            r={r}
            stroke={strokeColor}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        {show_value && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-semibold imp-d-tx tabular-nums">{Math.round(value)}%</span>
          </div>
        )}
      </div>
      {label && <span className="text-xs imp-d-tx-m">{label}</span>}
    </div>
  );
}
