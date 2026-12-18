import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AgentMessageCard, ChatBubble, copyMessage, messageClipboardHtml, messageClipboardText } from './work';

// role goes in by spread: jsx-a11y/aria-role reads a role prop written in JSX as an ARIA role
const user = { role: 'user' as const };
const answer = { role: 'assistant' as const };

class FakeClipboardItem {
  constructor(public items: Record<string, Blob>) {}
  get types() {
    return Object.keys(this.items);
  }
}

const blobText = (b: Blob) =>
  new Promise<string>((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.readAsText(b);
  });

let write: ReturnType<typeof vi.fn>;
let writeText: ReturnType<typeof vi.fn>;

function installClipboard(withWrite: boolean) {
  write = vi.fn(() => Promise.resolve());
  writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: withWrite ? { write, writeText } : { writeText },
  });
  if (withWrite) vi.stubGlobal('ClipboardItem', FakeClipboardItem);
  else vi.stubGlobal('ClipboardItem', undefined);
}

beforeEach(() => installClipboard(true));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const MD = '# Plan\n\nThis is **bold** and *soft* [L1 read], see [docs](https://example.org).\r\n\n- one\n- two [unchecked]\n\n`x = 1`\n\n```ts\nconst a = 1;\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |\n';

describe('message actions under the message (0.13.2)', () => {
  it('the row is rendered below the bubble, not absolutely over it', () => {
    const { container } = render(<ChatBubble {...answer} content="Hello" onSpeak={() => {}} footer={<span>12:00</span>} />);
    const bubble = container.querySelector('[data-bubble="answer"]') as HTMLElement;
    const row = container.querySelector('[data-message-actions]') as HTMLElement;
    expect(row).not.toBeNull();
    expect(bubble.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bubble.contains(row)).toBe(false);
    expect(container.innerHTML).not.toMatch(/\babsolute\b|-top-3|shadow-md/);
    // order: copy, read aloud, then the host's footer in the same row
    const buttons = row.querySelectorAll('button');
    expect(buttons[0].getAttribute('data-action')).toBe('copy');
    expect(buttons[1].getAttribute('data-action')).toBe('speak');
    expect(row.textContent).toContain('12:00');
    expect(row.className).toContain('min-h-6');
  });

  it('hides by opacity only, stays in sight on the last answer and on touch', () => {
    const { container, rerender } = render(<ChatBubble {...answer} content="Hi" />);
    const tools = () => (container.querySelector('[data-message-actions]') as HTMLElement).firstElementChild as HTMLElement;
    expect(tools().className).toContain('opacity-0');
    expect(tools().className).toContain('group-hover:opacity-100');
    expect(tools().className).toContain('group-focus-within:opacity-100');
    expect(tools().className).toContain('[@media(hover:none)]:opacity-100');
    expect(tools().className).not.toMatch(/\bhidden\b/);
    rerender(<ChatBubble {...answer} content="Hi" isLast />);
    expect(tools().className).toContain('opacity-100');
    expect(tools().className).not.toContain('opacity-0');
  });

  it("the person's row is right-aligned under the bubble", () => {
    const { container } = render(<ChatBubble {...user} content="Hello" />);
    const row = container.querySelector('[data-message-actions]') as HTMLElement;
    expect(row.className).toContain('justify-end');
  });

  it('shows the copied feedback for 1.5 s, politely announced', async () => {
    vi.useFakeTimers();
    render(<ChatBubble {...answer} content="Hello **there**" />);
    const btn = screen.getByRole('button', { name: 'Copy' });
    await act(async () => {
      fireEvent.click(btn);
    });
    const live = btn.querySelector('[aria-live="polite"]') as HTMLElement;
    expect(live.textContent).toBe('Copied');
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(live.textContent).toBe('');
  });

  it("the person's message copies plain text only, without the attachment chip", async () => {
    render(<ChatBubble {...user} content="My **note**" extra={<span>report.pdf</span>} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(write).not.toHaveBeenCalled();
    expect(writeText).toHaveBeenCalledWith('My **note**');
  });

  it('an agent message copies through the same helper', async () => {
    render(<AgentMessageCard content="Hello from the agent" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(write).toHaveBeenCalledTimes(1);
  });
});

describe('copyMessage: a copy that pastes clean', () => {
  it('writes one item with text/html and text/plain', async () => {
    expect(await copyMessage(MD)).toBe(true);
    expect(write).toHaveBeenCalledTimes(1);
    const [items] = write.mock.calls[0] as [FakeClipboardItem[]];
    expect(items).toHaveLength(1);
    expect(items[0].types.sort()).toEqual(['text/html', 'text/plain']);
    const plain = await blobText(items[0].items['text/plain']);
    expect(plain).toBe(messageClipboardText(MD));
    expect(plain).not.toMatch(/\[L1 read\]|\[unchecked\]|\r/);
    const html = await blobText(items[0].items['text/html']);
    expect(html).toContain('<h1>Plan</h1>');
  });

  it('falls back to plain text where ClipboardItem is missing', async () => {
    installClipboard(false);
    expect(await copyMessage(MD)).toBe(true);
    expect(writeText).toHaveBeenCalledWith(messageClipboardText(MD));
  });

  it('falls back to plain text when the rich write is refused', async () => {
    write.mockImplementationOnce(() => Promise.reject(new Error('denied')));
    expect(await copyMessage('Hi')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('Hi');
  });

  it('plainOnly writes plain text alone', async () => {
    await copyMessage('a **b**', { plainOnly: true });
    expect(write).not.toHaveBeenCalled();
    expect(writeText).toHaveBeenCalledWith('a **b**');
  });

  it('the html keeps the structure and carries no claim marks, classes, data-* or buttons', () => {
    const html = messageClipboardHtml(MD);
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>soft</em>');
    expect(html).toContain('<a href="https://example.org">docs</a>');
    expect(html).toMatch(/<ul>\s*<li>one<\/li>/);
    expect(html).toContain('<code>x = 1</code>');
    expect(html).toMatch(/<pre><code>const a = 1;\s*<\/code><\/pre>/);
    expect(html).toContain('<table>');
    expect(html).not.toMatch(/\[L1 read\]|\[unchecked\]/);
    expect(html).not.toMatch(/\sclass=|\sdata-|\sstyle=|<button|<svg/);
  });

  it('the plain text is trimmed with \\n line ends', () => {
    expect(messageClipboardText('  a [L3 checked]\r\nb  ')).toBe('a\nb');
  });
});
