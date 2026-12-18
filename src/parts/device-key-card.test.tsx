import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnifiedSecurityCenter, type UnifiedSecurityCenterProps } from './components/UnifiedSecurityCenter';
import type { ActiveSession } from './features/verification/types';

afterEach(() => cleanup());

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

const startedAt = Math.floor(Date.now() / 1000) - 5 * 60;
const pending: ActiveSession = {
  session_id: 's1',
  device_name: 'Laptop',
  ip_address: '203.0.113.7',
  created_at: startedAt,
  platform: 'macOS',
  surface: 'desktop',
  device_key: { has_key: true, key_kind: 'secure-enclave', device_name: 'MacBook Air', pending_id: 'pk-1' },
};
const settled: ActiveSession = {
  session_id: 's2',
  device_name: 'Phone',
  device_key: { has_key: true, key_kind: 'passkey', device_name: 'Phone', pending_id: null },
};

describe('a pending device key in the security center (0.10.0)', () => {
  it('shows a card for the pending session, with key kind, and counts it as pending', () => {
    renderCenter([pending, settled], { variant: 'page' });
    const card = screen.getByTestId('device-key-request-pk-1');
    expect(card.textContent).toContain('A device that calls itself "MacBook Air" asks to use a new device key to approve actions');
    expect(card.textContent).toContain('Key type: secure-enclave');
    expect(card.textContent).not.toContain('expires in');
    expect(screen.getByTestId('security-pending-pill').textContent).toContain('1 pending');
    expect(screen.getByTestId('security-tab-approvals').textContent).toContain('1');
    // info only: no handler, no link
    expect(card.querySelector('button, a')).toBeNull();
  });

  it('shows the facts the client cannot choose, and omits an absent one', () => {
    renderCenter([pending]);
    const facts = screen.getByTestId('device-key-facts-pk-1').textContent ?? '';
    expect(facts).toContain('Another device');
    expect(facts).toContain('Address: 203.0.113.7');
    expect(facts).toContain('Sign-in started: 5m ago');
    expect(facts).toContain('macOS');
    cleanup();
    renderCenter([{ session_id: 's3', is_current: true, surface: 'panel', device_key: { pending_id: 'pk-3' } }]);
    const bare = screen.getByTestId('device-key-facts-pk-3').textContent ?? '';
    expect(bare).toBe('This device · panel');
    expect(screen.getByTestId('device-key-request-pk-3').textContent).toContain('A device asks to use a new device key to approve actions');
  });

  it('shows the expiry only when the host passes expires_in', () => {
    renderCenter([{ ...pending, device_key: { ...pending.device_key, expires_in: 290 } }]);
    expect(screen.getByTestId('device-key-request-pk-1').textContent).toContain('expires in 5 min');
  });

  it('Approve takes two presses: the first only asks, Cancel goes back, Yes calls the handler', async () => {
    let finish: () => void = () => {};
    const onApproveDeviceKey = vi.fn(() => new Promise<void>((done) => { finish = done; }));
    renderCenter([pending], { onApproveDeviceKey, approveDeviceKeyHref: 'https://panel.example/devices' });
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Approve the new device key' }));
    expect(onApproveDeviceKey).not.toHaveBeenCalled();
    expect(screen.getByTestId('device-key-confirm-pk-1').textContent).toContain(
      'Only approve if you started this sign-in yourself. Check the address and time above.'
    );
    expect(screen.queryByRole('button', { name: 'Approve the new device key' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('device-key-confirm-pk-1')).toBeNull();
    expect(onApproveDeviceKey).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Approve the new device key' }));
    const yes = screen.getByRole('button', { name: 'Yes, I started it - approve' });
    await act(async () => { fireEvent.click(yes); });
    expect(onApproveDeviceKey).toHaveBeenCalledTimes(1);
    expect(onApproveDeviceKey).toHaveBeenCalledWith('pk-1');
    expect(yes.getAttribute('aria-busy')).toBe('true');
    await act(async () => { finish(); });
    // 0.11.2: the decided key's card gives way to its result line
    expect(screen.queryByTestId('device-key-request-pk-1')).toBeNull();
    expect(screen.getByTestId('decision-outcome-pk-1').textContent).toContain('Key approved');
  });

  it('shows the error when approving fails', async () => {
    const onApproveDeviceKey = vi.fn(async () => { throw new Error('Key expired'); });
    renderCenter([pending], { onApproveDeviceKey });
    fireEvent.click(screen.getByRole('button', { name: 'Approve the new device key' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Yes, I started it - approve' })); });
    expect(screen.getByTestId('device-key-request-pk-1').textContent).toContain('Key expired');
  });

  it('without a handler, links to the panel', () => {
    const onOpenExternalUrl = vi.fn();
    renderCenter([pending], { approveDeviceKeyHref: 'https://panel.example/devices' });
    const link = screen.getByRole('link', { name: 'Approve in the panel' });
    expect(link.getAttribute('href')).toBe('https://panel.example/devices');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('title')).toBeTruthy();
    cleanup();
    renderCenter([pending], { approveDeviceKeyHref: 'https://panel.example/devices', onOpenExternalUrl });
    fireEvent.click(screen.getByRole('link', { name: 'Approve in the panel' }));
    expect(onOpenExternalUrl).toHaveBeenCalledWith('https://panel.example/devices');
  });

  it('is absent when no session has a pending key', () => {
    renderCenter([settled]);
    expect(screen.queryByTestId('device-key-requests')).toBeNull();
    expect(screen.getByTestId('security-clear-pill')).toBeTruthy();
  });
});
