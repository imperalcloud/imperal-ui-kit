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
      <div className="my-2 px-3 py-1.5 rounded bg-panel border border-hair font-mono text-xs text-muted hover:text-body transition-colors flex items-center justify-between group">
        <div className="flex items-center gap-2">
          <Terminal size={13} className="text-success flex-shrink-0" />
          <span className="text-body font-medium">{displayText}</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="text-[10px] text-subtle hover:text-body opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider"
        >
          [Restore HUD]
        </button>
      </div>
    );
  }

  return (
    <div className="my-4 surface-raised overflow-hidden transition-all duration-300">
      {/* ── Terminal HUD Header ── */}
      <div className="px-4 py-2.5 bg-panel border-b border-hair flex items-center justify-between select-none">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
            <span className="font-mono text-[11px] text-success font-semibold tracking-wider uppercase">LIVE HUD</span>
          </div>
          <span className="text-subtle">/</span>
          <span className="font-mono text-xs text-muted">{command}</span>
          <span className="text-subtle">·</span>
          <span className="text-xs font-semibold text-body">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          {Object.entries(telemetry).map(([k, v]) => (
            <span key={k} className="font-mono text-[11px] px-2 py-0.5 rounded bg-card text-muted border border-hair">
              {k}: <strong className="text-success">{String(v)}</strong>
            </span>
          ))}
          <button
            type="button"
            onClick={handleEvaporate}
            title="Collapse Stage into Terminal Receipt (Esc)"
            className="p-1 rounded text-subtle hover:text-body hover:bg-raised transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* ── Active Declarative Interactive Canvas ── */}
      <div className="p-4 bg-card">
        {(() => {
          const legacyChildren = (node as unknown as { children?: UINode[] }).children;
          const stageChildren = children.length > 0 ? children : (legacyChildren || []);
          return stageChildren.length > 0 ? (
            renderChildren(stageChildren, onAction)
          ) : (
            <div className="text-xs text-subtle font-mono py-2">No active components mounted in stage.</div>
          );
        })()}
      </div>

      {/* ── Hotkey Bar ── */}
      {hotkeys && Object.keys(hotkeys).length > 0 && (
        <div className="px-4 py-2 bg-panel border-t border-hair flex items-center gap-3 overflow-x-auto select-none font-mono text-[11px] text-muted">
          <span className="text-subtle flex items-center gap-1">
            <Sparkles size={11} className="text-warning" /> Hotkeys:
          </span>
          {Object.entries(hotkeys).map(([key, act]) => {
            const label = typeof act === 'string' ? act : act.action;
            return (
              <span key={key} className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-raised text-body border border-default text-[10px] font-bold">
                  {key.toUpperCase()}
                </kbd>
                <span className="text-muted">{label}</span>
              </span>
            );
          })}
          <span className="ml-auto text-subtle flex items-center gap-1 text-[10px]">
            <kbd className="px-1 py-0.5 rounded bg-raised text-muted border border-default">ESC</kbd> dismiss
          </span>
        </div>
      )}
    </div>
  );
};
