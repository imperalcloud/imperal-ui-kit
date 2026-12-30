'use client';

import type { UIComponent } from '../types';

export const DKeyValue: UIComponent = ({ node }) => {
  const { items = [], columns = 1 } = node.props as { items?: any[]; columns?: number };
  const safeCols = Math.max(1, Math.min(4, Number(columns) || 1));
  return (
    <div
      className={`px-3 grid gap-y-1.5 gap-x-6 min-w-0 ${safeCols > 1 ? 'grid-cols-1 sm:grid-cols-[repeat(var(--imp-kv-cols),minmax(0,1fr))]' : 'grid-cols-1'}`}
      style={{ '--imp-kv-cols': safeCols } as React.CSSProperties}
    >
      {items.map((item: any, i: number) => (
        <div
          key={i}
          className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-0.5 sm:gap-3 py-1.5 border-b imp-d-bd min-w-0"
        >
          <span className="text-xs imp-d-tx-m shrink-0">{item.key}</span>
          <span className="text-xs imp-d-tx font-medium min-w-0 break-words sm:text-right">{String(item.value)}</span>
        </div>
      ))}
    </div>
  );
};
