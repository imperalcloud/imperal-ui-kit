import { isLiveConfirmation } from '../features/verification/liveConfirmations';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Laptop,
  LogIn,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { formatIsoShort, formatUnixRelative, UiAlert, type ResolvedLocale } from '../lib/ui-helpers';
import { Button, Input, Notice } from '../../controls';
import { useImperalScopeWarning } from '../../scopeCheck';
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
  /** denies a session's pending device key (its device_key.pending_id); given, the card shows a Deny button */
  onDenyDeviceKey?: (pendingId: string) => Promise<void>;
  /** sign-in requests from new computers, as the gateway lists them; each shows a card at the top of Approvals */
  signInRequests?: SignInRequest[];
  /** approves THIS sign-in request (its request_id) with the code the person typed from the new computer's screen;
   *  the host sends both, so the gateway refuses a code that belongs to another request */
  onApproveSignInRequest?: (requestId: string, userCode: string) => Promise<void>;
  /** denies a sign-in request by its request_id */
  onDenySignInRequest?: (requestId: string) => Promise<void>;
}

/** One sign-in request from a new computer, as the gateway sends it. The gateway never sends the code. */
export interface SignInRequest {
  request_id: string;
  client_kind?: string;
  device_name?: string;
  os_name?: string;
  os_version?: string;
  app_version?: string;
  ip?: string;
  /** when the sign-in started (ISO) */
  created_at?: string;
  /** seconds the request lives from created_at */
  expires_in?: number;
}

/**
 * When a sign-in request ends, in ms since the epoch, or null when it does not say. With no created_at the
 * expiry counts from `seenAt`, the moment this page first showed it.
 */
export function signInRequestExpiresAt(request: SignInRequest, seenAt: number): number | null {
  const lifetime = request.expires_in;
  if (typeof lifetime !== 'number' || !Number.isFinite(lifetime)) return null;
  const started = request.created_at ? Date.parse(request.created_at) : Number.NaN;
  return (Number.isFinite(started) ? started : seenAt) + lifetime * 1000;
}

/** the requests still open at `now` */
function liveSignInRequests(requests: SignInRequest[] | undefined, now: number): SignInRequest[] {
  return (requests ?? []).filter((request) => {
    const end = signInRequestExpiresAt(request, now);
    return end === null || end > now;
  });
}

export interface SignInRequestCardProps {
  request: SignInRequest;
  /** approves this request (request_id) with the code the person typed - both go to the gateway, which refuses a
   *  code of another request; a thrown Error's message shows on the card. Without it the card is information
   *  only: no code field, no buttons. */
  onApprove?: (requestId: string, userCode: string) => Promise<void> | void;
  /** denies by request_id; a thrown Error's message shows on the card */
  onDeny?: (requestId: string) => Promise<void> | void;
  className?: string;
}

function errorText(err: unknown, fallbackKey: string): string {
  return err instanceof Error && err.message ? err.message : tx(fallbackKey);
}

/**
 * One sign-in request from a new computer. The device name is the client's own word, so the card says so and
 * shows beside it the platform, the app, the address, when the sign-in started and the minutes left. The
 * person types the code the new computer shows; the gateway never sends it, so the card never shows one.
 * Approve stays off until a code is typed; Deny needs no code. The card drops itself once the request expires.
 */
export const SignInRequestCard: React.FC<SignInRequestCardProps> = ({ request, onApprove, onDeny, className }) => {
  const { request_id: requestId } = request;
  const [seenAt] = useState(() => Date.now());
  const [now, setNow] = useState(seenAt);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'approve' | 'deny' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const expiresAt = signInRequestExpiresAt(request, seenAt);

  useEffect(() => {
    if (expiresAt === null) return;
    const left = expiresAt - Date.now();
    if (left <= 0) {
      setNow(Date.now());
      return;
    }
    // tick each minute for the minutes left, and once more at the very end
    const timer = setTimeout(() => setNow(Date.now()), Math.min(left, 60_000));
    return () => clearTimeout(timer);
  }, [expiresAt, now]);

  if (expiresAt !== null && expiresAt <= now) return null;

  const device = request.device_name?.trim();
  const title = device
    ? tx('unifiedSecurityCenter.sign_in_request', { device })
    : tx('unifiedSecurityCenter.sign_in_request_unnamed');
  const platform = [request.os_name, request.os_version].filter(Boolean).join(' ');
  const app = [request.client_kind, request.app_version].filter(Boolean).join(' ');
  const started = request.created_at ? formatIsoShort(request.created_at) : '';
  const facts = [
    platform ? tx('unifiedSecurityCenter.sign_in_platform', { platform }) : null,
    app ? tx('unifiedSecurityCenter.sign_in_app', { app }) : null,
    request.ip ? tx('unifiedSecurityCenter.sign_in_address', { ip: request.ip }) : null,
    started ? tx('unifiedSecurityCenter.sign_in_started', { time: started }) : null,
  ].filter(Boolean).join(' · ');
  const minutesLeft = expiresAt !== null ? Math.max(1, Math.ceil((expiresAt - now) / 60_000)) : null;
  const userCode = code.trim();
  const codeId = `sign-in-code-${requestId}`;
  const hintId = `sign-in-code-hint-${requestId}`;

  const approve = async () => {
    if (!onApprove || !userCode || busy) return;
    setBusy('approve');
    setError(null);
    try {
      await onApprove(requestId, userCode);
    } catch (err) {
      setError(errorText(err, 'unifiedSecurityCenter.approve_sign_in_failed'));
    } finally {
      setBusy(null);
    }
  };

  const deny = async () => {
    if (!onDeny || busy) return;
    setBusy('deny');
    setError(null);
    try {
      await onDeny(requestId);
    } catch (err) {
      setError(errorText(err, 'unifiedSecurityCenter.deny_sign_in_failed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Notice
      tone="warning"
      role="group"
      aria-label={title}
      data-testid={`sign-in-request-${requestId}`}
      icon={<LogIn className="h-4 w-4" aria-hidden="true" />}
      title={title}
      className={className}
    >
      {facts && <p className="text-xs text-body" data-testid={`sign-in-facts-${requestId}`}>{facts}</p>}
      {minutesLeft !== null && (
        <p className="text-xs text-muted" data-testid={`sign-in-left-${requestId}`}>
          {tx('unifiedSecurityCenter.sign_in_minutes_left', { minutes: minutesLeft })}
        </p>
      )}
      {onApprove && (
      <form
        className="mt-2 flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void approve();
        }}
      >
        <label htmlFor={codeId} className="text-xs font-medium text-body">
          {tx('unifiedSecurityCenter.sign_in_code_label')}
        </label>
        <Input
          id={codeId}
          size="sm"
          value={code}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby={hintId}
          placeholder={tx('unifiedSecurityCenter.sign_in_code_placeholder')}
          data-testid={`sign-in-code-${requestId}`}
          disabled={busy !== null}
          onChange={(event) => setCode(event.target.value)}
        />
        <p id={hintId} className="text-xs text-muted">{tx('unifiedSecurityCenter.sign_in_code_hint')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={busy === 'approve'}
            disabled={!userCode || busy === 'deny'}
            data-testid={`sign-in-approve-${requestId}`}
          >
            {tx('unifiedSecurityCenter.approve_sign_in')}
          </Button>
          {onDeny && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={busy === 'deny'}
              disabled={busy === 'approve'}
              data-testid={`sign-in-deny-${requestId}`}
              onClick={() => void deny()}
            >
              {tx('unifiedSecurityCenter.deny_sign_in')}
            </Button>
          )}
        </div>
      </form>
      )}
      {error && (
        <div className="mt-2">
          <UiAlert variant="error" message={error} />
        </div>
      )}
    </Notice>
  );
};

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
  denying?: boolean;
  denyError?: string;
  onDeny?: (pendingId: string) => void;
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
  denying = false,
  denyError,
  onDeny,
  approveHref,
  onOpenExternalUrl,
}) => {
  const [confirming, setConfirming] = useState<'approve' | 'deny' | null>(null);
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
        onClick={() => setConfirming('approve')}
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
  if (onDeny && !confirming) {
    action = (
      <>
        {action}
        <Button
          variant="secondary"
          size="sm"
          data-testid={`device-key-deny-${pendingId}`}
          onClick={() => setConfirming('deny')}
        >
          {tx('unifiedSecurityCenter.deny_device_key')}
        </Button>
      </>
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
      {onApprove && confirming === 'approve' && (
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
              onClick={() => setConfirming(null)}
            >
              {tx('unifiedSecurityCenter.device_key_confirm_cancel')}
            </Button>
          </div>
        </div>
      )}
      {onDeny && confirming === 'deny' && (
        <div className="mt-2 flex flex-col gap-2" data-testid={`device-key-deny-confirm-${pendingId}`}>
          <p className="text-xs font-medium text-body">{tx('unifiedSecurityCenter.device_key_deny_confirm')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              loading={denying}
              data-testid={`device-key-deny-yes-${pendingId}`}
              onClick={() => onDeny(pendingId)}
            >
              {tx('unifiedSecurityCenter.device_key_deny_yes')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={denying}
              data-testid={`device-key-deny-cancel-${pendingId}`}
              onClick={() => setConfirming(null)}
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
      {denyError && (
        <div className="mt-2">
          <UiAlert variant="error" message={denyError} />
        </div>
      )}
    </Notice>
  );
};

/** How long the result line of a decision stays in place of its card. */
export const OUTCOME_MS = 6000;

interface DecisionOutcome {
  kind: 'signin' | 'key';
  id: string;
  decision: 'approved' | 'denied';
  device: string;
}

function outcomeText(o: DecisionOutcome): string {
  const device = o.device.trim().slice(0, 40);
  if (o.kind === 'signin') {
    if (o.decision === 'approved') {
      return device ? tx('unifiedSecurityCenter.sign_in_approved', { device }) : tx('unifiedSecurityCenter.sign_in_approved_unnamed');
    }
    return device ? tx('unifiedSecurityCenter.sign_in_denied', { device }) : tx('unifiedSecurityCenter.sign_in_denied_unnamed');
  }
  if (o.decision === 'approved') {
    return device ? tx('unifiedSecurityCenter.device_key_approved', { device }) : tx('unifiedSecurityCenter.device_key_approved_unnamed');
  }
  return device ? tx('unifiedSecurityCenter.device_key_denied', { device }) : tx('unifiedSecurityCenter.device_key_denied_unnamed');
}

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
  onDenyDeviceKey,
  signInRequests,
  onApproveSignInRequest,
  onDenySignInRequest,
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperalScopeWarning(rootRef);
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
  // what the person just decided: a short line in place of the card for OUTCOME_MS, even after the host drops the
  // request; a decided request never shows its card again (a host list read before the close cannot bring it back)
  const [outcomes, setOutcomes] = useState<DecisionOutcome[]>([]);
  const outcomeTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => () => Object.values(outcomeTimers.current).forEach(clearTimeout), []);
  const recordOutcome = useCallback((outcome: DecisionOutcome) => {
    const key = `${outcome.kind}:${outcome.id}`;
    setOutcomes((prev) => [...prev.filter((o) => `${o.kind}:${o.id}` !== key), outcome]);
    clearTimeout(outcomeTimers.current[key]);
    outcomeTimers.current[key] = setTimeout(() => {
      setOutcomes((prev) => prev.filter((o) => `${o.kind}:${o.id}` !== key));
      delete outcomeTimers.current[key];
    }, OUTCOME_MS);
  }, []);
  const decided = useMemo(() => new Set(outcomes.map((o) => `${o.kind}:${o.id}`)), [outcomes]);
  const keyDevice = useCallback(
    (id: string) => {
      const r = keyRequests.find((k) => k.pendingId === id);
      return r?.session.device_key?.device_name || r?.session.device_name || '';
    },
    [keyRequests]
  );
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
        recordOutcome({ kind: 'key', id: pendingId, decision: 'approved', device: keyDevice(pendingId) });
      } catch (err) {
        const message = err instanceof Error && err.message ? err.message : tx('unifiedSecurityCenter.approve_device_key_failed');
        setKeyErrors((prev) => ({ ...prev, [pendingId]: message }));
      } finally {
        setApprovingKeyId((current) => (current === pendingId ? null : current));
      }
    },
    [onApproveDeviceKey, recordOutcome, keyDevice]
  );

  const [denyingKeyId, setDenyingKeyId] = useState<string | null>(null);
  const [keyDenyErrors, setKeyDenyErrors] = useState<Record<string, string>>({});

  const denyDeviceKey = useCallback(
    async (pendingId: string) => {
      if (!onDenyDeviceKey) return;
      setDenyingKeyId(pendingId);
      setKeyDenyErrors((prev) => {
        const next = { ...prev };
        delete next[pendingId];
        return next;
      });
      try {
        await onDenyDeviceKey(pendingId);
        recordOutcome({ kind: 'key', id: pendingId, decision: 'denied', device: keyDevice(pendingId) });
      } catch (err) {
        const message = err instanceof Error && err.message ? err.message : tx('unifiedSecurityCenter.deny_device_key_failed');
        setKeyDenyErrors((prev) => ({ ...prev, [pendingId]: message }));
      } finally {
        setDenyingKeyId((current) => (current === pendingId ? null : current));
      }
    },
    [onDenyDeviceKey, recordOutcome, keyDevice]
  );


  // the requests still open now; each card also drops itself when its time runs out
  const openSignInRequests = liveSignInRequests(signInRequests, Date.now()).filter(
    (r) => !decided.has(`signin:${r.request_id}`)
  );
  const signInDevice = (id: string) => signInRequests?.find((r) => r.request_id === id)?.device_name || '';
  const approveSignIn = onApproveSignInRequest
    ? async (id: string, code: string) => {
        await onApproveSignInRequest(id, code);
        recordOutcome({ kind: 'signin', id, decision: 'approved', device: signInDevice(id) });
      }
    : undefined;
  const denySignIn = onDenySignInRequest
    ? async (id: string) => {
        await onDenySignInRequest(id);
        recordOutcome({ kind: 'signin', id, decision: 'denied', device: signInDevice(id) });
      }
    : undefined;
  const openKeyRequests = keyRequests.filter((r) => !decided.has(`key:${r.pendingId}`));

  // a sign-in request and a session asking for a new device key wait on the person like a confirmation does
  const pendingCount = pendingConfirmations.length + openSignInRequests.length + openKeyRequests.length;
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
      ref={rootRef}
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
            extraCount={openSignInRequests.length + openKeyRequests.length}
            hideEmpty={outcomes.length > 0}
          >
            {outcomes.length > 0 && (
              <div className="space-y-2" data-testid="decision-outcomes">
                {outcomes.map((o) => (
                  <Notice
                    key={`${o.kind}:${o.id}`}
                    tone={o.decision === 'approved' ? 'success' : 'info'}
                    data-testid={`decision-outcome-${o.id}`}
                    icon={o.decision === 'approved' ? <CheckCircle2 className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                    title={outcomeText(o)}
                  />
                ))}
              </div>
            )}
            {openSignInRequests.length > 0 && (
              <div className="space-y-2" data-testid="sign-in-requests">
                {openSignInRequests.map((request) => (
                  <SignInRequestCard
                    key={request.request_id}
                    request={request}
                    onApprove={approveSignIn}
                    onDeny={denySignIn}
                  />
                ))}
              </div>
            )}

            {openKeyRequests.length > 0 && (
              <div className="space-y-2" data-testid="device-key-requests">
                {openKeyRequests.map((request) => (
                  <DeviceKeyRequestCard
                    key={request.pendingId}
                    request={request}
                    busy={approvingKeyId === request.pendingId}
                    error={keyErrors[request.pendingId]}
                    onApprove={onApproveDeviceKey ? (id) => void approveDeviceKey(id) : undefined}
                    denying={denyingKeyId === request.pendingId}
                    denyError={keyDenyErrors[request.pendingId]}
                    onDeny={onDenyDeviceKey ? (id) => void denyDeviceKey(id) : undefined}
                    approveHref={approveDeviceKeyHref}
                    onOpenExternalUrl={onOpenExternalUrl}
                  />
                ))}
              </div>
            )}
          </ApprovalsPanel>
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
