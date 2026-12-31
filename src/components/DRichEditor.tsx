'use client';

import React, { Suspense, useEffect, useId, useState } from 'react';
import type { UIComponent } from '../types';
import { Field } from './primitives';
import { ViewSkeleton } from './ViewSkeleton';

const LazyDRichEditorView = React.lazy(() => import('./DRichEditorView'));

export const DRichEditor: UIComponent = ({ node, onAction }) => {
  const {
    label,
    description,
    error,
    required = false,
  } = node.props as {
    label?: string;
    description?: string;
    error?: string;
    required?: boolean;
  };

  // A contenteditable is not a labelable element, so the association is made
  // with aria-labelledby against the Field's own <label> instead of for/id.
  const labelId = useId();
  const controlId = useId();
  const descriptionId = description ? `${controlId}-description` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const fallback = (
    <div
      role="textbox"
      aria-multiline="true"
      id={controlId}
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={describedBy}
      aria-invalid={error ? 'true' : undefined}
      className="prose prose-sm max-w-none imp-d-tx focus:outline-none min-h-[7.5rem] px-3 py-2"
    >
      <ViewSkeleton
        variant="markdown"
        rows={3}
        label="Loading editor"
      />
    </div>
  );

  return (
    <Field label={label} labelId={labelId} controlId={controlId} description={description} error={error} required={required}>
      {() => (
        <div className="surface imp-d-well flex flex-col overflow-hidden focus-within:outline focus-within:outline-2 focus-within:outline-[var(--imp-color-focus-ring)] focus-within:outline-offset-2">
          {mounted ? (
            <Suspense fallback={fallback}>
              <LazyDRichEditorView
                node={node}
                onAction={onAction}
                labelId={labelId}
                controlId={controlId}
                descriptionId={descriptionId}
                errorId={errorId}
              />
            </Suspense>
          ) : (
            fallback
          )}
        </div>
      )}
    </Field>
  );
};
