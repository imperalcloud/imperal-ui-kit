import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import {
  DeclarativeRenderer,
  ImperalUIProvider,
  ViewSkeleton,
  DDeferred,
  DGhost,
  validateUITree,
  type UINode,
  type ViewSkeletonVariant,
  type UploadedFileRef,
} from '../index';

afterEach(() => {
  cleanup();
});

const ALL_VARIANTS: ViewSkeletonVariant[] = [
  'auto',
  'list',
  'table',
  'form',
  'metrics',
  'kv',
  'markdown',
  'timeline',
  'card',
];

describe('v0.22.0 ViewSkeleton', () => {
  it.each(ALL_VARIANTS)('renders %s variant with accessible status role', (variant) => {
    const { container } = render(
      <ImperalUIProvider>
        <ViewSkeleton hint={{ variant, rows: 3, columns: 3 }} title={`Loading ${variant}`} />
      </ImperalUIProvider>,
    );
    const status = container.querySelector('[role="status"]');
    expect(status).toBeTruthy();
    expect(status?.getAttribute('aria-busy')).toBe('true');
    expect(status?.getAttribute('data-skeleton-variant')).toBe(variant);
    expect(screen.getAllByText(`Loading ${variant}`).length).toBeGreaterThan(0);
  });

  it('supports shorthand string hint and falls back unknown variants to auto', () => {
    const { container, rerender } = render(
      <ImperalUIProvider>
        <ViewSkeleton hint="metrics" />
      </ImperalUIProvider>,
    );
    expect(container.querySelector('[data-skeleton-variant="metrics"]')).toBeTruthy();

    rerender(
      <ImperalUIProvider>
        <ViewSkeleton hint={{ variant: 'not-real' as ViewSkeletonVariant }} />
      </ImperalUIProvider>,
    );
    expect(container.querySelector('[data-skeleton-variant="auto"]')).toBeTruthy();
  });

  it('accepts safe CSS heights and rejects unsafe CSS values', () => {
    const { container, rerender } = render(
      <ImperalUIProvider>
        <ViewSkeleton hint={{ variant: 'card', height: '240px' }} />
      </ImperalUIProvider>,
    );
    const status = container.querySelector('[role="status"]') as HTMLElement;
    expect(status.style.minHeight).toBe('240px');

    rerender(
      <ImperalUIProvider>
        <ViewSkeleton hint={{ variant: 'card', height: 'expression(alert(1))' }} />
      </ImperalUIProvider>,
    );
    expect((container.querySelector('[role="status"]') as HTMLElement).style.minHeight).toBe('');
  });
});

describe('v0.22.0 DDeferred progressive hydration', () => {
  it('renders ViewSkeleton at 0ms when no onLoadDeferred is provided', () => {
    const node: UINode = {
      type: 'Deferred',
      props: {
        id: 'orders_table',
        load: { action: 'call', function: 'load_orders', params: { limit: 10 } },
        skeleton: { variant: 'table', rows: 4, columns: 3 },
        priority: 'deferred',
        title: 'Recent orders',
      },
    };
    const { container } = render(<DeclarativeRenderer node={node} />);
    const wrapper = container.querySelector('[data-deferred-id="orders_table"]');
    expect(wrapper?.getAttribute('data-deferred-state')).toBe('skeleton');
    expect(wrapper?.getAttribute('data-deferred-priority')).toBe('deferred');
    expect(container.querySelector('[data-skeleton-variant="table"]')).toBeTruthy();
  });

  it('hydrates asynchronously via onLoadDeferred and renders resolved subtree', async () => {
    const onLoadDeferred = vi.fn(async (action, context) => {
      expect(context.id).toBe('summary_metrics');
      expect(action.function).toBe('load_summary');
      expect(context.priority).toBe('critical');
      return {
        type: 'Text',
        props: { content: 'Hydrated summary ready' },
      } satisfies UINode;
    });

    const node: UINode = {
      type: 'Deferred',
      props: {
        id: 'summary_metrics',
        load: { action: 'call', function: 'load_summary', params: { scope: 'today' } },
        skeleton: { variant: 'metrics', columns: 3 },
        priority: 'critical',
      },
    };

    const { container } = render(
      <DeclarativeRenderer node={node} onLoadDeferred={onLoadDeferred} />,
    );

    await waitFor(() => {
      expect(screen.getByText('Hydrated summary ready')).toBeTruthy();
    });
    expect(onLoadDeferred).toHaveBeenCalledTimes(1);
    expect(
      container.querySelector('[data-deferred-id="summary_metrics"]')?.getAttribute('data-deferred-state'),
    ).toBe('resolved');
  });

  it('shows error banner with retry button on load failure and recovers on retry', async () => {
    let callCount = 0;
    const onLoadDeferred = vi.fn(async () => {
      callCount += 1;
      if (callCount === 1) throw new Error('Upstream timeout');
      return { type: 'Text', props: { content: 'Recovered content' } } satisfies UINode;
    });

    const node: UINode = {
      type: 'Deferred',
      props: {
        id: 'slow_feed',
        load: { action: 'call', function: 'load_feed', params: {} },
        skeleton: 'list',
        priority: 'critical',
      },
    };

    render(<DeclarativeRenderer node={node} onLoadDeferred={onLoadDeferred} />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByText('Upstream timeout')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Recovered content')).toBeTruthy();
    });
    expect(onLoadDeferred).toHaveBeenCalledTimes(2);
  });

  it('aborts in-flight deferred load on unmount', () => {
    let capturedSignal: AbortSignal | undefined;
    const onLoadDeferred = vi.fn(
      (_action: unknown, { signal }: { signal: AbortSignal }) =>
        new Promise<UINode | null>(() => {
          capturedSignal = signal;
        }),
    );

    const node: UINode = {
      type: 'Deferred',
      props: {
        id: 'abort_test',
        load: { action: 'call', function: 'load_slow', params: {} },
        priority: 'critical',
      },
    };

    const { unmount } = render(
      <DeclarativeRenderer node={node} onLoadDeferred={onLoadDeferred} />,
    );
    expect(capturedSignal?.aborted).toBe(false);
    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });

  it('renders custom fallback UINode while waiting and exports DGhost from root', () => {
    const node: UINode = {
      type: 'Deferred',
      props: {
        id: 'custom_fb',
        load: { action: 'call', function: 'load_custom', params: {} },
        fallback: { type: 'Text', props: { content: 'Custom skeleton placeholder' } },
      },
    };

    render(<DeclarativeRenderer node={node} />);
    expect(screen.getByText('Custom skeleton placeholder')).toBeTruthy();
    expect(typeof DDeferred).toBe('function');
    expect(typeof DGhost).toBe('function');
  });
});

describe('v0.22.0 validateUITree for Deferred', () => {
  it('accepts valid Deferred node and rejects invalid priority or skeleton.variant', () => {
    const valid = validateUITree({
      type: 'Deferred',
      props: {
        id: 'recent_logs',
        load: { action: 'call', function: 'load_logs', params: {} },
        skeleton: { variant: 'timeline', rows: 4 },
        priority: 'normal',
      },
    });
    expect(valid.valid).toBe(true);

    const badPriority = validateUITree({
      type: 'Deferred',
      props: {
        id: 'recent_logs',
        load: { action: 'call', function: 'load_logs', params: {} },
        priority: 'urgent',
      },
    });
    expect(badPriority.valid).toBe(false);
    expect(badPriority.errors.some((e) => e.code === 'INVALID_ENUM' && e.path.endsWith('.priority'))).toBe(true);

    const badVariant = validateUITree({
      type: 'Deferred',
      props: {
        id: 'recent_logs',
        load: { action: 'call', function: 'load_logs', params: {} },
        skeleton: { variant: 'grid3d' },
      },
    });
    expect(badVariant.valid).toBe(false);
    expect(badVariant.errors.some((e) => e.code === 'INVALID_ENUM' && e.path.endsWith('.skeleton.variant'))).toBe(true);
  });
});

describe('v0.22.0 DFileUpload host onUploadFiles hook', () => {
  it('uses onUploadFiles when upload_mode is file_ref and dispatches file refs', async () => {
    const onUploadFiles = vi.fn(
      async (files: Array<{ client_id: string; file: File }>): Promise<UploadedFileRef[]> =>
        files.map((item) => ({
          client_id: item.client_id,
          file_ref: 'vault://uploads/abc123',
          name: item.file.name,
          size: item.file.size,
          mime_type: item.file.type,
        })),
    );
    const onAction = vi.fn();

    const node: UINode = {
      type: 'FileUpload',
      props: {
        upload_mode: 'file_ref',
        param_name: 'documents',
        on_upload: { action: 'call', function: 'process_docs', params: { batch: 1 } },
      },
    };

    const { container } = render(
      <DeclarativeRenderer node={node} onAction={onAction} onUploadFiles={onUploadFiles} />,
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['hello world!'], 'report.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onUploadFiles).toHaveBeenCalledTimes(1);
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    const dispatched = onAction.mock.calls[0][0];
    expect(dispatched.function).toBe('process_docs');
    expect(dispatched.params.batch).toBe(1);
    expect(dispatched.params.documents[0]).toMatchObject({
      file_ref: 'vault://uploads/abc123',
      name: 'report.pdf',
      mime_type: 'application/pdf',
    });
    expect(dispatched.params.documents[0].data_base64).toBeUndefined();
  });

  it('uses base64 fallback when upload_mode is explicitly base64 even if onUploadFiles is provided', async () => {
    const onUploadFiles = vi.fn(async () => []);
    const onAction = vi.fn();

    const node: UINode = {
      type: 'FileUpload',
      props: {
        upload_mode: 'base64',
        param_name: 'files',
        on_upload: { action: 'call', function: 'upload_legacy', params: {} },
      },
    };

    const { container } = render(
      <DeclarativeRenderer node={node} onAction={onAction} onUploadFiles={onUploadFiles} />,
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['plain'], 'note.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onAction).toHaveBeenCalledTimes(1);
    });
    expect(onUploadFiles).not.toHaveBeenCalled();
    expect(typeof onAction.mock.calls[0][0].params.files[0].data_base64).toBe('string');
    expect(onAction.mock.calls[0][0].params.files[0].data_base64.length).toBeGreaterThan(0);
  });
});
