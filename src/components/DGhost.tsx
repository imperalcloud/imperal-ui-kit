'use client';

import React from 'react';
import type { UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';

export const DGhost: UIComponent = ({ node, onAction }) => {
  const {
    child,
    reason = 'Webbee executing...',
    pulse = true,
    opacity = 0.6,
    className = '',
  } = (node.props || {}) as {
    child?: UINode;
    reason?: string;
    pulse?: boolean;
    opacity?: number;
    className?: string;
  };

  return (
    <div
      className={`relative rounded-xl transition-all duration-300 ${pulse ? 'animate-pulse motion-reduce:animate-none' : ''} ${className}`}
      style={{ opacity: typeof opacity === 'number' ? opacity : 0.6 }}
      data-testid="ghost-wrapper"
    >
      {child ? renderChildren(child, onAction) : null}
      {reason ? (
        <div className="absolute top-2 right-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full border imp-d-bd imp-d-bg-el px-2.5 py-1 text-xs font-medium text-warning backdrop-blur-sm pointer-events-none shadow-sm">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning animate-ping motion-reduce:animate-none" />
          <span className="truncate">{reason}</span>
        </div>
      ) : null}
    </div>
  );
};
