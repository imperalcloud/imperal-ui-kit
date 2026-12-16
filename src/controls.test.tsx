import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Checkbox, IconButton, Input, RadioGroup, Select, Slider, Switch, Textarea } from './controls';

afterEach(() => cleanup());

describe('React controls', () => {
  it('Button fires onClick, carries size and variant, and locks while loading', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button variant="primary" size="sm" onClick={onClick}>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.className).toContain('button-base');
    expect(button.className).toContain('button-primary');
    expect(button.getAttribute('data-size')).toBe('sm');
    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<Button loading onClick={onClick}>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-busy')).toBe('true');
  });

  it('IconButton is named by its label and shows it as a tooltip', () => {
    render(<IconButton label="Delete row" icon={<span>x</span>} variant="ghost-danger" size="xs" />);
    const button = screen.getByRole('button', { name: 'Delete row' });
    expect(button.getAttribute('title')).toBe('Delete row');
    expect(button.className).toContain('icon-btn');
    expect(button.getAttribute('data-size')).toBe('xs');
  });

  it('Input reports each change and marks itself invalid', () => {
    const onChange = vi.fn();
    render(<Input aria-label="Name" invalid value="" onChange={onChange} leading={<span>?</span>} />);
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('ps-9');
    fireEvent.change(input, { target: { value: 'Ann' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('Textarea and Select use the field base', () => {
    const onValueChange = vi.fn();
    render(<><Textarea aria-label="Notes" size="sm" /><Select aria-label="Plan" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} onValueChange={onValueChange} /></>);
    expect(screen.getByRole('textbox', { name: 'Notes' }).getAttribute('data-size')).toBe('sm');
    fireEvent.change(screen.getByRole('combobox', { name: 'Plan' }), { target: { value: 'b' } });
    expect(onValueChange).toHaveBeenCalledWith('b');
  });

  it('Checkbox is ticked by its label and supports the mixed state', () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Select all" indeterminate onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole('checkbox', { name: 'Select all' }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    fireEvent.click(screen.getByText('Select all'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('Switch works uncontrolled and controlled', () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(<Switch label="Dark mode" onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole('switch', { name: 'Dark mode' });
    fireEvent.click(control);
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    rerender(<Switch label="Dark mode" checked={false} onCheckedChange={onCheckedChange} />);
    fireEvent.click(control);
    expect(control.getAttribute('aria-checked')).toBe('false');
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
  });

  it('RadioGroup reports the chosen value', () => {
    const onValueChange = vi.fn();
    render(<RadioGroup aria-label="Plan" defaultValue="a" onValueChange={onValueChange} options={[{ value: 'a', label: 'Monthly' }, { value: 'b', label: 'Yearly' }]} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Yearly' }));
    expect(onValueChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('radio', { name: 'Yearly' })).toHaveProperty('checked', true);
  });

  it('Slider reports numbers', () => {
    const onValueChange = vi.fn();
    render(<Slider aria-label="Volume" defaultValue={20} showValue onValueChange={onValueChange} />);
    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '55' } });
    expect(onValueChange).toHaveBeenCalledWith(55);
  });
});
