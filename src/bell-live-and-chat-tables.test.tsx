import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { NotificationBell, type BellSource } from './shell';
import { ChatBubble } from './work';

afterEach(cleanup);

const answer = { role: 'assistant' as const };

function makeSource(extra: Pick<BellSource, 'subscribe'> = {}) {
  return {
    list: vi.fn(async () => ({ available: true, unseen: 0, items: [] })),
    markSeen: vi.fn(async () => ({})),
    ...extra,
  };
}

describe('the bell follows a live source (0.13.1)', () => {
  it('subscribes, reloads on each change and cleans up on unmount', async () => {
    let fire: (() => void) | null = null;
    const cleanupFn = vi.fn();
    const subscribe = vi.fn((onChange: () => void) => {
      fire = onChange;
      return cleanupFn;
    });
    const source = makeSource({ subscribe });
    const { unmount } = render(<NotificationBell source={source} soundOn={false} onToggleSound={() => {}} />);
    await act(async () => {});
    expect(subscribe).toHaveBeenCalledTimes(1);
    const before = source.list.mock.calls.length;
    await act(async () => {
      fire?.();
    });
    expect(source.list.mock.calls.length).toBe(before + 1);
    expect(cleanupFn).not.toHaveBeenCalled();
    unmount();
    expect(cleanupFn).toHaveBeenCalledTimes(1);
  });

  it('a new source cleans up the old subscription and subscribes again', async () => {
    const cleanA = vi.fn();
    const cleanB = vi.fn();
    const a = makeSource({ subscribe: vi.fn(() => cleanA) });
    const b = makeSource({ subscribe: vi.fn(() => cleanB) });
    const { rerender, unmount } = render(<NotificationBell source={a} soundOn={false} onToggleSound={() => {}} />);
    await act(async () => {});
    rerender(<NotificationBell source={b} soundOn={false} onToggleSound={() => {}} />);
    await act(async () => {});
    expect(cleanA).toHaveBeenCalledTimes(1);
    expect(b.subscribe).toHaveBeenCalledTimes(1);
    unmount();
    expect(cleanB).toHaveBeenCalledTimes(1);
  });

  it('without subscribe the bell loads once and polls as before', async () => {
    vi.useFakeTimers();
    try {
      const source = makeSource();
      render(<NotificationBell source={source} soundOn={false} onToggleSound={() => {}} />);
      await act(async () => {});
      expect(source.list).toHaveBeenCalledTimes(1);
      await act(async () => {
        vi.advanceTimersByTime(30_000);
      });
      expect(source.list).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('action="seen" clears badge immediately and reloads silently without playing sound', async () => {
    let fire: ((event?: { action?: string; all?: boolean; unseen?: number }) => void) | null = null;
    let currentUnseen = 2;
    let currentItems = [
      { id: 'n2', timestamp: '2026-12-26T17:02:00Z', message: 'Second alert', extension_id: 'system', channel: 'bell', chips: [] },
      { id: 'n1', timestamp: '2026-12-26T17:01:00Z', message: 'First alert', extension_id: 'system', channel: 'bell', chips: [] },
    ];
    const onNewArrived = vi.fn();
    const onUnseenChange = vi.fn();
    const source: BellSource = {
      list: vi.fn(async () => ({ available: true, unseen: currentUnseen, items: currentItems })),
      markSeen: vi.fn(async () => ({})),
      onNewArrived,
      onUnseenChange,
      subscribe: vi.fn((onChange) => {
        fire = onChange;
        return () => {};
      }),
    };

    render(<NotificationBell source={source} soundOn={true} onToggleSound={() => {}} />);
    await act(async () => {});
    expect(onUnseenChange).toHaveBeenLastCalledWith(2);
    expect(onNewArrived).not.toHaveBeenCalled();

    // Another device marks everything seen (and removes the top item, shifting the list top)
    currentUnseen = 0;
    currentItems = [
      { id: 'n1', timestamp: '2026-12-26T17:01:00Z', message: 'First alert', extension_id: 'system', channel: 'bell', chips: [] },
    ];
    await act(async () => {
      fire?.({ action: 'seen', all: true, unseen: 0 });
    });
    expect(onUnseenChange).toHaveBeenLastCalledWith(0);
    expect(onNewArrived).not.toHaveBeenCalled();

    // A genuinely new unseen notification DOES trigger sound
    currentUnseen = 1;
    currentItems = [
      { id: 'n3', timestamp: '2026-12-26T17:03:00Z', message: 'Brand new alert', extension_id: 'system', channel: 'bell', chips: [] },
      ...currentItems,
    ];
    await act(async () => {
      fire?.({ action: 'added' });
    });
    expect(onUnseenChange).toHaveBeenLastCalledWith(1);
    expect(onNewArrived).toHaveBeenCalledTimes(1);
  });
});

describe('calm chat tables and inline code (0.13.1)', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(resolve(here, './work.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (selector: string) => {
    const i = css.indexOf(`${selector} {`);
    expect(i, selector).toBeGreaterThanOrEqual(0);
    return css.slice(i, css.indexOf('}', i));
  };

  it('no Markdown rule breaks words letter by letter', () => {
    expect(css).not.toMatch(/word-break:\s*break-all|overflow-wrap:\s*anywhere|table-layout:\s*fixed/);
  });

  it('chat cells keep whole words and the table scrolls instead of crushing columns', () => {
    const cells = rule('.imp-ui-markdown .imp-markdown td');
    for (const d of ['word-break: normal', 'overflow-wrap: normal', 'hyphens: none', 'min-width: 4em', 'padding: 8px 12px']) {
      expect(cells).toContain(d);
    }
    const table = rule('.imp-ui-markdown .imp-markdown table');
    expect(table).toContain('width: auto');
    expect(table).toContain('min-width: 100%');
    expect(table).toContain('tabular-nums');
    const th = rule('.imp-ui-markdown .imp-markdown th');
    expect(th).toContain('white-space: nowrap');
    expect(th).toContain('font-weight: 600');
  });

  it('the wrapper and the header draw no frame or fill', () => {
    const wrap = rule('.imp-ui-markdown .imp-markdown div:has(> table)');
    expect(wrap).toContain('border: none');
    expect(wrap).toContain('border-radius: 0');
    expect(wrap).toContain('overflow-x: auto');
    expect(rule('.imp-ui-markdown .imp-markdown tr')).toContain('background: transparent');
  });

  it('inline code is a soft tint; inside a link it is underlined link text', () => {
    const code = rule('.imp-ui-markdown .imp-markdown :not(pre) > code');
    expect(code).toContain('color-mix(in oklch, var(--imp-color-text) 6%, transparent)');
    expect(code).toContain('color: inherit');
    expect(code).toContain('border: none');
    expect(code).toContain('border-radius: 4px');
    expect(code).toContain('font-size: 0.9em');
    const linked = rule('.imp-ui-markdown .imp-markdown a code');
    expect(linked).toContain('background: none');
    expect(linked).toContain('text-decoration: underline');
    expect(linked).toContain('color: inherit');
  });

  it('a chat table renders inside the scrolling wrapper the rules target', () => {
    const { container } = render(<ChatBubble {...answer} content={'| ID | Priority |\n|---|---|\n| 12345 | High |'} />);
    const table = container.querySelector('.imp-ui-markdown .imp-markdown div > table') as HTMLElement;
    expect(table).not.toBeNull();
    expect(table.parentElement?.className).toContain('overflow-x-auto');
  });
});
