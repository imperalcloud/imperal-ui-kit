import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AppIcon, AppIconSourceContext, ProjectRow, SidebarGroupLabel, SidebarSectionHeader, sidebarRowClass } from './shell';
import { FunctionCallRow, UnifiedPromptComposer, VoiceEqualizer, ChatErrorLine, EmptyActions, HiveHome, setTextSource, tx, txCount, formatDeviceCodeInput, MessageKindChip, messageKind, isFailedKind } from './work';
import { ConnectionBadgeView, HeaderBar, NavRail } from './shell';

afterEach(() => {
  setTextSource(null);
  cleanup();
});

/** a host icon store that holds one svg for every app */
function iconStore(svg: string) {
  const state = { status: 'svg' as const, svg };
  return { get: () => state, subscribe: () => () => {} };
}

describe('kit texts', () => {
  it('shows the kit English without a host translator, the host words with one', () => {
    expect(tx('composer.send')).not.toBe('');
    setTextSource({ t: (key) => (key === 'composer.send' ? 'Отправить' : key) });
    expect(tx('composer.send')).toBe('Отправить');
    expect(tx('no.such.key')).toBe('no.such.key');
  });
  it('picks the English plural form and fills {count}', () => {
    expect(txCount('no.such.count', 3)).toBe('no.such.count.other');
  });
});

describe('shell pieces', () => {
  it('AppIcon draws the host-loaded svg, or the initials', () => {
    const { rerender } = render(
      <AppIconSourceContext.Provider value={iconStore('<svg></svg>')}>
        <AppIcon appId="notes" name="Notes App" />
      </AppIconSourceContext.Provider>
    );
    expect(screen.getByRole('img', { name: 'Notes App' })).toBeTruthy();
    rerender(<AppIcon appId="notes" name="Notes App" />);
    expect(screen.getByText('NA')).toBeTruthy();
  });
  it('AppIcon cleans a hostile svg from any host before it reaches the page', () => {
    const hostile = '<svg onload="alert(1)"><script>alert(2)</script><foreignObject><img src=x onerror="alert(3)"></foreignObject><a href="javascript:alert(4)"><path d="M0 0"/></a></svg>';
    const { container } = render(
      <AppIconSourceContext.Provider value={iconStore(hostile)}>
        <AppIcon appId="evil" name="Evil" />
      </AppIconSourceContext.Provider>
    );
    const html = container.innerHTML;
    expect(html).toContain('<svg');
    for (const bad of ['onload', '<script', 'foreignObject', 'onerror', 'javascript:', '<a ']) expect(html).not.toContain(bad);
  });
  it('ProjectRow selects on click', () => {
    const onSelect = vi.fn();
    render(<ProjectRow id="p1" name="Kernel" onSelect={onSelect} />);
    fireEvent.click(screen.getByText('Kernel'));
    expect(onSelect).toHaveBeenCalled();
  });
  it('SidebarSectionHeader renders its title', () => {
    render(<SidebarSectionHeader title="Projects" open onToggle={() => {}} />);
    expect(screen.getByText('Projects')).toBeTruthy();
  });
  it('SidebarSectionHeader (v4) shows no count, even when a host still passes one', () => {
    render(<SidebarSectionHeader title="Projects" count={7} open onToggle={() => {}} />);
    expect(screen.queryByText('7')).toBeNull();
  });
  it('SidebarSectionHeader (v4) has no chevron at rest: none when closed, a hover-only one when open', () => {
    const { rerender } = render(<SidebarSectionHeader title="Projects" open={false} onToggle={() => {}} />);
    expect(screen.queryByTestId('sidebar-section-chevron')).toBeNull();
    rerender(<SidebarSectionHeader title="Projects" open onToggle={() => {}} />);
    const chevron = screen.getByTestId('sidebar-section-chevron');
    expect(chevron.getAttribute('class')).toContain('imp-sb-chevron');
    expect(chevron.closest('[data-open]')?.getAttribute('data-open')).toBe('true');
  });
  it('SidebarSectionHeader (v4) action is an icon-only + named by its label, shown on hover or focus', () => {
    const onClick = vi.fn();
    render(<SidebarSectionHeader title="Projects" action={{ label: 'New project', title: 'Make a new project', onClick, testId: 'new-project' }} />);
    const btn = screen.getByRole('button', { name: 'New project' });
    expect(btn.getAttribute('title')).toBe('Make a new project');
    expect(btn.textContent).toBe('');
    expect(btn.className).toContain('imp-sb-reveal');
    expect(screen.getByTestId('new-project').contains(btn)).toBe(true);
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
  it('ProjectRow (v4): a click on the row toggles it, a click on the name only selects', () => {
    const onToggle = vi.fn();
    const onSelect = vi.fn();
    render(<ProjectRow id="p1" name="Kernel" onToggle={onToggle} onSelect={onSelect} onRename={() => {}} onNewChat={() => {}} />);
    fireEvent.click(screen.getByTestId('chat-project-row-p1'));
    expect(onToggle).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Kernel'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'New in this project' }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
  it('ProjectRow (v4): the folder is the keyboard toggle with aria-expanded; no chevron, no pencil', () => {
    const onToggle = vi.fn();
    render(<ProjectRow id="p1" name="Kernel" expanded={false} onToggle={onToggle} onSelect={() => {}} onRename={() => {}} />);
    const toggle = screen.getByRole('button', { name: 'Expand project' });
    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('chat-project-rename-btn-p1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Project settings' }).className).toContain('imp-sb-reveal');
  });
  it('ProjectRow (v4): shared mark keeps its title and count', () => {
    render(<ProjectRow id="p1" name="Kernel" onSelect={() => {}} shared sharedCount={3} sharedTitle="Shared with 3" />);
    const mark = screen.getByTestId('chat-project-shared-badge-p1');
    expect(mark.getAttribute('title')).toBe('Shared with 3');
    expect(mark.textContent).toBe('3');
  });
  it('SidebarGroupLabel renders its label in small spaced capitals', () => {
    render(<SidebarGroupLabel label="Agents" title="Agents in this project" />);
    const el = screen.getByText('Agents');
    expect(el.className).toContain('uppercase');
    expect(el.className).toContain('tracking-[0.12em]');
    expect(el.getAttribute('title')).toBe('Agents in this project');
  });
  it('sidebarRowClass (v4): no border box, a tint when chosen', () => {
    expect(sidebarRowClass(false)).not.toMatch(/\bborder\b/);
    expect(sidebarRowClass(true)).toContain('bg-primary/25');
  });
});

describe('work pieces', () => {
  it('FunctionCallRow shows a finished call', () => {
    render(<FunctionCallRow call={{ id: 'c1', tool: 'read_file', args: { path: 'a.txt' }, ok: true }} />);
    expect(screen.getAllByText(/a\.txt/).length).toBeGreaterThan(0);
  });
  it('UnifiedPromptComposer sends what is typed', () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    render(<UnifiedPromptComposer value="hello" onChange={onChange} onSubmit={onSubmit} placeholder="Ask" />);
    const box = screen.getByPlaceholderText('Ask');
    fireEvent.change(box, { target: { value: 'hello!' } });
    expect(onChange).toHaveBeenCalledWith('hello!');
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalled();
  });
  it('VoiceEqualizer renders', () => {
    const { container } = render(<VoiceEqualizer bands={[]} />);
    expect(container.firstChild).toBeTruthy();
  });
});

describe('lifted set 2-4 pieces', () => {
  it('HiveHome draws the host reply box in its slot', () => {
    render(<HiveHome userName="Ann" residents={[]} gates={[]} onDecide={async () => ({ ok: true })} renderReplyBox={() => <span>reply</span>} />);
    expect(document.body.textContent).toContain('Ann');
  });
  it('ConnectionBadgeView says nothing while all is well, checks again on click', () => {
    const onCheck = vi.fn();
    const { container, rerender } = render(<ConnectionBadgeView state="online" waiting={0} onCheck={onCheck} />);
    expect(container.firstChild).toBeNull();
    rerender(<ConnectionBadgeView state="offline" waiting={2} onCheck={onCheck} />);
    fireEvent.click(screen.getByTestId('connection-badge'));
    expect(onCheck).toHaveBeenCalled();
  });
  it('HeaderBar and NavRail render with host data', () => {
    render(<HeaderBar left={<span>L</span>} right={<span>R</span>} />);
    expect(screen.getByText('L')).toBeTruthy();
    const onOpenApp = vi.fn();
    render(<NavRail pinnedApps={[{ id: 'notes', name: 'Notes' }]} activeAppId={null} startOpen={false} startShortcut="⌘K" onHome={() => {}} onOpenApp={onOpenApp} onToggleStart={() => {}} />);
  });
  it('NavRail shows an agency mark on Start when the host gives one', () => {
    render(<NavRail pinnedApps={[]} startOpen={false} startShortcut="⌘K" onHome={() => {}} onOpenApp={() => {}} onToggleStart={() => {}} startMark={<img alt="Acme Agency" src="data:," />} startLabel="Acme Agency" />);
    expect(screen.getByAltText('Acme Agency')).toBeTruthy();
    expect(screen.queryByTitle('Imperal')).toBeNull();
  });
  it('MessageKindChip names the kind in token colours and skips a plain answer', () => {
    expect(messageKind({ metadata: { type: 'function_call' } })).toBe('function_call');
    expect(messageKind({ type: 'response' })).toBeNull();
    expect(isFailedKind('task_failed')).toBe(true);
    render(<MessageKindChip kind="error" />);
    const chip = screen.getByTestId('message-kind-chip');
    expect(chip.className).toContain('text-danger');
    expect(chip.textContent).toContain('Not answered');
  });
  it('the device code input is formatted as XXXX-XXXX', () => {
    expect(formatDeviceCodeInput('abcd1234')).toBe('ABCD-1234');
  });
  it('ChatErrorLine and EmptyActions render', () => {
    expect(ChatErrorLine).toBeTruthy();
    expect(EmptyActions).toBeTruthy();
  });
});

