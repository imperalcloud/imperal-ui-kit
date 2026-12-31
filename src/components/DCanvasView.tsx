'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, Sparkles, X, Bot } from 'lucide-react';
import type { UIComponent, UIAction } from '../types';
import { useImperalUI } from '../ImperalUIProvider';
import {
  CARD_H,
  CARD_W,
  LEGACY_CARD_H,
  LEGACY_CARD_W,
  clampCoord,
  computeAutoLayout,
  computeContentBounds,
  computePairFrames,
  foldCanvasLinks,
  foldLegacyEdges,
  normalizeNodeState,
  resolveNodePositions,
  routeCanvasLinks,
  type BoardColor,
  type CanvasBoardData,
  type CanvasEdgeData,
  type CanvasLinkData,
  type CanvasNodeData,
  type CanvasPairData,
  type CanvasState,
} from './canvas-layout';

export type {
  BoardColor,
  CanvasBoardData,
  CanvasEdgeData,
  CanvasLinkData,
  CanvasNodeData,
  CanvasPairData,
  CanvasState,
};

export interface CanvasProps {
  building?: boolean;
  version?: number;
  built_at?: number;
  age_s?: number;
  fresh?: boolean;
  counts?: { work: number; wait: number; idle: number; fail: number };
  first?: string[];
  nodes?: CanvasNodeData[];
  links?: CanvasLinkData[];
  /** @deprecated 0.2.6 compatibility alias; use `links` in new trees. */
  edges?: CanvasEdgeData[];
  board?: CanvasBoardData;
  board_version?: number;
  board_names?: Record<string, string>;
  selected_node_id?: string;
  interactive?: boolean;
  show_controls?: boolean;
  height?: number | string;
  /** @deprecated 0.2.6 compatibility prop */
  show_minimap?: boolean;
  className?: string;
  on_node_click?: UIAction;
  on_node_move?: UIAction;
  on_pair_upsert?: UIAction;
  on_pair_delete?: UIAction;
  on_auto_layout?: UIAction;
}

const VALID_BOARD_COLORS = new Set<BoardColor>(['blue', 'violet', 'green', 'amber', 'red', 'gray']);

function safeBoardColor(color?: string): BoardColor {
  return color && VALID_BOARD_COLORS.has(color as BoardColor) ? (color as BoardColor) : 'blue';
}

function stateVars(state: CanvasState) {
  return {
    bg: `var(--imp-status-${state}-bg)`,
    ink: `var(--imp-status-${state}-ink)`,
    border: `var(--imp-status-${state}-border)`,
  };
}

function boardVars(color: BoardColor) {
  return {
    bg: `var(--imp-board-${color}-bg)`,
    ink: `var(--imp-board-${color}-ink)`,
    border: `var(--imp-board-${color}-border)`,
  };
}

function formatNodeName(node: CanvasNodeData, boardNames?: Record<string, string>): string {
  const custom = boardNames?.[node.id];
  if (custom && custom.trim()) return custom.trim();
  if (node.label && node.label.trim()) return node.label.trim();
  if (node.name && node.name.trim()) return node.name.trim();
  if (node.title && node.title.trim()) return node.title.trim();
  return node.id;
}

function clampZoom(z: number): number {
  return Math.max(0.25, Math.min(2, Math.round(z * 100) / 100));
}

const EMPTY_FIRST: string[] = [];
const EMPTY_NODES: CanvasNodeData[] = [];

export const DCanvas: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const dispatch = onAction ?? ui.onAction;
  const rawProps = (node.props || {}) as CanvasProps;

  const {
    building = false,
    first = EMPTY_FIRST,
    nodes = EMPTY_NODES,
    links,
    edges,
    board,
    board_version = 0,
    board_names,
    selected_node_id,
    interactive = true,
    show_controls = true,
    height,
    show_minimap = true,
    className = '',
    on_node_click,
    on_node_move,
    on_pair_delete,
    on_auto_layout,
  } = rawProps;

  const isLegacyMode = useMemo(() => {
    if (links !== undefined || board !== undefined || building) return false;
    if (edges !== undefined) return true;
    return nodes.length > 0 && nodes.every((n) => n.state === undefined && n.kind === undefined && n.status !== undefined);
  }, [links, board, building, edges, nodes]);

  const cardW = isLegacyMode ? LEGACY_CARD_W : CARD_W;
  const cardH = isLegacyMode ? LEGACY_CARD_H : CARD_H;

  const basePositions = useMemo(
    () => resolveNodePositions(nodes, board, undefined, cardW, cardH),
    [nodes, board, cardW, cardH],
  );

  const [localPositions, setLocalPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredLinkKey, setHoveredLinkKey] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasAutoFittedRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const dragRef = useRef<{
    kind: 'node' | 'pan';
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const uid = useId().replace(/:/g, '');
  const markerDefaultId = `imp-arrow-default-${uid}`;
  const markerActiveId = `imp-arrow-active-${uid}`;
  const markerDangerId = `imp-arrow-danger-${uid}`;

  // Clear local overrides when upstream positions/board change
  useEffect(() => {
    setLocalPositions((prev) => (Object.keys(prev).length === 0 ? prev : {}));
  }, [basePositions]);

  const positions = useMemo(() => {
    const merged: Record<string, { x: number; y: number }> = { ...basePositions };
    for (const [id, pt] of Object.entries(localPositions)) {
      if (id in merged) merged[id] = pt;
    }
    return merged;
  }, [basePositions, localPositions]);

  const pairFrames = useMemo(
    () => (isLegacyMode ? [] : computePairFrames(board, positions, cardW, cardH)),
    [isLegacyMode, board, positions, cardW, cardH],
  );

  const foldedLinks = useMemo(() => {
    if (links && links.length > 0) return foldCanvasLinks(links);
    if (!links && edges && edges.length > 0) return foldLegacyEdges(edges);
    return [];
  }, [links, edges]);

  const routedLinks = useMemo(
    () =>
      routeCanvasLinks({
        links: foldedLinks,
        positions,
        pairFrames,
        selectedNodeId: selected_node_id,
        hoveredLinkKey,
        cardW,
        cardH,
      }),
    [foldedLinks, positions, pairFrames, selected_node_id, hoveredLinkKey, cardW, cardH],
  );

  const bounds = useMemo(
    () => computeContentBounds(positions, pairFrames, cardW, cardH),
    [positions, pairFrames, cardW, cardH],
  );

  const fitView = useCallback(
    (customBounds = bounds) => {
      const el = containerRef.current;
      if (!el || !customBounds) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (vw <= 0 || vh <= 0) return;

      const pad = 44;
      const availW = Math.max(120, vw - pad * 2);
      const availH = Math.max(120, vh - pad * 2);
      const scale = clampZoom(Math.min(1, availW / customBounds.w, availH / customBounds.h));
      const tx = Math.round((vw - customBounds.w * scale) / 2 - customBounds.x * scale);
      const ty = Math.round((vh - customBounds.h * scale) / 2 - customBounds.y * scale);
      setZoom(scale);
      setPan({ x: tx, y: ty });
    },
    [bounds],
  );

  useEffect(() => {
    if (isLegacyMode || building || !bounds || hasAutoFittedRef.current) return;
    const el = containerRef.current;
    if (el && el.clientWidth > 0 && el.clientHeight > 0) {
      hasAutoFittedRef.current = true;
      fitView(bounds);
    }
  }, [isLegacyMode, building, bounds, fitView]);

  const handleAutoLayout = useCallback(() => {
    const next = computeAutoLayout(nodes, board, cardW, cardH);
    setLocalPositions(next);
    const nextFrames = isLegacyMode ? [] : computePairFrames(board, next, cardW, cardH);
    const nextBounds = computeContentBounds(next, nextFrames, cardW, cardH);
    if (nextBounds) fitView(nextBounds);

    if (on_auto_layout && dispatch) {
      void dispatch({
        ...on_auto_layout,
        params: {
          ...(on_auto_layout.params ?? {}),
          board_id: board?.id ?? '',
          board_version,
          positions: next,
        },
      });
    }
  }, [nodes, board, cardW, cardH, isLegacyMode, fitView, on_auto_layout, dispatch, board_version]);

  const handleNodePointerDown = (e: React.PointerEvent, nodeId: string) => {
    if (!interactive || isLegacyMode || e.button !== 0) return;
    const pos = positions[nodeId] ?? { x: 0, y: 0 };
    dragRef.current = {
      kind: 'node',
      nodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handleBgPointerDown = (e: React.PointerEvent) => {
    if (!interactive || isLegacyMode || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-canvas-interactive="true"]')) return;
    dragRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;

    if (drag.kind === 'node' && drag.nodeId) {
      setDraggingNodeId(drag.nodeId);
      const nx = clampCoord(drag.origX + dx / zoom);
      const ny = clampCoord(drag.origY + dy / zoom);
      setLocalPositions((prev) => ({ ...prev, [drag.nodeId!]: { x: nx, y: ny } }));
    } else if (drag.kind === 'pan') {
      setPan({ x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDraggingNodeId(null);

    if (drag.moved) {
      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 50);
    }

    if (drag.kind === 'node' && drag.nodeId && drag.moved) {
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      const nx = clampCoord(drag.origX + dx / zoom);
      const ny = clampCoord(drag.origY + dy / zoom);
      if (on_node_move && dispatch) {
        void dispatch({
          ...on_node_move,
          params: {
            ...(on_node_move.params ?? {}),
            board_id: board?.id ?? '',
            board_version,
            node_id: drag.nodeId,
            x: nx,
            y: ny,
          },
        });
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!interactive || isLegacyMode) return;
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((z) => clampZoom(z * factor));
  };

  const handleSelectNode = (n: CanvasNodeData) => {
    if (dragRef.current?.moved || suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (n.on_click && dispatch) {
      void dispatch(n.on_click);
      return;
    }
    if (on_node_click && dispatch) {
      void dispatch({
        ...on_node_click,
        params: { ...(on_node_click.params ?? {}), node_id: n.id },
      });
    }
  };

  const stateLabel = (st: CanvasState): string => {
    switch (st) {
      case 'work':
        return ui.messages.statusWork;
      case 'wait':
        return ui.messages.statusWait;
      case 'fail':
        return ui.messages.statusFail;
      default:
        return ui.messages.statusIdle;
    }
  };

  const firstSet = useMemo(() => new Set(first), [first]);
  const bColor = safeBoardColor(board?.color);
  const bVars = boardVars(bColor);

  const canvasHeightStyle: React.CSSProperties =
    typeof height === 'number'
      ? { height: `${height}px` }
      : typeof height === 'string'
        ? { height }
        : { height: isLegacyMode ? '500px' : '100%', minHeight: isLegacyMode ? undefined : '420px' };

  const svgWidth = Math.max(1200, (bounds ? bounds.x + bounds.w : 1000) + 320);
  const svgHeight = Math.max(700, (bounds ? bounds.y + bounds.h : 600) + 260);

  return (
    <div
      ref={containerRef}
      data-testid="spatial-canvas"
      data-building={building ? 'true' : 'false'}
      data-canvas-mode={isLegacyMode ? 'legacy' : 'v2'}
      onPointerDown={handleBgPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`relative w-full rounded-xl overflow-hidden select-none ${className}`}
      style={{
        ...canvasHeightStyle,
        backgroundColor: 'var(--imp-canvas-bg)',
      }}
    >
      {/* Dot Grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--imp-canvas-dot) 1.25px, transparent 1.25px)',
          backgroundSize: `${Math.max(12, Math.round(24 * zoom))}px ${Math.max(12, Math.round(24 * zoom))}px`,
          backgroundPosition: `${pan.x % 24}px ${pan.y % 24}px`,
        }}
      />

      {/* Building state (GET /v1/agents -> building: true) */}
      {building ? (
        <div
          data-testid="canvas-building"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <div
            className="h-7 w-7 rounded-full border-2 animate-spin"
            style={{
              borderColor: 'var(--imp-ws-border-panel, var(--imp-color-border))',
              borderTopColor: 'var(--imp-ws-accent, var(--imp-color-primary))',
            }}
            aria-hidden="true"
          />
          <p className="text-sm font-medium imp-d-tx">{ui.messages.buildingCanvas}</p>
        </div>
      ) : nodes.length === 0 ? (
        <div
          data-testid="canvas-empty"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center"
        >
          <p className="text-sm font-medium imp-d-tx-m">{ui.messages.emptyCanvas}</p>
        </div>
      ) : (
        /* Zoom & Pan Stage */
        <div
          data-testid="canvas-stage"
          className="absolute inset-0 origin-top-left"
          style={{
            transform: isLegacyMode ? undefined : `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* Layer 1: Pair frames */}
          {pairFrames.map(({ pair, rect }) => (
            <div
              key={pair.id}
              data-testid={`canvas-pair-${pair.id}`}
              className="absolute rounded-2xl border-2 border-dashed"
              style={{
                left: `${rect.x}px`,
                top: `${rect.y}px`,
                width: `${rect.w}px`,
                height: `${rect.h}px`,
                backgroundColor: bVars.bg,
                borderColor: bVars.border,
              }}
            >
              <div
                data-canvas-interactive="true"
                className="flex items-center justify-between gap-2 px-3 py-1.5"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider truncate"
                    style={{ color: bVars.ink }}
                    title={pair.goal || pair.name}
                  >
                    {pair.name}
                  </span>
                </div>
                {interactive && on_pair_delete && (
                  <button
                    type="button"
                    data-testid={`canvas-pair-delete-${pair.id}`}
                    aria-label={`${ui.messages.removePair}: ${pair.name}`}
                    title={ui.messages.removePair}
                    onClick={() => {
                      if (dispatch) {
                        void dispatch({
                          ...on_pair_delete,
                          params: {
                            ...(on_pair_delete.params ?? {}),
                            board_id: board?.id ?? '',
                            board_version,
                            pair_id: pair.id,
                          },
                        });
                      }
                    }}
                    className="focus-ring rounded p-0.5 transition-opacity opacity-75 hover:opacity-100"
                    style={{ color: bVars.ink }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Layer 2: SVG Link Curves (strictly below opaque cards, above pair frames) */}
          <svg
            width={svgWidth}
            height={svgHeight}
            className="absolute top-0 left-0 pointer-events-none overflow-visible"
            style={{ zIndex: 2 }}
            data-testid="canvas-links-svg"
          >
            {routedLinks.map((routed) => {
              const { link } = routed;
              const hasHoverFocus = hoveredNodeId !== null || hoveredLinkKey !== null;
              const isHoverMatch =
                hoveredLinkKey === link.key ||
                (hoveredNodeId !== null && (hoveredNodeId === link.from || hoveredNodeId === link.to));
              const isSelectedMatch =
                selected_node_id === link.from || selected_node_id === link.to;
              const isHighlighted = isHoverMatch || (!hasHoverFocus && isSelectedMatch);
              const isDimmed = hasHoverFocus && !isHoverMatch;

              const strokeColor = link.failed
                ? 'var(--imp-color-danger)'
                : isHighlighted
                  ? 'var(--imp-canvas-link-hover)'
                  : 'var(--imp-canvas-link)';

              return (
                <g
                  key={link.key}
                  data-testid={`canvas-link-${link.from}-${link.to}`}
                  data-extra-count={link.extraCount}
                  data-highlighted={isHighlighted ? 'true' : 'false'}
                  data-dimmed={isDimmed ? 'true' : 'false'}
                  className="pointer-events-auto transition-opacity"
                  style={{ opacity: isDimmed ? 0.16 : 1 }}
                  onMouseEnter={() => setHoveredLinkKey(link.key)}
                  onMouseLeave={() => setHoveredLinkKey((cur) => (cur === link.key ? null : cur))}
                >
                  <path
                    d={routed.pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? 2.25 : 1.75}
                    strokeDasharray={link.animated ? '5,4' : undefined}
                  />
                </g>
              );
            })}
          </svg>

          {/* Layer 3: Opaque Interactive Nodes (above link lines so long links stay underneath) */}
          <div className="absolute top-0 left-0" style={{ zIndex: 3 }} data-testid="canvas-nodes-layer">
            {nodes.map((n) => {
              const pos = positions[n.id] ?? { x: 40, y: 40 };
              const state = normalizeNodeState(n);
              const sVars = stateVars(state);
              const isSelected = selected_node_id === n.id;
              const isDragging = draggingNodeId === n.id;

              if (isLegacyMode) {
                return (
                  <button
                    type="button"
                    key={n.id}
                    data-canvas-interactive="true"
                    data-testid={`canvas-node-${n.id}`}
                    className="absolute text-left cursor-pointer rounded-lg border px-3 py-2 focus-ring transition-colors"
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      width: `${cardW}px`,
                      backgroundColor: sVars.bg,
                      borderColor: sVars.border,
                      color: sVars.ink,
                    }}
                    onClick={() => handleSelectNode(n)}
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-xs truncate">
                      {n.icon ? <span>{n.icon}</span> : null}
                      <span className="truncate">{n.title ?? n.name ?? n.id}</span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[10px] opacity-80">
                      <span className="uppercase tracking-wider">{n.type ?? 'node'}</span>
                      <span>{n.status ?? state}</span>
                    </div>
                  </button>
                );
              }

              const displayName = formatNodeName(n, board_names);
              const isOffBoard = Boolean(board && !(n.id in board.agents));
              const isFirstWaiting = firstSet.has(n.id);
              const done = n.done ?? 0;
              const all = n.all ?? 0;
              const progressPct = all > 0 ? Math.max(0, Math.min(100, Math.round((done / all) * 100))) : null;

              const detailText =
                state === 'fail' && n.error
                  ? n.error
                  : state === 'wait' && n.need
                    ? n.need
                    : n.task || n.title || n.project || '';

              const detailColor =
                state === 'fail' && n.error
                  ? 'var(--imp-status-fail-ink)'
                  : state === 'wait' && n.need
                    ? 'var(--imp-status-wait-ink)'
                    : 'var(--imp-ws-text-muted, var(--imp-color-text-muted))';

              return (
                <button
                  type="button"
                  key={n.id}
                  data-canvas-interactive="true"
                  data-testid={`canvas-node-${n.id}`}
                  data-state={state}
                  data-kind={n.kind ?? 'session'}
                  data-selected={isSelected ? 'true' : 'false'}
                  data-first={isFirstWaiting ? 'true' : 'false'}
                  data-off-board={isOffBoard ? 'true' : 'false'}
                  onPointerDown={(e) => handleNodePointerDown(e, n.id)}
                  onMouseEnter={() => setHoveredNodeId(n.id)}
                  onMouseLeave={() => setHoveredNodeId((cur) => (cur === n.id ? null : cur))}
                  onClick={() => handleSelectNode(n)}
                  className={`absolute flex flex-col justify-between text-left rounded-xl border p-3 focus-ring transition-shadow ${
                    interactive ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                  }`}
                  style={{
                    left: `${pos.x}px`,
                    top: `${pos.y}px`,
                    width: `${cardW}px`,
                    height: `${cardH}px`,
                    backgroundColor: 'var(--imp-ws-bg-surface, var(--imp-color-surface-card))',
                    borderColor: isSelected
                      ? 'var(--imp-ws-accent, var(--imp-color-primary))'
                      : isFirstWaiting
                        ? 'var(--imp-status-wait-border)'
                        : 'var(--imp-ws-border-panel, var(--imp-color-border-card))',
                    borderWidth: isSelected ? '2px' : '1px',
                    borderStyle: isOffBoard ? 'dashed' : 'solid',
                    boxShadow: isDragging ? 'var(--imp-ws-shadow-popover, var(--imp-elevation-overlay))' : 'var(--imp-elevation-0)',
                  }}
                >
                  {/* Card Header: Name + Status Pill */}
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {n.kind === 'automation' ? (
                        <Bot className="w-3.5 h-3.5 shrink-0 imp-d-tx-m" aria-hidden="true" />
                      ) : n.online !== undefined ? (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          title={n.online ? ui.messages.online : ui.messages.offline}
                          style={{
                            backgroundColor: n.online
                              ? 'var(--imp-color-success)'
                              : 'var(--imp-ws-text-muted, var(--imp-color-text-subtle))',
                          }}
                        />
                      ) : null}
                      <span className="text-xs font-semibold imp-d-tx truncate">{displayName}</span>
                    </div>

                    <span
                      className="inline-flex items-center shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none"
                      style={{
                        backgroundColor: sVars.bg,
                        color: sVars.ink,
                        borderColor: sVars.border,
                      }}
                    >
                      {stateLabel(state)}
                    </span>
                  </div>

                  {/* Card Body: Task / Need / Error */}
                  <div className="my-1.5 min-h-[2rem] flex flex-col justify-center">
                    {detailText ? (
                      <p
                        className="text-xs leading-snug overflow-hidden"
                        style={{
                          color: detailColor,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}
                      >
                        {detailText}
                      </p>
                    ) : (
                      <span className="text-[11px] imp-d-tx-m">{n.surface ?? ''}</span>
                    )}
                  </div>

                  {/* Card Footer: Progress + Metadata pills */}
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {n.kind === 'automation' && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded imp-d-bg-c imp-d-tx-m truncate">
                          {ui.messages.automationKind}
                        </span>
                      )}
                      {isOffBoard && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded imp-d-bg-c imp-d-tx-m truncate">
                          {ui.messages.offBoard}
                        </span>
                      )}
                      {!isOffBoard && n.surface && n.kind !== 'automation' && (
                        <span className="text-[10px] font-mono imp-d-tx-m truncate">{n.surface}</span>
                      )}
                      {(n.needs ?? 0) > 1 && state === 'wait' && (
                        <span
                          className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full"
                          style={{ backgroundColor: sVars.bg, color: sVars.ink }}
                        >
                          +{n.needs}
                        </span>
                      )}
                    </div>

                    {progressPct !== null && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-12 h-1.5 rounded-full overflow-hidden imp-d-bg-c">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${progressPct}%`,
                              backgroundColor: sVars.ink,
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-mono imp-d-tx-m tabular-nums">
                          {done}/{all}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Layer 4: Arrowheads at target card edges (above pair frames) & link label pills */}
          <svg
            width={svgWidth}
            height={svgHeight}
            className="absolute top-0 left-0 pointer-events-none overflow-visible"
            style={{ zIndex: 4 }}
            data-testid="canvas-overlay-svg"
          >
            <defs>
              <marker
                id={markerDefaultId}
                viewBox="0 0 8 7"
                refX="7"
                refY="3.5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 8 3.5 L 0 7 z" fill="var(--imp-canvas-link)" />
              </marker>
              <marker
                id={markerActiveId}
                viewBox="0 0 8 7"
                refX="7"
                refY="3.5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 8 3.5 L 0 7 z" fill="var(--imp-canvas-link-hover)" />
              </marker>
              <marker
                id={markerDangerId}
                viewBox="0 0 8 7"
                refX="7"
                refY="3.5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 8 3.5 L 0 7 z" fill="var(--imp-color-danger)" />
              </marker>
            </defs>

            {/* Arrowheads drawn at the target card perimeter above pair frames */}
            {routedLinks.map((routed) => {
              const { link } = routed;
              const hasHoverFocus = hoveredNodeId !== null || hoveredLinkKey !== null;
              const isHoverMatch =
                hoveredLinkKey === link.key ||
                (hoveredNodeId !== null && (hoveredNodeId === link.from || hoveredNodeId === link.to));
              const isSelectedMatch =
                selected_node_id === link.from || selected_node_id === link.to;
              const isHighlighted = isHoverMatch || (!hasHoverFocus && isSelectedMatch);
              const isDimmed = hasHoverFocus && !isHoverMatch;

              const markerEnd = link.failed
                ? `url(#${markerDangerId})`
                : isHighlighted
                  ? `url(#${markerActiveId})`
                  : `url(#${markerDefaultId})`;

              // Tangent at t=1 of quadratic Bezier Q(cx, cy, x2, y2) points from (cx, cy) to (x2, y2)
              const tdx = routed.x2 - routed.cx;
              const tdy = routed.y2 - routed.cy;
              const tLen = Math.hypot(tdx, tdy) || 1;
              const tailX = routed.x2 - (tdx / tLen) * 2;
              const tailY = routed.y2 - (tdy / tLen) * 2;

              return (
                <path
                  key={`arrow-${link.key}`}
                  data-testid={`canvas-link-arrow-${link.from}-${link.to}`}
                  data-dimmed={isDimmed ? 'true' : 'false'}
                  d={`M ${tailX.toFixed(1)} ${tailY.toFixed(1)} L ${routed.x2.toFixed(1)} ${routed.y2.toFixed(1)}`}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={isHighlighted ? 2.25 : 1.75}
                  style={{ opacity: isDimmed ? 0.16 : 1 }}
                  markerEnd={markerEnd}
                />
              );
            })}

            {/* Collision-free link label pills & hovered fallback labels */}
            {routedLinks.map((routed) => {
              const { link } = routed;
              if (!routed.labelText) return null;
              const hasHoverFocus = hoveredNodeId !== null || hoveredLinkKey !== null;
              const isHoverMatch =
                hoveredLinkKey === link.key ||
                (hoveredNodeId !== null && (hoveredNodeId === link.from || hoveredNodeId === link.to));
              const isSelectedMatch =
                selected_node_id === link.from || selected_node_id === link.to;
              const isHighlighted = isHoverMatch || (!hasHoverFocus && isSelectedMatch);
              const isDimmed = hasHoverFocus && !isHoverMatch;

              const activeLabelRect =
                routed.labelRect ??
                (hoveredLinkKey === link.key
                  ? {
                      x: routed.fallbackPoint.x - Math.min(200, Math.max(48, routed.labelText.length * 6.5 + 16)) / 2,
                      y: routed.fallbackPoint.y - 11,
                      w: Math.min(200, Math.max(48, routed.labelText.length * 6.5 + 16)),
                      h: 22,
                    }
                  : null);

              if (!activeLabelRect) return null;

              return (
                <g
                  key={`label-${link.key}`}
                  data-testid={`canvas-link-label-${link.from}-${link.to}`}
                  data-dimmed={isDimmed ? 'true' : 'false'}
                  className="pointer-events-auto transition-opacity"
                  style={{ opacity: isDimmed ? 0.2 : 1 }}
                  onMouseEnter={() => setHoveredLinkKey(link.key)}
                  onMouseLeave={() => setHoveredLinkKey((cur) => (cur === link.key ? null : cur))}
                >
                  <rect
                    x={activeLabelRect.x}
                    y={activeLabelRect.y}
                    width={activeLabelRect.w}
                    height={activeLabelRect.h}
                    rx={6}
                    fill="var(--imp-canvas-link-label-bg)"
                    stroke={isHighlighted ? 'var(--imp-canvas-link-hover)' : 'var(--imp-ws-border-panel, var(--imp-color-border))'}
                    strokeWidth={1}
                  />
                  <text
                    x={activeLabelRect.x + activeLabelRect.w / 2}
                    y={activeLabelRect.y + activeLabelRect.h / 2 + 3.5}
                    fill="var(--imp-canvas-link-label-ink)"
                    fontSize={11}
                    fontFamily="var(--imp-font-mono)"
                    textAnchor="middle"
                  >
                    {routed.labelText}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Top-right Controls Toolbar (v2) */}
      {!isLegacyMode && show_controls && !building && (
        <div
          data-canvas-interactive="true"
          data-testid="canvas-controls"
          className="imp-d-panel absolute top-3 right-3 flex items-center gap-1 rounded-lg px-1.5 py-1 imp-d-sh-pop"
        >
          <button
            type="button"
            data-testid="canvas-zoom-out"
            aria-label={ui.messages.zoomOut}
            title={ui.messages.zoomOut}
            onClick={() => setZoom((z) => clampZoom(z / 1.15))}
            className="imp-touch-icon focus-ring inline-flex items-center justify-center rounded p-1 imp-d-tx-m imp-d-hv-tx imp-d-hv-bg transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span
            data-testid="canvas-zoom-value"
            className="px-1 text-[11px] font-mono tabular-nums imp-d-tx-m min-w-[3rem] text-center"
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            data-testid="canvas-zoom-in"
            aria-label={ui.messages.zoomIn}
            title={ui.messages.zoomIn}
            onClick={() => setZoom((z) => clampZoom(z * 1.15))}
            className="imp-touch-icon focus-ring inline-flex items-center justify-center rounded p-1 imp-d-tx-m imp-d-hv-tx imp-d-hv-bg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 imp-d-bg-bd mx-0.5" aria-hidden="true" />
          <button
            type="button"
            data-testid="canvas-fit-view"
            aria-label={ui.messages.fitView}
            title={ui.messages.fitView}
            onClick={() => fitView(bounds)}
            className="imp-touch-icon focus-ring inline-flex items-center justify-center rounded p-1 imp-d-tx-m imp-d-hv-tx imp-d-hv-bg transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          {interactive && (
            <button
              type="button"
              data-testid="canvas-auto-layout"
              aria-label={ui.messages.autoLayout}
              title={ui.messages.autoLayout}
              onClick={handleAutoLayout}
              className="imp-touch-target focus-ring inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium imp-d-tx imp-d-hv-bg transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{ui.messages.autoLayout}</span>
            </button>
          )}
        </div>
      )}

      {/* Bottom-right Status Badge */}
      {isLegacyMode ? (
        show_minimap ? (
          <div className="imp-d-well absolute bottom-3 right-3 px-2 py-1 text-[10px] rounded imp-d-tx-m pointer-events-none">
            Spatial Canvas • {nodes.length} nodes
          </div>
        ) : null
      ) : (
        <div
          data-testid="canvas-summary-badge"
          className="imp-d-panel absolute bottom-3 right-3 flex items-center gap-2 px-2.5 py-1 text-[11px] rounded-lg imp-d-tx-m pointer-events-none"
        >
          {board?.name && <span className="font-medium imp-d-tx">{board.name}</span>}
          {board?.name && <span aria-hidden="true">·</span>}
          <span className="tabular-nums">
            {nodes.length} {ui.messages.nodesCount}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {foldedLinks.length} {ui.messages.linksCount}
          </span>
        </div>
      )}
    </div>
  );
};

export default DCanvas;

