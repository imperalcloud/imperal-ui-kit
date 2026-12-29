import React, { useEffect, useMemo, useState } from 'react';
import {
  Globe,
  Loader2,
  Monitor,
  Power,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Button, Checkbox, SegmentedControl, Switch } from '../../controls';
import { tx } from '../lib/i18n';

export type RemoteControlPlaceId = 'web' | 'tg' | 'ios' | 'desktop' | (string & {});

export interface RemoteControlPlaceOption {
  id: RemoteControlPlaceId;
  label?: string;
  description?: string;
  available?: boolean;
  unavailableReason?: string;
  icon?: React.ReactNode;
}

export type RemoteControlNodeStatus = 'online' | 'offline' | 'busy' | 'error';

export interface RemoteControlNodeItem {
  id: string;
  name: string;
  /** Optional subtitle (surface, host, project, or route summary). */
  detail?: string | null;
  status?: RemoteControlNodeStatus | string | null;
  statusLabel?: string | null;
  /** Whether remote control is enabled for this node/session. */
  enabled?: boolean;
  /** Optional explicit busy flag while toggling this node. */
  busy?: boolean;
  /** Optional route / places summary for this node. */
  routeSummary?: string | null;
}

export type RemoteControlActionResult =
  | boolean
  | void
  | {
      ok?: boolean;
      error?: string | null;
      message?: string | null;
    };

export interface RemoteControlSavePayload {
  /** Null when a session reverts to inheriting the account default. */
  inheritAccount: boolean;
  enabled: boolean;
  places: string[];
  sessionId?: string;
}

export interface RemoteControlPanelProps {
  /** Optional session id when configuring a single session instead of the whole account. */
  sessionId?: string;
  /** Optional display title for the session. */
  sessionTitle?: string;
  /** Master remote control on/off state. */
  enabled?: boolean;
  /** Currently selected place ids (`web`, `tg`, `ios`, `desktop`, ...). */
  selectedPlaces?: readonly string[];
  /** Account-level default places (used when `sessionId` inherits account settings). */
  accountPlaces?: readonly string[];
  /** Initial/controlled inherit-account mode when `sessionId` is provided. */
  inheritAccount?: boolean;
  /** Available places to toggle (defaults to Web panel, Telegram, iOS, Desktop). */
  places?: readonly RemoteControlPlaceOption[];
  /** Optional list of managed nodes / remote-steerable sessions. */
  nodes?: readonly RemoteControlNodeItem[];
  /** Optional transport / relay hint displayed at the bottom. */
  viaLabel?: string | null;
  /** Optional security note override. */
  securityNote?: string | null;
  /** Hide own heading when embedded inside a row that already labels the panel. */
  compact?: boolean;
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  /** Immediate toggle callback for the master switch. */
  onToggleEnabled?: (
    enabled: boolean
  ) => Promise<RemoteControlActionResult> | RemoteControlActionResult;
  /** Explicit Save callback when editing places / inherit mode. */
  onSave?: (
    payload: RemoteControlSavePayload
  ) => Promise<RemoteControlActionResult> | RemoteControlActionResult;
  /** Per-node toggle callback for the managed nodes list. */
  onToggleNode?: (
    nodeId: string,
    enabled: boolean
  ) => Promise<RemoteControlActionResult> | RemoteControlActionResult;
  /** One-click emergency disable across all sessions/places (confirmed inline). */
  onTurnOffEverywhere?: () => Promise<RemoteControlActionResult> | RemoteControlActionResult;
  onRetry?: () => void;
  onDone?: () => void;
  className?: string;
  testId?: string;
}

const DEFAULT_PLACE_IDS: readonly RemoteControlPlaceId[] = ['web', 'tg', 'ios', 'desktop'];

function defaultPlaceLabel(id: string): string {
  switch (id) {
    case 'web':
      return tx('remoteControlPanel.place_web');
    case 'tg':
    case 'telegram':
      return tx('remoteControlPanel.place_tg');
    case 'ios':
      return tx('remoteControlPanel.place_ios');
    case 'desktop':
      return tx('remoteControlPanel.place_desktop');
    default:
      return id;
  }
}

function defaultPlaceIcon(id: string): React.ReactNode {
  switch (id) {
    case 'tg':
    case 'telegram':
      return <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'ios':
      return <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'desktop':
      return <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

function nodeStatusDot(status?: string | null): string {
  const s = (status || '').toLowerCase();
  if (s === 'online' || s === 'connected' || s === 'ok' || s === 'work' || s === 'active') {
    return 'status-dot-work';
  }
  if (s === 'busy' || s === 'wait' || s === 'connecting' || s === 'degraded') {
    return 'status-dot-wait';
  }
  if (s === 'error' || s === 'fail' || s === 'failed') {
    return 'status-dot-fail';
  }
  return 'status-dot-idle';
}

function nodeStatusText(status?: string | null, label?: string | null): string {
  if (label && label.trim()) return label.trim();
  const s = (status || '').toLowerCase();
  if (s === 'online' || s === 'connected' || s === 'ok' || s === 'active') {
    return tx('remoteControlPanel.node_online');
  }
  if (s === 'busy' || s === 'work') return tx('remoteControlPanel.node_busy');
  if (s === 'error' || s === 'fail' || s === 'failed') return tx('remoteControlPanel.node_error');
  return tx('remoteControlPanel.node_offline');
}

function normalizeResult(res: RemoteControlActionResult): { ok: boolean; message?: string } {
  if (res === false) return { ok: false };
  if (res && typeof res === 'object') {
    return {
      ok: res.ok !== false,
      message: res.error || res.message || undefined,
    };
  }
  return { ok: true };
}

/** Short one-line summary for the current remote-control state ("Web panel, Telegram" / "Off"). */
export function formatRemoteControlSummary(
  enabled: boolean,
  places: readonly string[],
  placeLabels?: Record<string, string>
): string {
  if (!enabled || places.length === 0) return tx('remoteControlPanel.off');
  return places.map((id) => placeLabels?.[id] ?? defaultPlaceLabel(id)).join(', ');
}

/**
 * RemoteControlPanel — Canonical, purely presentational Remote Control settings and managed-nodes
 * panel for the `renderRemotePanel` slot of `UnifiedSessionsHub`.
 */
export const RemoteControlPanel: React.FC<RemoteControlPanelProps> = ({
  sessionId,
  sessionTitle,
  enabled,
  selectedPlaces = [],
  accountPlaces,
  inheritAccount: inheritAccountProp,
  places,
  nodes = [],
  viaLabel,
  securityNote,
  compact = false,
  loading = false,
  saving: externalSaving = false,
  error = null,
  onToggleEnabled,
  onSave,
  onToggleNode,
  onTurnOffEverywhere,
  onRetry,
  onDone,
  className = '',
  testId = 'remote-control-panel',
}) => {
  const placeOptions = useMemo<readonly RemoteControlPlaceOption[]>(
    () =>
      places && places.length > 0
        ? places
        : DEFAULT_PLACE_IDS.map((id) => ({ id, available: true })),
    [places]
  );

  const initialInherit = Boolean(sessionId) && Boolean(inheritAccountProp);
  const [asAccount, setAsAccount] = useState(initialInherit);
  const [draftPlaces, setDraftPlaces] = useState<string[]>([...selectedPlaces]);
  const [draftEnabled, setDraftEnabled] = useState<boolean>(
    enabled ?? selectedPlaces.length > 0
  );
  const [savingInternal, setSavingInternal] = useState(false);
  const [togglingMaster, setTogglingMaster] = useState(false);
  const [confirmKill, setConfirmKill] = useState(false);
  const [killing, setKilling] = useState(false);
  const [nodeBusy, setNodeBusy] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const selectedKey = selectedPlaces.join(',');
  useEffect(() => {
    setAsAccount(Boolean(sessionId) && Boolean(inheritAccountProp));
    setDraftPlaces([...selectedPlaces]);
    setDraftEnabled(enabled ?? selectedPlaces.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, inheritAccountProp, enabled, selectedKey]);

  const effectivePlaces = useMemo(() => {
    if (sessionId && asAccount) return [...(accountPlaces ?? selectedPlaces)];
    return draftEnabled ? draftPlaces : [];
  }, [sessionId, asAccount, accountPlaces, selectedPlaces, draftEnabled, draftPlaces]);

  const labelMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const opt of placeOptions) {
      out[opt.id] = opt.label ?? defaultPlaceLabel(opt.id);
    }
    return out;
  }, [placeOptions]);

  const baselineEnabled = enabled ?? selectedPlaces.length > 0;
  const dirty = Boolean(
    onSave &&
      (sessionId
        ? asAccount !== Boolean(inheritAccountProp) ||
          (!asAccount &&
            (draftEnabled !== baselineEnabled || draftPlaces.join(',') !== selectedKey))
        : draftEnabled !== baselineEnabled || draftPlaces.join(',') !== selectedKey)
  );

  const isBusy = externalSaving || savingInternal;

  const togglePlace = (placeId: string, checked: boolean) => {
    setNote(null);
    setDraftPlaces((cur) => {
      const next = checked
        ? cur.includes(placeId)
          ? cur
          : [...cur, placeId]
        : cur.filter((x) => x !== placeId);
      setDraftEnabled(next.length > 0);
      return next;
    });
  };

  const handleMasterToggle = async (nextOn: boolean) => {
    setNote(null);
    const availableIds = placeOptions
      .filter((p) => p.available !== false)
      .map((p) => p.id);
    const nextPlaces = nextOn
      ? draftPlaces.length > 0
        ? draftPlaces
        : availableIds.slice(0, 1)
      : [];

    setDraftEnabled(nextOn);
    if (nextOn && draftPlaces.length === 0 && nextPlaces.length > 0) {
      setDraftPlaces(nextPlaces);
    }

    if (onToggleEnabled) {
      setTogglingMaster(true);
      try {
        const res = normalizeResult(await onToggleEnabled(nextOn));
        if (!res.ok) {
          setDraftEnabled(!nextOn);
          setNote({
            tone: 'err',
            text: res.message || tx('remoteControlPanel.not_saved'),
          });
        } else if (res.message) {
          setNote({ tone: 'ok', text: res.message });
        }
      } catch (err) {
        setDraftEnabled(!nextOn);
        setNote({
          tone: 'err',
          text:
            err instanceof Error && err.message
              ? err.message
              : tx('remoteControlPanel.not_saved'),
        });
      } finally {
        setTogglingMaster(false);
      }
    }
  };

  const handleSave = async () => {
    if (!onSave || isBusy) return;
    setSavingInternal(true);
    setNote(null);
    try {
      const payload: RemoteControlSavePayload = {
        inheritAccount: Boolean(sessionId && asAccount),
        enabled: sessionId && asAccount ? (accountPlaces?.length ?? 0) > 0 : draftEnabled && draftPlaces.length > 0,
        places: sessionId && asAccount ? [] : draftEnabled ? draftPlaces : [],
        sessionId,
      };
      const res = normalizeResult(await onSave(payload));
      if (!res.ok) {
        setNote({
          tone: 'err',
          text: res.message || tx('remoteControlPanel.not_saved'),
        });
      } else {
        setNote({
          tone: 'ok',
          text: res.message || tx('remoteControlPanel.saved'),
        });
        onDone?.();
      }
    } catch (err) {
      setNote({
        tone: 'err',
        text:
          err instanceof Error && err.message
            ? err.message
            : tx('remoteControlPanel.not_saved'),
      });
    } finally {
      setSavingInternal(false);
    }
  };

  const handleTurnOffEverywhere = async () => {
    if (!onTurnOffEverywhere || killing) return;
    setKilling(true);
    setNote(null);
    try {
      const res = normalizeResult(await onTurnOffEverywhere());
      if (!res.ok) {
        setNote({
          tone: 'err',
          text: res.message || tx('remoteControlPanel.not_saved'),
        });
      } else {
        setDraftEnabled(false);
        setDraftPlaces([]);
        setConfirmKill(false);
        setNote({
          tone: 'ok',
          text: res.message || tx('remoteControlPanel.turned_off_everywhere'),
        });
        onDone?.();
      }
    } catch (err) {
      setNote({
        tone: 'err',
        text:
          err instanceof Error && err.message
            ? err.message
            : tx('remoteControlPanel.not_saved'),
      });
    } finally {
      setKilling(false);
    }
  };

  const handleNodeToggle = async (node: RemoteControlNodeItem, nextEnabled: boolean) => {
    if (!onToggleNode) return;
    setNodeBusy((cur) => ({ ...cur, [node.id]: true }));
    setNote(null);
    try {
      const res = normalizeResult(await onToggleNode(node.id, nextEnabled));
      if (!res.ok) {
        setNote({
          tone: 'err',
          text: res.message || tx('remoteControlPanel.not_saved'),
        });
      }
    } catch (err) {
      setNote({
        tone: 'err',
        text:
          err instanceof Error && err.message
            ? err.message
            : tx('remoteControlPanel.not_saved'),
      });
    } finally {
      setNodeBusy((cur) => ({ ...cur, [node.id]: false }));
    }
  };

  const statusLine = formatRemoteControlSummary(
    effectivePlaces.length > 0,
    effectivePlaces,
    labelMap
  );

  if (loading) {
    return (
      <div
        data-testid={testId}
        data-state="loading"
        className={`flex items-center gap-2 text-xs text-muted px-1 py-3 ${className}`}
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
        <span>{tx('remoteControlPanel.loading')}</span>
      </div>
    );
  }

  return (
    <div
      data-testid={testId}
      className={`flex flex-col gap-2 min-w-0 max-w-full ${className}`}
    >
      {!compact && (
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Radio
              className={`h-3.5 w-3.5 shrink-0 ${
                effectivePlaces.length > 0 ? 'text-success' : 'text-muted'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-body truncate">
                {sessionId
                  ? sessionTitle || tx('remoteControlPanel.session_title')
                  : tx('remoteControlPanel.title')}
              </div>
              <div className="text-2xs text-muted truncate">{statusLine}</div>
            </div>
          </div>

          {!(sessionId && asAccount) && (
            <Switch
              size="sm"
              checked={draftEnabled && draftPlaces.length > 0}
              disabled={togglingMaster || isBusy}
              aria-label={tx('remoteControlPanel.toggle_aria')}
              data-testid={`${testId}-master-switch`}
              onCheckedChange={(next) => void handleMasterToggle(next)}
            />
          )}
        </div>
      )}

      {compact && !(sessionId && asAccount) && onToggleEnabled && (
        <div className="flex items-center justify-between gap-2 surface border border-hair px-2.5 py-2 min-w-0">
          <div className="min-w-0">
            <div className="text-xs font-medium text-body truncate">
              {tx('remoteControlPanel.status_label')}
            </div>
            <div className="text-2xs text-muted truncate">{statusLine}</div>
          </div>
          <Switch
            size="sm"
            checked={draftEnabled && draftPlaces.length > 0}
            disabled={togglingMaster || isBusy}
            aria-label={tx('remoteControlPanel.toggle_aria')}
            data-testid={`${testId}-master-switch`}
            onCheckedChange={(next) => void handleMasterToggle(next)}
          />
        </div>
      )}

      {error && (
        <div
          role="alert"
          data-testid={`${testId}-error`}
          className="notice notice-danger px-3 py-2 text-xs text-danger flex items-center justify-between gap-2"
        >
          <span className="min-w-0 break-words">{error}</span>
          {onRetry && (
            <Button
              size="xs"
              variant="ghost"
              onClick={onRetry}
              className="shrink-0"
              leading={<RefreshCw className="h-3 w-3" aria-hidden="true" />}
            >
              {tx('remoteControlPanel.retry')}
            </Button>
          )}
        </div>
      )}

      {sessionId && (
        <SegmentedControl<'account' | 'custom'>
          size="xs"
          fullWidth
          aria-label={tx('remoteControlPanel.scope_aria')}
          value={asAccount ? 'account' : 'custom'}
          options={[
            { value: 'account', label: tx('remoteControlPanel.as_account') },
            { value: 'custom', label: tx('remoteControlPanel.custom_places') },
          ]}
          onValueChange={(v) => {
            setNote(null);
            setAsAccount(v === 'account');
          }}
        />
      )}

      {placeOptions.length > 0 && (
        <div className="flex flex-col gap-1.5 min-w-0" data-testid={`${testId}-places`}>
          {placeOptions.map((opt) => {
            const on = effectivePlaces.includes(opt.id);
            const locked = Boolean(sessionId && asAccount);
            const unavailable = opt.available === false;
            const disabled = locked || unavailable || isBusy;
            const placeLabel = opt.label ?? defaultPlaceLabel(opt.id);
            const placeDesc = unavailable
              ? opt.unavailableReason || tx('remoteControlPanel.unavailable')
              : opt.description || tx('remoteControlPanel.place_description');

            return (
              <label
                key={opt.id}
                data-testid={`${testId}-place-${opt.id}`}
                className={`flex items-start gap-2 rounded-[var(--imp-radius-md)] px-2.5 py-2 border border-hair transition-colors min-w-0 ${
                  on ? 'surface state-selected' : 'surface'
                } ${disabled ? 'opacity-60' : 'cursor-pointer'}`}
                title={unavailable ? placeDesc : undefined}
              >
                <Checkbox
                  checked={on}
                  disabled={disabled}
                  onCheckedChange={(checked) => togglePlace(opt.id, checked)}
                />
                <span className="mt-0.5 text-primary shrink-0">
                  {opt.icon ?? defaultPlaceIcon(opt.id)}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-medium text-body truncate">{placeLabel}</span>
                  <span className="block text-2xs text-muted leading-snug break-words">
                    {placeDesc}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {nodes.length > 0 && (
        <div className="flex flex-col gap-1.5 min-w-0" data-testid={`${testId}-nodes`}>
          <div className="px-0.5 text-2xs font-semibold uppercase tracking-wider text-muted">
            {tx('remoteControlPanel.managed_nodes')}
          </div>
          <div className="flex flex-col gap-1 max-h-[180px] overflow-y-auto pr-0.5 min-w-0">
            {nodes.map((node) => {
              const isNodeBusy = Boolean(node.busy || nodeBusy[node.id]);
              return (
                <div
                  key={node.id}
                  data-testid={`${testId}-node-${node.id}`}
                  className="surface border border-hair px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className={`status-dot shrink-0 ${nodeStatusDot(node.status)}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-body truncate">{node.name}</div>
                      <div className="text-2xs text-muted truncate">
                        {nodeStatusText(node.status, node.statusLabel)}
                        {node.routeSummary ? ` · ${node.routeSummary}` : ''}
                        {node.detail ? ` · ${node.detail}` : ''}
                      </div>
                    </div>
                  </div>
                  {onToggleNode && (
                    <Switch
                      size="sm"
                      checked={Boolean(node.enabled)}
                      disabled={isNodeBusy}
                      aria-label={tx('remoteControlPanel.toggle_node_aria', { name: node.name })}
                      data-testid={`${testId}-node-toggle-${node.id}`}
                      onCheckedChange={(next) => void handleNodeToggle(node, next)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-start gap-1.5 surface border border-hair px-2.5 py-2 text-2xs text-muted min-w-0">
        <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" aria-hidden="true" />
        <span className="min-w-0 leading-snug break-words">
          {securityNote ??
            (effectivePlaces.length === 0
              ? tx('remoteControlPanel.off_now')
              : tx('remoteControlPanel.on_now', {
                  places: effectivePlaces.map((id) => labelMap[id] ?? defaultPlaceLabel(id)).join(', '),
                }))}
          {dirty ? ` ${tx('remoteControlPanel.changes_apply_on_save')}` : ''}
        </span>
      </div>

      {(onSave || onTurnOffEverywhere) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {onSave ? (
            <Button
              size="xs"
              variant="primary"
              loading={isBusy}
              disabled={!dirty && !isBusy}
              data-testid={`${testId}-save`}
              onClick={() => void handleSave()}
            >
              {tx('remoteControlPanel.save')}
            </Button>
          ) : (
            <span />
          )}

          {onTurnOffEverywhere && (
            <div className="flex items-center gap-1">
              {confirmKill ? (
                <>
                  <Button
                    size="xs"
                    variant="danger"
                    loading={killing}
                    data-testid={`${testId}-confirm-kill`}
                    onClick={() => void handleTurnOffEverywhere()}
                  >
                    {tx('remoteControlPanel.confirm_turn_off')}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={killing}
                    onClick={() => setConfirmKill(false)}
                  >
                    {tx('remoteControlPanel.cancel')}
                  </Button>
                </>
              ) : (
                <Button
                  size="xs"
                  variant="ghost-danger"
                  disabled={isBusy || killing}
                  data-testid={`${testId}-kill-btn`}
                  onClick={() => setConfirmKill(true)}
                  leading={<Power className="h-3 w-3" aria-hidden="true" />}
                >
                  {tx('remoteControlPanel.turn_off_everywhere')}
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {note && (
        <div
          role={note.tone === 'err' ? 'alert' : 'status'}
          aria-live="polite"
          data-testid={`${testId}-note`}
          className={`text-2xs leading-snug ${
            note.tone === 'err' ? 'text-danger' : 'text-success'
          }`}
        >
          {note.text}
        </div>
      )}

      {viaLabel && (
        <div className="text-2xs text-subtle leading-snug break-words">{viaLabel}</div>
      )}
    </div>
  );
};
