'use client';

import React, { Suspense, useEffect, useState } from 'react';
import type { UIComponent } from '../types';
import { ViewSkeleton } from './ViewSkeleton';

const LazyDBulkUploadView = React.lazy(() => import('./DBulkUploadView'));

export const DBulkUpload: UIComponent = ({ node, onAction }) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const fallback = <ViewSkeleton hint={{ variant: 'card', rows: 2 }} />;

  if (!mounted) return fallback;

  return (
    <Suspense fallback={fallback}>
      <LazyDBulkUploadView node={node} onAction={onAction} />
    </Suspense>
  );
};
