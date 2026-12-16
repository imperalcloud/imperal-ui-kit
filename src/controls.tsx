'use client';

/**
 * @imperal/ui-kit/controls - plain React controls for apps written in React.
 *
 * The declarative D* components render SDK UINodes (props from the server,
 * actions as UIAction). An app that owns its own state needs ordinary
 * controlled components instead: onClick / onChange, value in, value out.
 * These are those components. They draw with the same token classes as the
 * D* set (`.button-base`, `.icon-btn`, `.control-base`, data-size), so one
 * look everywhere, and an app utility class always wins over the kit base.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export { Field, InlineError } from './components/primitives';
export type { FieldProps } from './components/primitives';

export type ControlSize = 'xs' | 'sm' | 'md' | 'lg';
export type FieldSize = 'sm' | 'md' | 'lg';
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'ghost-danger' | 'danger' | 'danger-solid' | 'link';

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as React.RefObject<T | null>).current = value;
}

/** Value that is controlled when `value` is given, else kept inside. */
function useControllable<T>(value: T | undefined, initial: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [own, setOwn] = useState<T>(initial);
  const controlled = value !== undefined;
  const current = controlled ? value : own;
  const set = (next: T) => {
    if (!controlled) setOwn(next);
    onChange?.(next);
  };
  return [current, set];
}

const Spinner = () => (
  <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
);

/* ── Button ──────────────────────────────────────────────────────────────── */

export interface ButtonProps extends React.ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Shows a spinner, disables the button and sets aria-busy. */
  loading?: boolean;
  /** Icon or element before the label (replaced by the spinner while loading). */
  leading?: React.ReactNode;
  /** Icon or element after the label (hidden while loading). */
  trailing?: React.ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'secondary', size = 'md', loading = false, leading, trailing, fullWidth = false,
  type = 'button', disabled, className, children, ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      data-size={size}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cx('button-base', `button-${variant}`, fullWidth && 'w-full', className)}
    >
      {loading ? <Spinner /> : leading}
      {children}
      {!loading && trailing}
    </button>
  );
}

/* ── IconButton ──────────────────────────────────────────────────────────── */

export interface IconButtonProps extends Omit<React.ComponentPropsWithRef<'button'>, 'children'> {
  /** What the button does, said to screen readers and shown as the tooltip. */
  label: string;
  icon: React.ReactNode;
  variant?: ButtonVariant;
  size?: ControlSize;
  /** For toggle buttons: sets aria-pressed. */
  pressed?: boolean;
  loading?: boolean;
}

export function IconButton({
  label, icon, variant = 'ghost', size = 'md', pressed, loading = false,
  type = 'button', title, disabled, className, ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      data-size={size}
      aria-label={label}
      title={title ?? label}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cx('icon-btn', `button-${variant}`, className)}
    >
      {loading ? <Spinner /> : icon}
    </button>
  );
}

/* ── Input ───────────────────────────────────────────────────────────────── */

export interface InputProps extends Omit<React.ComponentPropsWithRef<'input'>, 'size'> {
  size?: FieldSize;
  /** Red border and aria-invalid. */
  invalid?: boolean;
  /** Decoration inside the field, at the start (search icon). Not clickable. */
  leading?: React.ReactNode;
  /** Element inside the field, at the end (clear button, unit). Stays clickable. */
  trailing?: React.ReactNode;
}

export function Input({ size = 'md', invalid = false, leading, trailing, className, ...rest }: InputProps) {
  const field = (
    <input
      {...rest}
      data-size={size}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      className={cx('control-base', Boolean(leading) && 'ps-9', Boolean(trailing) && 'pe-10', !leading && !trailing && className)}
    />
  );
  if (!leading && !trailing) return field;
  return (
    <div className={cx('relative flex w-full items-center', className)}>
      {leading && <span aria-hidden="true" className="pointer-events-none absolute start-3 flex items-center text-muted">{leading}</span>}
      {field}
      {trailing && <span className="absolute end-1.5 flex items-center">{trailing}</span>}
    </div>
  );
}

/* ── Textarea ────────────────────────────────────────────────────────────── */

export interface TextareaProps extends React.ComponentPropsWithRef<'textarea'> {
  size?: FieldSize;
  invalid?: boolean;
}

export function Textarea({ size = 'md', invalid = false, rows = 3, className, ...rest }: TextareaProps) {
  return (
    <textarea
      {...rest}
      rows={rows}
      data-size={size}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      className={cx('control-base resize-y', className)}
    />
  );
}

/* ── Select ──────────────────────────────────────────────────────────────── */

export interface SelectOption { value: string; label: React.ReactNode; disabled?: boolean }

export interface SelectProps extends Omit<React.ComponentPropsWithRef<'select'>, 'size' | 'onChange'> {
  size?: FieldSize;
  invalid?: boolean;
  /** Options; or pass <option> children. */
  options?: SelectOption[];
  /** Text of an empty first option. */
  placeholder?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  /** The chosen value, without the event. */
  onValueChange?: (value: string) => void;
}

export function Select({
  size = 'md', invalid = false, options, placeholder, onChange, onValueChange, className, children, ...rest
}: SelectProps) {
  return (
    <div className={cx('relative flex w-full items-center', className)}>
      <select
        {...rest}
        data-size={size}
        aria-invalid={invalid || rest['aria-invalid'] || undefined}
        onChange={(event) => { onChange?.(event); onValueChange?.(event.target.value); }}
        className="control-base appearance-none pe-9"
      >
        {placeholder !== undefined && <option value="" disabled={rest.required}>{placeholder}</option>}
        {options?.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        {children}
      </select>
      <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute end-3 text-muted" />
    </div>
  );
}

/* ── Checkbox ────────────────────────────────────────────────────────────── */

export interface CheckboxProps extends Omit<React.ComponentPropsWithRef<'input'>, 'type' | 'size'> {
  /** Text beside the box; clicking it ticks the box. */
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** The "some of them" state of a select-all box. */
  indeterminate?: boolean;
  invalid?: boolean;
  /** The new checked state, without the event. */
  onCheckedChange?: (checked: boolean) => void;
}

export function Checkbox({
  label, description, indeterminate = false, invalid = false, onChange, onCheckedChange,
  ref, id, className, disabled, ...rest
}: CheckboxProps) {
  const own = useId();
  const controlId = id ?? own;
  const descriptionId = description ? `${controlId}-description` : undefined;
  const inner = useRef<HTMLInputElement | null>(null);
  useEffect(() => { if (inner.current) inner.current.indeterminate = indeterminate; }, [indeterminate]);
  const box = (
    <input
      {...rest}
      ref={(element) => { inner.current = element; assignRef(ref, element); }}
      id={controlId}
      type="checkbox"
      disabled={disabled}
      aria-invalid={invalid || undefined}
      aria-describedby={descriptionId}
      onChange={(event) => { onChange?.(event); onCheckedChange?.(event.target.checked); }}
      className={cx('mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--imp-color-primary)] disabled:cursor-not-allowed', !label && className)}
    />
  );
  if (!label) return box;
  return (
    <div className={cx('flex items-start gap-2', disabled && 'opacity-55', className)}>
      {box}
      <div className="flex min-w-0 flex-col">
        <label htmlFor={controlId} className="cursor-pointer text-sm text-body">{label}</label>
        {description && <p id={descriptionId} className="text-xs text-muted">{description}</p>}
      </div>
    </div>
  );
}

/* ── Switch ──────────────────────────────────────────────────────────────── */

export interface SwitchProps extends Omit<React.ComponentPropsWithRef<'button'>, 'onChange' | 'value' | 'defaultValue'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Visible text beside the switch. Without it, pass aria-label. */
  label?: React.ReactNode;
  size?: 'sm' | 'md';
}

export function Switch({
  checked, defaultChecked = false, onCheckedChange, label, size = 'md',
  disabled, className, id, onClick, ...rest
}: SwitchProps) {
  const [on, setOn] = useControllable(checked, defaultChecked, onCheckedChange);
  const own = useId();
  const labelId = label ? `${id ?? own}-label` : undefined;
  const small = size === 'sm';
  const control = (
    <button
      {...rest}
      id={id}
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelId}
      disabled={disabled}
      data-size={size}
      onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) setOn(!on); }}
      className={cx(
        'relative shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--imp-color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none',
        small ? 'h-5 w-9' : 'h-6 w-11',
        on ? 'bg-primary' : 'bg-raised',
        !label && className,
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'absolute start-0.5 top-0.5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none',
          small ? 'size-4' : 'size-5',
          on && (small ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-5 rtl:-translate-x-5'),
        )}
      />
    </button>
  );
  if (!label) return control;
  return (
    <div className={cx('inline-flex items-center gap-2', className)}>
      {control}
      <span id={labelId} className="text-sm text-body">{label}</span>
    </div>
  );
}

/* ── RadioGroup ──────────────────────────────────────────────────────────── */

export interface RadioOption { value: string; label: React.ReactNode; description?: React.ReactNode; disabled?: boolean }

export interface RadioGroupProps extends Omit<React.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Shared input name; generated when left out. */
  name?: string;
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
}

export function RadioGroup({
  options, value, defaultValue = '', onValueChange, name, orientation = 'vertical', disabled = false, className, ...rest
}: RadioGroupProps) {
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  const own = useId();
  const groupName = name ?? own;
  return (
    <div {...rest} role="radiogroup" aria-disabled={disabled || undefined} className={cx('flex', orientation === 'horizontal' ? 'flex-row flex-wrap gap-4' : 'flex-col gap-2', className)}>
      {options.map(option => {
        const optionId = `${groupName}-${option.value}`;
        const off = disabled || option.disabled;
        return (
          <div key={option.value} className={cx('flex items-start gap-2', off && 'opacity-55')}>
            <input
              id={optionId}
              type="radio"
              name={groupName}
              value={option.value}
              checked={current === option.value}
              disabled={off}
              aria-describedby={option.description ? `${optionId}-description` : undefined}
              onChange={() => setCurrent(option.value)}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--imp-color-primary)] disabled:cursor-not-allowed"
            />
            <div className="flex min-w-0 flex-col">
              <label htmlFor={optionId} className="cursor-pointer text-sm text-body">{option.label}</label>
              {option.description && <p id={`${optionId}-description`} className="text-xs text-muted">{option.description}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Slider ──────────────────────────────────────────────────────────────── */

export interface SliderProps extends Omit<React.ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'size'> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Shows the current value at the end; a function formats it. */
  showValue?: boolean | ((value: number) => React.ReactNode);
}

export function Slider({
  value, defaultValue, min = 0, max = 100, step = 1, onChange, onValueChange, showValue = false, className, ...rest
}: SliderProps) {
  const [current, setCurrent] = useControllable<number>(value, defaultValue ?? Number(min), onValueChange);
  const shown = typeof showValue === 'function' ? showValue(current) : current;
  return (
    <div className={cx('flex w-full items-center gap-3', className)}>
      <input
        {...rest}
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        onChange={(event) => { onChange?.(event); setCurrent(Number(event.target.value)); }}
        className="h-6 min-w-0 flex-1 cursor-pointer accent-[var(--imp-color-primary)] disabled:cursor-not-allowed disabled:opacity-55"
      />
      {showValue !== false && <output aria-hidden="true" className="min-w-8 text-end text-sm tabular-nums text-muted">{shown}</output>}
    </div>
  );
}
