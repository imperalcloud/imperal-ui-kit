'use client';

import React, { useState, useEffect } from 'react';
import { Terminal, X, Sparkles } from 'lucide-react';
import type { UIComponent, UIAction, UINode } from '../types';
import { renderChildren } from '../DeclarativeRenderer';

const VALID_ACTIONS = new Set<UIAction['action']>(['call', 'navigate', 'send', 'open']);

function normalizeStageAction(
  trigger: string | UIAction | { action: string; function?: string; params?: Record<string, unknown> },
  stageId: string,
): UIAction {
  if (typeof trigger === 'string') {
    return { action: 'call', function: trigger, params: { stage_id: stageId } };
  }
  const act = trigger.action;
  if (VALID_ACTIONS.has(act as UIAction['action'])) {
    return {
      ...(trigger as UIAction),
      action: act as UIAction['action'],
      params: { ...(trigger.params || {}), stage_id: stageId },
    };
  }
  return {
    action: 'call',
    function: trigger.function || act,
    params: { ...(trigger.params || {}), stage_id: stageId },
  };
}

/**
 * ICNLI Fluid Terminal Canvas — DStage Component.
 *
 * An ephemeral generative HUD stage that mounts in the neo-terminal stream
 * and evaporates into a clean terminal audit receipt upon context shift or dismissal.
 */
export const DStage: UIComponent = ({ node, onAction }) => {
  const {
    id = 'stage',
    title = 'Active Control HUD',
    command = 'system.control',
    hotkeys = {},
    telemetry = {},
    receipt = '',
    children = [],
  } = (node.props || {}) as {
    id?: string;
    title?: string;
    command?: string;
    hotkeys?: Record<string, string | UIAction | { action: string; function?: string; params?: Record<string, unknown> }>;
    status?: string;
    telemetry?: Record<string, unknown>;
    receipt?: string;
    auto_collapse?: boolean;
    children?: UINode[];
  };

  const [collapsed, setCollapsed] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<string | null>(null);

  // Keyboard hotkey handler
  useEffect(() => {
    if (collapsed || !hotkeys || Object.keys(hotkeys).length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input/textarea
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        setCollapsed(true);
        return;
      }

      if (hotkeys[key] && onAction) {
        e.preventDefault();
        onAction(normalizeStageAction(hotkeys[key], id));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [collapsed, hotkeys, id, onAction]);

  const handleEvaporate = () => {
    const defaultReceipt = receipt || `❯ ${command}: ${title} ── completed [OK] ✓`;
    setActiveReceipt(defaultReceipt);
    setCollapsed(true);
  };

  // If collapsed/evaporated: render clean terminal receipt
  if (collapsed) {
    const displayText = activeReceipt || receipt || `❯ ${command}: ${title} ── [OK] ✓`;
    return (
      <div className="imp-d-well my-2 px-3 py-1.5 font-mono text-xs imp-d-tx-m imp-d-hv-tx transition-colors flex items-center justify-between gap-2 group">
        <div className="flex min-w-0 items-center gap-2">
          <Terminal size={13} className="text-success flex-shrink-0" />
          <span className="imp-d-tx font-medium truncate">{displayText}</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="imp-hover-reveal imp-touch-target shrink-0 text-[10px] imp-d-tx-m imp-d-hv-tx uppercase tracking-wider focus-ring rounded px-1"
        >
          [Restore HUD]
        </button>
      </div>
    );
  }

  return (
    <div className="my-4 surface-raised imp-d-card overflow-hidden transition-all duration-300">
      {/* ── Terminal HUD Header ── */}
      <div className="px-4 py-2.5 imp-d-bg-i border-b imp-d-bd flex flex-wrap items-center justify-between gap-2 select-none">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
            <span className="font-mono text-[11px] text-success font-semibold tracking-wider uppercase">LIVE HUD</span>
          </div>
          <span className="imp-d-tx-m">/</span>
          <span className="font-mono text-xs imp-d-tx-m truncate">{command}</span>
          <span className="imp-d-tx-m">·</span>
          <span className="text-xs font-semibold imp-d-tx">{title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(telemetry).map(([k, v]) => (
            <span key={k} className="font-mono text-[11px] px-2 py-0.5 rounded imp-d-bg-c imp-d-tx-m">
              {k}: <strong className="text-success">{String(v)}</strong>
            </span>
          ))}
          <button
            type="button"
            onClick={handleEvaporate}
            aria-label="Collapse Stage into Terminal Receipt"
            title="Collapse Stage into Terminal Receipt (Esc)"
            className="icon-btn-sm button-ghost imp-touch-icon"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* ── Active Declarative Interactive Canvas ── */}
      <div className="p-4 imp-d-bg-s">
        {(() => {
          const legacyChildren = (node as unknown as { children?: UINode[] }).children;
          const stageChildren = children.length > 0 ? children : (legacyChildren || []);
          return stageChildren.length > 0 ? (
            renderChildren(stageChildren, onAction)
          ) : (
            <div className="text-xs imp-d-tx-m font-mono py-2">No active components mounted in stage.</div>
          );
        })()}
      </div>

      {/* ── Hotkey Bar ── */}
      {hotkeys && Object.keys(hotkeys).length > 0 && (
        <div className="px-4 py-2 imp-d-bg-i border-t imp-d-bd flex items-center gap-3 overflow-x-auto overscroll-x-contain select-none font-mono text-[11px] imp-d-tx-m">
          <span className="imp-d-tx-m flex items-center gap-1 shrink-0">
            <Sparkles size={11} className="text-warning" /> Hotkeys:
          </span>
          {Object.entries(hotkeys).map(([key, act]) => {
            const label = typeof act === 'string' ? act : act.action;
            return (
              <span key={key} className="flex items-center gap-1 shrink-0">
                <kbd className="px-1.5 py-0.5 rounded imp-d-bg-c imp-d-tx text-[10px] font-bold">
                  {key.toUpperCase()}
                </kbd>
                <span className="imp-d-tx-m">{label}</span>
              </span>
            );
          })}
          <span className="ml-auto imp-d-tx-m flex items-center gap-1 text-[10px] shrink-0">
            <kbd className="px-1 py-0.5 rounded imp-d-bg-c imp-d-tx-m">ESC</kbd> dismiss
          </span>
        </div>
      )}
    </div>
  );
};
