'use client';

import React, { Suspense, useEffect, useState } from 'react';
import type { UIComponent } from '../types';
import { useImperalUI } from '../ImperalUIProvider';
import type { CanvasProps } from './DCanvasView';
import type {
  BoardColor,
  CanvasBoardData,
  CanvasEdgeData,
  CanvasLinkData,
  CanvasNodeData,
  CanvasPairData,
  CanvasState,
} from './canvas-layout';

export type {
  BoardColor,
  CanvasBoardData,
  CanvasEdgeData,
  CanvasLinkData,
  CanvasNodeData,
  CanvasPairData,
  CanvasProps,
  CanvasState,
};

const LazyDCanvasView = React.lazy(() => import('./DCanvasView'));

export const DCanvas: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const rawProps = (node.props || {}) as CanvasProps;
  const {
    building = false,
    nodes = [],
    links,
    edges,
    board,
    height,
    className = '',
  } = rawProps;

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const isLegacyMode =
    links === undefined &&
    board === undefined &&
    !building &&
    (edges !== undefined ||
      (nodes.length > 0 &&
        nodes.every((n) => n.state === undefined && n.kind === undefined && n.status !== undefined)));

  const canvasHeightStyle: React.CSSProperties =
    typeof height === 'number'
      ? { height: `${height}px` }
      : typeof height === 'string'
        ? { height }
        : { height: isLegacyMode ? '500px' : '100%', minHeight: isLegacyMode ? undefined : '420px' };

  // Building & empty states render eagerly without loading the layout/routing chunk.
  if (building || nodes.length === 0) {
    return (
      <div
        data-testid="spatial-canvas"
        data-building={building ? 'true' : 'false'}
        data-canvas-mode={isLegacyMode ? 'legacy' : 'v2'}
        className={`relative w-full rounded-xl border overflow-hidden select-none ${className}`}
        style={{
          ...canvasHeightStyle,
          backgroundColor: 'var(--imp-canvas-bg)',
          borderColor: 'var(--imp-color-border-subtle)',
        }}
      >
        {building ? (
          <div
            data-testid="canvas-building"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <div
              className="h-7 w-7 rounded-full border-2 animate-spin motion-reduce:animate-none"
              style={{
                borderColor: 'var(--imp-color-border)',
                borderTopColor: 'var(--imp-color-primary)',
              }}
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-body">{ui.messages.buildingCanvas}</p>
          </div>
        ) : (
          <div
            data-testid="canvas-empty"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center"
          >
            <p className="text-sm font-medium text-muted">{ui.messages.emptyCanvas}</p>
          </div>
        )}
      </div>
    );
  }

  const fallback = (
    <div
      data-testid="spatial-canvas"
      data-building="false"
      data-canvas-mode={isLegacyMode ? 'legacy' : 'v2'}
      className={`relative w-full rounded-xl border overflow-hidden flex flex-col items-center justify-center gap-2 p-6 text-center ${className}`}
      style={{
        ...canvasHeightStyle,
        backgroundColor: 'var(--imp-canvas-bg)',
        borderColor: 'var(--imp-color-border-subtle)',
      }}
    >
      <p className="text-xs font-medium text-muted">
        {board?.name ? `${board.name} · ` : ''}
        {nodes.length} {ui.messages.nodesCount}
      </p>
      <span className="sr-only">{ui.messages.loading}</span>
    </div>
  );

  if (!mounted) return fallback;

  return (
    <Suspense fallback={fallback}>
      <LazyDCanvasView node={node} onAction={onAction} />
    </Suspense>
  );
};
