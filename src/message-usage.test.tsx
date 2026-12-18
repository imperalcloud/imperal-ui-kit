import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  HiveHome,
  MessageMetaRow,
  MessageUsage,
  readMessageMeta,
  spendCredits,
  turnFooterLine,
  nextUsage,
  usageHintLines,
  usageOfTurn,
} from './work';
import { setTextSource, tx, txCount } from './text';
import type { Resident } from './parts/components/HiveResidents';
import type { ConfirmationGate } from './parts/features/verification/types';

afterEach(() => {
  cleanup();
  setTextSource(null);
});

// the turn of the owner's report (12-18): "hi", 9,007 new + 41,129 from cache, 28 credits
const hi = { credits: 28, fresh_in: 9007, cache_read: 41129, cache_write: 0, out: 361, charged: true };

describe('MessageUsage - the price shown, the meaning in a hint', () => {
  it('shows only the credits in the visible line, no raw tokens', () => {
    render(<MessageUsage usage={hi} />);
    const trigger = screen.getByTestId('message-usage-trigger');
    expect(trigger.textContent).toBe('28 credits');
    expect(trigger.textContent).not.toMatch(/50|9,007|41|361|in |cache|out/);
    expect(screen.getByTestId('message-usage-hint').hidden).toBe(true);
  });

  it('falls back to turn_credits and says one credit in the singular', () => {
    render(<MessageUsage usage={{ turn_credits: 1 }} />);
    expect(screen.getByTestId('message-usage-trigger').textContent).toBe('1 credit');
  });

  it('spells the owner case out in plain words', () => {
    expect(usageHintLines(hi)).toEqual([
      'Charged for this answer: 28 credits',
      'The model read 50,136 tokens: 9,007 new + 41,129 from cache',
      'Cache: tokens it had seen before, charged at a much lower rate',
      'Answer length: 361 tokens',
      'Tokens measure text size, credits are what you pay.',
    ]);
  });

  it('renders hint lines only for the fields given', () => {
    expect(usageHintLines({ credits: 5 })).toEqual(['Charged for this answer: 5 credits']);
    expect(usageHintLines({ credits: 80, turn_credits: 50, function_credits: 7, service_credits: 23 })).toEqual([
      'Charged for this answer: 80 credits',
      'Model work: 50 · Functions: 7 · Service: 23',
    ]);
    // a lone model part equal to the price adds nothing
    expect(usageHintLines({ turn_credits: 12 })).toEqual(['Charged for this answer: 12 credits']);
    expect(usageHintLines({ fresh_in: 1200 })).toEqual(['The model read 1,200 tokens', 'Tokens measure text size, credits are what you pay.']);
    expect(usageHintLines({ cache_write: 4000, out: 1 })).toEqual([
      'Written to cache: 4,000 · Answer length: 1 token',
      'Tokens measure text size, credits are what you pay.',
    ]);
    render(<MessageUsage usage={{ credits: 3, kernel_credits: 1 }} />);
    const hint = screen.getByTestId('message-usage-hint');
    expect(hint.textContent).toContain('Kernel: 1');
    expect(hint.textContent).not.toMatch(/tokens|Model work|Functions|Service/);
  });

  it('marks a pending charge', () => {
    render(<MessageUsage usage={{ credits: 28, fresh_in: 10, charged: false }} />);
    expect(screen.getByTestId('message-usage-trigger').textContent).toBe(tx('usage.pending'));
    expect(screen.getByTestId('message-usage-hint').textContent).toContain('still being counted');
    expect(screen.getByTestId('message-usage-hint').textContent).not.toContain('Charged for this answer');
  });

  it('opens the hint on keyboard focus, described by it, and Esc closes it', () => {
    render(<MessageUsage usage={hi} />);
    const trigger = screen.getByTestId('message-usage-trigger');
    const hint = screen.getByTestId('message-usage-hint');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-describedby')).toBe(hint.id);
    expect(hint.getAttribute('role')).toBe('tooltip');
    act(() => trigger.focus());
    expect(hint.hidden).toBe(false);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(hint.hidden).toBe(true);
  });

  it('a tap pins the hint and a tap outside closes it', () => {
    render(<div><MessageUsage usage={hi} /><span data-testid="away">x</span></div>);
    const trigger = screen.getByTestId('message-usage-trigger');
    fireEvent.click(trigger);
    expect(screen.getByTestId('message-usage-hint').hidden).toBe(false);
    fireEvent.pointerDown(screen.getByTestId('away'));
    expect(screen.getByTestId('message-usage-hint').hidden).toBe(true);
  });

  it('renders nothing when there is no data', () => {
    const { container } = render(<MessageUsage usage={{}} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('the old exports go through the new part', () => {
  it('MessageMetaRow shows the price through MessageUsage and no raw token group', () => {
    const meta = readMessageMeta({
      id: 4211,
      model: 'anthropic/claude-sonnet',
      metadata: { charged: true, fresh_in: 9007, cache_read: 41129, cache_write: 0, out: 361, credits: 28, service_credits: 9 },
    });
    render(<MessageMetaRow meta={meta} inline />);
    const row = screen.getByTestId('message-meta-row');
    expect(row.textContent).toContain('claude-sonnet');
    expect(row.textContent).toContain('28 credits');
    expect(screen.getByTestId('message-usage-hint').textContent).toContain('The model read 50,136 tokens');
    expect(screen.getByTestId('message-usage-hint').textContent).toContain('Service: 9');
    expect(screen.getByTestId('message-usage-trigger').textContent).not.toMatch(/in |cache|write|out/);
  });

  it('MessageMetaRow with only an id has no usage part', () => {
    render(<MessageMetaRow meta={{ messageId: 'abc1ad1f3' }} inline />);
    expect(screen.queryByTestId('message-usage')).toBeNull();
    expect(screen.getByTestId('message-id').textContent).toContain('1ad1f3');
  });

  it('the agent pane: usageOfTurn feeds MessageUsage; turnFooterLine keeps its old line', () => {
    const t = (k: string) => ({ 'machine.usage_in': 'in', 'machine.usage_cache': 'cache', 'machine.usage_write': 'write', 'machine.usage_out': 'out', 'machine.usage_credits': 'cr', 'machine.usage_service': 'service', 'machine.usage_session': 'session', 'machine.usage_tokens': 'tok' })[k] ?? k;
    const evt = { type: 'usage', charged: true, tokens: 50497, credits: 28, fresh_in: 9007, cache_read: 41129, cache_write: 0, out: 361, service_credits: 0 };
    const u = nextUsage(evt, { tokens: 0, credits: 0 });
    const data = usageOfTurn(evt, u);
    expect(data).toMatchObject({ credits: 28, fresh_in: 9007, cache_read: 41129, out: 361, charged: true });
    expect(turnFooterLine(evt, u, t)).toBe('in 9k · cache 41.1k · write 0 · out 361 · 28 cr');
    expect(usageOfTurn({ type: 'usage', tokens: 10 }, u)).toBeNull();
    render(<MessageUsage usage={data!} />);
    expect(screen.getByTestId('message-usage-trigger').textContent).toBe('28 credits');
  });
});

// ---------------------------------------------------------------- the home (v0.14.1 additions)

const gate = (id: string): ConfirmationGate => ({ confirmation_id: id, tool_name: 'send_mail', summary: `gate ${id}` }) as unknown as ConfirmationGate;
const agent = (id: string, movedAt: number, extra: Partial<Resident> = {}): Resident => ({
  id,
  name: `Agent ${id}`,
  kind: 'agent',
  state: 'wait',
  line: `question of ${id}, a long line that goes on and on`,
  movedAt,
  ...extra,
});

describe('home: order, compact waiting, units, billing button', () => {
  const spend = { totals: { today: 13157, yesterday: 1, month: 2, all: null }, series: [] };

  it('puts the spend above what waits, and the feed last', () => {
    render(<HiveHome userName="Ann" residents={[agent('a', 1)]} gates={[]} spend={spend} />);
    const home = screen.getByTestId('hive-home');
    const spendEl = screen.getByTestId('home-spend');
    const waitEl = screen.getByTestId('hive-waiting');
    expect(spendEl.compareDocumentPosition(waitEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(home.contains(spendEl)).toBe(true);
  });

  it('shows the 2 most urgent cards, then "Show all N"; one line each; reply box on tap', () => {
    const reply = vi.fn((id: string) => <div data-testid={`reply-${id}`} />);
    render(
      <HiveHome
        userName="Ann"
        residents={[agent('late', 300, { sessionId: 's-late' }), agent('early', 100, { sessionId: 's-early' })]}
        gates={[gate('g1')]}
        renderReplyBox={reply}
      />
    );
    // the gate first, then the agent that waited longest; the third hides behind the button
    expect(screen.getAllByTestId('hive-waiting-card').map((c) => c.textContent)).toEqual([expect.stringContaining('Agent early')]);
    const all = screen.getByTestId('hive-waiting-all');
    expect(all.textContent).toBe('Show all 3');
    expect(screen.getByTestId('hive-waiting-line').className).toContain('truncate');
    expect(screen.queryByTestId('reply-s-early')).toBeNull();
    fireEvent.click(screen.getByTestId('hive-waiting-answer'));
    expect(screen.getByTestId('reply-s-early')).toBeTruthy();
    fireEvent.click(all);
    expect(screen.getAllByTestId('hive-waiting-card')).toHaveLength(2);
    expect(screen.getByTestId('hive-waiting-all').textContent).toBe('Show fewer');
  });

  it('has no "Show all" for 2 or fewer', () => {
    render(<HiveHome userName="Ann" residents={[agent('a', 1), agent('b', 2)]} gates={[]} />);
    expect(screen.queryByTestId('hive-waiting-all')).toBeNull();
    expect(screen.getAllByTestId('hive-waiting-card')).toHaveLength(2);
  });

  it('says the unit with every spend number', () => {
    expect(spendCredits(13157)).toBe('13,157 credits');
    expect(spendCredits(1)).toBe('1 credit');
    render(<HiveHome userName="Ann" residents={[]} gates={[]} spend={spend} />);
    expect(screen.getByTestId('home-spend-today').textContent).toContain('13,157 credits');
    expect(screen.getByTestId('home-spend-yesterday').textContent).toContain('1 credit');
  });

  it('opens billing from the spend block only when spend.onOpen is set', () => {
    const { rerender } = render(<HiveHome userName="Ann" residents={[]} gates={[]} spend={spend} />);
    expect(screen.queryByTestId('home-spend-open')).toBeNull();
    const onOpen = vi.fn();
    rerender(<HiveHome userName="Ann" residents={[]} gates={[]} spend={{ ...spend, onOpen }} />);
    const block = screen.getByTestId('home-spend-open');
    expect(block.getAttribute('role')).toBe('button');
    expect(block.getAttribute('tabindex')).toBe('0');
    expect(block.getAttribute('title')).toBe('Open billing');
    expect(block.className).toContain('focus-ring');
    fireEvent.click(block);
    fireEvent.keyDown(block, { key: 'Enter' });
    fireEvent.keyDown(block, { key: ' ' });
    expect(onOpen).toHaveBeenCalledTimes(3);
  });
});

describe('a host answer that is only the key with a form counts as missing', () => {
  it('txCount and tx fall back to the kit text', () => {
    setTextSource({
      locale: 'en',
      t: (key) => key,
      tCount: (key, count) => `${key}.${count === 1 ? 'one' : 'other'}`,
    });
    expect(txCount('homeFeed.spend_credits', 5, { count: '5' })).toBe('5 credits');
    expect(tx('usage.pending')).toBe('charging…');
    setTextSource({ locale: 'en', t: (key) => `${key}.other` });
    expect(tx('usage.pending')).toBe('charging…');
    setTextSource({ locale: 'en', t: (key) => key, tCount: () => '7 Kredite' });
    expect(txCount('usage.credits', 7)).toBe('7 Kredite');
  });
});
