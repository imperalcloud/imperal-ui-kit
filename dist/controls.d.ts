import React__default from 'react';
export { F as Field, a as FieldProps, I as InlineError, S as Skeleton } from './primitives-rDLYAT5U.js';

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
interface ButtonProps extends React__default.ComponentPropsWithRef<'button'> {
    variant?: ButtonVariant;
    size?: ControlSize;
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean;
    /** Icon or element before the label (replaced by the spinner while loading). */
    leading?: React__default.ReactNode;
    /** Icon or element after the label (hidden while loading). */
    trailing?: React__default.ReactNode;
    fullWidth?: boolean;
}
declare function Button({ variant, size, loading, leading, trailing, fullWidth, type, disabled, className, children, ...rest }: ButtonProps): React__default.JSX.Element;
interface IconButtonProps extends Omit<React__default.ComponentPropsWithRef<'button'>, 'children'> {
    /** What the button does, said to screen readers and shown as the tooltip. */
    label: string;
    icon: React__default.ReactNode;
    variant?: ButtonVariant;
    size?: ControlSize;
    /** For toggle buttons: sets aria-pressed. */
    pressed?: boolean;
    loading?: boolean;
}
declare function IconButton({ label, icon, variant, size, pressed, loading, type, title, disabled, className, ...rest }: IconButtonProps): React__default.JSX.Element;
interface InputProps extends Omit<React__default.ComponentPropsWithRef<'input'>, 'size'> {
    size?: FieldSize;
    /** Red border and aria-invalid. */
    invalid?: boolean;
    /** Decoration inside the field, at the start (search icon). Not clickable. */
    leading?: React__default.ReactNode;
    /** Element inside the field, at the end (clear button, unit). Stays clickable. */
    trailing?: React__default.ReactNode;
    /** No border and no fill of its own: a field inside a box that already draws them (a search row in a picker,
     *  an inline rename). Focus still shows. */
    bare?: boolean;
}
declare function Input({ size, invalid, leading, trailing, bare, className, ...rest }: InputProps): React__default.JSX.Element;
interface TextareaProps extends React__default.ComponentPropsWithRef<'textarea'> {
    size?: FieldSize;
    invalid?: boolean;
}
declare function Textarea({ size, invalid, rows, className, ...rest }: TextareaProps): React__default.JSX.Element;
interface SelectOption {
    value: string;
    label: React__default.ReactNode;
    disabled?: boolean;
}
interface SelectProps extends Omit<React__default.ComponentPropsWithRef<'select'>, 'size' | 'onChange'> {
    size?: FieldSize;
    invalid?: boolean;
    /** Options; or pass <option> children. */
    options?: SelectOption[];
    /** Text of an empty first option. */
    placeholder?: string;
    onChange?: React__default.ChangeEventHandler<HTMLSelectElement>;
    /** The chosen value, without the event. */
    onValueChange?: (value: string) => void;
    /** No border and no fill of its own: a choice inside a box that already draws them ("Sort: Newest" in a
     *  toolbar). Focus still shows. */
    bare?: boolean;
}
declare function Select({ size, invalid, options, placeholder, onChange, onValueChange, bare, className, children, ...rest }: SelectProps): React__default.JSX.Element;
interface CheckboxProps extends Omit<React__default.ComponentPropsWithRef<'input'>, 'type' | 'size'> {
    /** Text beside the box; clicking it ticks the box. */
    label?: React__default.ReactNode;
    description?: React__default.ReactNode;
    /** The "some of them" state of a select-all box. */
    indeterminate?: boolean;
    invalid?: boolean;
    /** The new checked state, without the event. */
    onCheckedChange?: (checked: boolean) => void;
}
declare function Checkbox({ label, description, indeterminate, invalid, onChange, onCheckedChange, ref, id, className, disabled, ...rest }: CheckboxProps): React__default.JSX.Element;
/** Colour of a switch that is on: warning for one that grants write rights, danger for destructive rights. */
type SwitchTone = 'primary' | 'warning' | 'danger';
interface SwitchProps extends Omit<React__default.ComponentPropsWithRef<'button'>, 'onChange' | 'value' | 'defaultValue'> {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    /** Visible text beside the switch. Without it, pass aria-label. */
    label?: React__default.ReactNode;
    size?: 'sm' | 'md';
    /** Track colour when on. Default primary. */
    tone?: SwitchTone;
}
declare function Switch({ checked, defaultChecked, onCheckedChange, label, size, tone, disabled, className, id, onClick, ...rest }: SwitchProps): React__default.JSX.Element;
interface RadioOption {
    value: string;
    label: React__default.ReactNode;
    description?: React__default.ReactNode;
    disabled?: boolean;
}
interface RadioGroupProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
    options: RadioOption[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Shared input name; generated when left out. */
    name?: string;
    orientation?: 'vertical' | 'horizontal';
    disabled?: boolean;
}
declare function RadioGroup({ options, value, defaultValue, onValueChange, name, orientation, disabled, className, ...rest }: RadioGroupProps): React__default.JSX.Element;
interface SliderProps extends Omit<React__default.ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'size'> {
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number) => void;
    /** Shows the current value at the end; a function formats it. */
    showValue?: boolean | ((value: number) => React__default.ReactNode);
}
declare function Slider({ value, defaultValue, min, max, step, onChange, onValueChange, showValue, className, ...rest }: SliderProps): React__default.JSX.Element;
type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
interface CountBadgeProps extends React__default.ComponentPropsWithRef<'span'> {
    count: number;
    /** Above it the badge shows "max+". */
    max?: number;
    tone?: Tone;
    /** A grey badge (an inactive tab). */
    quiet?: boolean;
    /** Render 0 too (hidden by default). */
    showZero?: boolean;
}
declare function CountBadge({ count, max, tone, quiet, showZero, className, ...rest }: CountBadgeProps): React__default.JSX.Element | null;
interface SegmentOption<T extends string = string> {
    value: T;
    label: React__default.ReactNode;
    icon?: React__default.ReactNode;
    /** Fill of this option when chosen (agent modes keep their own colour). */
    tone?: Tone;
    title?: string;
    disabled?: boolean;
}
interface SegmentedControlProps<T extends string = string> extends Omit<React__default.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
    options: SegmentOption<T>[];
    value?: T;
    defaultValue?: T;
    onValueChange?: (value: T) => void;
    size?: 'xs' | 'sm' | 'md';
    fullWidth?: boolean;
}
declare function SegmentedControl<T extends string = string>({ options, value, defaultValue, onValueChange, size, fullWidth, className, onKeyDown, ...rest }: SegmentedControlProps<T>): React__default.JSX.Element;
interface TabItem {
    value: string;
    label: React__default.ReactNode;
    icon?: React__default.ReactNode;
    count?: number;
    disabled?: boolean;
}
interface TabsProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue' | 'children'> {
    items: TabItem[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** The panel of the chosen tab; leave out to draw only the tab row. */
    children?: (value: string) => React__default.ReactNode;
    size?: 'sm' | 'md';
}
declare function Tabs({ items, value, defaultValue, onValueChange, children, size, className, ...rest }: TabsProps): React__default.JSX.Element;
interface ChipProps extends React__default.ComponentPropsWithRef<'button'> {
    /** A filter that is on (aria-pressed). */
    selected?: boolean;
    leading?: React__default.ReactNode;
    /** Shows a small remove button (a tag in an input). */
    onRemove?: () => void;
    removeLabel?: string;
}
declare function Chip({ selected, leading, onRemove, removeLabel, type, className, children, ...rest }: ChipProps): React__default.JSX.Element;
interface ListRowProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'title' | 'onClick'> {
    title: React__default.ReactNode;
    description?: React__default.ReactNode;
    /** Icon or avatar at the start. */
    leading?: React__default.ReactNode;
    /** Quiet text before the actions (a time, a size). */
    meta?: React__default.ReactNode;
    /** Buttons at the end; they never wrap the row and keep their own clicks. */
    actions?: React__default.ReactNode;
    selected?: boolean;
    /** Makes the row (except its actions) one button. */
    onClick?: () => void;
    disabled?: boolean;
    size?: 'sm' | 'md';
}
declare function ListRow({ title, description, leading, meta, actions, selected, onClick, disabled, size, className, ...rest }: ListRowProps): React__default.JSX.Element;
interface PopoverTriggerProps {
    ref: React__default.Ref<HTMLButtonElement>;
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'menu' | 'dialog';
    'aria-controls'?: string;
}
interface PopoverProps {
    /** Renders the opener; spread the given props on a Button or IconButton. */
    trigger: (props: PopoverTriggerProps) => React__default.ReactNode;
    /** Content; a function gets `close`. */
    children: React__default.ReactNode | ((close: () => void) => React__default.ReactNode);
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
declare function Popover({ trigger, children, open, defaultOpen, onOpenChange, align, side, label, haspopup, className, }: PopoverProps): React__default.JSX.Element;
interface MenuAction {
    label: React__default.ReactNode;
    onSelect?: () => void;
    icon?: React__default.ReactNode;
    /** Key hint shown at the end, e.g. "⌘K". */
    shortcut?: string;
    danger?: boolean;
    disabled?: boolean;
    /** The current one of a choice (the open section): drawn as checked, announced as a radio item. Leave it out
     *  on a plain action. */
    selected?: boolean;
}
/** A small label above a group of items ("Space"); not focusable. */
interface MenuHeading {
    kind: 'heading';
    label: React__default.ReactNode;
}
type MenuEntry = MenuAction | MenuHeading | 'separator';
interface MenuProps extends Omit<PopoverProps, 'children' | 'haspopup'> {
    items: MenuEntry[];
    /** Free content above the items, e.g. an account card (name, plan, balance). */
    header?: React__default.ReactNode;
}
declare function Menu({ items, label, header, ...popover }: MenuProps): React__default.JSX.Element;
interface TooltipProps {
    content: React__default.ReactNode;
    /** One focusable element (a button); it gets aria-describedby while shown. */
    children: React__default.ReactElement<{
        'aria-describedby'?: string;
    }>;
    side?: 'top' | 'bottom';
    /** Milliseconds before it shows on hover. Focus shows it at once. */
    delay?: number;
}
declare function Tooltip({ content, children, side, delay }: TooltipProps): React__default.JSX.Element;
interface ToolbarProps extends React__default.ComponentPropsWithRef<'div'> {
    orientation?: 'horizontal' | 'vertical';
}
/** A row of tool buttons; arrows move between them. Give it an aria-label. */
declare function Toolbar({ orientation, className, onKeyDown, ...rest }: ToolbarProps): React__default.JSX.Element;
interface EmptyStateProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'title'> {
    icon?: React__default.ReactNode;
    title: React__default.ReactNode;
    description?: React__default.ReactNode;
    /** The one next step (a Button). */
    action?: React__default.ReactNode;
    compact?: boolean;
}
declare function EmptyState({ icon, title, description, action, compact, className, ...rest }: EmptyStateProps): React__default.JSX.Element;
interface EmptySlotProps extends React__default.ComponentPropsWithRef<'button'> {
    leading?: React__default.ReactNode;
    size?: ControlSize;
}
/** A dashed "add one here" button in the place where the thing will be. */
declare function EmptySlot({ leading, size, type, className, children, ...rest }: EmptySlotProps): React__default.JSX.Element;
type NoticeTone = 'danger' | 'warning' | 'success' | 'info';
interface NoticeProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'title'> {
    tone?: NoticeTone;
    icon?: React__default.ReactNode;
    title?: React__default.ReactNode;
    /** Buttons at the end of the box. */
    actions?: React__default.ReactNode;
}
/** A tinted box with a tone edge: an error under a form, a warning above a list. Danger and warning are alerts. */
declare function Notice({ tone, icon, title, actions, className, children, role, ...rest }: NoticeProps): React__default.JSX.Element;
type BadgeTone = Tone | 'neutral';
interface BadgeProps extends React__default.ComponentPropsWithRef<'span'> {
    tone?: BadgeTone;
    leading?: React__default.ReactNode;
}
/** A word that is not a button: a plan name, a state. Numbers use CountBadge. */
declare function Badge({ tone, leading, className, children, ...rest }: BadgeProps): React__default.JSX.Element;
type IconTileTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
interface IconTileProps extends React__default.ComponentPropsWithRef<'span'> {
    icon: React__default.ReactNode;
    tone?: IconTileTone;
    size?: 'sm' | 'md' | 'lg';
    /** Names the tile for screen readers; without it the tile is decoration. */
    label?: string;
}
/** An icon on a square tinted tile: dialog headers, app cards, empty states. */
declare function IconTile({ icon, tone, size, label, className, ...rest }: IconTileProps): React__default.JSX.Element;
interface ColorSwatchProps extends Omit<React__default.ComponentPropsWithRef<'button'>, 'color'> {
    /** Any CSS colour; a token var(--imp-…) keeps it themed. */
    color: string;
    /** The colour's name, said by screen readers and shown as a tooltip. */
    label: string;
    selected?: boolean;
}
/** One colour to choose. Inside a ColorPicker it is a radio; alone it is a pressed button. */
declare function ColorSwatch({ color, label, selected, type, className, style, role, ...rest }: ColorSwatchProps): React__default.JSX.Element;
interface ColorOption {
    value: string;
    color: string;
    label: string;
}
interface ColorPickerProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue'> {
    colors: ColorOption[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Names the group ("Board colour"). */
    label: string;
}
/** A row of swatches with radio-group keys: arrows move and choose, Tab enters on the chosen one. */
declare function ColorPicker({ colors, value, defaultValue, onValueChange, label, className, onKeyDown, ...rest }: ColorPickerProps): React__default.JSX.Element;
interface DisclosureProps extends Omit<React__default.ComponentPropsWithRef<'div'>, 'title'> {
    title: React__default.ReactNode;
    /** Quiet text after the title (a count, a state). */
    summary?: React__default.ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/** A header that folds what is under it (aria-expanded, the chevron turns when open). */
declare function Disclosure({ title, summary, open, defaultOpen, onOpenChange, className, children, ...rest }: DisclosureProps): React__default.JSX.Element;

export { Badge, type BadgeProps, type BadgeTone, Button, type ButtonProps, type ButtonVariant, Checkbox, type CheckboxProps, Chip, type ChipProps, type ColorOption, ColorPicker, type ColorPickerProps, ColorSwatch, type ColorSwatchProps, type ControlSize, CountBadge, type CountBadgeProps, Disclosure, type DisclosureProps, EmptySlot, type EmptySlotProps, EmptyState, type EmptyStateProps, type FieldSize, IconButton, type IconButtonProps, IconTile, type IconTileProps, type IconTileTone, Input, type InputProps, ListRow, type ListRowProps, Menu, type MenuAction, type MenuEntry, type MenuHeading, type MenuProps, Notice, type NoticeProps, type NoticeTone, Popover, type PopoverProps, type PopoverTriggerProps, RadioGroup, type RadioGroupProps, type RadioOption, type SegmentOption, SegmentedControl, type SegmentedControlProps, Select, type SelectOption, type SelectProps, Slider, type SliderProps, Switch, type SwitchProps, type SwitchTone, type TabItem, Tabs, type TabsProps, Textarea, type TextareaProps, type Tone, Toolbar, type ToolbarProps, Tooltip, type TooltipProps };
