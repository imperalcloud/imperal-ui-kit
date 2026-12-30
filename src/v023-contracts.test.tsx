import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ImperalUIProvider } from './ImperalUIProvider';
import { HiveAtmosphere } from './components/HiveAtmosphere';
import {
  applyEffectsMode,
  detectLowPowerHardware,
  isEffectsDisabledInDom,
  shouldDisableEffects,
} from './effects';
import {
  ViewSpecRenderer,
  isSafeNavigationUrl,
  sanitizeSafeNavigationUrl,
  type CommandResult,
  type ViewSpec,
} from './view-spec';
import { WorkspaceChatOutline, WorkspaceComposerIsland } from './workspace';
import { GuideDialogueMessage } from './parts/components/FunctionCallBlock';
import { UnifiedPromptComposer } from './parts/components/UnifiedPromptComposer';

const here = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-effects');
  document.documentElement.removeAttribute('data-reduce-effects');
});

describe('v0.23.0 WorkspaceChatOutline (single-line rail, safe topOffset, single-item hover)', () => {
  it('renders outline + pin on a single vertical rail with safe topOffset and single-item hover preview', () => {
    const items = [
      { id: 'm1', label: 'First prompt topic', time: '10:00', level: 1 as const },
      { id: 'm2', label: 'Second architecture note', time: '10:05', level: 2 as const },
      { id: 'm3', label: 'Third deployment check', time: '10:12', level: 1 as const },
    ];
    const pins = [{ id: 'p1', messageId: 'm2', text: 'Pinned architecture decision', time: '10:05' }];

    render(
      <WorkspaceChatOutline
        items={items}
        activeId="m1"
        pins={pins}
        topOffset={68}
        data-testid="outline-v23"
      />,
    );

    const compact = screen.getByTestId('outline-v23-compact');
    expect(compact.getAttribute('data-layout')).toBe('single-rail');
    expect(compact.style.getPropertyValue('--imp-ws-outline-top')).toBe('68px');

    // No hover card in calm state
    expect(screen.queryByTestId('outline-v23-hover-card')).toBeNull();

    // Hovering a single tick shows ONLY that one item's label
    fireEvent.mouseEnter(screen.getByTestId('outline-v23-tick-m2'));
    const hoverCard = screen.getByTestId('outline-v23-hover-card');
    expect(hoverCard.textContent).toContain('Second architecture note');
    expect(hoverCard.textContent).not.toContain('First prompt topic');
    expect(hoverCard.textContent).not.toContain('Third deployment check');

    // Leaving clears hover preview
    fireEvent.mouseLeave(screen.getByTestId('outline-v23-tick-m2'));
    expect(screen.queryByTestId('outline-v23-hover-card')).toBeNull();

    // Opening pins switches to overlay panel anchored below safe topOffset
    fireEvent.click(screen.getByTestId('outline-v23-pins'));
    const panel = screen.getByTestId('outline-v23-panel');
    expect(panel.style.getPropertyValue('--imp-ws-outline-top')).toBe('68px');
    expect(screen.getByText('Pinned architecture decision')).toBeTruthy();
  });
});

describe('v0.23.0 Composer overflow & mobile centering guards', () => {
  it('keeps right-side settings gear pinned (shrink-0) under heavy controls in WorkspaceComposerIsland and UnifiedPromptComposer', () => {
    render(
      <div>
        <WorkspaceComposerIsland
          value="Check overflow"
          onChange={() => {}}
          onSubmit={() => {}}
          onAttach={() => {}}
          onPairAgent={() => {}}
          onOpenSettings={() => {}}
          onVoice={() => {}}
          modes={[{ id: 'auto', label: 'Auto' }]}
          mode="auto"
          models={[{ id: 'm1', label: 'Very Long Model Display Name Pro Max Ultra' }]}
          model="m1"
          data-testid="ws-comp-v23"
        />
        <UnifiedPromptComposer
          value="Check unified"
          onChange={() => {}}
          onSubmit={() => {}}
          placeholder="Ask Webbee"
          onAttachClick={() => {}}
          preferences={{
            sendShortcut: 'enter',
            onChangeSendShortcut: () => {},
          }}
          bottomBarStart={
            <>
              <button type="button">Mode: Auto</button>
              <button type="button">Model: Long Name</button>
              <button type="button">Files (4)</button>
            </>
          }
          bottomBarEnd={<button type="button" data-testid="unified-end-gear">Gear</button>}
          testIdPrefix="u23"
        />
      </div>,
    );

    expect(screen.getByTestId('ws-comp-v23-settings')).toBeTruthy();
    const unifiedBar = screen.getByTestId('u23-bottom-bar');
    expect(unifiedBar.className).toContain('flex-nowrap');
    expect(screen.getByTestId('unified-end-gear')).toBeTruthy();

    const wsCss = readFileSync(resolve(here, 'workspace.css'), 'utf8');
    expect(wsCss).toMatch(/\.imp-ws-composer-bottom\s*\{[^}]*flex-wrap:\s*nowrap/);
    expect(wsCss).toMatch(/\.imp-ws-composer-controls--end\s*\{[^}]*flex:\s*0\s+0\s+auto/);
    expect(wsCss).toMatch(/\.imp-ws-composer-controls--end\s*\{[^}]*margin-left:\s*auto/);
  });
});

describe('v0.23.0 Disable All Effects mode (data-effects="off" / data-reduce-effects="true" + low-power detection)', () => {
  it('detects low-power hardware conditions and applies canonical DOM attributes', () => {
    expect(detectLowPowerHardware({ reducedMotion: false, saveData: false, hardwareConcurrency: 8, deviceMemory: 16 })).toEqual({
      lowPower: false,
      reasons: [],
    });

    const low = detectLowPowerHardware({ reducedMotion: true, saveData: true, hardwareConcurrency: 2, deviceMemory: 4 });
    expect(low.lowPower).toBe(true);
    expect(low.reasons).toEqual(['reduced-motion', 'save-data', 'low-cpu', 'low-memory']);

    expect(shouldDisableEffects('off', { reducedMotion: false, saveData: false, hardwareConcurrency: 16, deviceMemory: 32 })).toBe(true);
    expect(shouldDisableEffects('on', { reducedMotion: true, saveData: true, hardwareConcurrency: 2, deviceMemory: 2 })).toBe(false);
    expect(shouldDisableEffects('auto', { reducedMotion: false, saveData: false, hardwareConcurrency: 4, deviceMemory: 16 })).toBe(true);

    expect(applyEffectsMode('off')).toBe(true);
    expect(document.documentElement.getAttribute('data-effects')).toBe('off');
    expect(document.documentElement.getAttribute('data-reduce-effects')).toBe('true');
    expect(isEffectsDisabledInDom()).toBe(true);

    expect(applyEffectsMode('on')).toBe(false);
    expect(document.documentElement.getAttribute('data-effects')).toBe('on');
    expect(document.documentElement.getAttribute('data-reduce-effects')).toBeNull();
    expect(isEffectsDisabledInDom()).toBe(false);
  });

  it('propagates effects="off" from ImperalUIProvider and disables HiveAtmosphere particles/glow', () => {
    const { container } = render(
      <ImperalUIProvider effects="off">
        <HiveAtmosphere data-testid="hive-bg" />
      </ImperalUIProvider>,
    );

    const scope = container.querySelector('.imperal-ui');
    expect(scope?.getAttribute('data-effects')).toBe('off');
    expect(scope?.getAttribute('data-reduce-effects')).toBe('true');

    const hive = container.querySelector('.imp-hive');
    expect(hive?.getAttribute('data-effects')).toBe('off');
    expect(hive?.getAttribute('data-reduced')).toBe('true');
    expect(container.querySelectorAll('.imp-hive-packet').length).toBe(0);
    expect(container.querySelector('.imp-hive-glow')).toBeNull();
  });
});

describe('v0.23.0 No Guide/Гид user-facing labels (Webbee only)', () => {
  it('renders Webbee instead of Guide/Гид in dialogue UI and texts.en.json', () => {
    render(<GuideDialogueMessage text="Checking cluster status" live />);
    const el = screen.getByTestId('guide-dialogue-message');
    expect(el.getAttribute('title')).toBe('Webbee');
    expect(el.textContent).not.toMatch(/\bGuide\b|Гид/i);

    const texts = JSON.parse(readFileSync(resolve(here, 'texts.en.json'), 'utf8')) as Record<string, string>;
    expect(texts['functionCallBlock.guide']).toBe('Webbee');
    expect(texts['functionCallBlock.guide_2']).toBe('Webbee');
  });
});

describe('v0.23.0 Zero-Worker ViewSpecRenderer & URL safety (imperal-sdk v6.21.0 contract)', () => {
  it('validates navigation URLs strictly and rejects javascript:/data:/protocol-relative/control chars', () => {
    expect(sanitizeSafeNavigationUrl('https://imperal.io/docs')).toBe('https://imperal.io/docs');
    expect(sanitizeSafeNavigationUrl('http://localhost:3000/panel')).toBe('http://localhost:3000/panel');
    expect(sanitizeSafeNavigationUrl('/settings/billing')).toBe('/settings/billing');
    expect(sanitizeSafeNavigationUrl('mailto:team@imperal.io')).toBe('mailto:team@imperal.io');
    expect(sanitizeSafeNavigationUrl('tel:+15551234567')).toBe('tel:+15551234567');

    expect(isSafeNavigationUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('java\tscript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeNavigationUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeNavigationUrl('//evil.example/phish')).toBe(false);
    expect(isSafeNavigationUrl('/\\evil.example')).toBe(false);
    expect(isSafeNavigationUrl('file:///etc/passwd')).toBe(false);
  });

  it('hydrates blocks in priority order (critical -> normal -> deferred) with 0ms ViewSkeleton fallback', async () => {
    const fetchOrder: string[] = [];
    let releaseDeferred!: (val: unknown) => void;
    const deferredPromise = new Promise((resolveFn) => {
      releaseDeferred = resolveFn;
    });

    const onFetchSource = vi.fn(async (source, ctx) => {
      fetchOrder.push(`${ctx.blockId}:${ctx.priority}`);
      if (ctx.blockId === 'b-deferred') return deferredPromise;
      if (ctx.blockId === 'b-critical') {
        return [{ label: 'Active Nodes', value: 12, progress: 80, sparkline: [4, 7, 10, 12] }];
      }
      return [{ id: '1', name: 'eu-west', status: 'ok', cost: 42.5, docs: 'https://imperal.io' }];
    });

    const spec: ViewSpec = {
      schema_version: 1,
      view_id: 'cluster_overview',
      title: 'Cluster Overview',
      layout: 'dashboard',
      blocks: [
        {
          id: 'b-deferred',
          kind: 'timeline',
          title: 'Recent Events',
          priority: 'deferred',
          skeleton: { variant: 'timeline', rows: 3 },
          source: { kind: 'query', collection: 'events' },
        },
        {
          id: 'b-normal',
          kind: 'table',
          title: 'Nodes',
          priority: 'normal',
          skeleton: { variant: 'table', rows: 2, columns: 4 },
          source: { kind: 'store', collection: 'nodes' },
          columns: [
            { key: 'name', label: 'Node', kind: 'code' },
            { key: 'status', label: 'Status', kind: 'badge' },
            { key: 'cost', label: 'Cost', kind: 'currency', align: 'right' },
            { key: 'docs', label: 'Docs', kind: 'link' },
          ],
        },
        {
          id: 'b-critical',
          kind: 'metrics',
          title: 'Summary',
          priority: 'critical',
          skeleton: { variant: 'metrics', columns: 2 },
          source: { kind: 'command', command: 'get_metrics' },
        },
      ],
    };

    render(<ViewSpecRenderer spec={spec} onFetchSource={onFetchSource} />);

    // Deferred block shows 0ms skeleton before resolution
    expect(screen.getAllByTestId('view-skeleton').length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(screen.getByText('Active Nodes')).toBeTruthy();
      expect(screen.getByText('eu-west')).toBeTruthy();
    });

    expect(fetchOrder).toEqual(['b-critical:critical', 'b-normal:normal', 'b-deferred:deferred']);

    releaseDeferred([{ id: 'e1', title: 'Release v0.23.0', timestamp: '20:30' }]);
    await waitFor(() => {
      expect(screen.getByText('Release v0.23.0')).toBeTruthy();
    });
    const timelineList = document.querySelector('ol');
    expect(timelineList?.className).toContain('list-none');
  });

  it('executes CommandResult effects, blocks unsafe navigate_to, and uploads file_ref via onUploadFiles', async () => {
    const onNavigate = vi.fn();
    const onRefreshViews = vi.fn();
    const onEmitSignals = vi.fn();
    const onFileRefs = vi.fn();
    const onUploadFiles = vi.fn(async (batch: Array<{ client_id: string; file: File }>) =>
      batch.map((item) => ({
        client_id: item.client_id,
        file_ref: `file_ref_${item.file.name}`,
        name: item.file.name,
        size: item.file.size,
        mime_type: item.file.type || 'application/octet-stream',
      })),
    );
    const onExecuteCommand = vi.fn(
      async (cmd: string, params: Record<string, unknown>): Promise<CommandResult> => {
        if (cmd === 'unsafe_nav') {
          return { ok: true, navigate_to: 'javascript:alert(1)' };
        }
        return {
          ok: true,
          message: `Saved ${String(params.attachment ?? '')}`,
          refresh_views: ['cluster_overview'],
          navigate_to: '/deployments/latest',
          emit_signals: { 'deploy.updated': true },
          file_refs: ['file_ref_spec.pdf'],
          effects: [{ type: 'toast', variant: 'success', message: 'Sync queued' }],
        };
      },
    );

    const spec: ViewSpec = {
      schema_version: 1,
      view_id: 'deploy_form',
      title: 'Deploy Spec',
      layout: 'form',
      fields: [
        { name: 'env', label: 'Environment', kind: 'select', options: [{ value: 'prod', label: 'Production' }] },
        { name: 'attachment', label: 'Artifact', kind: 'file_ref' },
      ],
      actions: [
        { id: 'save', label: 'Save', command: 'save_deploy', variant: 'primary', scope: 'global' },
        { id: 'bad_nav', label: 'Bad Link', command: 'unsafe_nav', variant: 'ghost', scope: 'global' },
      ],
    };

    render(
      <ViewSpecRenderer
        spec={spec}
        onExecuteCommand={onExecuteCommand}
        onNavigate={onNavigate}
        onRefreshViews={onRefreshViews}
        onEmitSignals={onEmitSignals}
        onFileRefs={onFileRefs}
        onUploadFiles={onUploadFiles}
      />,
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['hello'], 'spec.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(onUploadFiles).toHaveBeenCalledTimes(1);
      expect(screen.getByText('file_ref_spec.pdf')).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('view-action-save'));
    await waitFor(() => {
      expect(onExecuteCommand).toHaveBeenCalledWith(
        'save_deploy',
        expect.objectContaining({ attachment: 'file_ref_spec.pdf' }),
        expect.objectContaining({ viewId: 'deploy_form', actionId: 'save' }),
      );
      expect(onRefreshViews).toHaveBeenCalledWith(['cluster_overview']);
      expect(onNavigate).toHaveBeenCalledWith('/deployments/latest', {
        viewId: 'deploy_form',
        source: 'command_result',
      });
      expect(onEmitSignals).toHaveBeenCalledWith({ 'deploy.updated': true });
      expect(onFileRefs).toHaveBeenCalledWith(['file_ref_spec.pdf']);
      expect(screen.getByText('Sync queued')).toBeTruthy();
    });

    // Unsafe navigate_to must be blocked and never invoke onNavigate
    onNavigate.mockClear();
    fireEvent.click(screen.getByTestId('view-action-bad_nav'));
    await waitFor(() => {
      expect(screen.getByText(/Blocked unsafe navigation URL/i)).toBeTruthy();
    });
    expect(onNavigate).not.toHaveBeenCalled();
  });
});
