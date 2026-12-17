import { isLiveConfirmation } from '../features/verification/liveConfirmations';
import React, { useCallback, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Laptop,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { formatIsoShort, formatUnixRelative, UiAlert, type ResolvedLocale } from '../lib/ui-helpers';
import { Button, Notice } from '../../controls';
import { ApprovalsPanel } from '../features/verification/components/ApprovalsPanel';
import { DeviceVerifyCard, type DeviceVerifyCardProps } from '../features/verification/components/DeviceVerifyCard';
import { SessionsPanel } from '../features/verification/components/SessionsPanel';
import { getVerificationCopy } from '../features/verification/i18n';
import type {
  ActiveSession,
  ConfirmationGate,
  GateDecision,
  VerificationSectionErrors,
} from '../features/verification/types';
import { tx } from '../lib/i18n';

export type SecurityCenterTab = 'approvals' | 'device' | 'devices';

export interface UnifiedSecurityCenterProps {
  confirmations: ConfirmationGate[];
  sessions: ActiveSession[];
  locale?: ResolvedLocale;
  /** 'popover' for Desktop/Panel tray, 'sheet' for Mobile bottom sheet, 'page' for full view. */
  variant?: 'popover' | 'sheet' | 'page';
  panelUrl?: string;
  pendingGateId: string | null;
  pendingSessionId: string | null;
  revokingOthers: boolean;
  approvingDevice: boolean;
  denyingDevice: boolean;
  refreshing?: boolean;
  errors?: VerificationSectionErrors;
  initialTab?: SecurityCenterTab;
  onRefresh?: () => Promise<void> | void;
  onDecideConfirmation: (
    confirmationId: string,
    decision: GateDecision
  ) => Promise<{ ok: boolean; panelOnly?: boolean; alreadyResolved?: boolean; error?: string }>;
  onApproveDeviceCode: (
    rawCode: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onDenyDeviceCode: (
    rawCode: string
  ) => Promise<{ ok: boolean; message?: string; unsupported?: boolean; error?: string }>;
  onRevokeSession: (sessionId: string) => Promise<{ ok: boolean; error?: string }>;
  onRevokeOtherSessions: () => Promise<{ ok: boolean; error?: string }>;
  onOpenExternalUrl?: (url: string) => void | Promise<void>;
  onOpenDevicesSettings?: () => void;
  className?: string;
  /** this device can release a person-only decision itself (the host knows: Touch ID on the Mac app) */
  canReleaseHere?: boolean;
  /** who asks to sign in with a device code (the host asks the gateway) */
  onLookupDeviceCode?: DeviceVerifyCardProps['onLookup'];
  /** approves a session's pending device key (its device_key.pending_id); given, the card shows an Approve button */
  onApproveDeviceKey?: (pendingId: string) => Promise<void>;
  /** where a pending device key is approved when there is no onApproveDeviceKey (the panel's devices page) */
  approveDeviceKeyHref?: string;
}

/** A session asking to use a new device key, with its pending id. */
interface DeviceKeyRequest {
  session: ActiveSession;
  pendingId: string;
}

function deviceKeyRequests(sessions: ActiveSession[]): DeviceKeyRequest[] {
  const out: DeviceKeyRequest[] = [];
  for (const session of sessions) {
    const pendingId = session.device_key?.pending_id;
    if (pendingId) out.push({ session, pendingId });
  }
  return out;
}

interface DeviceKeyRequestCardProps {
  request: DeviceKeyRequest;
  busy: boolean;
  error?: string;
  onApprove?: (pendingId: string) => void;
  approveHref?: string;
  onOpenExternalUrl?: (url: string) => void | Promise<void>;
}

/** When a sign-in started, in the same form as the session list's times. */
function formatSignInTime(value: number | string | undefined): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return formatUnixRelative(value > 1e12 ? Math.floor(value / 1000) : value);
  }
  if (typeof value === 'string' && value.trim()) return formatIsoShort(value);
  return null;
}

/**
 * One session asking to use a new device key to approve actions. The device name is the client's own
 * word, so the card says so and shows beside it what the client cannot choose: this device or another,
 * the address, when the sign-in started, the platform. Approving here takes two presses.
 */
const DeviceKeyRequestCard: React.FC<DeviceKeyRequestCardProps> = ({
  request,
  busy,
  error,
  onApprove,
  approveHref,
  onOpenExternalUrl,
}) => {
  const [confirming, setConfirming] = useState(false);
  const { session, pendingId } = request;
  const key = session.device_key ?? {};
  const device = key.device_name || session.device_name;
  const title = device
    ? tx('unifiedSecurityCenter.device_key_request', { device })
    : tx('unifiedSecurityCenter.device_key_request_unnamed');
  const signedIn = formatSignInTime(session.created_at);
  const facts = [
    session.is_current ? tx('unifiedSecurityCenter.device_key_this_device') : tx('unifiedSecurityCenter.device_key_another_device'),
    session.ip_address ? tx('unifiedSecurityCenter.device_key_address', { ip: session.ip_address }) : null,
    signedIn ? tx('unifiedSecurityCenter.device_key_signed_in', { time: signedIn }) : null,
    session.platform || session.surface || null,
  ].filter(Boolean).join(' · ');
  const expiresIn = typeof key.expires_in === 'number' && key.expires_in > 0 ? key.expires_in : null;
  const details = [
    key.key_kind ? tx('unifiedSecurityCenter.device_key_kind', { kind: key.key_kind }) : null,
    expiresIn !== null ? tx('unifiedSecurityCenter.device_key_expires', { minutes: Math.ceil(expiresIn / 60) }) : null,
  ].filter(Boolean).join(' - ');

  let action: React.ReactNode = null;
  if (onApprove && !confirming) {
    action = (
      <Button
        variant="primary"
        size="sm"
        data-testid={`device-key-approve-${pendingId}`}
        onClick={() => setConfirming(true)}
      >
        {tx('unifiedSecurityCenter.approve_device_key')}
      </Button>
    );
  } else if (!onApprove && approveHref) {
    action = (
      <a
        href={approveHref}
        target="_blank"
        rel="noopener noreferrer"
        data-size="sm"
        data-testid={`device-key-open-panel-${pendingId}`}
        title={tx('unifiedSecurityCenter.approve_device_key_in_panel_hint')}
        className="button-base button-secondary"
        onClick={(event) => {
          if (!onOpenExternalUrl) return;
          event.preventDefault();
          void onOpenExternalUrl(approveHref);
        }}
      >
        <span>{tx('unifiedSecurityCenter.approve_device_key_in_panel')}</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    );
  }

  return (
    <Notice
      tone="warning"
      role="group"
      aria-label={title}
      data-testid={`device-key-request-${pendingId}`}
      icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
      title={title}
      actions={action}
    >
      <p className="text-xs text-body" data-testid={`device-key-facts-${pendingId}`}>{facts}</p>
      {details && <p className="text-xs text-muted">{details}</p>}
      {onApprove && confirming && (
        <div className="mt-2 flex flex-col gap-2" data-testid={`device-key-confirm-${pendingId}`}>
          <p className="text-xs font-medium text-body">{tx('unifiedSecurityCenter.device_key_confirm')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={busy}
              data-testid={`device-key-confirm-yes-${pendingId}`}
              onClick={() => onApprove(pendingId)}
            >
              {tx('unifiedSecurityCenter.device_key_confirm_yes')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              data-testid={`device-key-confirm-cancel-${pendingId}`}
              onClick={() => setConfirming(false)}
            >
              {tx('unifiedSecurityCenter.device_key_confirm_cancel')}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <div className="mt-2">
          <UiAlert variant="error" message={error} />
        </div>
      )}
    </Notice>
  );
};

/**
 * UnifiedSecurityCenter — Canonical, purely presentational Security & Trust entry point
 * shared across Desktop Header Tray, Imperal Panel, and Mobile Bottom Sheet (`@imperal/ui-kit`-ready).
 *
 * Consolidates 2-Step Action Approvals, RFC 8628 Device Pairing Codes, and Trusted Devices
 * into a single cohesive Shield entry point with zero duplicate triggers, zero raw hex,
 * and mobile >= 44px touch targets.
 */
export const UnifiedSecurityCenter: React.FC<UnifiedSecurityCenterProps> = ({
  canReleaseHere = false,
  onLookupDeviceCode,
  confirmations,
  sessions,
  locale = 'en',
  variant = 'popover',
  panelUrl,
  pendingGateId,
  pendingSessionId,
  revokingOthers,
  approvingDevice,
  denyingDevice,
  refreshing = false,
  errors,
  initialTab,
  onRefresh,
  onDecideConfirmation,
  onApproveDeviceCode,
  onDenyDeviceCode,
  onRevokeSession,
  onRevokeOtherSessions,
  onOpenExternalUrl,
  onOpenDevicesSettings,
  onApproveDeviceKey,
  approveDeviceKeyHref,
  className = '',
}) => {
  const isSheet = variant === 'sheet';
  const isCompact = variant !== 'page';
  const copy = useMemo(() => getVerificationCopy(locale), [locale]);

  const pendingConfirmations = useMemo(
    () =>
      confirmations.filter((g) => isLiveConfirmation(g)),
    [confirmations]
  );

  const [activeTab, setActiveTab] = useState<SecurityCenterTab>(() => {
    if (initialTab) return initialTab;
    return 'approvals';
  });

  const errorEntries = useMemo(
    () =>
      Object.entries(errors || {}).filter(
        ([k, v]) => Boolean(v) && (k === 'confirmations' || k === 'sessions')
      ),
    [errors]
  );

  const keyRequests = useMemo(() => deviceKeyRequests(sessions), [sessions]);
  const [approvingKeyId, setApprovingKeyId] = useState<string | null>(null);
  const [keyErrors, setKeyErrors] = useState<Record<string, string>>({});

  const approveDeviceKey = useCallback(
    async (pendingId: string) => {
      if (!onApproveDeviceKey) return;
      setApprovingKeyId(pendingId);
      setKeyErrors((prev) => {
        const next = { ...prev };
        delete next[pendingId];
        return next;
      });
      try {
        await onApproveDeviceKey(pendingId);
      } catch (err) {
        const message = err instanceof Error && err.message ? err.message : tx('unifiedSecurityCenter.approve_device_key_failed');
        setKeyErrors((prev) => ({ ...prev, [pendingId]: message }));
      } finally {
        setApprovingKeyId((current) => (current === pendingId ? null : current));
      }
    },
    [onApproveDeviceKey]
  );

  // a session asking for a new device key waits on the person like a confirmation does
  const pendingCount = pendingConfirmations.length + keyRequests.length;
  const currentSession = useMemo(() => sessions.find((s) => s.is_current) ?? null, [sessions]);

  const tabs: Array<{
    id: SecurityCenterTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'warning' | 'default';
  }> = [
    {
      id: 'approvals',
      label: tx('unifiedSecurityCenter.approvals'),
      icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" />,
      badge: pendingCount > 0 ? pendingCount : undefined,
      badgeTone: 'warning',
    },
    {
      id: 'device',
      label: tx('unifiedSecurityCenter.device_code'),
      icon: <KeyRound className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'devices',
      label: tx('unifiedSecurityCenter.devices'),
      icon: <Laptop className="h-3.5 w-3.5 shrink-0" />,
      badge: sessions.length > 0 ? sessions.length : undefined,
      badgeTone: 'default',
    },
  ];

  return (
    <div
      data-testid="unified-security-center"
      data-variant={variant}
      className={`flex flex-col gap-3 min-w-0 max-w-full text-xs ${className}`}
    >
      {/* Top Status & Refresh Header */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--imp-radius-md)] ${
 pendingCount > 0
 ? 'bg-warning/16 text-warning'
 : 'bg-primary/14 text-primary'
 }`}
          >
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-[13px] text-body truncate">
                {tx('unifiedSecurityCenter.security_center')}
              </span>
              {pendingCount > 0 ? (
                <span
                  data-testid="security-pending-pill"
                  className="inline-flex items-center gap-1 rounded-full bg-warning/16 px-2 py-0.5 text-2xs font-semibold text-warning shrink-0"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                  <span>
                    {pendingCount} {tx('unifiedSecurityCenter.pending')}
                  </span>
                </span>
              ) : (
                <span
                  data-testid="security-clear-pill"
                  className="inline-flex items-center gap-1 rounded-full bg-success/14 px-2 py-0.5 text-2xs font-medium text-success shrink-0"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{tx('unifiedSecurityCenter.all_clear')}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-muted truncate">
              {currentSession?.device_name
                ? `${tx('unifiedSecurityCenter.this_device')}: ${currentSession.device_name}`
                : tx('unifiedSecurityCenter.pending_approvals_device_codes_trusted')}
            </p>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            data-testid="security-refresh-btn"
            onClick={() => void onRefresh()}
            disabled={refreshing}
            aria-label={tx('unifiedSecurityCenter.refresh')}
            title={tx('unifiedSecurityCenter.refresh')}
            className={`${
 isSheet ? 'min-h-[44px] min-w-[44px]' : 'h-7 w-7'
 } shrink-0 inline-flex items-center justify-center rounded-[var(--imp-radius-md)] border border-hair bg-app text-muted hover:text-body hover:bg-card transition-colors disabled:opacity-50`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {/* Unified 3-Pillar Segmented Switcher */}
      <nav
        aria-label={tx('unifiedSecurityCenter.security_sections')}
        data-size="xs" className="button-base button-secondary"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`security-tab-${tab.id}`}
              aria-pressed={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1 rounded-[var(--imp-radius-sm)] px-2 ${
 isSheet ? 'min-h-[44px]' : 'min-h-[32px]'
 } text-xs font-medium transition-colors min-w-0 ${
 active
 ? 'bg-panel text-body shadow-xs border border-hair'
 : 'text-muted hover:text-body'
 }`}
            >
              <span className={active ? 'text-primary' : ''}>{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`inline-flex min-w-[16px] h-[16px] items-center justify-center rounded-full px-1 text-2xs font-bold leading-none shrink-0 ${
 tab.badgeTone === 'warning'
 ? 'bg-danger-fill text-on-danger-fill'
 : 'bg-card text-body'
 }`}
                >
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Non-blocking Gateway Error Notice */}
      {errorEntries.length > 0 && (
        <div className="space-y-1.5">
          {errorEntries.map(([section, message]) => (
            <UiAlert key={section} variant="warning" title={section} message={String(message)} />
          ))}
        </div>
      )}

      {/* Active Security Pillar */}
      <div className="min-w-0 max-w-full">
        {activeTab === 'approvals' && keyRequests.length > 0 && (
          <div className="mb-3 space-y-2" data-testid="device-key-requests">
            {keyRequests.map((request) => (
              <DeviceKeyRequestCard
                key={request.pendingId}
                request={request}
                busy={approvingKeyId === request.pendingId}
                error={keyErrors[request.pendingId]}
                onApprove={onApproveDeviceKey ? (id) => void approveDeviceKey(id) : undefined}
                approveHref={approveDeviceKeyHref}
                onOpenExternalUrl={onOpenExternalUrl}
              />
            ))}
          </div>
        )}

        {activeTab === 'approvals' && (
          <ApprovalsPanel
            gates={confirmations}
            locale={locale}
            copy={copy.approvals}
            pendingGateId={pendingGateId}
            panelUrl={panelUrl}
            compact={isCompact}
            onDecide={onDecideConfirmation}
            onOpenExternalUrl={onOpenExternalUrl}
            canReleaseHere={canReleaseHere}
          />
        )}

        {activeTab === 'device' && (
          <DeviceVerifyCard
            copy={copy.device}
            busy={approvingDevice}
            denying={denyingDevice}
            compact={isCompact}
            onApprove={onApproveDeviceCode}
            onDeny={onDenyDeviceCode}
            onLookup={onLookupDeviceCode}
          />
        )}

        {activeTab === 'devices' && (
          <SessionsPanel
            sessions={sessions}
            copy={copy.sessions}
            pendingSessionId={pendingSessionId}
            revokingOthers={revokingOthers}
            compact={isCompact}
            onRevoke={onRevokeSession}
            onRevokeOthers={onRevokeOtherSessions}
          />
        )}
      </div>

      {/* Footer Quick Link to Full Devices & Security Settings */}
      {onOpenDevicesSettings && (
        <button
          type="button"
          data-testid="security-open-settings-btn"
          onClick={onOpenDevicesSettings}
          className={`w-full ${
 isSheet ? 'min-h-[44px]' : 'min-h-[34px]'
 } rounded-[var(--imp-radius-md)] border border-hair bg-app hover:bg-card px-3 text-xs font-medium text-body inline-flex items-center justify-center gap-1.5 transition-colors`}
        >
          <span>{tx('unifiedSecurityCenter.manage_devices_security')}</span>
          <ExternalLink className="h-3 w-3 text-primary shrink-0" />
        </button>
      )}
    </div>
  );
};
