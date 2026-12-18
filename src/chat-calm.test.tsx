import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ANSWER_COLUMN, CHAT_COLUMN, ChatBubble, UnifiedPromptComposer } from './work';
import { ProjectRow } from './shell';

afterEach(cleanup);

// role goes in by spread: jsx-a11y/aria-role reads a role prop written in JSX as an ARIA role
const user = { role: 'user' as const };
const answer = { role: 'assistant' as const };

describe('a calm chat (0.13.0)', () => {
  it('exports one 700 px chat column and the composer stands on it', () => {
    expect(CHAT_COLUMN).toBe('mx-auto w-full max-w-[700px]');
    const { container } = render(<UnifiedPromptComposer value="" onChange={() => {}} onSubmit={() => {}} placeholder="Ask" />);
    const inner = container.querySelector('[data-composer-mode] > div') as HTMLElement;
    for (const c of CHAT_COLUMN.split(' ')) expect(inner.className).toContain(c);
    expect(inner.className).not.toContain('max-w-3xl');
  });

  it('exports the answer column: the whole chat column', () => {
    expect(ANSWER_COLUMN).toContain('w-full');
    expect(ANSWER_COLUMN).not.toMatch(/max-w-/);
  });

  it('an answer has no bubble frame', () => {
    const { container } = render(<ChatBubble {...answer} content="Plain **answer**" />);
    const body = container.querySelector('[data-bubble="answer"]') as HTMLElement;
    expect(body).not.toBeNull();
    expect(body.className).not.toMatch(/\bborder\b|\bbg-|rounded-/);
    expect(body.className).toContain('text-body');
    expect(body.parentElement?.className).toContain(ANSWER_COLUMN);
  });

  it("the person's message is a quiet bubble: the sidebar's dark blue tint, not bright primary", () => {
    const { container } = render(<ChatBubble {...user} content="Hello" />);
    const body = container.querySelector('[data-bubble="user"]') as HTMLElement;
    expect(body.className).toContain('bg-primary/25');
    expect(body.className).toContain('text-body');
    expect(body.className).not.toMatch(/\bbg-primary(?!\/)|text-on-primary/);
  });

  it('a Markdown table in an answer sits in a sideways-scroll wrapper', () => {
    const { container } = render(<ChatBubble {...answer} content={'| a | b |\n|---|---|\n| 1 | 2 |'} />);
    const table = container.querySelector('.imp-ui-markdown table') as HTMLElement;
    expect(table).not.toBeNull();
    expect(table.parentElement?.className).toContain('overflow-x-auto');
  });
});

describe('the + menu of a project row (0.13.0)', () => {
  const items = () => screen.getAllByRole('menuitem').map((i) => i.textContent);
  it('with onAddExisting: New agent, New chat, a separator, Add existing', () => {
    let added = 0;
    render(<ProjectRow id="p1" name="Kernel" onSelect={() => {}} onNewAgent={() => {}} onNewChat={() => {}} onAddExisting={() => { added += 1; }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New in this project' }));
    expect(items()).toEqual(['New agent in the project folder', 'New chat', 'Add existing…']);
    const menu = screen.getByRole('menu');
    const kids = [...menu.children].map((c) => c.getAttribute('role'));
    expect(kids).toEqual(['menuitem', 'menuitem', 'separator', 'menuitem']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Add existing…' }));
    expect(added).toBe(1);
  });
  it('without it: no separator, no Add existing', () => {
    render(<ProjectRow id="p1" name="Kernel" onSelect={() => {}} onNewAgent={() => {}} onNewChat={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'New in this project' }));
    expect(items()).toEqual(['New agent in the project folder', 'New chat']);
    expect(screen.queryByRole('separator')).toBeNull();
  });
});
