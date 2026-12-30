'use client';

import React from 'react';
import type { UIComponent } from '../types';

type BadgeColor =
  | 'blue'
  | 'green'
  | 'red'
  | 'yellow'
  | 'gray'
  | 'purple'
  | 'orange'
  | 'neutral'
  | 'primary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'accent';

const COLOR_CLASSES: Record<BadgeColor, string> = {
  blue: 'badge-primary',
  primary: 'badge-primary',
  info: 'badge-info',
  green: 'badge-success',
  success: 'badge-success',
  red: 'badge-danger',
  danger: 'badge-danger',
  yellow: 'badge-warning',
  warning: 'badge-warning',
  orange: 'badge-warning',
  gray: 'badge-neutral imp-d-bg-c imp-d-tx-m',
  neutral: 'badge-neutral imp-d-bg-c imp-d-tx-m',
  purple: 'badge-accent',
  accent: 'badge-accent',
};

type BadgeSize = 'sm' | 'md';

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-0.5 h-6',
};

export const DBadge: UIComponent = ({ node }) => {
  const {
    label = '',
    color,
    tone,
    size = 'sm',
    dot,
  } = node.props as {
    label?: string;
    color?: BadgeColor | string;
    tone?: BadgeColor | string;
    size?: BadgeSize;
    dot?: boolean;
  };

  const rawKey = (tone ?? color ?? 'gray').toLowerCase() as BadgeColor;
  const colorClass = COLOR_CLASSES[rawKey] ?? COLOR_CLASSES.gray;
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.sm;

  return (
    <span
      className={`badge ${colorClass} ${sizeClass}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="inline-block w-1.5 h-1.5 rounded-full bg-current"
        />
      )}
      {label}
    </span>
  );
};
