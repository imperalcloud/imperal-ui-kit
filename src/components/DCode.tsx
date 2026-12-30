'use client';
import type { UIComponent } from '../types';

export const DCode: UIComponent = ({ node }) => {
  const { content, line_numbers = false } = node.props as { content?: string; line_numbers?: boolean };
  const lines = content?.split('\n') || [];
  return (
    <pre className="surface imp-d-well bg-code p-3 overflow-x-auto overscroll-x-contain max-w-full text-sm">
      <code>
        {lines.map((line: string, i: number) => (
          <div key={i} className="flex">
            {line_numbers && <span className="select-none imp-d-tx-m w-8 text-right mr-3 flex-shrink-0 tabular-nums">{i + 1}</span>}
            <span className="imp-d-tx">{line}</span>
          </div>
        ))}
      </code>
    </pre>
  );
};
