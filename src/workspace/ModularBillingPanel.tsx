'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { sanitizeSafeNavigationUrl } from '../view-spec/url-safety';

/* ─── Canonical Modular Billing Contracts (Gateway / SDK v6.23 / UI-Kit v0.24) ─── */

export type BillingProviderStatus = 'active' | 'beta' | 'disabled' | string;

export type BillingProviderFlowType =
  | 'embedded_intent'
  | 'redirect_url'
  | 'crypto_address'
  | string;

export type BillingProviderCapability =
  | 'saved_methods'
  | 'auto_topup'
  | 'hosted_checkout'
  | 'crypto_invoice'
  | 'refunds'
  | string;

/**
 * Raw provider descriptor returned by `GET /v1/billing/payment-providers`.
 * Accepts both canonical (`provider_id`, `flow_type`, `capabilities: string[]`)
 * and Desktop/legacy aliases (`id`, `flow`, `capabilities: Record<string, boolean>`).
 */
export interface PaymentProviderDescriptor {
  provider_id?: string;
  id?: string;
  display_name?: string;
  name?: string;
  kind?: string;
  enabled?: boolean;
  configured?: boolean;
  status?: BillingProviderStatus;
  flow_type?: BillingProviderFlowType;
  flow?: BillingProviderFlowType;
  capabilities?: readonly BillingProviderCapability[] | Record<string, boolean>;
  currencies?: readonly string[];
  min_amount_cents?: number;
  icon?: string;
  description?: string;
}

export interface NormalizedPaymentProvider {
  provider_id: string;
  display_name: string;
  enabled: boolean;
  configured: boolean;
  status: BillingProviderStatus;
  flow_type: BillingProviderFlowType;
  capabilities: readonly string[];
  currencies: readonly string[];
  min_amount_cents?: number;
  icon?: string;
  description?: string;
}

export interface PaymentProvidersResponse {
  default_provider?: string;
  providers: readonly PaymentProviderDescriptor[];
}

export interface SavedPaymentMethod {
  id: string;
  provider: string;
  type: string;
  brand?: string;
  last4?: string;
  exp_month?: number | null;
  exp_year?: number | null;
  is_default?: boolean;
  status?: 'active' | 'expired' | 'pending' | string;
  label?: string;
  metadata?: Record<string, unknown>;
}

export interface CheckoutSession {
  provider: string;
  mode: BillingProviderFlowType;
  client_secret?: string;
  publishable_key?: string;
  redirect_url?: string;
  crypto_address?: string;
  crypto_network?: string;
  amount_cents?: number;
  currency: string;
  expires_at?: string;
  payment_intent_id?: string;
  succeeded?: boolean;
  requires_action?: boolean;
}

export interface BillingTopUpPreset {
  id?: string;
  label?: string;
  tokens: number;
  price_cents: number;
  currency?: string;
  badge?: string;
}

export interface BillingPlanOption {
  id: string;
  name: string;
  period?: 'month' | 'year' | string;
  price_cents: number;
  currency?: string;
  description?: string;
  current?: boolean;
}

export interface StartTopUpRequest {
  provider: string;
  tokens: number;
  price_cents: number;
  currency: string;
  payment_method_id?: string;
}

export interface StartCheckoutRequest {
  provider: string;
  plan: string;
  period?: string;
  payment_method_id?: string;
}

export function normalizeCapabilities(
  raw?: readonly string[] | Record<string, boolean>,
): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }
  return Object.entries(raw)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) => key);
}

export function normalizePaymentProvider(
  raw: PaymentProviderDescriptor,
): NormalizedPaymentProvider {
  const providerId = (raw.provider_id ?? raw.id ?? 'unknown').trim();
  const displayName =
    raw.display_name ??
    raw.name ??
    (providerId.length > 0
      ? providerId.charAt(0).toUpperCase() + providerId.slice(1)
      : 'Payment provider');
  const status: BillingProviderStatus = raw.status ?? (raw.enabled === false ? 'disabled' : 'active');
  const enabled = raw.enabled ?? status !== 'disabled';
  const configured = raw.configured ?? enabled;
  const flowType: BillingProviderFlowType = raw.flow_type ?? raw.flow ?? 'redirect_url';
  return {
    provider_id: providerId,
    display_name: displayName,
    enabled,
    configured,
    status,
    flow_type: flowType,
    capabilities: normalizeCapabilities(raw.capabilities),
    currencies: Array.isArray(raw.currencies) && raw.currencies.length > 0 ? raw.currencies : ['USD'],
    min_amount_cents: raw.min_amount_cents,
    icon: raw.icon ?? raw.kind ?? providerId,
    description: raw.description,
  };
}

export function providerHasCapability(
  provider: NormalizedPaymentProvider | PaymentProviderDescriptor,
  capability: BillingProviderCapability,
): boolean {
  const caps = normalizeCapabilities(provider.capabilities);
  return caps.includes(capability);
}

export function formatMoneyCents(cents: number, currency = 'USD'): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function renderProviderIcon(provider: NormalizedPaymentProvider): React.ReactNode {
  const key = (provider.icon ?? provider.provider_id).toLowerCase();
  if (key.includes('crypto') || provider.flow_type === 'crypto_address') {
    return <Coins className="size-4 shrink-0" aria-hidden="true" />;
  }
  if (key.includes('paypal') || key.includes('wallet')) {
    return <Wallet className="size-4 shrink-0" aria-hidden="true" />;
  }
  if (key.includes('stripe') || key.includes('card') || provider.flow_type === 'embedded_intent') {
    return <CreditCard className="size-4 shrink-0" aria-hidden="true" />;
  }
  return <Globe className="size-4 shrink-0" aria-hidden="true" />;
}

/* ─── PaymentMethodPicker ─────────────────────────────────────────────────── */

export interface PaymentMethodPickerProps {
  providers: readonly PaymentProviderDescriptor[];
  selectedProviderId?: string | null;
  defaultProviderId?: string | null;
  onSelectProvider?: (providerId: string, provider: NormalizedPaymentProvider) => void;
  methods?: readonly SavedPaymentMethod[];
  selectedMethodId?: string | null;
  onSelectMethod?: (methodId: string, method: SavedPaymentMethod) => void;
  onSetDefaultMethod?: (methodId: string) => void | Promise<void>;
  onDeleteMethod?: (methodId: string) => void | Promise<void>;
  onAddMethod?: (providerId: string) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
  testId?: string;
}

export const PaymentMethodPicker: React.FC<PaymentMethodPickerProps> = ({
  providers,
  selectedProviderId,
  defaultProviderId,
  onSelectProvider,
  methods = [],
  selectedMethodId,
  onSelectMethod,
  onSetDefaultMethod,
  onDeleteMethod,
  onAddMethod,
  disabled = false,
  className,
  testId = 'payment-method-picker',
}) => {
  const normalizedProviders = useMemo(
    () => providers.map(normalizePaymentProvider),
    [providers],
  );

  const [internalProviderId, setInternalProviderId] = useState<string>(() => {
    if (selectedProviderId) return selectedProviderId;
    if (defaultProviderId) return defaultProviderId;
    const firstActive = normalizedProviders.find((p) => p.enabled && p.configured && p.status !== 'disabled');
    return firstActive?.provider_id ?? normalizedProviders[0]?.provider_id ?? '';
  });

  const activeProviderId = selectedProviderId ?? internalProviderId;
  const activeProvider = useMemo(
    () =>
      normalizedProviders.find((p) => p.provider_id === activeProviderId) ??
      normalizedProviders.find((p) => p.enabled && p.configured) ??
      normalizedProviders[0] ??
      null,
    [activeProviderId, normalizedProviders],
  );

  const handleChooseProvider = useCallback(
    (provider: NormalizedPaymentProvider) => {
      if (disabled || !provider.enabled || !provider.configured || provider.status === 'disabled') {
        return;
      }
      setInternalProviderId(provider.provider_id);
      onSelectProvider?.(provider.provider_id, provider);
    },
    [disabled, onSelectProvider],
  );

  const filteredMethods = useMemo(() => {
    if (!activeProvider) return methods;
    return methods.filter((m) => (m.provider || 'stripe') === activeProvider.provider_id);
  }, [activeProvider, methods]);

  const supportsSavedMethods = activeProvider
    ? providerHasCapability(activeProvider, 'saved_methods')
    : false;

  if (normalizedProviders.length === 0) {
    return (
      <div
        data-testid={testId}
        className={['imp-billing-empty surface imp-d-panel p-4 text-sm imp-d-tx-m', className]
          .filter(Boolean)
          .join(' ')}
      >
        No payment providers are currently enabled for this workspace.
      </div>
    );
  }

  return (
    <div
      data-testid={testId}
      className={['imp-billing-picker flex flex-col gap-3 min-w-0', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        role="radiogroup"
        aria-label="Payment provider"
        className="imp-billing-provider-grid"
      >
        {normalizedProviders.map((provider) => {
          const isAvailable = provider.enabled && provider.configured && provider.status !== 'disabled';
          const isSelected = activeProvider?.provider_id === provider.provider_id;
          return (
            <button
              key={provider.provider_id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled || !isAvailable}
              data-testid={`${testId}-provider-${provider.provider_id}`}
              data-provider-id={provider.provider_id}
              data-flow-type={provider.flow_type}
              data-selected={isSelected ? 'true' : 'false'}
              onClick={() => handleChooseProvider(provider)}
              className={[
                'imp-billing-provider-card focus-ring',
                isSelected ? 'is-selected' : '',
                !isAvailable ? 'is-disabled' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className="flex items-center justify-between gap-2 w-full min-w-0">
                <span className="flex items-center gap-2 min-w-0 font-medium text-sm text-body">
                  {renderProviderIcon(provider)}
                  <span className="truncate">{provider.display_name}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {provider.status === 'beta' ? (
                    <span className="badge badge-info text-xs px-1.5 py-0.5">Beta</span>
                  ) : null}
                  {!isAvailable ? (
                    <span className="badge badge-neutral text-xs px-1.5 py-0.5">Unavailable</span>
                  ) : isSelected ? (
                    <Check className="size-4 text-primary" aria-hidden="true" />
                  ) : null}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs imp-d-tx-m">
                <span>{provider.currencies.join(' / ')}</span>
                {typeof provider.min_amount_cents === 'number' && provider.min_amount_cents > 0 ? (
                  <span>
                    - Min {formatMoneyCents(provider.min_amount_cents, provider.currencies[0])}
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      {activeProvider && (supportsSavedMethods || filteredMethods.length > 0) ? (
        <div
          data-testid={`${testId}-methods`}
          className="flex flex-col gap-2 min-w-0 rounded-lg border imp-d-bd bg-card p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider imp-d-tx-m">
              Saved methods ({activeProvider.display_name})
            </span>
            {onAddMethod && supportsSavedMethods ? (
              <button
                type="button"
                disabled={disabled}
                data-testid={`${testId}-add-method`}
                onClick={() => void onAddMethod(activeProvider.provider_id)}
                className="button-base button-ghost focus-ring inline-flex items-center gap-1 text-xs"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Add method</span>
              </button>
            ) : null}
          </div>

          {filteredMethods.length === 0 ? (
            <p className="text-xs imp-d-tx-m">
              No saved payment methods for {activeProvider.display_name} yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
              {filteredMethods.map((method) => {
                const isSelected = selectedMethodId
                  ? selectedMethodId === method.id
                  : Boolean(method.is_default);
                const title =
                  method.label ??
                  [method.brand ?? method.type, method.last4 ? `•••• ${method.last4}` : '']
                    .filter(Boolean)
                    .join(' ');
                const expiry =
                  method.exp_month && method.exp_year
                    ? `${String(method.exp_month).padStart(2, '0')}/${String(method.exp_year).slice(-2)}`
                    : null;

                return (
                  <li
                    key={method.id}
                    data-testid={`${testId}-method-${method.id}`}
                    data-provider={method.provider}
                    className={[
                      'imp-billing-method-row',
                      isSelected ? 'is-selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelectMethod?.(method.id, method)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left focus-ring rounded-md px-1 py-0.5"
                    >
                      <CreditCard className="size-4 shrink-0 imp-d-tx-m" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-body">
                        {title || method.id}
                      </span>
                      {expiry ? (
                        <span className="text-xs font-mono imp-d-tx-m shrink-0">{expiry}</span>
                      ) : null}
                      {method.is_default ? (
                        <span className="badge badge-primary text-xs px-1.5 py-0.5 shrink-0">
                          Default
                        </span>
                      ) : null}
                      {method.status === 'expired' ? (
                        <span className="badge badge-danger text-xs px-1.5 py-0.5 shrink-0">
                          Expired
                        </span>
                      ) : null}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {!method.is_default && onSetDefaultMethod ? (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => void onSetDefaultMethod(method.id)}
                          className="button-base button-ghost focus-ring text-xs"
                        >
                          Set default
                        </button>
                      ) : null}
                      {onDeleteMethod ? (
                        <button
                          type="button"
                          disabled={disabled}
                          aria-label={`Remove ${title || method.id}`}
                          onClick={() => void onDeleteMethod(method.id)}
                          className="imp-touch-icon button-base button-ghost focus-ring text-danger"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
};

/* ─── ModularBillingPanel ─────────────────────────────────────────────────── */

export interface ModularBillingPanelProps {
  /** Providers list or full response from `GET /v1/billing/payment-providers`. */
  providers: readonly PaymentProviderDescriptor[] | PaymentProvidersResponse;
  /** Saved payment methods from `GET /v1/billing/payment-methods`. */
  methods?: readonly SavedPaymentMethod[];
  /** Current token/credit balance snapshot. */
  balance?: {
    tokens?: number;
    credits_usd?: number;
    plan_name?: string;
    auto_topup_enabled?: boolean;
  };
  /** Top-up pack presets (tokens + price_cents). */
  topUpPresets?: readonly BillingTopUpPreset[];
  /** Optional subscription plan cards. */
  plans?: readonly BillingPlanOption[];
  selectedProviderId?: string | null;
  onSelectProvider?: (providerId: string, provider: NormalizedPaymentProvider) => void;
  /** Canonical top-up handler (`POST /v1/billing/topup`). */
  onStartTopUp?: (req: StartTopUpRequest) => Promise<CheckoutSession | void> | CheckoutSession | void;
  /** Alias for `onStartTopUp`. */
  onTopUp?: (req: StartTopUpRequest) => Promise<CheckoutSession | void> | CheckoutSession | void;
  /** Canonical checkout handler (`POST /v1/billing/checkout`). */
  onStartCheckout?: (req: StartCheckoutRequest) => Promise<CheckoutSession | void> | CheckoutSession | void;
  /** Alias for `onStartCheckout`. */
  onCheckout?: (req: StartCheckoutRequest) => Promise<CheckoutSession | void> | CheckoutSession | void;
  /** Open provider billing portal (for hosted portal flows). */
  onOpenPortal?: (providerId: string) => void | Promise<void>;
  /** Safe external redirect handler for `mode === 'redirect_url'`. */
  onOpenRedirectUrl?: (url: string, session: CheckoutSession) => void;
  /** Custom renderer for `mode === 'embedded_intent'` (e.g. Stripe PaymentElement). */
  renderEmbeddedCheckout?: (
    session: CheckoutSession,
    controls: { onDismiss: () => void },
  ) => React.ReactNode;
  onSetDefaultMethod?: (methodId: string) => void | Promise<void>;
  onDeleteMethod?: (methodId: string) => void | Promise<void>;
  onAddMethod?: (providerId: string) => void | Promise<void>;
  onRefresh?: () => void | Promise<void>;
  loading?: boolean;
  error?: string | null;
  className?: string;
  testId?: string;
}

const DEFAULT_TOPUP_PRESETS: readonly BillingTopUpPreset[] = [
  { id: 'pack-10', tokens: 10_000, price_cents: 1000, currency: 'USD' },
  { id: 'pack-25', tokens: 25_000, price_cents: 2500, currency: 'USD', badge: 'Popular' },
  { id: 'pack-100', tokens: 100_000, price_cents: 10000, currency: 'USD' },
];

export const ModularBillingPanel: React.FC<ModularBillingPanelProps> = ({
  providers,
  methods = [],
  balance,
  topUpPresets = DEFAULT_TOPUP_PRESETS,
  plans = [],
  selectedProviderId,
  onSelectProvider,
  onStartTopUp,
  onTopUp,
  onStartCheckout,
  onCheckout,
  onOpenPortal,
  onOpenRedirectUrl,
  renderEmbeddedCheckout,
  onSetDefaultMethod,
  onDeleteMethod,
  onAddMethod,
  onRefresh,
  loading = false,
  error = null,
  className,
  testId = 'modular-billing-panel',
}) => {
  const providerList: readonly PaymentProviderDescriptor[] = useMemo(
    () => (Array.isArray(providers) ? providers : (providers as PaymentProvidersResponse).providers),
    [providers],
  );
  const defaultProviderId = useMemo(
    () => (Array.isArray(providers) ? undefined : (providers as PaymentProvidersResponse).default_provider),
    [providers],
  );
  const normalizedProviders: NormalizedPaymentProvider[] = useMemo(
    () => providerList.map(normalizePaymentProvider),
    [providerList],
  );

  const [internalProviderId, setInternalProviderId] = useState<string>(() => {
    if (selectedProviderId) return selectedProviderId;
    if (defaultProviderId) return defaultProviderId;
    return (
      normalizedProviders.find((p) => p.enabled && p.configured && p.status !== 'disabled')
        ?.provider_id ??
      normalizedProviders[0]?.provider_id ??
      ''
    );
  });
  const activeProviderId = selectedProviderId ?? internalProviderId;
  const activeProvider = useMemo(
    () =>
      normalizedProviders.find((p) => p.provider_id === activeProviderId) ??
      normalizedProviders.find((p) => p.enabled && p.configured) ??
      normalizedProviders[0] ??
      null,
    [activeProviderId, normalizedProviders],
  );

  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<CheckoutSession | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedCrypto, setCopiedCrypto] = useState(false);

  const effectiveTopUp = onStartTopUp ?? onTopUp;
  const effectiveCheckout = onStartCheckout ?? onCheckout;

  const handleProviderSelect = useCallback(
    (providerId: string, provider: NormalizedPaymentProvider) => {
      setInternalProviderId(providerId);
      setSelectedMethodId(null);
      setActiveSession(null);
      setActionError(null);
      onSelectProvider?.(providerId, provider);
    },
    [onSelectProvider],
  );

  const handleSessionOutcome = useCallback(
    (session: CheckoutSession | void) => {
      if (!session) return;
      setActiveSession(session);
      if (session.mode === 'redirect_url' && session.redirect_url) {
        const safe = sanitizeSafeNavigationUrl(session.redirect_url);
        if (!safe) {
          setActionError('Blocked unsafe checkout redirect URL.');
          return;
        }
        onOpenRedirectUrl?.(safe, session);
      }
    },
    [onOpenRedirectUrl],
  );

  const triggerTopUp = useCallback(
    async (preset: BillingTopUpPreset) => {
      if (!activeProvider || !effectiveTopUp) return;
      setBusyAction(`topup-${preset.tokens}`);
      setActionError(null);
      try {
        const session = await effectiveTopUp({
          provider: activeProvider.provider_id,
          tokens: preset.tokens,
          price_cents: preset.price_cents,
          currency: preset.currency ?? activeProvider.currencies[0] ?? 'USD',
          payment_method_id: selectedMethodId ?? undefined,
        });
        handleSessionOutcome(session);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : String(err || 'Top-up failed'));
      } finally {
        setBusyAction(null);
      }
    },
    [activeProvider, effectiveTopUp, handleSessionOutcome, selectedMethodId],
  );

  const triggerCheckout = useCallback(
    async (plan: BillingPlanOption) => {
      if (!activeProvider || !effectiveCheckout) return;
      setBusyAction(`plan-${plan.id}`);
      setActionError(null);
      try {
        const session = await effectiveCheckout({
          provider: activeProvider.provider_id,
          plan: plan.id,
          period: plan.period ?? 'month',
          payment_method_id: selectedMethodId ?? undefined,
        });
        handleSessionOutcome(session);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : String(err || 'Checkout failed'));
      } finally {
        setBusyAction(null);
      }
    },
    [activeProvider, effectiveCheckout, handleSessionOutcome, selectedMethodId],
  );

  const copyCryptoAddress = useCallback(async (address: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
      }
      setCopiedCrypto(true);
      window.setTimeout(() => setCopiedCrypto(false), 1800);
    } catch {
      setCopiedCrypto(false);
    }
  }, []);

  const safeRedirectUrl = useMemo(
    () => (activeSession?.redirect_url ? sanitizeSafeNavigationUrl(activeSession.redirect_url) : null),
    [activeSession?.redirect_url],
  );

  return (
    <section
      data-testid={testId}
      aria-label="Billing and payment methods"
      className={['imp-billing-panel flex flex-col gap-4 min-w-0', className]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Balance & Plan header */}
      <header className="surface imp-d-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-body m-0">Billing & Payment Methods</h2>
          </div>
          {balance ? (
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs imp-d-tx-m">
              {typeof balance.tokens === 'number' ? (
                <span data-testid={`${testId}-balance`} className="font-mono font-semibold text-body">
                  {balance.tokens.toLocaleString()} credits
                </span>
              ) : null}
              {balance.plan_name ? (
                <span className="badge badge-neutral text-xs px-2 py-0.5">{balance.plan_name}</span>
              ) : null}
              {balance.auto_topup_enabled ? (
                <span className="badge badge-success text-xs px-2 py-0.5">Auto top-up on</span>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onRefresh ? (
            <button
              type="button"
              disabled={loading || Boolean(busyAction)}
              onClick={() => void onRefresh()}
              className="button-base button-secondary focus-ring inline-flex items-center gap-1.5 text-xs"
            >
              <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          ) : null}
          {onOpenPortal && activeProvider ? (
            <button
              type="button"
              disabled={loading || Boolean(busyAction)}
              data-testid={`${testId}-portal`}
              onClick={() => void onOpenPortal(activeProvider.provider_id)}
              className="button-base button-secondary focus-ring inline-flex items-center gap-1.5 text-xs"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span>Billing portal</span>
            </button>
          ) : null}
        </div>
      </header>

      {error || actionError ? (
        <div
          role="alert"
          data-testid={`${testId}-error`}
          className="notice notice-danger px-3.5 py-2.5 text-xs"
        >
          {error ?? actionError}
        </div>
      ) : null}

      {/* Dynamic provider & saved methods picker */}
      <PaymentMethodPicker
        providers={providerList}
        defaultProviderId={defaultProviderId}
        selectedProviderId={activeProvider?.provider_id ?? null}
        onSelectProvider={handleProviderSelect}
        methods={methods}
        selectedMethodId={selectedMethodId}
        onSelectMethod={(id) => setSelectedMethodId(id)}
        onSetDefaultMethod={onSetDefaultMethod}
        onDeleteMethod={onDeleteMethod}
        onAddMethod={onAddMethod}
        disabled={loading || Boolean(busyAction)}
        testId={`${testId}-picker`}
      />

      {/* Top-up packs */}
      {effectiveTopUp && topUpPresets.length > 0 && activeProvider ? (
        <div className="flex flex-col gap-2 min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider imp-d-tx-m">
            Top up credits via {activeProvider.display_name}
          </div>
          <div className="imp-billing-preset-grid">
            {topUpPresets.map((preset) => {
              const key = preset.id ?? `pack-${preset.tokens}`;
              const belowMin =
                typeof activeProvider.min_amount_cents === 'number' &&
                preset.price_cents < activeProvider.min_amount_cents;
              const isBusy = busyAction === `topup-${preset.tokens}`;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={loading || Boolean(busyAction) || belowMin}
                  data-testid={`${testId}-topup-${preset.tokens}`}
                  onClick={() => void triggerTopUp(preset)}
                  className="imp-billing-preset-card focus-ring"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-sm font-semibold text-body font-mono">
                      {preset.label ?? `${preset.tokens.toLocaleString()} credits`}
                    </span>
                    {preset.badge ? (
                      <span className="badge badge-primary text-xs px-1.5 py-0.5">
                        {preset.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2 w-full text-xs imp-d-tx-m">
                    <span className="font-mono font-medium text-body">
                      {formatMoneyCents(
                        preset.price_cents,
                        preset.currency ?? activeProvider.currencies[0] ?? 'USD',
                      )}
                    </span>
                    {isBusy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Subscription plans */}
      {effectiveCheckout && plans.length > 0 && activeProvider ? (
        <div className="flex flex-col gap-2 min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider imp-d-tx-m">
            Plans via {activeProvider.display_name}
          </div>
          <div className="imp-billing-preset-grid">
            {plans.map((plan) => {
              const isBusy = busyAction === `plan-${plan.id}`;
              return (
                <div key={plan.id} className="imp-billing-preset-card">
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-sm font-semibold text-body">{plan.name}</span>
                    {plan.current ? (
                      <span className="badge badge-success text-xs px-1.5 py-0.5">Current</span>
                    ) : null}
                  </div>
                  {plan.description ? (
                    <p className="text-xs imp-d-tx-m m-0">{plan.description}</p>
                  ) : null}
                  <div className="mt-1 flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-mono font-semibold text-body">
                      {formatMoneyCents(
                        plan.price_cents,
                        plan.currency ?? activeProvider.currencies[0] ?? 'USD',
                      )}
                      {plan.period ? ` / ${plan.period}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={plan.current || loading || Boolean(busyAction)}
                      data-testid={`${testId}-plan-${plan.id}`}
                      onClick={() => void triggerCheckout(plan)}
                      className="button-base button-primary focus-ring text-xs"
                    >
                      {isBusy ? 'Starting...' : plan.current ? 'Active' : 'Choose'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Active CheckoutSession surface (embedded_intent | redirect_url | crypto_address) */}
      {activeSession ? (
        <div
          data-testid={`${testId}-session`}
          data-session-mode={activeSession.mode}
          data-session-provider={activeSession.provider}
          className="surface imp-d-panel p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-body">
              Checkout session ({activeSession.provider})
            </span>
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              className="button-base button-ghost focus-ring text-xs"
            >
              Close
            </button>
          </div>

          {activeSession.succeeded ? (
            <div className="notice notice-success px-3 py-2 text-xs">
              Payment succeeded. Your balance will update automatically.
            </div>
          ) : activeSession.mode === 'embedded_intent' ? (
            renderEmbeddedCheckout ? (
              renderEmbeddedCheckout(activeSession, {
                onDismiss: () => setActiveSession(null),
              })
            ) : (
              <div className="text-xs imp-d-tx-m">
                Embedded payment intent ready ({activeSession.payment_intent_id ?? 'intent'}). Connect
                a provider payment element via <code>renderEmbeddedCheckout</code>.
              </div>
            )
          ) : activeSession.mode === 'redirect_url' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="imp-d-tx-m">Continue checkout on the provider page.</span>
              {safeRedirectUrl ? (
                <a
                  href={safeRedirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`${testId}-redirect-link`}
                  className="button-base button-primary focus-ring inline-flex items-center gap-1.5"
                >
                  <span>Continue to checkout</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-danger">Invalid checkout URL.</span>
              )}
            </div>
          ) : activeSession.mode === 'crypto_address' && activeSession.crypto_address ? (
            <div className="flex flex-col gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 imp-d-tx-m">
                <span>Network:</span>
                <span className="badge badge-neutral font-mono">
                  {activeSession.crypto_network ?? activeSession.currency}
                </span>
                {typeof activeSession.amount_cents === 'number' ? (
                  <span className="font-mono font-semibold text-body">
                    {formatMoneyCents(activeSession.amount_cents, activeSession.currency)}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-2 rounded-md border imp-d-bd bg-card px-2.5 py-2">
                <code
                  data-testid={`${testId}-crypto-address`}
                  className="flex-1 min-w-0 break-all font-mono text-xs text-body"
                >
                  {activeSession.crypto_address}
                </code>
                <button
                  type="button"
                  onClick={() => void copyCryptoAddress(activeSession.crypto_address!)}
                  className="button-base button-secondary focus-ring inline-flex items-center gap-1 shrink-0"
                >
                  {copiedCrypto ? (
                    <Check className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedCrypto ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              {activeSession.expires_at ? (
                <span className="imp-d-tx-m">Expires at: {activeSession.expires_at}</span>
              ) : null}
            </div>
          ) : (
            <div className="text-xs imp-d-tx-m">
              Checkout session started ({activeSession.mode}).
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
};
