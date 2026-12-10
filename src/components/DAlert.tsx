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
  { container: string; icon: string; IconComp: React.FC<{ className?: string }> }
> = {
  info: {
    container: 'bg-primary/10 border-primary/20 text-primary',
    icon: 'text-primary',
    IconComp: Info,
  },
  success: {
    container: 'bg-success/10 border-success/20 text-success',
    icon: 'text-success',
    IconComp: CheckCircle2,
  },
  warn: {
    container: 'bg-warning/10 border-warning/20 text-warning',
    icon: 'text-warning',
    IconComp: AlertTriangle,
  },
  error: {
    container: 'bg-danger/10 border-danger/20 text-danger',
    icon: 'text-danger',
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
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${container}`}
      role="alert"
    >
      <IconComp className={`w-4 h-4 flex-shrink-0 mt-0.5 ${icon}`} />

      <div className="flex-1 min-w-0">
        {title && (
          <p className="font-semibold mb-0.5">{title}</p>
        )}
        {message && (
          <p className="opacity-90 leading-relaxed">{message}</p>
        )}
      </div>

      {dismissible && (
        <button
          onClick={() => setDismissed(true)}
          className="focus-ring flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity p-0.5 rounded"
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
