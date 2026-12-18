import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HiveHome, homeGreeting, homeSummaryParts, countFailedAutomations } from './work';
import type { BellNotification, BellSource } from './shell';
import type { Resident } from './parts/components/HiveResidents';

afterEach(() => cleanup());

const at = (h: number) => () => new Date(2026, 11, 18, h, 0, 0);

function note(seq: number, extra: Partial<BellNotification> = {}): BellNotification {
  return {
    message: `message ${seq}`,
    timestamp: new Date(2026, 11, 18, 9, 0, 0).toISOString(),
    extension_id: '',
    channel: 'bell',
    chips: [],
    seq,
    ...extra,
  };
}

function source(pages: BellNotification[][], unseen = 0): BellSource & { list: ReturnType<typeof vi.fn>; fire: () => void } {
  let onChange: (() => void) | null = null;
  const list = vi.fn(async (_limit: number, options?: { before?: number }) => {
    const items = options?.before == null ? pages[0] : pages.find((p) => p[0] && p[0].seq! < options.before!) ?? [];
    return { available: true, items, unseen };
  });
  return {
    list,
    markSeen: vi.fn(async () => {}),
    subscribe: (cb) => { onChange = cb; return () => { onChange = null; }; },
    fire: () => onChange?.(),
  };
}

const base = { userName: 'Ann', residents: [] as Resident[], gates: [] };

describe('home feed greeting and summary', () => {
  it('greets by the hour of the injected clock, with the name', () => {
    expect(homeGreeting('Ann', at(8)())).toBe('Good morning, Ann');
    expect(homeGreeting('Ann', at(14)())).toBe('Good afternoon, Ann');
    expect(homeGreeting('Ann', at(20)())).toBe('Good evening, Ann');
    expect(homeGreeting('Ann', at(2)())).toBe('Good night, Ann');
    const { rerender } = render(<HiveHome {...base} greetingName="Val" now={at(8)} />);
    expect(screen.getByText('Good morning, Val')).toBeTruthy();
    rerender(<HiveHome {...base} greetingName="Val" now={at(19)} />);
    expect(screen.getByText('Good evening, Val')).toBeTruthy();
  });

  it('counts what waits and the unseen failed automations; calm without anything', async () => {
    expect(homeSummaryParts(2, 1)).toBe('2 agents wait for you · 1 automation failed');
    expect(homeSummaryParts(1, 0)).toBe('1 agent waits for you');
    expect(homeSummaryParts(0, 0)).toBeNull();
    const items = [
      note(3, { kind: 'automation', status: 'failed', seen: false }),
      note(2, { kind: 'automation', status: 'failed', seen: true }),
      note(1, { kind: 'automation', status: 'failed' }),
    ];
    // seq 1 has no seen flag and sits outside the unseen count of 1
    expect(countFailedAutomations(items, 1)).toBe(1);
    const residents: Resident[] = [
      { id: 'a', kind: 'agent', name: 'Scout', state: 'wait' } as Resident,
      { id: 'b', kind: 'agent', name: 'Writer', state: 'wait' } as Resident,
    ];
    render(<HiveHome {...base} residents={residents} feed={source([items], 1)} now={at(9)} />);
    await waitFor(() => expect(screen.getByText('2 agents wait for you · 1 automation failed')).toBeTruthy());
    cleanup();
    render(<HiveHome {...base} greetingName="Ann" now={at(9)} />);
    expect(screen.getByText('All calm. Nothing needs you right now.')).toBeTruthy();
  });
});

describe('home feed spend', () => {
  const spend = {
    totals: { today: 1.5, yesterday: 3, month: 42.25, all: 1200 },
    series: Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, '0')}`, credits: i })),
  };

  it('renders the four numbers and hides all time when it is null', () => {
    const { rerender } = render(<HiveHome {...base} spend={spend} />);
    expect(screen.getByTestId('home-spend-today').textContent).toContain('1.5');
    expect(screen.getByTestId('home-spend-yesterday').textContent).toContain('3');
    expect(screen.getByTestId('home-spend-month').textContent).toContain('42.25');
    expect(screen.getByTestId('home-spend-all').textContent).toContain('1,200');
    rerender(<HiveHome {...base} spend={{ ...spend, totals: { ...spend.totals, all: null } }} />);
    expect(screen.queryByTestId('home-spend-all')).toBeNull();
    expect(screen.getByTestId('home-spend-today')).toBeTruthy();
  });

  it('shows a skeleton while spend is null', () => {
    render(<HiveHome {...base} spend={null} />);
    expect(screen.getByTestId('home-spend-skeleton')).toBeTruthy();
    expect(screen.queryByTestId('home-spend-chart')).toBeNull();
  });

  it('shows the day and its credits on hover and on tap', () => {
    render(<HiveHome {...base} spend={spend} />);
    const bars = screen.getAllByTestId('home-spend-bar');
    expect(bars).toHaveLength(30);
    fireEvent.mouseEnter(bars[16]);
    expect(screen.getByTestId('home-spend-tip').textContent).toMatch(/Nov 17 · 16 credits/);
    fireEvent.click(bars[3]);
    expect(screen.getByTestId('home-spend-tip').textContent).toMatch(/Nov 4 · 3 credits/);
    fireEvent.mouseLeave(screen.getByTestId('home-spend-chart'));
    expect(screen.queryByTestId('home-spend-tip')).toBeNull();
  });
});

describe('home feed cards', () => {
  it('renders an icon by kind and one plain sentence; a tap opens the target', async () => {
    const onOpenTarget = vi.fn();
    const items = [
      note(2, { kind: 'share', title: 'Mia shared a note with you', body: 'ignored', target: { app_id: 'notes', share: { id: 7 } } }),
      note(1, { kind: 'automation', body: 'The nightly backup failed', status: 'failed', target: { rule_id: 9 } }),
    ];
    render(<HiveHome {...base} feed={source([items])} onOpenTarget={onOpenTarget} now={at(10)} />);
    await waitFor(() => expect(screen.getAllByTestId('home-feed-card')).toHaveLength(2));
    const icons = screen.getAllByTestId('home-feed-icon');
    expect(icons[0].getAttribute('data-kind')).toBe('share');
    expect(icons[0].querySelector('svg')).toBeTruthy();
    expect(icons[1].className).toContain('text-danger');
    expect(screen.getByText('Mia shared a note with you')).toBeTruthy();
    expect(screen.queryByText('ignored')).toBeNull();
    expect(screen.getByText('The nightly backup failed')).toBeTruthy();
    expect(screen.getAllByText('1 h ago').length).toBe(2);
    fireEvent.click(screen.getByText('Mia shared a note with you'));
    expect(onOpenTarget).toHaveBeenCalledWith({ app_id: 'notes', share: { id: 7 }, kind: 'share' });
    fireEvent.click(screen.getByText('The nightly backup failed'));
    expect(onOpenTarget).toHaveBeenLastCalledWith({ rule_id: 9, kind: 'automation' });
  });

  it('reloads when the source says the records changed', async () => {
    const pages = [[note(1, { title: 'first' })]];
    const src = source(pages);
    render(<HiveHome {...base} feed={src} now={at(10)} />);
    await waitFor(() => expect(screen.getByText('first')).toBeTruthy());
    pages[0] = [note(2, { title: 'second' }), note(1, { title: 'first' })];
    await act(async () => { src.fire(); });
    await waitFor(() => expect(screen.getByText('second')).toBeTruthy());
    expect(src.list).toHaveBeenCalledTimes(2);
  });

  it('"Show more" passes before = the last seq', async () => {
    const first = Array.from({ length: 20 }, (_, i) => note(100 - i, { title: `n${100 - i}` }));
    const older = [note(80, { title: 'n80' }), note(79, { title: 'n79' })];
    const src = source([first, older]);
    render(<HiveHome {...base} feed={src} now={at(10)} />);
    const more = await screen.findByTestId('home-feed-more');
    fireEvent.click(more);
    await waitFor(() => expect(screen.getByText('n79')).toBeTruthy());
    expect(src.list).toHaveBeenLastCalledWith(20, { before: 81 });
    // a short page = the end of the feed
    expect(screen.queryByTestId('home-feed-more')).toBeNull();
  });

  it('shows no "Show more" for a source that answers the first page again', async () => {
    const first = Array.from({ length: 20 }, (_, i) => note(100 - i));
    const list = vi.fn(async () => ({ available: true, items: first, unseen: 0 }));
    render(<HiveHome {...base} feed={{ list, markSeen: async () => {} }} now={at(10)} />);
    fireEvent.click(await screen.findByTestId('home-feed-more'));
    await waitFor(() => expect(screen.queryByTestId('home-feed-more')).toBeNull());
    expect(screen.getAllByTestId('home-feed-card')).toHaveLength(20);
  });
});

describe('home feed sections', () => {
  it('hides each section whose prop is absent and keeps the old line', () => {
    render(<HiveHome {...base} />);
    expect(screen.queryByTestId('home-spend')).toBeNull();
    expect(screen.queryByTestId('home-feed')).toBeNull();
    expect(screen.queryByTestId('hive-waiting')).toBeNull();
    expect(screen.getByText('Everyone is resting. Tell me what to do.')).toBeTruthy();
    expect(screen.getByText(/, Ann$/)).toBeTruthy();
  });
});
