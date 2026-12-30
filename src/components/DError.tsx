'use client';
import { AlertTriangle } from 'lucide-react';
import type { UIComponent } from '../types';

export const DError: UIComponent = ({ node, onAction }) => {
  const { message, title = 'Error', retry } = node.props as any;
  return (
    <div className="flex flex-col items-center py-6 px-4 text-center">
      <AlertTriangle aria-hidden="true" className="w-8 h-8 text-danger mb-2" />
      <p className="text-sm font-medium text-danger">{title}</p>
      <p className="text-xs imp-d-tx-m mt-1">{message}</p>
      {retry && onAction && (
        <button
          type="button"
          onClick={() => onAction(retry)}
          data-size="sm"
          className="button-base button-danger focus-ring mt-3"
        >
          Try again
        </button>
      )}
    </div>
  );
};
