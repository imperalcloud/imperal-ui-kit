import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Chip, CountBadge, EmptySlot, EmptyState, ListRow, Menu, SegmentedControl, Tabs, Toolbar, Tooltip } from './controls';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('lists, choices and menus', () => {
  it('SegmentedControl picks by click and by arrow, with a tone per option', () => {
    const onValueChange = vi.fn();
    render(<SegmentedControl aria-label="Mode" defaultValue="default" onValueChange={onValueChange} options={[
      { value: 'default', label: 'Default' }, { value: 'plan', label: 'Plan', tone: 'info' }, { value: 'auto', label: 'Autopilot', tone: 'warning' },
    ]} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Autopilot' }));
    expect(screen.getByRole('radio', { name: 'Autopilot' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Autopilot' }).className).toContain('bg-warning-fill');
    screen.getByRole('radio', { name: 'Autopilot' }).focus();
    fireEvent.keyDown(screen.getByRole('radiogroup', { name: 'Mode' }), { key: 'ArrowRight' });
    expect(onValueChange).toHaveBeenLastCalledWith('default');
    expect(screen.getByRole('radio', { name: 'Default' }).className).toContain('fill-primary');
  });

  it('Tabs switch the panel and show counts', () => {
    render(<Tabs items={[{ value: 'a', label: 'All', count: 3 }, { value: 'b', label: 'Mine' }]}>{(tab) => <p>panel {tab}</p>}</Tabs>);
    expect(screen.getByRole('tabpanel').textContent).toBe('panel a');
    expect(screen.getByRole('tab', { name: /All/ }).textContent).toContain('3');
    fireEvent.click(screen.getByRole('tab', { name: 'Mine' }));
    expect(screen.getByRole('tabpanel').textContent).toBe('panel b');
  });

  it('Chip toggles and removes', () => {
    const onRemove = vi.fn();
    render(<><Chip selected>Open</Chip><Chip onRemove={onRemove}>urgent</Chip></>);
    expect(screen.getByRole('button', { name: 'Open' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Remove urgent' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('ListRow keeps row click and action clicks apart', () => {
    const onClick = vi.fn();
    const onDelete = vi.fn();
    const { container } = render(<ListRow title="Report.pdf" meta="2 MB" selected onClick={onClick} actions={<Button onClick={onDelete}>Delete</Button>} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Report\.pdf/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(container.firstElementChild?.className).toContain('state-selected');
  });

  it('Menu opens, focuses the first item, runs it and closes; Escape returns focus', () => {
    const onSelect = vi.fn();
    render(<Menu label="Row actions" trigger={(props) => <Button {...props}>More</Button>} items={[{ label: 'Rename', onSelect }, 'separator', { label: 'Delete', danger: true }]} />);
    const trigger = screen.getByRole('button', { name: 'More' });
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Rename' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('Tooltip shows on focus at once and on hover after the delay', () => {
    vi.useFakeTimers();
    render(<Tooltip content="Copy the link"><button type="button">Copy</button></Tooltip>);
    const button = screen.getByRole('button', { name: 'Copy' });
    fireEvent.focus(button);
    expect(screen.getByRole('tooltip').textContent).toBe('Copy the link');
    expect(button.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id);
    fireEvent.blur(button);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.mouseEnter(button);
    expect(screen.queryByRole('tooltip')).toBeNull();
    act(() => { vi.advanceTimersByTime(450); });
    expect(screen.getByRole('tooltip')).toBeTruthy();
  });

  it('Toolbar moves focus with arrows', () => {
    render(<Toolbar aria-label="Format"><button type="button">Bold</button><button type="button">Italic</button></Toolbar>);
    screen.getByRole('button', { name: 'Bold' }).focus();
    fireEvent.keyDown(screen.getByRole('toolbar'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Italic' }));
  });

  it('CountBadge caps and hides zero; empty places render', () => {
    const { container } = render(<><CountBadge count={120} /><CountBadge count={0} /><EmptyState title="No files yet" action={<EmptySlot>Add a file</EmptySlot>} /></>);
    expect(container.querySelectorAll('.count-badge')).toHaveLength(1);
    expect(container.querySelector('.count-badge')?.textContent).toBe('99+');
    expect(screen.getByText('No files yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add a file' }).className).toContain('empty-slot');
  });
});
