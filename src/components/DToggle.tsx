'use client';

import React, { useContext } from 'react';
import type { UIComponent, UIAction } from '../types';
import { FormContext } from './DForm';
import { nodeIdentity, useSyncedState } from '../hooks';

/**
 * Coerce a value to boolean — handles string "true"/"false" from form defaults.
 */
function toBool(v: unknown): boolean {
  if (typeof v === 'string') return v === 'true' || v === '1';
  return !!v;
}

/**
 * Standard system toggle — matches React SettingsModal Toggle exactly.
 * 44×24 px track and 20 px thumb provide a clear state and a touch-safe target.
 */
export const DToggle: UIComponent = ({ node, onAction }) => {
  const form = useContext(FormContext);
  const {
    label = '',
    value: initValue = false,
    on_change,
    param_name = 'enabled',
  } = node.props as {
    label?: string;
    value?: boolean;
    on_change?: UIAction;
    param_name?: string;
  };

  const [localValue, setLocalValue] = useSyncedState(toBool(initValue), nodeIdentity(node));
  // GAP-2: register initial value with the form so unchanged toggles still
  // appear in submit payload (previously "unticked" => key missing => server
  // treated as undefined instead of false).
  React.useEffect(() => {
    if (form && form.values[param_name] === undefined) {
      form.setField(param_name, toBool(initValue));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rawCheck = form ? (form.values[param_name] ?? initValue) : localValue;
  const checked = toBool(rawCheck);

  const toggle = () => {
    const next = !checked;
    if (form) {
      form.setField(param_name, next);
    } else {
      setLocalValue(next);
    }
    if (on_change && onAction) {
      onAction({ ...on_change, params: { ...(on_change.params || {}), [param_name]: next } });
    }
  };

  return (
    <div className="flex items-center gap-2.5 py-0.5">
      <button
        type="button"
        onClick={toggle}
        role="switch"
        aria-checked={checked}
        aria-label={label || param_name}
        className={`relative h-6 w-11 flex-shrink-0 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-focus/70 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent before:content-[''] before:absolute before:-inset-y-2.5 before:-inset-x-1 ${
          checked ? 'bg-primary' : 'imp-d-bg-c'
        }`}
      >
        <span
          aria-hidden="true"
          className={`imp-d-switch-thumb absolute left-0 top-0.5 h-5 w-5 rounded-full shadow-sm transition-transform ${
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5'
          }`}
        />
      </button>
      {label && <span className="text-sm text-body">{label}</span>}
    </div>
  );
};
