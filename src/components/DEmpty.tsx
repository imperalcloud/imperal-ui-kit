'use client';
import { InboxIcon } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import type { UIComponent } from '../types';

export const DEmpty: UIComponent = ({ node, onAction }) => {
  const { message = 'No data', icon, action } = node.props as any;
  const IconComp = icon ? (LucideIcons as any)[icon] || InboxIcon : InboxIcon;
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
      <IconComp aria-hidden="true" className="w-10 h-10 imp-d-tx-m mb-3 opacity-75" />
      <p className="text-sm imp-d-tx-m">{message}</p>
      {action && onAction && (
        <button
          type="button"
          onClick={() => onAction(action)}
          data-size="sm"
          className="button-base button-secondary focus-ring mt-3"
        >
          {action.params?.label || 'Try again'}
        </button>
      )}
    </div>
  );
};
