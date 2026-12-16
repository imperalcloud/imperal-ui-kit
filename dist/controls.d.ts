import React from 'react';
export { F as Field, a as FieldProps, I as InlineError } from './primitives-Cl9O8_Iq.js';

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

type ControlSize = 'xs' | 'sm' | 'md' | 'lg';
type FieldSize = 'sm' | 'md' | 'lg';
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'ghost-danger' | 'danger' | 'danger-solid' | 'link';
interface ButtonProps extends React.ComponentPropsWithRef<'button'> {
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
declare function Button({ variant, size, loading, leading, trailing, fullWidth, type, disabled, className, children, ...rest }: ButtonProps): React.JSX.Element;
interface IconButtonProps extends Omit<React.ComponentPropsWithRef<'button'>, 'children'> {
    /** What the button does, said to screen readers and shown as the tooltip. */
    label: string;
    icon: React.ReactNode;
    variant?: ButtonVariant;
    size?: ControlSize;
    /** For toggle buttons: sets aria-pressed. */
    pressed?: boolean;
    loading?: boolean;
}
declare function IconButton({ label, icon, variant, size, pressed, loading, type, title, disabled, className, ...rest }: IconButtonProps): React.JSX.Element;
interface InputProps extends Omit<React.ComponentPropsWithRef<'input'>, 'size'> {
    size?: FieldSize;
    /** Red border and aria-invalid. */
    invalid?: boolean;
    /** Decoration inside the field, at the start (search icon). Not clickable. */
    leading?: React.ReactNode;
    /** Element inside the field, at the end (clear button, unit). Stays clickable. */
    trailing?: React.ReactNode;
}
declare function Input({ size, invalid, leading, trailing, className, ...rest }: InputProps): React.JSX.Element;
interface TextareaProps extends React.ComponentPropsWithRef<'textarea'> {
    size?: FieldSize;
    invalid?: boolean;
}
declare function Textarea({ size, invalid, rows, className, ...rest }: TextareaProps): React.JSX.Element;
interface SelectOption {
    value: string;
    label: React.ReactNode;
    disabled?: boolean;
}
interface SelectProps extends Omit<React.ComponentPropsWithRef<'select'>, 'size' | 'onChange'> {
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
declare function Select({ size, invalid, options, placeholder, onChange, onValueChange, className, children, ...rest }: SelectProps): React.JSX.Element;
interface CheckboxProps extends Omit<React.ComponentPropsWithRef<'input'>, 'type' | 'size'> {
    /** Text beside the box; clicking it ticks the box. */
    label?: React.ReactNode;
    description?: React.ReactNode;
    /** The "some of them" state of a select-all box. */
    indeterminate?: boolean;
    invalid?: boolean;
    /** The new checked state, without the event. */
    onCheckedChange?: (checked: boolean) => void;
}
declare function Checkbox({ label, description, indeterminate, invalid, onChange, onCheckedChange, ref, id, className, disabled, ...rest }: CheckboxProps): React.JSX.Element;
interface SwitchProps extends Omit<React.ComponentPropsWithRef<'button'>, 'onChange' | 'value' | 'defaultValue'> {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    /** Visible text beside the switch. Without it, pass aria-label. */
    label?: React.ReactNode;
    size?: 'sm' | 'md';
}
declare function Switch({ checked, defaultChecked, onCheckedChange, label, size, disabled, className, id, onClick, ...rest }: SwitchProps): React.JSX.Element;
interface RadioOption {
    value: string;
    label: React.ReactNode;
    description?: React.ReactNode;
    disabled?: boolean;
}
interface RadioGroupProps extends Omit<React.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
    options: RadioOption[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Shared input name; generated when left out. */
    name?: string;
    orientation?: 'vertical' | 'horizontal';
    disabled?: boolean;
}
declare function RadioGroup({ options, value, defaultValue, onValueChange, name, orientation, disabled, className, ...rest }: RadioGroupProps): React.JSX.Element;
interface SliderProps extends Omit<React.ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'size'> {
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number) => void;
    /** Shows the current value at the end; a function formats it. */
    showValue?: boolean | ((value: number) => React.ReactNode);
}
declare function Slider({ value, defaultValue, min, max, step, onChange, onValueChange, showValue, className, ...rest }: SliderProps): React.JSX.Element;

export { Button, type ButtonProps, type ButtonVariant, Checkbox, type CheckboxProps, type ControlSize, type FieldSize, IconButton, type IconButtonProps, Input, type InputProps, RadioGroup, type RadioGroupProps, type RadioOption, Select, type SelectOption, type SelectProps, Slider, type SliderProps, Switch, type SwitchProps, Textarea, type TextareaProps };
