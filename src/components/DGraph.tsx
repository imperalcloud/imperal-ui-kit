'use client';

import React, { Suspense, useEffect, useState } from 'react';
import type { UIComponent } from '../types';
import { ViewSkeleton } from './ViewSkeleton';

const LazyDGraphView = React.lazy(() => import('./DGraphView'));

type GraphNode = {
  id: string;
  label?: string;
  type?: string;
};

type GraphEdge = {
  id?: string;
  source: string;
  target: string;
  label?: string;
};

export const DGraph: UIComponent = ({ node, onAction }) => {
  const {
    nodes = [],
    edges = [],
    height = 600,
    title = 'Relationship graph',
    description = '',
  } = node.props as {
    nodes?: GraphNode[];
    edges?: GraphEdge[];
    height?: number;
    title?: string;
    description?: string;
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (nodes.length === 0) {
    return (
      <div
        className="surface imp-d-panel flex items-center justify-center text-sm imp-d-tx-m"
        style={{ height }}
      >
        Empty graph — no entities to display.
      </div>
    );
  }

  const totalNodes = nodes.length;
  const totalEdges = edges.length;

  const fallback = (
    <ViewSkeleton
      variant="card"
      rows={4}
      height={`${height}px`}
      label={`Loading ${title}`}
    />
  );

  return (
    <figure aria-label={title} className="surface imp-d-panel flex flex-col overflow-hidden">
      <figcaption className="sr-only">
        {title}. {description || `${totalNodes} nodes and ${totalEdges} relationships.`}
      </figcaption>
      <details className="border-b imp-d-bd p-2 text-sm imp-d-tx">
        <summary className="imp-touch-target cursor-pointer font-medium focus-ring">Accessible graph data</summary>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <section aria-label="Entities">
            <h3 className="mb-1 font-medium">Entities ({totalNodes})</h3>
            <ul className="max-h-48 overflow-auto text-xs imp-d-tx-m">
              {nodes.map((item) => (
                <li key={item.id}>
                  {item.label ?? item.id}
                  {item.type ? ` — ${item.type}` : ''}
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Relationships">
            <h3 className="mb-1 font-medium">Relationships ({totalEdges})</h3>
            <ul className="max-h-48 overflow-auto text-xs imp-d-tx-m">
              {edges.map((item, index) => (
                <li key={item.id ?? `${item.source}-${item.target}-${index}`}>
                  {item.source} → {item.target}
                  {item.label ? ` — ${item.label}` : ''}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </details>
      {mounted ? (
        <Suspense fallback={fallback}>
          <LazyDGraphView node={node} onAction={onAction} />
        </Suspense>
      ) : (
        fallback
      )}
    </figure>
  );
};
