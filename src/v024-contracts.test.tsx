import React from 'react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ImperalUIProvider } from './ImperalUIProvider';
import {
  DataChangeFlags,
  DataChangesBus,
  MediaAspectBox,
  ModularBillingPanel,
  PaymentMethodPicker,
  UnifiedChatStage,
  UnifiedMediaGallery,
  VirtualizedChatFeed,
  createDataPlanePauseController,
  isStreamFrameV1,
  normalizePaymentProvider,
  providerHasCapability,
  resolveWorkspaceBreakpoint,
  type PaymentProviderDescriptor,
  type SavedPaymentMethod,
  type UnifiedMediaAttachment,
} from './workspace';
import { ViewSpecRenderer, type ViewSpec } from './view-spec';

const here = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-effects');
  document.documentElement.removeAttribute('data-reduce-effects');
});

describe('v0.24.0 Lazy Loading Architecture Guards', () => {
  it('keeps heavy libraries out of eager entry components', () => {
    const dChartSrc = readFileSync(resolve(here, 'components/DChart.tsx'), 'utf8');
    const dGraphSrc = readFileSync(resolve(here, 'components/DGraph.tsx'), 'utf8');
    const dRichSrc = readFileSync(resolve(here, 'components/DRichEditor.tsx'), 'utf8');

    expect(dChartSrc).toContain('React.lazy');
    expect(dChartSrc).not.toMatch(/from\s+['"]recharts['"]/);
    expect(dGraphSrc).toContain('React.lazy');
    expect(dGraphSrc).not.toMatch(/from\s+['"]cytoscape['"]/);
    expect(dRichSrc).toContain('React.lazy');
    expect(dRichSrc).not.toMatch(/from\s+['"]@tiptap\/react['"]/);
  });
});

describe('v0.24.0 Performance Primitives (tdesktop-grade)', () => {
  it('DataChangesBus delivers only subscribed bitmask flags and coalesces bursts', () => {
    const bus = new DataChangesBus();
    const msgSpy = vi.fn();
    const balanceSpy = vi.fn();

    const unsubMsg = bus.subscribe(
      DataChangeFlags.MESSAGES | DataChangeFlags.PRESENCE,
      msgSpy,
    );
    const unsubBal = bus.subscribe(DataChangeFlags.BILLING, balanceSpy);

    bus.emit(DataChangeFlags.MESSAGES, 'conv-1');
    bus.emit(DataChangeFlags.PRESENCE, 'conv-1');
    bus.flush();

    expect(msgSpy).toHaveBeenCalledTimes(1);
    expect(msgSpy.mock.calls[0][0].mask).toBe(
      DataChangeFlags.MESSAGES | DataChangeFlags.PRESENCE,
    );
    expect(msgSpy.mock.calls[0][0].entityIds.has('conv-1')).toBe(true);
    expect(balanceSpy).not.toHaveBeenCalled();

    bus.emitStreamFrame({
      v: 1,
      event_id: 'evt-1',
      lane: 0,
      scope: 'billing',
      type: 'billing.balance_updated',
      seq: 1,
      entity_id: 'usr-1',
      ts: '2027-01-01T00:00:00Z',
      payload: { tokens: 1000 },
    });
    bus.flush();

    expect(balanceSpy).toHaveBeenCalledTimes(1);
    expect(isStreamFrameV1({ v: 1, event_id: 'e', lane: 1, scope: 'agent', type: 't', seq: 1, ts: 'now', payload: {} })).toBe(true);
    expect(isStreamFrameV1({ v: 2 })).toBe(false);

    unsubMsg();
    unsubBal();
    expect(bus.subscriberCount).toBe(0);
  });

  it('createDataPlanePauseController pauses on activity and resumes after settle delay', () => {
    vi.useFakeTimers();
    try {
      const states: boolean[] = [];
      const ctrl = createDataPlanePauseController((paused) => states.push(paused), 150);

      ctrl.notifyActivity();
      ctrl.notifyActivity();
      expect(ctrl.isPaused()).toBe(true);
      expect(states).toEqual([true]);

      vi.advanceTimersByTime(100);
      expect(ctrl.isPaused()).toBe(true);

      vi.advanceTimersByTime(60);
      expect(ctrl.isPaused()).toBe(false);
      expect(states).toEqual([true, false]);

      ctrl.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it('resolveWorkspaceBreakpoint maps <=640 mobile, 641-1100 tablet, >1100 desktop', () => {
    expect(resolveWorkspaceBreakpoint(375)).toBe('mobile');
    expect(resolveWorkspaceBreakpoint(640)).toBe('mobile');
    expect(resolveWorkspaceBreakpoint(641)).toBe('tablet');
    expect(resolveWorkspaceBreakpoint(768)).toBe('tablet');
    expect(resolveWorkspaceBreakpoint(1100)).toBe('tablet');
    expect(resolveWorkspaceBreakpoint(1101)).toBe('desktop');
    expect(resolveWorkspaceBreakpoint(1440)).toBe('desktop');
  });

  it('MediaAspectBox reserves explicit aspect-ratio to guarantee zero layout-shift', () => {
    render(
      <MediaAspectBox width={1600} height={900} maxWidth="420px" data-testid="aspect-box">
        <img src="https://cdn.imperal.io/sample.webp" alt="Preview" />
      </MediaAspectBox>,
    );

    const box = screen.getByTestId('aspect-box');
    expect(box.getAttribute('data-aspect-reserved')).toBe('true');
    expect(box.style.aspectRatio).toBe('1600 / 900');
    expect(box.style.maxWidth).toBe('420px');
  });
});

describe('v0.24.0 VirtualizedChatFeed', () => {
  const sampleItems = [
    { id: 'm1', text: 'First historical message' },
    { id: 'm2', text: 'Pinned important message' },
    { id: 'm3', text: 'Unread message boundary' },
    { id: 'm4', text: 'Latest assistant reply' },
  ];

  it('renders items with pinned, highlighted and unread separator markers plus header/footer slots', () => {
    render(
      <VirtualizedChatFeed
        items={sampleItems}
        getItemKey={(item) => item.id}
        pinnedIds={new Set(['m2'])}
        highlightedId="m2"
        unreadSeparatorId="m3"
        unreadSeparatorLabel="Unread below"
        headerSlot={<div data-testid="feed-header">Header slot</div>}
        footerSlot={<div data-testid="feed-footer">Live thinking footer</div>}
        renderItem={(item, _idx, meta) => (
          <div
            data-testid={`msg-${item.id}`}
            data-pinned={String(meta.isPinned)}
            data-highlighted={String(meta.isHighlighted)}
          >
            {item.text}
          </div>
        )}
      />,
    );

    expect(screen.getByTestId('feed-header')).toBeTruthy();
    expect(screen.getByTestId('feed-footer')).toBeTruthy();
    expect(screen.getByText('Unread below')).toBeTruthy();
    expect(screen.getByTestId('msg-m2').getAttribute('data-pinned')).toBe('true');
    expect(screen.getByTestId('msg-m2').getAttribute('data-highlighted')).toBe('true');
    expect(screen.getByTestId('msg-m4').textContent).toBe('Latest assistant reply');
  });

  it('triggers onLoadOlder when scrolled to top and fires onPauseDataPlane on scroll', () => {
    const onLoadOlder = vi.fn();
    const onPauseDataPlane = vi.fn();
    render(
      <VirtualizedChatFeed
        items={sampleItems}
        getItemKey={(item) => item.id}
        hasOlder
        onLoadOlder={onLoadOlder}
        onPauseDataPlane={onPauseDataPlane}
        renderItem={(item) => <div>{item.text}</div>}
      />,
    );

    const scroller = screen.getByTestId('virtualized-chat-feed-scroller');
    Object.defineProperty(scroller, 'scrollTop', { value: 10, configurable: true });
    Object.defineProperty(scroller, 'scrollHeight', { value: 1200, configurable: true });
    Object.defineProperty(scroller, 'clientHeight', { value: 400, configurable: true });

    fireEvent.scroll(scroller);
    expect(onLoadOlder).toHaveBeenCalledTimes(1);
    expect(onPauseDataPlane).toHaveBeenCalledWith(true);
  });

  it('renders emptyState when items is empty and no footer is active', () => {
    render(
      <VirtualizedChatFeed
        items={[]}
        getItemKey={(item: { id: string }) => item.id}
        emptyState={<div data-testid="feed-empty">No messages yet</div>}
        renderItem={() => null}
      />,
    );

    expect(screen.getByTestId('feed-empty').textContent).toBe('No messages yet');
  });
});

describe('v0.24.0 Responsive ViewSpecRenderer & File Bus / Client Actions', () => {
  it('switches table to mobile cards when responsiveTables="cards", opens File Bus refs, and runs client onAction', async () => {
    const onFileOpen = vi.fn();
    const onAction = vi.fn(() => true);
    const fetcher = vi.fn(async () => [
      {
        id: 'inv-1',
        invoice: 'INV-2027-001',
        provider: 'stripe',
        amount: 25,
        receipt: { file_id: 'file_inv_001', name: 'inv-001.pdf', mime_type: 'application/pdf' },
      },
    ]);

    const spec: ViewSpec = {
      view_id: 'v024.billing.ledger',
      title: 'Billing Ledger',
      layout: 'table',
      priority: 'critical',
      columns: [
        { key: 'invoice', label: 'Invoice', kind: 'code' },
        { key: 'provider', label: 'Provider', kind: 'badge' },
        { key: 'amount', label: 'Amount', kind: 'currency', align: 'right' },
        { key: 'receipt', label: 'Receipt', kind: 'text' },
      ],
      actions: [
        { id: 'topup', label: 'Top up', variant: 'primary', scope: 'global', command: '__topup__' },
      ],
      source: { kind: 'query', collection: 'billing.invoices' },
    };

    render(
      <ImperalUIProvider theme="dark" locale="en">
        <ViewSpecRenderer
          spec={spec}
          fetcher={fetcher}
          responsiveTables="cards"
          onFileOpen={onFileOpen}
          onAction={onAction}
        />
      </ImperalUIProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('view-table-cards')).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('view-file-file_inv_001'));
    expect(onFileOpen).toHaveBeenCalledWith(
      'file_inv_001',
      expect.objectContaining({ viewId: 'v024.billing.ledger', name: 'inv-001.pdf' }),
    );

    fireEvent.click(screen.getByTestId('view-action-topup'));
    await waitFor(() => {
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'topup', command: '__topup__' }),
        expect.objectContaining({ viewId: 'v024.billing.ledger' }),
      );
    });
  });
});

describe('v0.24.0 UnifiedChatStage & UnifiedMediaGallery', () => {
  it('renders Outline+Pinned, media gallery, live thinking, consent card, and Stop/Steer controls', async () => {
    const onStop = vi.fn();
    const onSteer = vi.fn();
    const onOpenFile = vi.fn();

    const attachments: UnifiedMediaAttachment[] = [
      {
        file_id: 'img_01',
        kind: 'image',
        name: 'architecture.png',
        mime_type: 'image/png',
        url: 'https://cdn.imperal.io/architecture.png',
        width: 1200,
        height: 800,
      },
      {
        file_id: 'aud_01',
        kind: 'audio',
        name: 'briefing.mp3',
        mime_type: 'audio/mpeg',
        url: 'https://cdn.imperal.io/briefing.mp3',
        duration_sec: 75,
      },
      {
        file_id: 'pdf_01',
        kind: 'file',
        name: 'spec.pdf',
        mime_type: 'application/pdf',
        size_bytes: 51200,
      },
    ];

    render(
      <ImperalUIProvider theme="dark" locale="en">
        <UnifiedChatStage
          disableEffects
          topbarProps={{
            breadcrumbs: [{ id: 'c1', label: 'Unified Stage', current: true }],
          }}
          outlineProps={{
            items: [{ id: 'm1', label: 'Status check' }],
            activeId: 'm1',
            pinnedCount: 1,
          }}
          feedProps={{
            items: [{ id: 'm1', text: 'System online' }],
            getItemKey: (m) => m.id,
            renderItem: (m) => (
              <div data-testid={`stage-${m.id}`}>
                <span>{m.text}</span>
                <UnifiedMediaGallery attachments={attachments} onOpenFile={onOpenFile} />
              </div>
            ),
          }}
          liveThinking={{
            active: true,
            title: 'Checking bundle budgets',
            steps: [{ id: 's1', label: 'Lazy chunks verified', status: 'done' }],
          }}
          pendingDecisions={[
            {
              confirmation_id: 'conf_01',
              tool_name: 'deploy_release',
              app_id: 'github',
              summary: 'Deploy v0.24.0',
              risk_tier: 'medium',
            } as never,
          ]}
          isStreaming
          onStop={onStop}
          onSteer={onSteer}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByTestId('unified-chat-stage').getAttribute('data-effects')).toBe('off');
    expect(screen.getByTestId('unified-chat-stage-thinking')).toBeTruthy();
    expect(screen.getByTestId('unified-chat-stage-decisions')).toBeTruthy();
    expect(screen.getByTestId('unified-chat-stage-run-controls')).toBeTruthy();
    expect(screen.getByTestId('unified-media-gallery-audio-aud_01')).toBeTruthy();

    fireEvent.click(screen.getByTestId('unified-media-gallery-image-img_01'));
    expect(onOpenFile).toHaveBeenCalledWith(expect.objectContaining({ file_id: 'img_01' }));

    fireEvent.change(screen.getByTestId('unified-chat-stage-steer-input'), {
      target: { value: 'Prioritize mobile check' },
    });
    fireEvent.click(screen.getByTestId('unified-chat-stage-steer-btn'));
    await waitFor(() => {
      expect(onSteer).toHaveBeenCalledWith('Prioritize mobile check');
    });

    fireEvent.click(screen.getByTestId('unified-chat-stage-stop-btn'));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe('v0.24.0 ModularBillingPanel & PaymentMethodPicker', () => {
  const providers: PaymentProviderDescriptor[] = [
    {
      provider_id: 'stripe',
      display_name: 'Card (Stripe)',
      enabled: true,
      configured: true,
      status: 'active',
      flow_type: 'embedded_intent',
      capabilities: ['saved_methods', 'auto_topup', 'hosted_checkout'],
      currencies: ['USD', 'EUR'],
      min_amount_cents: 500,
    },
    {
      id: 'paypal',
      display_name: 'PayPal',
      enabled: true,
      configured: true,
      flow: 'redirect_url',
      capabilities: { hosted_checkout: true, saved_methods: false },
      currencies: ['USD'],
    },
    {
      provider_id: 'cryptomus',
      display_name: 'Cryptomus (USDT / BTC)',
      enabled: true,
      configured: true,
      status: 'beta',
      flow_type: 'crypto_address',
      capabilities: ['crypto_invoice'],
      currencies: ['USDT', 'BTC'],
    },
    {
      provider_id: 'sepa_instant',
      display_name: 'SEPA Instant',
      enabled: true,
      configured: true,
      status: 'active',
      flow_type: 'redirect_url',
      capabilities: ['hosted_checkout'],
      currencies: ['EUR'],
    },
  ];

  const methods: SavedPaymentMethod[] = [
    {
      id: 'pm_stripe_1',
      provider: 'stripe',
      type: 'card',
      brand: 'Visa',
      last4: '4242',
      exp_month: 12,
      exp_year: 2028,
      is_default: true,
      status: 'active',
    },
  ];

  it('normalizes canonical and legacy/Desktop provider descriptors identically', () => {
    const normalized = providers.map(normalizePaymentProvider);
    expect(normalized[0].provider_id).toBe('stripe');
    expect(providerHasCapability(normalized[0], 'saved_methods')).toBe(true);
    expect(normalized[1].provider_id).toBe('paypal');
    expect(normalized[1].flow_type).toBe('redirect_url');
    expect(providerHasCapability(normalized[1], 'hosted_checkout')).toBe(true);
    expect(providerHasCapability(normalized[1], 'saved_methods')).toBe(false);
    expect(normalized[3].provider_id).toBe('sepa_instant');
  });

  it('renders arbitrary providers dynamically and executes crypto_address and redirect_url flows safely', async () => {
    const onStartTopUp = vi.fn(async ({ provider }) => {
      if (provider === 'cryptomus') {
        return {
          provider: 'cryptomus',
          mode: 'crypto_address' as const,
          crypto_address: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
          crypto_network: 'TRC20',
          amount_cents: 2500,
          currency: 'USDT',
          succeeded: false,
          requires_action: true,
        };
      }
      return {
        provider,
        mode: 'redirect_url' as const,
        redirect_url: 'https://checkout.paypal.com/session/123',
        currency: 'USD',
        succeeded: false,
        requires_action: true,
      };
    });

    const onOpenRedirectUrl = vi.fn();

    render(
      <ModularBillingPanel
        providers={{ default_provider: 'stripe', providers }}
        methods={methods}
        balance={{ tokens: 250000, plan_name: 'Pro', auto_topup_enabled: true }}
        onStartTopUp={onStartTopUp}
        onOpenRedirectUrl={onOpenRedirectUrl}
      />,
    );

    expect(screen.getByTestId('modular-billing-panel-picker-provider-sepa_instant')).toBeTruthy();

    fireEvent.click(screen.getByTestId('modular-billing-panel-picker-provider-cryptomus'));
    fireEvent.click(screen.getByTestId('modular-billing-panel-topup-25000'));

    await waitFor(() => {
      expect(screen.getByTestId('modular-billing-panel-crypto-address').textContent).toBe(
        'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
      );
    });

    fireEvent.click(screen.getByTestId('modular-billing-panel-picker-provider-paypal'));
    fireEvent.click(screen.getByTestId('modular-billing-panel-topup-10000'));

    await waitFor(() => {
      expect(onOpenRedirectUrl).toHaveBeenCalledWith(
        'https://checkout.paypal.com/session/123',
        expect.objectContaining({ provider: 'paypal', mode: 'redirect_url' }),
      );
      expect(screen.getByTestId('modular-billing-panel-redirect-link').getAttribute('href')).toBe(
        'https://checkout.paypal.com/session/123',
      );
    });
  });

  it('PaymentMethodPicker works standalone and filters saved methods by active provider', () => {
    const onSelectProvider = vi.fn();
    render(
      <PaymentMethodPicker
        providers={providers}
        defaultProviderId="stripe"
        methods={methods}
        onSelectProvider={onSelectProvider}
      />,
    );

    expect(screen.getByTestId('payment-method-picker-method-pm_stripe_1')).toBeTruthy();
    fireEvent.click(screen.getByTestId('payment-method-picker-provider-cryptomus'));
    expect(onSelectProvider).toHaveBeenCalledWith(
      'cryptomus',
      expect.objectContaining({ provider_id: 'cryptomus', flow_type: 'crypto_address' }),
    );
    expect(screen.queryByTestId('payment-method-picker-method-pm_stripe_1')).toBeNull();
  });
});
