'use client';
import type { UIComponent, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';

/**
 * DPage — root container for an extension's declarative UI.
 *
 * Provides consistent outer padding + vertical rhythm via design tokens.
 * Every child element inherits this container context — DText, DList,
 * DCard, DSection should NOT add their own outer padding; they just render
 * their content in the parent's spacing.
 *
 * Tune globally via --imp-page-padding / --imp-page-gap in tokens.css.
 */
export const DPage: UIComponent = ({ node, onAction }) => {
  const { title, subtitle, children } = node.props as {
    title?: string;
    subtitle?: string;
    children?: UINode[];
  };
  return (
    <div className="page-stack min-w-0 max-w-full">
      {title && (
        <header className="page-header-gap min-w-0">
          <h1 className="text-xl font-semibold imp-d-tx break-words">{title}</h1>
          {subtitle && <p className="text-sm imp-d-tx-m mt-1 break-words">{subtitle}</p>}
        </header>
      )}
      {renderChildren(children, onAction)}
    </div>
  );
};
