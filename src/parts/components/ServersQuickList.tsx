import React, { useState } from 'react';
import { Loader2, Plus, RefreshCw, Settings2, Trash2, X, Zap } from 'lucide-react';
import { Button, IconButton, Input, SegmentedControl, Textarea } from '../../controls';
import { tx } from '../lib/i18n';

export type ServerQuickStatusTone = 'ok' | 'wait' | 'bad';

export type ServerQuickAuthMode = 'key' | 'password';

export interface ServerQuickItem {
  id: string;
  /** Optional friendly name shown as primary heading (falls back to endpoint / host). */
  label?: string | null;
  /** Hostname or IP address (optional when `endpoint` is provided). */
  host?: string;
  /** Optional SSH port (defaults to 22 when omitted). */
  port?: number;
  /** Combined `host` or `host:port` string (takes precedence when present). */
  endpoint?: string;
  /** SSH login user (`user` alias also supported). */
  username?: string | null;
  user?: string | null;
  /** Raw status value (`ok`, `connected`, `ready`, `pending`, `testing`, `error`, `failed`, `offline`, etc.). */
  status?: string | null;
  /** Optional explicit human-readable status / last error text. */
  statusText?: string | null;
  lastError?: string | null;
  /** Optional per-row external busy flags. */
  testing?: boolean;
  removing?: boolean;
}

export interface ServerQuickAddInput {
  label?: string;
  endpoint: string;
  host: string;
  port?: number;
  username: string;
  authMode: ServerQuickAuthMode;
  secret: string;
}

export type ServerQuickTestResult =
  | boolean
  | string
  | void
  | {
      ok: boolean;
      detail?: string | null;
    };

export type ServerQuickActionResult =
  | boolean
  | void
  | {
      ok?: boolean;
      error?: string | null;
    };

export interface ServersQuickListProps {
  /** Server connections provided by the host. */
  items: readonly ServerQuickItem[];
  /** High-level panel state (inferred as `loading` when `loading` is true, or `error` when `error` is set). */
  state?: 'loading' | 'ok' | 'not_on_plan' | 'error';
  loading?: boolean;
  error?: string | null;
  /** Per-server test results supplied by the host (merged with internal results from `onTest`). */
  testResults?: Record<string, string>;
  /** Tests connectivity for a server connection. */
  onTest?: (id: string) => Promise<ServerQuickTestResult> | ServerQuickTestResult;
  /** Removes a server connection. */
  onRemove?: (id: string) => Promise<ServerQuickActionResult> | ServerQuickActionResult;
  /** Adds a new SSH server connection from the inline form. */
  onAdd?: (input: ServerQuickAddInput) => Promise<ServerQuickActionResult> | ServerQuickActionResult;
  /** Opens full Cloud SSH management (e.g. Settings -> Cloud SSH). */
  onManage?: () => void;
  /** Optional retry callback rendered inside the error banner. */
  onRetry?: () => void;
  /** Ask for a lightweight inline confirmation before calling `onRemove` (default: true). */
  confirmRemove?: boolean;
  /** Initial state of the inline add form (default: false). */
  defaultAdding?: boolean;
  className?: string;
  testId?: string;
}

const STATUS_DOT: Record<ServerQuickStatusTone, string> = {
  ok: 'status-dot-work',
  wait: 'status-dot-wait',
  bad: 'status-dot-fail',
};

/** Maps any host status string to a canonical semantic dot tone. */
export function serverStatusTone(status?: string | null): ServerQuickStatusTone {
  const s = (status || '').trim().toLowerCase();
  if (s === 'ok' || s === 'connected' || s === 'online' || s === 'ready' || s === 'active') {
    return 'ok';
  }
  if (s === 'error' || s === 'failed' || s === 'offline' || s === 'unreachable' || s === 'bad') {
    return 'bad';
  }
  return 'wait';
}

function formatEndpoint(item: ServerQuickItem): string {
  if (item.endpoint && item.endpoint.trim()) return item.endpoint.trim();
  const host = (item.host || '').trim();
  if (!host) return item.id;
  if (typeof item.port === 'number' && item.port > 0 && item.port !== 22) {
    return `${host}:${item.port}`;
  }
  return host;
}

function parseEndpoint(raw: string): { endpoint: string; host: string; port?: number } {
  const endpoint = raw.trim();
  // IPv6 bracket form: [::1]:2222
  const ipv6Match = endpoint.match(/^\[([^\]]+)\](?::(\d+))?$/);
  if (ipv6Match) {
    const portNum = ipv6Match[2] ? Number(ipv6Match[2]) : undefined;
    return {
      endpoint,
      host: ipv6Match[1],
      port: portNum && Number.isFinite(portNum) ? portNum : undefined,
    };
  }
  const colonIdx = endpoint.lastIndexOf(':');
  if (colonIdx > 0 && endpoint.indexOf(':') === colonIdx) {
    const hostPart = endpoint.slice(0, colonIdx).trim();
    const portPart = Number(endpoint.slice(colonIdx + 1).trim());
    if (hostPart && Number.isInteger(portPart) && portPart > 0 && portPart <= 65535) {
      return { endpoint, host: hostPart, port: portPart };
    }
  }
  return { endpoint, host: endpoint };
}

/**
 * Purely presentational Cloud SSH quick-list for `UnifiedSessionsHub`'s `serversPanel` slot.
 * Supports server list with status dots, test & remove actions, inline add-SSH form,
 * and loading / empty / not-on-plan / error states strictly through props and callbacks.
 */
export const ServersQuickList: React.FC<ServersQuickListProps> = ({
  items,
  state,
  loading = false,
  error = null,
  testResults,
  onTest,
  onRemove,
  onAdd,
  onManage,
  onRetry,
  confirmRemove = true,
  defaultAdding = false,
  className = '',
  testId = 'servers-quick-list',
}) => {
  const [testingMap, setTestingMap] = useState<Record<string, boolean>>({});
  const [removingMap, setRemovingMap] = useState<Record<string, boolean>>({});
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [localResults, setLocalResults] = useState<Record<string, string>>({});
  const [rowError, setRowError] = useState<string | null>(null);

  const [adding, setAdding] = useState(defaultAdding);
  const [label, setLabel] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [username, setUsername] = useState('');
  const [authMode, setAuthMode] = useState<ServerQuickAuthMode>('key');
  const [secret, setSecret] = useState('');
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const effectiveState: 'loading' | 'ok' | 'not_on_plan' | 'error' =
    state ?? (loading ? 'loading' : error ? 'error' : 'ok');

  const handleTest = async (id: string) => {
    if (!onTest || testingMap[id]) return;
    setTestingMap((prev) => ({ ...prev, [id]: true }));
    setRowError(null);
    try {
      const res = await onTest(id);
      if (typeof res === 'string') {
        setLocalResults((prev) => ({ ...prev, [id]: res }));
      } else if (typeof res === 'boolean') {
        setLocalResults((prev) => ({
          ...prev,
          [id]: res ? tx('serversQuickList.answers') : tx('serversQuickList.does_not_answer'),
        }));
      } else if (res && typeof res === 'object') {
        setLocalResults((prev) => ({
          ...prev,
          [id]: res.ok
            ? res.detail || tx('serversQuickList.answers')
            : res.detail || tx('serversQuickList.does_not_answer'),
        }));
      }
    } catch (err) {
      setLocalResults((prev) => ({
        ...prev,
        [id]:
          err instanceof Error && err.message
            ? err.message
            : tx('serversQuickList.does_not_answer'),
      }));
    } finally {
      setTestingMap((prev) => ({ ...prev, [id]: false }));
    }
  };

  const executeRemove = async (id: string) => {
    if (!onRemove || removingMap[id]) return;
    setRemovingMap((prev) => ({ ...prev, [id]: true }));
    setRowError(null);
    try {
      const res = await onRemove(id);
      if (res === false) {
        setRowError(tx('serversQuickList.could_not_remove'));
      } else if (res && typeof res === 'object' && res.ok === false) {
        setRowError(res.error || tx('serversQuickList.could_not_remove'));
      } else {
        setConfirmingId((cur) => (cur === id ? null : cur));
      }
    } catch (err) {
      setRowError(
        err instanceof Error && err.message ? err.message : tx('serversQuickList.could_not_remove')
      );
    } finally {
      setRemovingMap((prev) => ({ ...prev, [id]: false }));
    }
  };

  const resetAddForm = () => {
    setLabel('');
    setEndpoint('');
    setUsername('');
    setAuthMode('key');
    setSecret('');
    setAddError(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdd || addBusy) return;
    const parsed = parseEndpoint(endpoint);
    const cleanUser = username.trim();
    const sentSecret = secret;
    if (!parsed.host || !cleanUser || !sentSecret.trim()) {
      setAddError(tx('serversQuickList.fill_required_fields'));
      return;
    }

    setAddBusy(true);
    setAddError(null);
    // Clear the secret from form state immediately before invoking the host callback.
    setSecret('');
    try {
      const res = await onAdd({
        label: label.trim() || undefined,
        endpoint: parsed.endpoint,
        host: parsed.host,
        port: parsed.port,
        username: cleanUser,
        authMode,
        secret: sentSecret,
      });
      if (res === false) {
        setAddError(tx('serversQuickList.could_not_add_this_server'));
        return;
      }
      if (res && typeof res === 'object' && res.ok === false) {
        setAddError(res.error || tx('serversQuickList.could_not_add_this_server'));
        return;
      }
      resetAddForm();
      setAdding(false);
    } catch (err) {
      setAddError(
        err instanceof Error && err.message
          ? err.message
          : tx('serversQuickList.could_not_add_this_server')
      );
    } finally {
      setAddBusy(false);
    }
  };

  if (effectiveState === 'loading') {
    return (
      <div
        data-testid={testId}
        data-state="loading"
        role="status"
        aria-live="polite"
        className={`flex items-center gap-2 text-xs text-muted px-1 py-3 ${className}`.trim()}
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
        <span>{tx('serversQuickList.loading_servers')}</span>
      </div>
    );
  }

  return (
    <div
      data-testid={testId}
      data-state={effectiveState}
      className={`flex flex-col gap-1.5 min-w-0 ${className}`.trim()}
    >
      {effectiveState === 'not_on_plan' && (
        <div
          data-testid={`${testId}-not-on-plan`}
          className="notice notice-warning px-3 py-2 text-xs text-warning"
        >
          {tx('serversQuickList.your_own_servers_are_not')}
        </div>
      )}

      {(effectiveState === 'error' || error) && (
        <div
          role="alert"
          data-testid={`${testId}-error`}
          className="notice notice-danger px-3 py-2 text-xs text-danger flex items-center justify-between gap-2"
        >
          <span className="min-w-0 break-words">
            {error || tx('serversQuickList.could_not_load_your_servers')}
          </span>
          {onRetry && (
            <Button
              size="xs"
              variant="secondary"
              onClick={onRetry}
              leading={<RefreshCw className="h-3 w-3" aria-hidden="true" />}
              className="shrink-0"
            >
              {tx('serversQuickList.retry')}
            </Button>
          )}
        </div>
      )}

      {rowError && (
        <div role="alert" className="notice notice-danger px-3 py-2 text-xs text-danger">
          {rowError}
        </div>
      )}

      {effectiveState === 'ok' && items.length === 0 && !adding && (
        <div
          data-testid={`${testId}-empty`}
          className="card-shape border border-dashed border-default px-3 py-4 text-center text-xs text-muted"
        >
          {tx('serversQuickList.no_servers_yet_add_one')}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-1.5 max-h-[300px] overflow-y-auto overflow-x-hidden pr-0.5 min-w-0">
          {items.map((item) => {
            const tone = serverStatusTone(item.status);
            const displayEndpoint = formatEndpoint(item);
            const loginUser = item.username ?? item.user ?? '';
            const rowTesting = Boolean(item.testing || testingMap[item.id]);
            const rowRemoving = Boolean(item.removing || removingMap[item.id]);
            const detail =
              testResults?.[item.id] ??
              localResults[item.id] ??
              item.statusText ??
              (tone === 'bad' ? item.lastError : null);
            const isConfirming = confirmingId === item.id;

            return (
              <div
                key={item.id}
                data-testid={`${testId}-row-${item.id}`}
                data-status-tone={tone}
                className="w-full min-w-0 shrink-0 surface border border-hair px-3 py-2 flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`status-dot shrink-0 ${STATUS_DOT[tone]}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-body truncate">
                      {item.label || displayEndpoint}
                    </div>
                    <div className="text-2xs font-mono text-muted truncate">
                      {loginUser ? `${loginUser}@` : ''}
                      {displayEndpoint}
                      {detail ? ` · ${detail}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onTest && (
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => void handleTest(item.id)}
                        disabled={rowTesting || rowRemoving}
                        title={tx('serversQuickList.check_the_connection_to_this')}
                        data-testid={`${testId}-test-${item.id}`}
                        className="shrink-0"
                      >
                        {rowTesting ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Zap className="h-3 w-3" aria-hidden="true" />
                        )}
                        {tx('serversQuickList.check')}
                      </Button>
                    )}
                    {onRemove && !isConfirming && (
                      <IconButton
                        size="xs"
                        variant="ghost-danger"
                        label={tx('serversQuickList.remove_server')}
                        disabled={rowTesting || rowRemoving}
                        loading={rowRemoving}
                        icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        data-testid={`${testId}-remove-${item.id}`}
                        onClick={() => {
                          if (confirmRemove) {
                            setConfirmingId(item.id);
                          } else {
                            void executeRemove(item.id);
                          }
                        }}
                      />
                    )}
                  </div>
                </div>

                {onRemove && isConfirming && (
                  <div
                    data-testid={`${testId}-confirm-remove-${item.id}`}
                    className="flex items-center justify-between gap-2 rounded-[var(--imp-radius-sm)] bg-danger/10 px-2.5 py-1.5 text-2xs"
                  >
                    <span className="text-danger font-medium truncate">
                      {tx('serversQuickList.confirm_remove_prompt')}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="xs"
                        variant="ghost"
                        disabled={rowRemoving}
                        onClick={() => setConfirmingId(null)}
                      >
                        {tx('serversQuickList.cancel')}
                      </Button>
                      <Button
                        size="xs"
                        variant="danger-solid"
                        loading={rowRemoving}
                        data-testid={`${testId}-confirm-remove-btn-${item.id}`}
                        onClick={() => void executeRemove(item.id)}
                      >
                        {tx('serversQuickList.remove')}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {adding && onAdd && (
        <form
          onSubmit={(e) => void handleAddSubmit(e)}
          data-testid={`${testId}-add-form`}
          className="surface border border-hair px-3 py-2.5 flex flex-col gap-2.5 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-body">
              {tx('serversQuickList.new_server')}
            </h4>
            <IconButton
              size="xs"
              label={tx('serversQuickList.close')}
              icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => {
                resetAddForm();
                setAdding(false);
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-2xs text-muted">{tx('serversQuickList.name_optional')}</span>
              <Input
                size="sm"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={tx('serversQuickList.prod_box')}
                maxLength={100}
                data-testid={`${testId}-add-label`}
              />
            </label>
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-2xs text-muted">
                {tx('serversQuickList.address_host_or_host_port')}
              </span>
              <Input
                size="sm"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="1.2.3.4:22"
                required
                data-testid={`${testId}-add-endpoint`}
              />
            </label>
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-2xs text-muted">{tx('serversQuickList.user')}</span>
              <Input
                size="sm"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="root"
                required
                data-testid={`${testId}-add-user`}
              />
            </label>
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-2xs text-muted">{tx('serversQuickList.how_to_sign_in')}</span>
              <SegmentedControl<ServerQuickAuthMode>
                size="xs"
                fullWidth
                aria-label={tx('serversQuickList.how_to_sign_in')}
                options={[
                  { value: 'key', label: tx('serversQuickList.ssh_key') },
                  { value: 'password', label: tx('serversQuickList.password') },
                ]}
                value={authMode}
                onValueChange={setAuthMode}
              />
            </div>
          </div>

          <label className="flex flex-col gap-1 min-w-0">
            <span className="text-2xs text-muted">
              {authMode === 'key'
                ? tx('serversQuickList.private_ssh_key')
                : tx('serversQuickList.password')}
            </span>
            {authMode === 'key' ? (
              <Textarea
                size="sm"
                rows={3}
                spellCheck={false}
                autoComplete="off"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                required
                data-testid={`${testId}-add-secret`}
                className="font-mono resize-none"
              />
            ) : (
              <Input
                size="sm"
                type="password"
                autoComplete="new-password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                required
                data-testid={`${testId}-add-secret`}
              />
            )}
            <span className="text-2xs text-muted">
              {tx('serversQuickList.kept_encrypted_in_imperal_vault')}
            </span>
          </label>

          {addError && (
            <p role="alert" className="text-2xs text-danger">
              {addError}
            </p>
          )}

          <div className="flex justify-end gap-1.5">
            <Button
              size="xs"
              variant="secondary"
              disabled={addBusy}
              onClick={() => {
                resetAddForm();
                setAdding(false);
              }}
            >
              {tx('serversQuickList.cancel')}
            </Button>
            <Button
              type="submit"
              size="xs"
              variant="primary"
              loading={addBusy}
              data-testid={`${testId}-add-submit`}
            >
              {tx('serversQuickList.add_the_server')}
            </Button>
          </div>
        </form>
      )}

      {effectiveState !== 'not_on_plan' && (onAdd || onManage) && (
        <div
          className={`grid gap-1.5 pt-1 ${onAdd && onManage ? 'grid-cols-2' : 'grid-cols-1'}`}
        >
          {onAdd && (
            <Button
              size="sm"
              fullWidth
              data-testid={`${testId}-add-toggle`}
              onClick={() => {
                if (adding) resetAddForm();
                setAdding((v) => !v);
              }}
              leading={<Plus className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
            >
              {tx('serversQuickList.add_a_server')}
            </Button>
          )}
          {onManage && (
            <Button
              size="sm"
              fullWidth
              data-testid={`${testId}-manage-btn`}
              onClick={onManage}
              leading={<Settings2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
            >
              {tx('serversQuickList.manage_servers')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
