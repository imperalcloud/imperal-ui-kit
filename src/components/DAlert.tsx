'use client';

import React from 'react';
import { Info, CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';
import type { UIComponent } from '../types';

type AlertVariant = 'info' | 'success' | 'warn' | 'error';

const TONE_ALIASES: Record<string, AlertVariant> = {
  warning: 'warn',
  danger: 'error',
  err: 'error',
  ok: 'success',
};

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: string; IconComp: React.FC<{ className?: string; 'aria-hidden'?: boolean }> }
> = {
  info: {
    container: 'notice notice-info',
    icon: 'notice-icon',
    IconComp: Info,
  },
  success: {
    container: 'notice notice-success',
    icon: 'notice-icon',
    IconComp: CheckCircle2,
  },
  warn: {
    container: 'notice notice-warning',
    icon: 'notice-icon',
    IconComp: AlertTriangle,
  },
  error: {
    container: 'notice notice-danger',
    icon: 'notice-icon',
    IconComp: XCircle,
  },
};

function resolveAlertVariant(raw: unknown): AlertVariant {
  if (typeof raw !== 'string') return 'info';
  const key = raw.trim().toLowerCase();
  if (key in VARIANT_STYLES) return key as AlertVariant;
  return TONE_ALIASES[key] ?? 'info';
}

export const DAlert: UIComponent = ({ node }) => {
  const [dismissed, setDismissed] = React.useState(false);

  const {
    variant,
    type,
    title,
    message = '',
    dismissible = false,
  } = node.props as {
    variant?: AlertVariant | string;
    type?: AlertVariant | string;
    title?: string;
    message?: string;
    dismissible?: boolean;
  };

  if (dismissed) return null;

  const styles = VARIANT_STYLES[resolveAlertVariant(variant ?? type)];
  const { container, icon, IconComp } = styles;

  return (
    <div
      className={`items-start gap-3 px-4 py-3 text-sm ${container}`}
      role="alert"
    >
      <IconComp aria-hidden={true} className={`w-4 h-4 flex-shrink-0 mt-0.5 ${icon}`} />

      <div className="flex-1 min-w-0">
        {title && (
          <p className="notice-title mb-0.5">{title}</p>
        )}
        {message && (
          <p className="imp-d-tx opacity-90 leading-relaxed">{message}</p>
        )}
      </div>

      {dismissible && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="imp-touch-icon focus-ring flex-shrink-0 inline-flex items-center justify-center rounded-md imp-d-tx-m imp-d-hv-bg imp-d-hv-tx transition-colors p-1"
          aria-label="Dismiss"
        >
          <X aria-hidden="true" className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
