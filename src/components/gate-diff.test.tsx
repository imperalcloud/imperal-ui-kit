import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeclarativeRenderer, ImperalUIProvider, type UIAction, type UINode } from '../index';

afterEach(cleanup);

function renderNode(
  node: UINode,
  onAction?: (action: UIAction) => Promise<void> | void,
  locale: 'ru' | 'en' = 'ru',
) {
  return render(
    <ImperalUIProvider locale={locale} onAction={onAction ?? vi.fn()}>
      <DeclarativeRenderer node={node} onAction={onAction} />
    </ImperalUIProvider>,
  );
}

describe('DGateCard (Part 1 contract)', () => {
  it('shows requires_panel_release warning, derived human_only badge, collapsible params, and dispatches confirm/cancel', async () => {
    const onAction = vi.fn().mockResolvedValue(undefined);
    renderNode(
      {
        type: 'gatecard',
        props: {
          confirmation_id: 'cnf-42',
          action: 'stripe.charge.create',
          app_id: 'stripe-connector',
          params: { amount: 4900, currency: 'usd' },
          user_id: 'imp_u_owner',
          created_at: '2026-12-01T01:10:00Z',
          ttl: 300,
          requires_panel_release: true,
          on_decide: { action: 'gate.decide' },
        },
      },
      onAction,
    );

    const card = screen.getByTestId('gatecard-cnf-42');
    expect(card.getAttribute('data-human-only')).toBe('true');
    expect(card.getAttribute('data-requires-panel-release')).toBe('true');
    expect(card.textContent).not.toContain('imp_u_owner');

    // Warning and human-only badge visible
    expect(screen.getByTestId('gatecard-human-only-badge')).toBeTruthy();
    expect(screen.getByTestId('gatecard-panel-release-notice')).toBeTruthy();

    // Params collapsed by default, opens on click
    const toggle = screen.getByTestId('gatecard-params-toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('gatecard-params-body')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('gatecard-params-body').textContent).toContain('4900');

    // Confirm dispatches gate.decide with confirmation_id & decision='confirm'
    fireEvent.click(screen.getByTestId('gatecard-confirm'));
    await waitFor(() => {
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'gate.decide',
          params: expect.objectContaining({
            confirmation_id: 'cnf-42',
            decision: 'confirm',
          }),
        }),
      );
    });
  });

  it('derives human_only=false when requires_panel_release=false and dispatches cancel decision', async () => {
    const onAction = vi.fn().mockResolvedValue(undefined);
    renderNode(
      {
        type: 'gatecard',
        props: {
          confirmation_id: 'cnf-43',
          action: 'git.tag.release',
          user_id: 'imp_u_owner',
          requires_panel_release: false,
          on_decide: { action: 'gate.decide', params: { source: 'panel' } },
        },
      },
      onAction,
      'en',
    );

    const card = screen.getByTestId('gatecard-cnf-43');
    expect(card.getAttribute('data-human-only')).toBe('false');
    expect(screen.queryByTestId('gatecard-human-only-badge')).toBeNull();
    expect(screen.queryByTestId('gatecard-panel-release-notice')).toBeNull();

    fireEvent.click(screen.getByTestId('gatecard-cancel'));
    await waitFor(() => {
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'gate.decide',
          params: expect.objectContaining({
            source: 'panel',
            confirmation_id: 'cnf-43',
            decision: 'cancel',
          }),
        }),
      );
    });
  });

  it('hides decision buttons and displays release metadata once status is released', () => {
    renderNode({
      type: 'gatecard',
      props: {
        confirmation_id: 'cnf-44',
        action: 'billing.topup',
        user_id: 'imp_u_owner',
        status: 'released',
        requires_panel_release: true,
        released_via: 'panel_session',
        released_at: '2026-12-01T01:15:00Z',
        on_decide: { action: 'gate.decide' },
      },
    });

    expect(screen.queryByTestId('gatecard-confirm')).toBeNull();
    expect(screen.queryByTestId('gatecard-cancel')).toBeNull();
    const releaseMeta = screen.getByTestId('gatecard-release-meta');
    expect(releaseMeta.textContent).toContain('panel_session');
  });
});

describe('DDiffView (Part 1 contract)', () => {
  it('renders file path, language, additions/deletions counters, hunks, and truncated notice', () => {
    renderNode({
      type: 'diffview',
      props: {
        path: 'imperal-ui-kit/src/components/DGateCard.tsx',
        language: 'tsx',
        truncated: true,
        hunks: [
          {
            header: '@@ -10,3 +10,4 @@ export const DGateCard',
            lines: [
              { kind: 'context', old_line: 10, new_line: 10, text: 'const isRu = true;' },
              { kind: 'del', old_line: 11, text: 'const oldFlag = false;' },
              { kind: 'add', new_line: 11, text: 'const humanOnly = requires_panel_release === true;' },
              { kind: 'add', new_line: 12, text: 'return <section>{humanOnly}</section>;' },
            ],
          },
        ],
      },
    });

    expect(screen.getByTestId('diffview-path').textContent).toBe('imperal-ui-kit/src/components/DGateCard.tsx');
    expect(screen.getByTestId('diffview-additions').textContent).toBe('+2');
    expect(screen.getByTestId('diffview-deletions').textContent).toBe('-1');
    expect(screen.getByTestId('diffview-truncated')).toBeTruthy();

    const diffEl = screen.getByTestId('diffview');
    expect(diffEl.querySelectorAll('tr[data-diff-kind="add"]').length).toBe(2);
    expect(diffEl.querySelectorAll('tr[data-diff-kind="del"]').length).toBe(1);
    expect(diffEl.querySelectorAll('tr[data-diff-kind="context"]').length).toBe(1);
  });

  it('renders empty fallback when hunks array is empty and escapes HTML-like diff text safely', () => {
    const { rerender } = renderNode({
      type: 'diffview',
      props: {
        path: 'README.md',
        additions: 0,
        deletions: 0,
        hunks: [],
      },
    });

    expect(screen.getByTestId('diffview-empty')).toBeTruthy();
    expect(screen.queryByTestId('diffview-truncated')).toBeNull();

    rerender(
      <ImperalUIProvider locale="en" onAction={vi.fn()}>
        <DeclarativeRenderer
          node={{
            type: 'diffview',
            props: {
              path: 'index.html',
              hunks: [
                {
                  header: '@@ -1,1 +1,1 @@',
                  lines: [{ kind: 'add', new_line: 1, text: '<script>alert(1)</script>' }],
                },
              ],
            },
          }}
        />
      </ImperalUIProvider>,
    );

    const diffEl = screen.getByTestId('diffview');
    expect(diffEl.querySelector('script')).toBeNull();
    expect(diffEl.textContent).toContain('<script>alert(1)</script>');
  });
});
