import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PortalCard,
  PortalDots,
  PortalEmblem,
  PortalLoader,
  PortalStage,
  PortalStatus,
} from './PortalStage';
import { HiveAtmosphere } from './HiveAtmosphere';
import * as shellExports from '../shell';

expect.extend(toHaveNoViolations);
afterEach(cleanup);

describe('PortalStage (Lit Hive canonical entrance)', () => {
  it('is exported from the ./shell entrypoint alongside HiveAtmosphere', () => {
    expect(shellExports.HiveAtmosphere).toBe(HiveAtmosphere);
    expect(shellExports.PortalStage).toBe(PortalStage);
    expect(shellExports.PortalLoader).toBe(PortalLoader);
    expect(shellExports.PortalDots).toBe(PortalDots);
    expect(shellExports.PortalStatus).toBe(PortalStatus);
    expect(shellExports.PortalCard).toBe(PortalCard);
    expect(shellExports.PortalEmblem).toBe(PortalEmblem);
  });

  it('renders splash variant with nested dark scope, rich HiveAtmosphere, loader, status, and default footnote', () => {
    const { container } = render(
      <PortalStage header={<div data-testid="drag-region" />}>
        <PortalLoader />
        <PortalStatus dots>Connecting your account</PortalStatus>
      </PortalStage>,
    );

    const stage = screen.getByTestId('portal-stage');
    expect(stage.getAttribute('data-theme')).toBe('dark');
    expect(stage.getAttribute('data-variant')).toBe('splash');
    expect(stage.getAttribute('data-position')).toBe('fixed');
    expect(stage.className).toContain('imp-portal-stage');

    const hive = container.querySelector('.imp-hive');
    expect(hive).toBeTruthy();
    expect(hive?.getAttribute('data-density')).toBe('rich');
    expect(hive?.getAttribute('data-position')).toBe('fixed');

    expect(container.querySelector('.imp-portal-veil')).toBeNull();
    expect(screen.getByTestId('drag-region')).toBeTruthy();

    const loader = screen.getByTestId('portal-loader');
    expect(loader.getAttribute('aria-hidden')).toBe('true');
    expect(loader.style.width).toBe('168px');
    expect(loader.style.height).toBe('168px');
    expect(loader.querySelectorAll('polygon').length).toBe(3);

    const status = screen.getByTestId('portal-status');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.textContent).toContain('Connecting your account');
    expect(screen.getByTestId('portal-dots').querySelectorAll('span').length).toBe(3);
    expect(screen.getByText('© Imperal, Inc.')).toBeTruthy();
  });

  it('renders auth variant with calm HiveAtmosphere, focus veil, self-scoped PortalCard, and PortalEmblem', () => {
    const { container } = render(
      <PortalStage variant="auth" position="absolute" footnote={null}>
        <PortalCard>
          <PortalEmblem />
          <h1>Sign in to Imperal</h1>
        </PortalCard>
      </PortalStage>,
    );

    const stage = screen.getByTestId('portal-stage');
    expect(stage.getAttribute('data-variant')).toBe('auth');
    expect(stage.getAttribute('data-position')).toBe('absolute');

    const hive = container.querySelector('.imp-hive');
    expect(hive?.getAttribute('data-density')).toBe('calm');
    expect(hive?.getAttribute('data-position')).toBe('absolute');

    const veil = container.querySelector('.imp-portal-veil');
    expect(veil).toBeTruthy();
    expect(veil?.getAttribute('data-position')).toBe('absolute');

    const card = screen.getByTestId('portal-card');
    expect(card.getAttribute('data-theme')).toBe('dark');
    expect(card.getAttribute('data-suppress-global-glow')).toBe('true');
    expect(card.querySelector('.imp-portal-card-rim')).toBeTruthy();

    const emblem = screen.getByTestId('portal-emblem');
    expect(emblem.style.width).toBe('72px');
    expect(emblem.querySelector('svg[role="img"]')).toBeTruthy();

    expect(container.querySelector('.imp-portal-footnote')).toBeNull();
  });

  it('generates unique SVG linearGradient ids across multiple PortalLoader instances and supports custom sizing', () => {
    render(
      <div>
        <PortalLoader size={120} logoSize={48} data-testid="loader-a" />
        <PortalLoader size={200} data-testid="loader-b" />
      </div>,
    );

    const gradA = screen.getByTestId('loader-a').querySelector('linearGradient');
    const gradB = screen.getByTestId('loader-b').querySelector('linearGradient');
    expect(gradA?.id).toBeTruthy();
    expect(gradB?.id).toBeTruthy();
    expect(gradA?.id).not.toBe(gradB?.id);

    const markA = screen.getByTestId('loader-a').querySelector('svg[role="img"]');
    expect(markA?.getAttribute('width')).toBe('48');
  });

  it('supports optional PortalCard rim/glow toggles and muted PortalStatus', () => {
    render(
      <PortalCard showRim={false} suppressGlobalGlow={false}>
        <PortalStatus muted>Checking session</PortalStatus>
      </PortalCard>,
    );

    const card = screen.getByTestId('portal-card');
    expect(card.querySelector('.imp-portal-card-rim')).toBeNull();
    expect(card.getAttribute('data-suppress-global-glow')).toBeNull();

    const status = screen.getByTestId('portal-status');
    expect(status.className).toContain('imp-portal-status-muted');
    expect(screen.queryByTestId('portal-dots')).toBeNull();
  });

  it('passes automated jest-axe accessibility checks for both splash and auth portal screens', async () => {
    const { container } = render(
      <main>
        <PortalStage variant="splash">
          <PortalLoader />
          <PortalStatus dots>Connecting your account</PortalStatus>
        </PortalStage>
        <PortalStage variant="auth" footnote={false}>
          <PortalCard>
            <PortalEmblem />
            <h1>Welcome back</h1>
            <label htmlFor="portal-email">Email</label>
            <input id="portal-email" type="email" />
            <button type="button">Continue</button>
          </PortalCard>
        </PortalStage>
      </main>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
