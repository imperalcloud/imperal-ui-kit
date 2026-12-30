'use client';
import { Loader2 } from 'lucide-react';
import type { UIComponent } from '../types';

export const DLoading: UIComponent = ({ node }) => {
  const { message = 'Loading...', variant = 'spinner' } = node.props as any;
  if (variant === 'skeleton') {
    return (
      <div className="space-y-2 animate-pulse">
        <div className="h-4 imp-d-bg-c rounded w-3/4" />
        <div className="h-4 imp-d-bg-c rounded w-1/2" />
        <div className="h-4 imp-d-bg-c rounded w-5/6" />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 py-4 justify-center">
      <Loader2 className="w-5 h-5 imp-d-tx-a animate-spin" />
      <span className="text-sm imp-d-tx-m">{message}</span>
    </div>
  );
};
