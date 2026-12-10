'use client';

import React from 'react';
import type { UIComponent } from '../types';
import { renderChildren } from '../DeclarativeRenderer';

const COL_MAP: Record<string, string> = {
  '1': 'grid-cols-1',
  '2': 'grid-cols-1 sm:grid-cols-2',
  '3': 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  '4': 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  '5': 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
  '6': 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6',
  '12': 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-12',
};

const GAP_MAP: Record<string, string> = {
  '0': 'gap-0',
  '1': 'gap-1',
  '2': 'gap-2',
  '3': 'gap-3',
  '4': 'gap-4',
  '5': 'gap-5',
  '6': 'gap-6',
  '8': 'gap-8',
};

export const Grid: UIComponent = ({ node, onAction }) => {
  const {
    columns = '2',
    gap = '4',
    className: extraClass,
    children,
  } = node.props as {
    columns?: string | number;
    gap?: string | number;
    className?: string;
    children?: import('../types').UINode[];
  };

  const colKey = String(columns);
  const gapKey = String(gap);

  const colClass = COL_MAP[colKey] ?? COL_MAP['2'];
  const gapClass = GAP_MAP[gapKey] ?? GAP_MAP['3'];

  return (
    <div className={`grid min-w-0 max-w-full [&>*]:min-w-0 ${colClass} ${gapClass} ${extraClass ?? ''}`}>
      {renderChildren(children, onAction)}
    </div>
  );
};
