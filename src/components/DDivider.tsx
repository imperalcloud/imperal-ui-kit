'use client';
import type { UIComponent } from '../types';

export const DDivider: UIComponent = ({ node }) => {
  const { label } = node.props as any;
  if (!label) return <hr className="imp-d-bd my-2" />;
  return (
    <div className="relative my-2">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t imp-d-bd" />
      </div>
      <div className="relative flex justify-start pl-1">
        <span className="px-2 text-[.625rem] font-medium imp-d-tx-m uppercase tracking-wider imp-d-bg-0">{label}</span>
      </div>
    </div>
  );
};
