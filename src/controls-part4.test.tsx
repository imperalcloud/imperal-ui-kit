import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Badge, ColorPicker, ColorSwatch, Disclosure, IconTile, Notice } from './controls';

afterEach(() => cleanup());

describe('notices, badges, tiles, colours and folds (0.9.0)', () => {
  it('Notice draws its tone; danger and warning are alerts, the rest a status', () => {
    const { rerender } = render(<Notice tone="danger" title="Not saved" actions={<button>Retry</button>}>Disk full</Notice>);
    const box = screen.getByRole('alert');
    expect(box.className).toContain('notice notice-danger');
    expect(box.textContent).toContain('Not saved');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    rerender(<Notice tone="success">Saved</Notice>);
    expect(screen.getByRole('status').className).toContain('notice-success');
  });

  it('Badge is a word in a tone, neutral by default, never a button', () => {
    const { rerender } = render(<Badge>PRO</Badge>);
    expect(screen.getByText('PRO').className).toBe('badge badge-neutral');
    rerender(<Badge tone="warning">Paused</Badge>);
    expect(screen.getByText('Paused').className).toContain('badge-warning');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('IconTile is decoration unless named, and carries tone and size', () => {
    const { container, rerender } = render(<IconTile icon={<svg />} tone="danger" size="lg" />);
    const tile = container.firstElementChild as HTMLElement;
    expect(tile.className).toBe('icon-tile icon-tile-danger icon-tile-lg');
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    rerender(<IconTile icon={<svg />} label="Mail" />);
    expect(screen.getByRole('img', { name: 'Mail' }).className).toBe('icon-tile icon-tile-primary');
  });

  it('ColorSwatch alone is a pressed button with its colour in --swatch-color', () => {
    const onClick = vi.fn();
    render(<ColorSwatch color="var(--imp-board-blue-ink)" label="Blue" selected onClick={onClick} />);
    const swatch = screen.getByRole('button', { name: 'Blue' });
    expect(swatch.getAttribute('aria-pressed')).toBe('true');
    expect(swatch.style.getPropertyValue('--swatch-color')).toBe('var(--imp-board-blue-ink)');
    fireEvent.click(swatch);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ColorPicker is a radio group: click and arrows choose, one tab stop', () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        label="Board colour"
        defaultValue="green"
        onValueChange={onValueChange}
        colors={[
          { value: 'blue', color: 'var(--imp-board-blue-ink)', label: 'Blue' },
          { value: 'green', color: 'var(--imp-board-green-ink)', label: 'Green' },
          { value: 'red', color: 'var(--imp-board-red-ink)', label: 'Red' },
        ]}
      />,
    );
    expect(screen.getByRole('radiogroup', { name: 'Board colour' })).toBeTruthy();
    const green = screen.getByRole('radio', { name: 'Green' });
    expect(green.getAttribute('aria-checked')).toBe('true');
    expect(green.tabIndex).toBe(0);
    expect(screen.getByRole('radio', { name: 'Blue' }).tabIndex).toBe(-1);
    green.focus();
    fireEvent.keyDown(green, { key: 'ArrowRight' });
    expect(onValueChange).toHaveBeenLastCalledWith('red');
    expect(screen.getByRole('radio', { name: 'Red' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: 'Blue' }));
    expect(onValueChange).toHaveBeenLastCalledWith('blue');
  });

  it('Disclosure folds its body and says so with aria-expanded', () => {
    const onOpenChange = vi.fn();
    render(<Disclosure title="Plan" summary="3 of 5" onOpenChange={onOpenChange}><p>Step one</p></Disclosure>);
    const trigger = screen.getByRole('button', { name: /Plan/ });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('Step one').parentElement?.hidden).toBe(true);
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Step one').parentElement?.hidden).toBe(false);
    expect(trigger.getAttribute('aria-controls')).toBe(screen.getByText('Step one').parentElement?.id);
  });
});
