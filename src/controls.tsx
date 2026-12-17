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
import { ChevronDown, ChevronRight, X } from 'lucide-react';

export { Field, InlineError, Skeleton } from './components/primitives';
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
  /** No border and no fill of its own: a field inside a box that already draws them (a search row in a picker,
   *  an inline rename). Focus still shows. */
  bare?: boolean;
}

export function Input({ size = 'md', invalid = false, leading, trailing, bare = false, className, ...rest }: InputProps) {
  const field = (
    <input
      {...rest}
      data-size={size}
      data-bare={bare || undefined}
      aria-invalid={invalid || rest['aria-invalid'] || undefined}
      className={cx('control-base', bare && 'border-transparent bg-transparent shadow-none', Boolean(leading) && 'ps-9', Boolean(trailing) && 'pe-10', !leading && !trailing && className)}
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
  /** No border and no fill of its own: a choice inside a box that already draws them ("Sort: Newest" in a
   *  toolbar). Focus still shows. */
  bare?: boolean;
}

export function Select({
  size = 'md', invalid = false, options, placeholder, onChange, onValueChange, bare = false, className, children, ...rest
}: SelectProps) {
  return (
    <div className={cx('relative flex w-full items-center', className)}>
      <select
        {...rest}
        data-size={size}
        data-bare={bare || undefined}
        aria-invalid={invalid || rest['aria-invalid'] || undefined}
        onChange={(event) => { onChange?.(event); onValueChange?.(event.target.value); }}
        className={cx('control-base appearance-none pe-9', bare && 'border-transparent bg-transparent shadow-none')}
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

/** Colour of a switch that is on: warning for one that grants write rights, danger for destructive rights. */
export type SwitchTone = 'primary' | 'warning' | 'danger';

const SWITCH_ON_FILL: Record<SwitchTone, string> = {
  primary: 'bg-primary',
  warning: 'bg-warning-fill',
  danger: 'bg-danger-fill',
};

export interface SwitchProps extends Omit<React.ComponentPropsWithRef<'button'>, 'onChange' | 'value' | 'defaultValue'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Visible text beside the switch. Without it, pass aria-label. */
  label?: React.ReactNode;
  size?: 'sm' | 'md';
  /** Track colour when on. Default primary. */
  tone?: SwitchTone;
}

export function Switch({
  checked, defaultChecked = false, onCheckedChange, label, size = 'md', tone = 'primary',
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
      data-tone={tone}
      onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) setOn(!on); }}
      className={cx(
        'relative shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--imp-color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none',
        small ? 'h-5 w-9' : 'h-6 w-11',
        on ? SWITCH_ON_FILL[tone] : 'bg-raised',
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

/* ════════════════════════════════════════════════════════════════════════
 * Lists, choices, menus and empty places.
 * ════════════════════════════════════════════════════════════════════════ */

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

/** Fill class for a tone; each fill carries its own readable ink. */
function toneFill(tone: Tone = 'primary'): string {
  return tone === 'primary' ? 'fill-primary' : `bg-${tone}-fill`;
}

/** Arrow / Home / End move focus between the matching children; returns the newly focused one. */
function moveFocus(event: React.KeyboardEvent<HTMLElement>, selector: string, orientation: 'horizontal' | 'vertical' = 'horizontal'): HTMLElement | null {
  const keys = orientation === 'horizontal' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  if (![...keys, 'Home', 'End'].includes(event.key)) return null;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(selector)).filter(item => !item.hasAttribute('disabled'));
  if (!items.length) return null;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const rtl = orientation === 'horizontal' && getComputedStyle(event.currentTarget).direction === 'rtl';
  let next: number;
  if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = items.length - 1;
  else {
    const forward = (event.key === keys[1]) !== rtl;
    next = (index + (forward ? 1 : -1) + items.length) % items.length;
  }
  event.preventDefault();
  items[next].focus();
  return items[next];
}

/* ── CountBadge ──────────────────────────────────────────────────────────── */

export interface CountBadgeProps extends React.ComponentPropsWithRef<'span'> {
  count: number;
  /** Above it the badge shows "max+". */
  max?: number;
  tone?: Tone;
  /** A grey badge (an inactive tab). */
  quiet?: boolean;
  /** Render 0 too (hidden by default). */
  showZero?: boolean;
}

export function CountBadge({ count, max = 99, tone = 'primary', quiet = false, showZero = false, className, ...rest }: CountBadgeProps) {
  if (count <= 0 && !showZero) return null;
  return <span {...rest} className={cx('count-badge', quiet ? 'count-badge-quiet' : toneFill(tone), className)}>{count > max ? `${max}+` : count}</span>;
}

/* ── SegmentedControl ────────────────────────────────────────────────────── */

export interface SegmentOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** Fill of this option when chosen (agent modes keep their own colour). */
  tone?: Tone;
  title?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> extends Omit<React.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
  options: SegmentOption<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  size?: 'xs' | 'sm' | 'md';
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string = string>({
  options, value, defaultValue, onValueChange, size = 'sm', fullWidth = false, className, onKeyDown, ...rest
}: SegmentedControlProps<T>) {
  const [current, setCurrent] = useControllable<T>(value, (defaultValue ?? options[0]?.value) as T, onValueChange);
  const anyChosen = options.some(option => option.value === current);
  return (
    <div
      {...rest}
      role="radiogroup"
      tabIndex={-1}
      className={cx('segmented', fullWidth && 'flex w-full', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const next = moveFocus(event, '[role="radio"]');
        if (next?.dataset.value !== undefined) setCurrent(next.dataset.value as T);
      }}
    >
      {options.map((option, index) => {
        const on = option.value === current;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (!anyChosen && index === 0) ? 0 : -1}
            data-value={option.value}
            data-size={size}
            title={option.title ?? (typeof option.label === 'string' ? option.label : undefined)}
            disabled={option.disabled}
            onClick={() => setCurrent(option.value)}
            className={cx('button-base', fullWidth && 'flex-1', on ? toneFill(option.tone) : 'button-ghost')}
          >
            {option.icon}{option.label != null && <span className="segmented-label">{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ── Tabs ────────────────────────────────────────────────────────────────── */

export interface TabItem { value: string; label: React.ReactNode; icon?: React.ReactNode; count?: number; disabled?: boolean }

export interface TabsProps extends Omit<React.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue' | 'children'> {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The panel of the chosen tab; leave out to draw only the tab row. */
  children?: (value: string) => React.ReactNode;
  size?: 'sm' | 'md';
}

export function Tabs({ items, value, defaultValue, onValueChange, children, size = 'md', className, ...rest }: TabsProps) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? items[0]?.value ?? '', onValueChange);
  const base = useId();
  const tabId = (tab: string) => `${base}-tab-${tab}`;
  return (
    <div {...rest} className={cx('flex min-w-0 flex-col', className)}>
      <div
        role="tablist"
        tabIndex={-1}
        className="flex min-w-0 items-end gap-1 overflow-x-auto border-b border-hair"
        onKeyDown={(event) => {
          const next = moveFocus(event, '[role="tab"]');
          if (next?.dataset.value !== undefined) setCurrent(next.dataset.value);
        }}
      >
        {items.map(item => {
          const on = item.value === current;
          return (
            <button
              key={item.value}
              id={tabId(item.value)}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={children ? `${base}-panel` : undefined}
              tabIndex={on ? 0 : -1}
              data-value={item.value}
              disabled={item.disabled}
              onClick={() => setCurrent(item.value)}
              className={cx(
                '-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--imp-color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none',
                size === 'sm' ? 'h-8 text-xs' : 'h-10 text-sm',
                on ? 'border-[var(--imp-color-primary)] text-body' : 'border-transparent text-muted hover:text-body',
              )}
            >
              {item.icon}{item.label}
              {item.count !== undefined && <CountBadge count={item.count} quiet={!on} />}
            </button>
          );
        })}
      </div>
      {children && (
        <div id={`${base}-panel`} role="tabpanel" aria-labelledby={tabId(current)} tabIndex={0} className="min-w-0 pt-3 focus-visible:outline-none">
          {children(current)}
        </div>
      )}
    </div>
  );
}

/* ── Chip ────────────────────────────────────────────────────────────────── */

export interface ChipProps extends React.ComponentPropsWithRef<'button'> {
  /** A filter that is on (aria-pressed). */
  selected?: boolean;
  leading?: React.ReactNode;
  /** Shows a small remove button (a tag in an input). */
  onRemove?: () => void;
  removeLabel?: string;
}

export function Chip({ selected, leading, onRemove, removeLabel = 'Remove', type = 'button', className, children, ...rest }: ChipProps) {
  if (!onRemove) {
    return <button {...rest} type={type} aria-pressed={selected} className={cx('chip', className)}>{leading}{children}</button>;
  }
  const named = typeof children === 'string' ? `${removeLabel} ${children}` : removeLabel;
  return (
    <span className={cx('chip pe-0.5', className)} data-selected={selected || undefined}>
      <button {...rest} type={type} aria-pressed={selected} className="inline-flex items-center gap-1 rounded-sm focus-visible:outline-2 focus-visible:outline-[var(--imp-color-focus-ring)]">
        {leading}{children}
      </button>
      <button type="button" aria-label={named} title={named} onClick={onRemove} data-size="xs" className="icon-btn button-ghost size-5">
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}

/* ── ListRow ─────────────────────────────────────────────────────────────── */

export interface ListRowProps extends Omit<React.ComponentPropsWithRef<'div'>, 'title' | 'onClick'> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Icon or avatar at the start. */
  leading?: React.ReactNode;
  /** Quiet text before the actions (a time, a size). */
  meta?: React.ReactNode;
  /** Buttons at the end; they never wrap the row and keep their own clicks. */
  actions?: React.ReactNode;
  selected?: boolean;
  /** Makes the row (except its actions) one button. */
  onClick?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function ListRow({
  title, description, leading, meta, actions, selected = false, onClick, disabled = false, size = 'md', className, ...rest
}: ListRowProps) {
  const pad = size === 'sm' ? 'min-h-8 px-2 py-1' : 'min-h-10 px-2.5 py-1.5';
  const body = (
    <>
      {leading && <span className="flex shrink-0 items-center text-muted">{leading}</span>}
      <span className="flex min-w-0 flex-1 flex-col text-start">
        <span className="truncate text-sm text-body">{title}</span>
        {description && <span className="truncate text-xs text-muted">{description}</span>}
      </span>
      {meta && <span className="shrink-0 text-xs tabular-nums text-muted">{meta}</span>}
    </>
  );
  return (
    <div
      {...rest}
      data-selected={selected || undefined}
      className={cx('item-interactive flex min-w-0 items-center border border-transparent', selected && 'state-selected', disabled && 'opacity-55', className)}
    >
      {onClick ? (
        <button
          type="button"
          disabled={disabled}
          aria-current={selected || undefined}
          onClick={onClick}
          className={cx('flex min-w-0 flex-1 items-center gap-2 rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--imp-color-focus-ring)] disabled:cursor-not-allowed', pad)}
        >
          {body}
        </button>
      ) : (
        <div className={cx('flex min-w-0 flex-1 items-center gap-2', pad)}>{body}</div>
      )}
      {actions && <span className="flex shrink-0 items-center gap-0.5 pe-1">{actions}</span>}
    </div>
  );
}

/* ── Popover and Menu ────────────────────────────────────────────────────── */

export interface PopoverTriggerProps {
  ref: React.Ref<HTMLButtonElement>;
  onClick: () => void;
  'aria-expanded': boolean;
  'aria-haspopup': 'menu' | 'dialog';
  'aria-controls'?: string;
}

export interface PopoverProps {
  /** Renders the opener; spread the given props on a Button or IconButton. */
  trigger: (props: PopoverTriggerProps) => React.ReactNode;
  /** Content; a function gets `close`. */
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'start' | 'end';
  side?: 'bottom' | 'top';
  /** Name of the panel for screen readers. */
  label?: string;
  haspopup?: 'menu' | 'dialog';
  className?: string;
}

export function Popover({
  trigger, children, open, defaultOpen = false, onOpenChange, align = 'start', side = 'bottom', label, haspopup = 'dialog', className,
}: PopoverProps) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;
  const panelId = useId();
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpenRef.current(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpenRef.current(false); triggerRef.current?.focus(); }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);
  const close = () => setOpen(false);
  return (
    <span ref={rootRef} className="relative inline-flex">
      {trigger({ ref: triggerRef, onClick: () => setOpen(!isOpen), 'aria-expanded': isOpen, 'aria-haspopup': haspopup, 'aria-controls': isOpen ? panelId : undefined })}
      {isOpen && (
        <div
          id={panelId}
          role={haspopup === 'menu' ? undefined : 'dialog'}
          aria-label={haspopup === 'menu' ? undefined : label}
          className={cx('surface-overlay menu-pad absolute z-50 min-w-44', side === 'bottom' ? 'top-full mt-1' : 'bottom-full mb-1', align === 'start' ? 'start-0' : 'end-0', className)}
        >
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </span>
  );
}

export interface MenuAction {
  label: React.ReactNode;
  onSelect?: () => void;
  icon?: React.ReactNode;
  /** Key hint shown at the end, e.g. "⌘K". */
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  /** The current one of a choice (the open section): drawn as checked, announced as a radio item. Leave it out
   *  on a plain action. */
  selected?: boolean;
}
/** A small label above a group of items ("Space"); not focusable. */
export interface MenuHeading {
  kind: 'heading';
  label: React.ReactNode;
}
export type MenuEntry = MenuAction | MenuHeading | 'separator';

export interface MenuProps extends Omit<PopoverProps, 'children' | 'haspopup'> {
  items: MenuEntry[];
  /** Free content above the items, e.g. an account card (name, plan, balance). */
  header?: React.ReactNode;
}

const MENU_ITEM = '[role="menuitem"],[role="menuitemradio"]';

function isHeading(item: MenuEntry): item is MenuHeading {
  return typeof item === 'object' && 'kind' in item && item.kind === 'heading';
}

function MenuList({ items, close, label }: { items: MenuEntry[]; close: () => void; label?: string }) {
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const list = listRef.current;
    // focus the current item when there is one, else the first one that can be pressed
    (list?.querySelector<HTMLElement>('[aria-checked="true"]:not([disabled])') ?? list?.querySelector<HTMLElement>(`:is(${MENU_ITEM}):not([disabled])`))?.focus();
  }, []);
  return (
    <div ref={listRef} role="menu" tabIndex={-1} aria-label={label} aria-orientation="vertical" className="flex flex-col" onKeyDown={(event) => { moveFocus(event, MENU_ITEM, 'vertical'); }}>
      {items.map((item, index) => item === 'separator'
        ? <div key={`separator-${index}`} role="separator" className="my-1 border-t border-hair" />
        : isHeading(item)
        ? <div key={`heading-${index}`} role="presentation" className="px-2 pb-0.5 pt-1.5 text-[length:var(--imp-text-2xs)] font-medium uppercase tracking-wide text-muted">{item.label}</div>
        : (
          <button
            key={`item-${index}`}
            type="button"
            role={item.selected === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={item.selected === undefined ? undefined : item.selected}
            disabled={item.disabled}
            onClick={() => { close(); item.onSelect?.(); }}
            className={cx(
              'item-interactive flex min-h-8 w-full items-center gap-2 px-2 text-start text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--imp-color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-55',
              item.danger ? 'text-danger' : 'text-body',
              item.selected && 'bg-raised font-medium',
            )}
          >
            {item.icon && <span aria-hidden="true" className="flex shrink-0 text-muted">{item.icon}</span>}
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.shortcut && <kbd className="text-[length:var(--imp-text-2xs)] text-muted">{item.shortcut}</kbd>}
          </button>
        ))}
    </div>
  );
}

export function Menu({ items, label, header, ...popover }: MenuProps) {
  return (
    <Popover {...popover} label={label} haspopup="menu">
      {(close) => (
        <>
          {header && <div className="mb-1 border-b border-hair px-2 pb-2 pt-1">{header}</div>}
          <MenuList items={items} close={close} label={label} />
        </>
      )}
    </Popover>
  );
}

/* ── Tooltip ─────────────────────────────────────────────────────────────── */

export interface TooltipProps {
  content: React.ReactNode;
  /** One focusable element (a button); it gets aria-describedby while shown. */
  children: React.ReactElement<{ 'aria-describedby'?: string }>;
  side?: 'top' | 'bottom';
  /** Milliseconds before it shows on hover. Focus shows it at once. */
  delay?: number;
}

export function Tooltip({ content, children, side = 'top', delay = 400 }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);
  const show = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), delay); };
  const hide = () => { clearTimeout(timer.current); setOpen(false); };
  return (
    <span className="relative inline-flex" onMouseEnter={show} onMouseLeave={hide} onFocus={() => setOpen(true)} onBlur={hide}>
      {React.cloneElement(children, { 'aria-describedby': open ? id : children.props['aria-describedby'] })}
      {open && (
        <span
          id={id}
          role="tooltip"
          className={cx('surface-overlay pointer-events-none absolute left-1/2 z-50 w-max max-w-64 -translate-x-1/2 rounded-md px-2 py-1 text-xs text-body', side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5')}
        >
          {content}
        </span>
      )}
    </span>
  );
}

/* ── Toolbar ─────────────────────────────────────────────────────────────── */

export interface ToolbarProps extends React.ComponentPropsWithRef<'div'> {
  orientation?: 'horizontal' | 'vertical';
}

/** A row of tool buttons; arrows move between them. Give it an aria-label. */
export function Toolbar({ orientation = 'horizontal', className, onKeyDown, ...rest }: ToolbarProps) {
  return (
    <div
      {...rest}
      role="toolbar"
      aria-orientation={orientation}
      onKeyDown={(event) => { onKeyDown?.(event); moveFocus(event, 'button:not([disabled])', orientation); }}
      className={cx('flex items-center gap-0.5', orientation === 'vertical' && 'flex-col', className)}
    />
  );
}

/* ── EmptyState and EmptySlot ────────────────────────────────────────────── */

export interface EmptyStateProps extends Omit<React.ComponentPropsWithRef<'div'>, 'title'> {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The one next step (a Button). */
  action?: React.ReactNode;
  compact?: boolean;
}

export function EmptyState({ icon, title, description, action, compact = false, className, ...rest }: EmptyStateProps) {
  return (
    <div {...rest} className={cx('flex flex-col items-center justify-center gap-2 text-center', compact ? 'py-6' : 'py-12', className)}>
      {icon && <span aria-hidden="true" className="flex text-muted">{icon}</span>}
      <p className="text-sm font-medium text-body">{title}</p>
      {description && <p className="max-w-sm text-xs text-muted">{description}</p>}
      {action && <div className="mt-2 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export interface EmptySlotProps extends React.ComponentPropsWithRef<'button'> {
  leading?: React.ReactNode;
  size?: ControlSize;
}

/** A dashed "add one here" button in the place where the thing will be. */
export function EmptySlot({ leading, size = 'md', type = 'button', className, children, ...rest }: EmptySlotProps) {
  return <button {...rest} type={type} data-size={size} className={cx('button-base empty-slot', className)}>{leading}{children}</button>;
}

/* ── Notice, Badge, IconTile (0.9.0) ─────────────────────────────────────── */

export type NoticeTone = 'danger' | 'warning' | 'success' | 'info';

export interface NoticeProps extends Omit<React.ComponentPropsWithRef<'div'>, 'title'> {
  tone?: NoticeTone;
  icon?: React.ReactNode;
  title?: React.ReactNode;
  /** Buttons at the end of the box. */
  actions?: React.ReactNode;
}

/** A tinted box with a tone edge: an error under a form, a warning above a list. Danger and warning are alerts. */
export function Notice({ tone = 'info', icon, title, actions, className, children, role, ...rest }: NoticeProps) {
  const alerting = tone === 'danger' || tone === 'warning';
  return (
    <div {...rest} role={role ?? (alerting ? 'alert' : 'status')} className={cx('notice', `notice-${tone}`, className)}>
      {icon && <span aria-hidden="true" className="notice-icon flex">{icon}</span>}
      <div className="min-w-0 flex-1">
        {title && <p className="notice-title">{title}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  );
}

export type BadgeTone = Tone | 'neutral';

export interface BadgeProps extends React.ComponentPropsWithRef<'span'> {
  tone?: BadgeTone;
  leading?: React.ReactNode;
}

/** A word that is not a button: a plan name, a state. Numbers use CountBadge. */
export function Badge({ tone = 'neutral', leading, className, children, ...rest }: BadgeProps) {
  return <span {...rest} className={cx('badge', `badge-${tone}`, className)}>{leading}{children}</span>;
}

export type IconTileTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

export interface IconTileProps extends React.ComponentPropsWithRef<'span'> {
  icon: React.ReactNode;
  tone?: IconTileTone;
  size?: 'sm' | 'md' | 'lg';
  /** Names the tile for screen readers; without it the tile is decoration. */
  label?: string;
}

/** An icon on a square tinted tile: dialog headers, app cards, empty states. */
export function IconTile({ icon, tone = 'primary', size = 'md', label, className, ...rest }: IconTileProps) {
  return (
    <span
      {...rest}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('icon-tile', `icon-tile-${tone}`, size !== 'md' && `icon-tile-${size}`, className)}
    >
      {icon}
    </span>
  );
}

/* ── ColorSwatch, ColorPicker ────────────────────────────────────────────── */

export interface ColorSwatchProps extends Omit<React.ComponentPropsWithRef<'button'>, 'color'> {
  /** Any CSS colour; a token var(--imp-…) keeps it themed. */
  color: string;
  /** The colour's name, said by screen readers and shown as a tooltip. */
  label: string;
  selected?: boolean;
}

/** One colour to choose. Inside a ColorPicker it is a radio; alone it is a pressed button. */
export function ColorSwatch({ color, label, selected = false, type = 'button', className, style, role, ...rest }: ColorSwatchProps) {
  const radio = role === 'radio';
  return (
    <button
      {...rest}
      type={type}
      role={role}
      aria-label={label}
      title={label}
      aria-checked={radio ? selected : undefined}
      aria-pressed={radio ? undefined : selected}
      data-selected={selected || undefined}
      className={cx('swatch', className)}
      style={{ ...style, ['--swatch-color' as string]: color } as React.CSSProperties}
    />
  );
}

export interface ColorOption { value: string; color: string; label: string }

export interface ColorPickerProps extends Omit<React.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
  colors: ColorOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Names the group ("Board colour"). */
  label: string;
}

/** A row of swatches with radio-group keys: arrows move and choose, Tab enters on the chosen one. */
export function ColorPicker({ colors, value, defaultValue, onValueChange, label, className, onKeyDown, ...rest }: ColorPickerProps) {
  const [current, setCurrent] = useControllable<string>(value, defaultValue ?? colors[0]?.value ?? '', onValueChange);
  const focusIndex = Math.max(0, colors.findIndex(c => c.value === current));
  return (
    <div
      {...rest}
      role="radiogroup"
      tabIndex={-1}
      aria-label={label}
      className={cx('flex flex-wrap items-center gap-2', className)}
      onKeyDown={event => {
        onKeyDown?.(event);
        const next = moveFocus(event, '[role="radio"]');
        const chosen = next?.getAttribute('data-value');
        if (chosen != null) setCurrent(chosen);
      }}
    >
      {colors.map((c, i) => (
        <ColorSwatch
          key={c.value}
          role="radio"
          data-value={c.value}
          color={c.color}
          label={c.label}
          selected={c.value === current}
          tabIndex={i === focusIndex ? 0 : -1}
          onClick={() => setCurrent(c.value)}
        />
      ))}
    </div>
  );
}

/* ── Disclosure ──────────────────────────────────────────────────────────── */

export interface DisclosureProps extends Omit<React.ComponentPropsWithRef<'div'>, 'title'> {
  title: React.ReactNode;
  /** Quiet text after the title (a count, a state). */
  summary?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** A header that folds what is under it (aria-expanded, the chevron turns when open). */
export function Disclosure({ title, summary, open, defaultOpen = false, onOpenChange, className, children, ...rest }: DisclosureProps) {
  const [isOpen, setOpen] = useControllable<boolean>(open, defaultOpen, onOpenChange);
  const bodyId = useId();
  return (
    <div {...rest} className={cx('min-w-0', className)}>
      <button type="button" className="disclosure-trigger" aria-expanded={isOpen} aria-controls={bodyId} onClick={() => setOpen(!isOpen)}>
        <ChevronRight size={14} aria-hidden="true" className="disclosure-chevron" />
        <span className="min-w-0 truncate text-sm font-medium">{title}</span>
        {summary && <span className="ms-auto shrink-0 text-xs text-muted">{summary}</span>}
      </button>
      <div id={bodyId} hidden={!isOpen}>{children}</div>
    </div>
  );
}
