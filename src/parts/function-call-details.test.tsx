import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FunctionCallRow, AgentActivityGroup } from './components/FunctionCallBlock';

afterEach(cleanup);

describe('FunctionCallRow details on demand', () => {
  it('asks once on the first open, shows loading, then the details', async () => {
    let done!: (d: { args?: Record<string, unknown>; output?: string }) => void;
    const loadDetails = vi.fn(() => new Promise<{ args?: Record<string, unknown>; output?: string }>((r) => { done = r; }));
    render(<FunctionCallRow call={{ id: 'c', tool: 'bash', ok: true, loadDetails }} />);
    expect(loadDetails).not.toHaveBeenCalled();
    const head = screen.getByRole('button');
    fireEvent.click(head);
    expect(loadDetails).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('function-call-details-loading')).toBeTruthy();
    done({ args: { command: 'ls -la' }, output: 'total 0' });
    expect(await screen.findByText('total 0')).toBeTruthy();
    expect(screen.getByText('ls -la')).toBeTruthy();
    fireEvent.click(head);
    fireEvent.click(head);
    expect(loadDetails).toHaveBeenCalledTimes(1);
  });

  it('a failed fetch shows the error line', async () => {
    const loadDetails = vi.fn(() => Promise.reject(new Error('gone')));
    render(<FunctionCallRow call={{ id: 'c', tool: 'bash', ok: true, loadDetails }} terminal />);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByTestId('function-call-details-failed')).toBeTruthy();
  });

  it('without loadDetails a call with no details stays closed as today', () => {
    render(<FunctionCallRow call={{ id: 'c', tool: 'bash', ok: true }} />);
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('the activity group passes loadDetails through to the row', async () => {
    const loadDetails = vi.fn(async () => ({ output: 'from host' }));
    render(<AgentActivityGroup entries={[{ id: 'e', kind: 'tool', tool: 'bash', ok: true, loadDetails }]} defaultOpen />);
    const rows = screen.getAllByTestId('function-call-card');
    fireEvent.click(rows[0].querySelector('button')!);
    expect(await screen.findByText('from host')).toBeTruthy();
    expect(loadDetails).toHaveBeenCalledTimes(1);
  });
});
