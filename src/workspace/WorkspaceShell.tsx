import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  useWorkspaceBreakpoint,
  type WorkspaceBreakpoint,
} from './performance';

export interface WorkspaceShellProps {
  /** Optional 54px top navigation strip spanning Zone 1 (Home) + Zone 2 (Search/Chats/Automations/Routines/Space). */
  leftTopBar?: React.ReactNode;
  /** Left Zone 1: Icon Rail (50px, 44px compact). */
  rail: React.ReactNode;
  /** Left Zone 2: Resizable & collapsible Sidebar (240–480px, default 346px). */
  sidebar: React.ReactNode;
  /** Center Zone 3: Main stage (WorkspaceTopbar + content/chat + WorkspaceComposerIsland). */
  children: React.ReactNode;
  /** Right Zone 4: Optional collapsible Summary/Inspector drawer (312px). */
  rightDrawer?: React.ReactNode;
  /** Controlled sidebar collapsed state. */
  sidebarCollapsed?: boolean;
  onSidebarCollapsedChange?: (collapsed: boolean) => void;
  /** Controlled sidebar width in px (clamped to [minSidebarWidth, maxSidebarWidth]). */
  sidebarWidth?: number;
  defaultSidebarWidth?: number;
  minSidebarWidth?: number;
  maxSidebarWidth?: number;
  onSidebarWidthChange?: (width: number) => void;
  /** Controlled right drawer collapsed state (default: true — collapsed at rest). */
  rightCollapsed?: boolean;
  onRightCollapsedChange?: (collapsed: boolean) => void;
  /** Accessible landmark label for the left sidebar aside. */
  sidebarAriaLabel?: string;
  /** Accessible landmark label for the right summary/inspector aside. */
  rightDrawerAriaLabel?: string;
  /** Accessible label for the sidebar resize handle. */
  resizeLabel?: string;
  /** Accessible label for the backdrop scrim on narrow screens. */
  scrimLabel?: string;
  /** Disables drag-resizing of the sidebar. */
  resizable?: boolean;
  /** Called when the active responsive layout tier changes (mobile <=640, tablet 641-1100, desktop >1100). */
  onBreakpointChange?: (breakpoint: WorkspaceBreakpoint) => void;
  /** Notifies host Data Plane to pause heavy background prefetches while sidebar is being drag-resized. */
  onPauseDataPlane?: (paused: boolean) => void;
  className?: string;
  'data-testid'?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Canonical 4-zone Webbee Workspace Shell (Variant A):
 * Zone 1: Icon Rail (50px, 44px compact)
 * Zone 2: Resizable / collapsible Sidebar (240–480px, default 346px)
 * Zone 3: Main Stage (floating topbar + scroll content + floating composer)
 * Zone 4: Collapsible Right Summary/Inspector (312px, collapsed by default)
 */
export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  leftTopBar,
  rail,
  sidebar,
  children,
  rightDrawer,
  sidebarCollapsed = false,
  onSidebarCollapsedChange,
  sidebarWidth,
  defaultSidebarWidth = 346,
  minSidebarWidth = 240,
  maxSidebarWidth = 480,
  onSidebarWidthChange,
  rightCollapsed = true,
  onRightCollapsedChange,
  sidebarAriaLabel = 'Workspace sidebar',
  rightDrawerAriaLabel = 'Summary panel',
  resizeLabel = 'Resize sidebar',
  scrimLabel = 'Close panel',
  resizable = true,
  onBreakpointChange,
  onPauseDataPlane,
  className,
  'data-testid': testId = 'workspace-shell',
}) => {
  const breakpoint = useWorkspaceBreakpoint();
  const [internalWidth, setInternalWidth] = useState<number>(() =>
    clamp(defaultSidebarWidth, minSidebarWidth, maxSidebarWidth),
  );
  const [dragging, setDragging] = useState(false);
  const dragOriginRef = useRef<{ x: number; startWidth: number } | null>(null);

  useEffect(() => {
    onBreakpointChange?.(breakpoint);
  }, [breakpoint, onBreakpointChange]);

  useEffect(() => {
    if (!onPauseDataPlane) return;
    onPauseDataPlane(dragging);
    return () => {
      if (dragging) onPauseDataPlane(false);
    };
  }, [dragging, onPauseDataPlane]);

  const resolvedWidth = clamp(
    sidebarWidth ?? internalWidth,
    minSidebarWidth,
    maxSidebarWidth,
  );

  const commitWidth = useCallback(
    (next: number) => {
      const clamped = clamp(Math.round(next), minSidebarWidth, maxSidebarWidth);
      if (sidebarWidth === undefined) {
        setInternalWidth(clamped);
      }
      onSidebarWidthChange?.(clamped);
    },
    [maxSidebarWidth, minSidebarWidth, onSidebarWidthChange, sidebarWidth],
  );

  useEffect(() => {
    if (!dragging) return;
    const handlePointerMove = (e: PointerEvent) => {
      const origin = dragOriginRef.current;
      if (!origin) return;
      commitWidth(origin.startWidth + (e.clientX - origin.x));
    };
    const handlePointerUp = () => {
      dragOriginRef.current = null;
      setDragging(false);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragging, commitWidth]);

  const handleResizerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizable || sidebarCollapsed) return;
    e.preventDefault();
    dragOriginRef.current = { x: e.clientX, startWidth: resolvedWidth };
    setDragging(true);
  };

  const handleResizerDoubleClick = () => {
    if (!resizable || sidebarCollapsed) return;
    commitWidth(defaultSidebarWidth);
  };

  const handleResizerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!resizable || sidebarCollapsed) return;
    const step = e.shiftKey ? 32 : 12;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitWidth(resolvedWidth + step);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitWidth(resolvedWidth - step);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitWidth(minSidebarWidth);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitWidth(maxSidebarWidth);
    }
  };

  const handleScrimClick = () => {
    if (!sidebarCollapsed) onSidebarCollapsedChange?.(true);
    if (!rightCollapsed) onRightCollapsedChange?.(true);
  };

  const rootClassName = [
    'imp-ws-app',
    leftTopBar ? 'has-left-topbar' : '',
    sidebarCollapsed ? 'is-sidebar-collapsed' : '',
    rightCollapsed || !rightDrawer ? 'is-right-collapsed' : '',
    dragging ? 'is-resizing' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const rootStyle = {
    '--ws-sidebar-w': `${resolvedWidth}px`,
  } as React.CSSProperties;

  const hasOpenDrawer = !sidebarCollapsed || (Boolean(rightDrawer) && !rightCollapsed);

  return (
    <div
      className={rootClassName}
      style={rootStyle}
      data-breakpoint={breakpoint}
      data-testid={testId}
    >
      {leftTopBar}
      {rail}

      <aside
        className="imp-ws-sidebar"
        aria-label={sidebarAriaLabel}
        aria-hidden={sidebarCollapsed || undefined}
        data-testid={`${testId}-sidebar`}
      >
        <div className="imp-ws-sidebar-inner">{sidebar}</div>
        {resizable && !sidebarCollapsed ? (
          <div
            role="slider"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={resizeLabel}
            aria-valuemin={minSidebarWidth}
            aria-valuemax={maxSidebarWidth}
            aria-valuenow={resolvedWidth}
            className={`imp-ws-resizer${dragging ? ' is-dragging' : ''}`}
            onPointerDown={handleResizerPointerDown}
            onDoubleClick={handleResizerDoubleClick}
            onKeyDown={handleResizerKeyDown}
            data-testid={`${testId}-resizer`}
          />
        ) : null}
      </aside>

      <main className="imp-ws-stage" data-testid={`${testId}-stage`}>
        {children}
      </main>

      {rightDrawer ? (
        <aside
          className="imp-ws-right"
          aria-label={rightDrawerAriaLabel}
          aria-hidden={rightCollapsed || undefined}
          data-testid={`${testId}-right`}
        >
          {rightDrawer}
        </aside>
      ) : null}

      {hasOpenDrawer ? (
        <button
          type="button"
          className="imp-ws-drawer-scrim"
          aria-label={scrimLabel}
          onClick={handleScrimClick}
          data-testid={`${testId}-scrim`}
        />
      ) : null}
    </div>
  );
};
