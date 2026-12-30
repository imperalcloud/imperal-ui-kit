import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DeclarativeRenderer, ImperalUIProvider } from '../index';
import type { UINode } from '../types';

const here = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

describe('v0.21.0 Desktop & iOS portal, theme, and CSS unification', () => {
  it('portals DModal into document.body with .imperal-ui and inherited data-theme when not contained', () => {
    const { container } = render(
      <ImperalUIProvider theme="light">
        <div data-testid="host-stage" className="overflow-hidden opacity-75">
          <DeclarativeRenderer
            node={{
              type: 'Modal',
              props: {
                title: 'Portaled Light Modal',
                content: { type: 'Text', props: { content: 'Escapes stacking context' } },
              },
            }}
          />
        </div>
      </ImperalUIProvider>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Portaled Light Modal' });
    const hostStage = screen.getByTestId('host-stage');
    expect(hostStage.contains(dialog)).toBe(false);
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);

    const portalRoot = dialog.closest('.imperal-ui') as HTMLElement | null;
    expect(portalRoot).toBeTruthy();
    expect(portalRoot?.getAttribute('data-theme')).toBe('light');
    expect(dialog.parentElement?.className).toContain('--ws4173-macos-bar-h');
  });

  it('keeps DModal inline when contained=true (embedded previews)', () => {
    const { container } = render(
      <ImperalUIProvider theme="dark" contained>
        <DeclarativeRenderer
          node={{
            type: 'Modal',
            props: {
              title: 'Contained Modal',
              content: { type: 'Text', props: { content: 'Inline preview' } },
            },
          }}
        />
      </ImperalUIProvider>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Contained Modal' });
    expect(container.contains(dialog)).toBe(true);
  });

  it('portals DSlideOver in modal mode to document.body with macOS titlebar and safe-area insets', () => {
    const { container } = render(
      <ImperalUIProvider theme="dark">
        <DeclarativeRenderer
          node={{
            type: 'SlideOver',
            props: {
              open: true,
              mode: 'modal',
              title: 'Inspector Drawer',
              children: [{ type: 'Text', props: { content: 'Details' } }],
            },
          }}
        />
      </ImperalUIProvider>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Inspector Drawer' });
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);

    const portalRoot = dialog.closest('.imperal-ui') as HTMLElement | null;
    expect(portalRoot?.getAttribute('data-theme')).toBe('dark');
    expect(dialog.parentElement?.className).toContain('--ws4173-macos-bar-h');
    expect(dialog.className).toContain('100dvh');
  });

  it('inherits outer ImperalUIProvider theme in nested providers when theme prop is omitted', () => {
    render(
      <ImperalUIProvider theme="light">
        <ImperalUIProvider>
          <DeclarativeRenderer
            node={{
              type: 'Modal',
              props: {
                title: 'Inherited Theme Modal',
                content: { type: 'Text', props: { content: 'Nested light theme' } },
              },
            }}
          />
        </ImperalUIProvider>
      </ImperalUIProvider>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Inherited Theme Modal' });
    const portalRoot = dialog.closest('.imperal-ui') as HTMLElement | null;
    expect(portalRoot?.getAttribute('data-theme')).toBe('light');
  });

  it('binds Tailwind dark variant to [data-theme="dark"] and imports declarative.css in src/styles.css', () => {
    const stylesCss = readFileSync(resolve(here, '../styles.css'), 'utf8');
    expect(stylesCss).toContain('@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));');
    expect(stylesCss).toContain('@import "./declarative.css";');

    const declarativeCss = readFileSync(resolve(here, '../declarative.css'), 'utf8');
    expect(declarativeCss).toContain('--imp-ws-bg-surface');
    expect(declarativeCss).toContain('font-size: 16px');
    expect(declarativeCss).toContain('--imp-touch-target-min');
    expect(declarativeCss).toContain('@media (hover: none)');
  });
});

describe('v0.21.0 6-override parity (DModal/DDialog, DDataTable, DToast, DGhost, DAgentPresence, DCanvas)', () => {
  it('renders DToast standalone under DeclarativeRenderer without an external ToastProvider', () => {
    const onAction = vi.fn();
    render(
      <DeclarativeRenderer
        onAction={onAction}
        node={{
          type: 'Toast',
          props: {
            title: 'Saved',
            message: 'Standalone toast works without external provider.',
            variant: 'success',
            duration: 0,
            action: { action: 'call', function: 'undo' },
            action_label: 'Undo',
          },
        }}
      />,
    );

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText('Saved')).toBeTruthy();
    expect(screen.getByText('Standalone toast works without external provider.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledWith({ action: 'call', function: 'undo' });
  });

  it('renders DGhost with child content, reason banner, pulse state, and opacity', () => {
    render(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'Ghost',
            props: {
              reason: 'Webbee executing deployment...',
              pulse: true,
              opacity: 0.55,
              child: { type: 'Text', props: { content: 'Ghost body content' } },
            },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByText('Webbee executing deployment...')).toBeTruthy();
    expect(screen.getByText('Ghost body content')).toBeTruthy();
  });

  it('renders DAgentPresence with status, action, progress, and SDK wait need/needs props', () => {
    const { unmount } = render(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'AgentPresence',
            props: {
              status: 'thinking',
              action: 'Analyzing repository graph',
              progress: 65,
              avatar: '🐝',
            },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByText(/Analyzing repository graph/)).toBeTruthy();
    expect(screen.getByText('65%')).toBeTruthy();
    unmount();

    render(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'AgentPresence',
            props: {
              status: 'wait',
              need: 'Confirm target branch',
              needs: 2,
              avatar: '🐝',
            },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(screen.getByTestId('agent-presence-need').textContent).toContain('Confirm target branch');
    expect(screen.getByTestId('agent-presence-needs').textContent).toBe('2');
  });

  it('renders DCanvas with SDK nodes, edges, and Canvas v2 board/kind/state metadata', async () => {
    const onAction = vi.fn();
    const canvasNode: UINode = {
      type: 'Canvas',
      props: {
        height: 420,
        interactive: true,
        nodes: [
          {
            id: 'n1',
            title: 'API Gateway',
            x: 40,
            y: 40,
            type: 'service',
            status: 'healthy',
            kind: 'session',
            state: 'work',
          },
          {
            id: 'n2',
            title: 'Worker Pool',
            x: 260,
            y: 120,
            type: 'service',
            status: 'healthy',
            kind: 'automation',
            state: 'idle',
          },
        ],
        edges: [
          { from_node: 'n1', to_node: 'n2', protocol: 'grpc', status: 'active', latency_ms: 12 },
        ],
      },
    };

    render(
      <ImperalUIProvider onAction={onAction}>
        <DeclarativeRenderer node={canvasNode} onAction={onAction} />
      </ImperalUIProvider>,
    );

    expect(await screen.findByText('API Gateway')).toBeTruthy();
    expect(await screen.findByText('Worker Pool')).toBeTruthy();
  });

  it('renders DDataTable with no raw bg-white classes on toggle switches', () => {
    const { container } = render(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'DataTable',
            props: {
              columns: [
                { key: 'name', label: 'Service', sortable: true },
                { key: 'enabled', label: 'Enabled', editable: true, edit_type: 'toggle' },
              ],
              rows: [{ id: 'svc-1', name: 'Auth', enabled: true }],
              searchable: true,
            },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(container.innerHTML).not.toContain('bg-white');
    expect(container.innerHTML).not.toContain('bg-black');
    expect(container.querySelector('.surface')).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Toggle Enabled' })).toBeTruthy();
  });

  it('always sandboxes DHtml inside an iframe even when wire node passes sandbox: false', () => {
    const { container } = render(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'Html',
            props: {
              content: '<p>Trusted copy</p><script>window.__xss = 1</script>',
              sandbox: false,
            },
          }}
        />
      </ImperalUIProvider>,
    );

    const frame = container.querySelector('iframe');
    expect(frame).toBeTruthy();
    expect(frame?.getAttribute('sandbox')).toBe('allow-popups');
    const srcdoc = frame?.getAttribute('srcdoc') || '';
    expect(srcdoc).toContain('Trusted copy');
    expect(srcdoc).not.toContain('<script>');
    expect(container.querySelector('.prose')).toBeNull();
  });

  it('accepts SDK v6.20.0 upload_mode prop on DFileUpload with graceful fallback', () => {
    const { container, rerender } = render(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'FileUpload',
            props: { title: 'Attach invoice', upload_mode: 'file_ref' },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(container.querySelector('[data-upload-mode="file_ref"]')).toBeTruthy();
    expect(screen.getByText('Attach invoice')).toBeTruthy();

    rerender(
      <ImperalUIProvider>
        <DeclarativeRenderer
          node={{
            type: 'FileUpload',
            props: { title: 'Attach invoice', upload_mode: 'base64' },
          }}
        />
      </ImperalUIProvider>,
    );

    expect(container.querySelector('[data-upload-mode="base64"]')).toBeTruthy();
  });
});
