import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OUTCOME_MS,
  SignInRequestCard,
  UnifiedSecurityCenter,
  type SignInRequest,
  type UnifiedSecurityCenterProps,
} from './components/UnifiedSecurityCenter';
import type { ActiveSession } from './features/verification/types';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const ok = async () => ({ ok: true });

function renderCenter(sessions: ActiveSession[], extra: Partial<UnifiedSecurityCenterProps> = {}) {
  return render(
    <UnifiedSecurityCenter
      confirmations={[]}
      sessions={sessions}
      pendingGateId={null}
      pendingSessionId={null}
      revokingOthers={false}
      approvingDevice={false}
      denyingDevice={false}
      onDecideConfirmation={ok}
      onApproveDeviceCode={ok}
      onDenyDeviceCode={ok}
      onRevokeSession={ok}
      onRevokeOtherSessions={ok}
      {...extra}
    />
  );
}

const request: SignInRequest = {
  request_id: 'sr-1',
  client_kind: 'desktop',
  device_name: 'Work Mac',
  os_name: 'macOS',
  os_version: '15.2',
  app_version: '1.4.0',
  ip: '198.51.100.23',
  created_at: new Date(Date.now() - 60_000).toISOString(),
  expires_in: 600,
};

describe('SignInRequestCard (0.11.0)', () => {
  it('shows who asks, platform, app, address, start and minutes left, and never a code', () => {
    // even if a code slipped into the payload, the card must not show it
    const leaky = { ...request, user_code: 'LEAK-1234' } as SignInRequest;
    render(<SignInRequestCard request={leaky} onApprove={vi.fn()} onDeny={vi.fn()} />);
    const card = screen.getByTestId('sign-in-request-sr-1');
    expect(card.textContent).toContain('A computer that calls itself "Work Mac" asks to sign in to your account');
    const facts = screen.getByTestId('sign-in-facts-sr-1').textContent ?? '';
    expect(facts).toContain('Platform: macOS 15.2');
    expect(facts).toContain('App: desktop 1.4.0');
    expect(facts).toContain('Address: 198.51.100.23');
    expect(facts).toContain('Sign-in started:');
    expect(screen.getByTestId('sign-in-left-sr-1').textContent).toBe('9 min left to approve');
    const field = screen.getByLabelText('Code shown on the new computer') as HTMLInputElement;
    expect(field.value).toBe('');
    expect(card.textContent).not.toContain('LEAK-1234');
    expect(card.innerHTML).not.toContain('LEAK-1234');
  });

  it('names an unnamed computer plainly and leaves out absent facts', () => {
    render(<SignInRequestCard request={{ request_id: 'sr-2' }} onApprove={vi.fn()} />);
    expect(screen.getByTestId('sign-in-request-sr-2').textContent).toContain('A new computer asks to sign in to your account');
    expect(screen.queryByTestId('sign-in-facts-sr-2')).toBeNull();
    expect(screen.queryByTestId('sign-in-left-sr-2')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deny the sign-in' })).toBeNull();
  });

  it('keeps Approve off until a code is typed, then gives this request and the typed code to onApprove', async () => {
    const onApprove = vi.fn(async () => {});
    render(<SignInRequestCard request={request} onApprove={onApprove} />);
    const approve = screen.getByRole('button', { name: 'Approve the sign-in' }) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: '   ' } });
    expect(approve.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: ' WDJB-MJHT ' } });
    expect(approve.disabled).toBe(false);
    await act(async () => { fireEvent.click(approve); });
    expect(onApprove).toHaveBeenCalledTimes(1);
    // the approval names the request the card shows: the gateway refuses a code of another request
    expect(onApprove).toHaveBeenCalledWith('sr-1', 'WDJB-MJHT');
  });

  it('shows busy while approving', async () => {
    let finish: () => void = () => {};
    const onApprove = vi.fn(() => new Promise<void>((done) => { finish = done; }));
    render(<SignInRequestCard request={request} onApprove={onApprove} />);
    fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: 'ABCD' } });
    const approve = screen.getByRole('button', { name: 'Approve the sign-in' });
    await act(async () => { fireEvent.click(approve); });
    expect(approve.getAttribute('aria-busy')).toBe('true');
    await act(async () => { finish(); });
    expect(approve.getAttribute('aria-busy')).toBeNull();
  });

  it('Deny calls onDeny with the request_id and needs no code', async () => {
    const onApprove = vi.fn();
    const onDeny = vi.fn(async () => {});
    render(<SignInRequestCard request={request} onApprove={onApprove} onDeny={onDeny} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Deny the sign-in' })); });
    expect(onDeny).toHaveBeenCalledWith('sr-1');
    expect(onApprove).not.toHaveBeenCalled();
  });

  it('shows the error the host throws', async () => {
    const onApprove = vi.fn(async () => { throw new Error('Wrong code'); });
    const onDeny = vi.fn(async () => { throw new Error('Request already handled'); });
    render(<SignInRequestCard request={request} onApprove={onApprove} onDeny={onDeny} />);
    fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: 'ABCD' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Approve the sign-in' })); });
    expect(screen.getByTestId('sign-in-request-sr-1').textContent).toContain('Wrong code');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Deny the sign-in' })); });
    expect(screen.getByTestId('sign-in-request-sr-1').textContent).toContain('Request already handled');
  });

  it('is not rendered once created_at + expires_in has passed', () => {
    const expired = { ...request, request_id: 'sr-old', created_at: new Date(Date.now() - 11 * 60_000).toISOString() };
    render(<SignInRequestCard request={expired} onApprove={vi.fn()} />);
    expect(screen.queryByTestId('sign-in-request-sr-old')).toBeNull();
  });

  it('drops itself when its time runs out while shown', () => {
    vi.useFakeTimers();
    const soon = { ...request, request_id: 'sr-soon', created_at: new Date().toISOString(), expires_in: 90 };
    render(<SignInRequestCard request={soon} onApprove={vi.fn()} />);
    expect(screen.getByTestId('sign-in-left-sr-soon').textContent).toBe('2 min left to approve');
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByTestId('sign-in-left-sr-soon').textContent).toBe('1 min left to approve');
    act(() => { vi.advanceTimersByTime(31_000); });
    expect(screen.queryByTestId('sign-in-request-sr-soon')).toBeNull();
  });
});

describe('sign-in requests in the security center (0.11.0)', () => {
  it('shows them above the device-key cards and counts them in the pending pill and badge', () => {
    const keySession: ActiveSession = { session_id: 's1', device_key: { pending_id: 'pk-1' } };
    const expired = { ...request, request_id: 'sr-old', created_at: new Date(Date.now() - 11 * 60_000).toISOString() };
    renderCenter([keySession], {
      signInRequests: [request, expired],
      onApproveSignInRequest: vi.fn(async () => {}),
      onDenySignInRequest: vi.fn(async () => {}),
    });
    expect(screen.getByTestId('security-pending-pill').textContent).toContain('2 pending');
    expect(screen.getByTestId('security-tab-approvals').textContent).toContain('2');
    const signIn = screen.getByTestId('sign-in-request-sr-1');
    const key = screen.getByTestId('device-key-request-pk-1');
    expect(signIn.compareDocumentPosition(key) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByTestId('sign-in-request-sr-old')).toBeNull();
  });

  it('passes the typed code and the request_id to the center handlers', async () => {
    const onApproveSignInRequest = vi.fn(async () => {});
    const onDenySignInRequest = vi.fn(async () => {});
    renderCenter([], { signInRequests: [request], onApproveSignInRequest, onDenySignInRequest });
    fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: 'QWER-TYUI' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Approve the sign-in' })); });
    expect(onApproveSignInRequest).toHaveBeenCalledWith('sr-1', 'QWER-TYUI');
    cleanup();
    renderCenter([], { signInRequests: [request], onApproveSignInRequest, onDenySignInRequest });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Deny the sign-in' })); });
    expect(onDenySignInRequest).toHaveBeenCalledWith('sr-1');
  });

  it('without sign-in requests stays all clear', () => {
    renderCenter([], { signInRequests: [] });
    expect(screen.queryByTestId('sign-in-requests')).toBeNull();
    expect(screen.getByTestId('security-clear-pill')).toBeTruthy();
    expect(screen.getByText('No pending approvals')).toBeTruthy();
  });

  it('shows a sign-in request and a waiting key INSIDE the approvals block, with no empty state (0.11.1)', () => {
    const keySession: ActiveSession = { session_id: 's1', device_key: { pending_id: 'pk-1' } };
    renderCenter([keySession], { signInRequests: [request], onApproveSignInRequest: vi.fn(async () => {}) });
    const panel = screen.getByTestId('approvals-panel');
    expect(panel.contains(screen.getByTestId('sign-in-request-sr-1'))).toBe(true);
    expect(panel.contains(screen.getByTestId('device-key-request-pk-1'))).toBe(true);
    expect(screen.queryByText('No pending approvals')).toBeNull();
  });
});

describe('denying a pending device key (0.11.0)', () => {
  const pending: ActiveSession = {
    session_id: 's1',
    device_name: 'Laptop',
    device_key: { has_key: true, device_name: 'MacBook Air', pending_id: 'pk-1' },
  };

  it('takes two presses: the first only asks, Cancel goes back, Yes calls onDenyDeviceKey with the pending id', async () => {
    let finish: () => void = () => {};
    const onDenyDeviceKey = vi.fn(() => new Promise<void>((done) => { finish = done; }));
    renderCenter([pending], { onDenyDeviceKey });
    fireEvent.click(screen.getByRole('button', { name: 'Deny the new device key' }));
    expect(onDenyDeviceKey).not.toHaveBeenCalled();
    expect(screen.getByTestId('device-key-deny-confirm-pk-1').textContent).toContain('Deny this new device key?');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('device-key-deny-confirm-pk-1')).toBeNull();
    expect(onDenyDeviceKey).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Deny the new device key' }));
    const yes = screen.getByRole('button', { name: 'Yes, deny the device key' });
    await act(async () => { fireEvent.click(yes); });
    expect(onDenyDeviceKey).toHaveBeenCalledTimes(1);
    expect(onDenyDeviceKey).toHaveBeenCalledWith('pk-1');
    expect(yes.getAttribute('aria-busy')).toBe('true');
    await act(async () => { finish(); });
    // 0.11.2: the decided key's card gives way to its result line
    expect(screen.queryByTestId('device-key-request-pk-1')).toBeNull();
    expect(screen.getByTestId('decision-outcome-pk-1').textContent).toContain('Key denied');
  });

  it('shows the error when denying fails', async () => {
    const onDenyDeviceKey = vi.fn(async () => { throw new Error('Key already gone'); });
    renderCenter([pending], { onDenyDeviceKey });
    fireEvent.click(screen.getByRole('button', { name: 'Deny the new device key' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Yes, deny the device key' })); });
    expect(screen.getByTestId('device-key-request-pk-1').textContent).toContain('Key already gone');
  });

  it('shows no Deny button without onDenyDeviceKey', () => {
    renderCenter([pending], { onApproveDeviceKey: vi.fn(async () => {}) });
    expect(screen.queryByRole('button', { name: 'Deny the new device key' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Approve the new device key' })).toBeTruthy();
  });
});

describe('the result of a decision stays in place of the card (0.11.2)', () => {
  it('shows "approved" for a while, keeps the card away even if the host still lists the request, and does not count it', async () => {
    vi.useFakeTimers();
    try {
      const onApproveSignInRequest = vi.fn(async () => {});
      renderCenter([], { signInRequests: [request], onApproveSignInRequest });
      fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: 'QWER-TYUI' } });
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Approve the sign-in' })); });
      const line = screen.getByTestId('decision-outcome-sr-1');
      expect(line.textContent).toContain('Sign-in approved');
      expect(screen.queryByTestId('sign-in-request-sr-1')).toBeNull();
      expect(screen.queryByText('No pending approvals')).toBeNull();
      expect(screen.getByTestId('security-clear-pill')).toBeTruthy();
      await act(async () => { vi.advanceTimersByTime(OUTCOME_MS + 10); });
      expect(screen.queryByTestId('decision-outcome-sr-1')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows "denied" after a deny', async () => {
    const onDenySignInRequest = vi.fn(async () => {});
    renderCenter([], { signInRequests: [request], onApproveSignInRequest: vi.fn(async () => {}), onDenySignInRequest });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Deny the sign-in' })); });
    expect(screen.getByTestId('decision-outcome-sr-1').textContent).toContain('Sign-in denied');
  });

  it('a failed approve leaves the card and its error, no result line', async () => {
    const onApproveSignInRequest = vi.fn(async () => { throw new Error('boom'); });
    renderCenter([], { signInRequests: [request], onApproveSignInRequest });
    fireEvent.change(screen.getByLabelText('Code shown on the new computer'), { target: { value: 'QWER-TYUI' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Approve the sign-in' })); });
    expect(screen.queryByTestId('decision-outcome-sr-1')).toBeNull();
    expect(screen.getByTestId('sign-in-request-sr-1')).toBeTruthy();
  });
});
