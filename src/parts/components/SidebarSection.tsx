import React, { useCallback, useState } from 'react';
import { ChevronUp, Plus } from 'lucide-react';
import { tx } from '../lib/i18n';

/**
 * The one section of every sidebar in the app (owner 12-13: "all sidebars neatly divided, clear, with meaning").
 * Same header everywhere: icon, plain title, one "+" on the right (v4, 12-18: quiet at rest, the rest on hover).
 * Sections are divided by a hairline; the collapsed state is remembered per section.
 */

const KEY = (id: string) => `webbee.sidebar.collapsed.${id}`;

export function useSectionOpen(id: string): [boolean, () => void] {
  const [open, setOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(KEY(id)) !== '1';
    } catch {
      return true;
    }
  });
  const toggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev;
      try {
        if (next) localStorage.removeItem(KEY(id));
        else localStorage.setItem(KEY(id), '1');
      } catch {
        /* private mode: just not remembered */
      }
      return next;
    });
  }, [id]);
  return [open, toggle];
}

/** The one action of a section header: an icon-only "+" (owner 12-16: one create action, not "📁 New" here,
 * "+ New" there and "+ Add" elsewhere; 12-18 v4: no text on the button). The label is its accessible name, the
 * title says it in full. It shows on header hover or keyboard focus, always on touch. */
export interface SidebarSectionAction {
  label: string;
  title: string;
  onClick: () => void;
  testId?: string;
}

/**
 * v4 (12-18): no chevron at rest - a small up chevron shows only while an open header is hovered; a muted icon,
 * the title in body colour, no count badge (`count` is still accepted and ignored), the "+" on hover.
 */
export const SidebarSectionHeader: React.FC<{
  icon?: React.ReactNode;
  title: string;
  hint?: string;
  /** accepted for older hosts; the v4 header shows no count */
  count?: number;
  open?: boolean;
  onToggle?: () => void;
  badge?: React.ReactNode;
  extra?: React.ReactNode;
  action?: SidebarSectionAction;
}> = ({ icon, title, hint, open = true, onToggle, badge, extra, action }) => (
  <div className="imp-sb-head imp-sb-host group/sh flex items-center gap-1.5 h-[38px] px-1.5 min-w-0" data-open={open ? 'true' : 'false'}>
    <button
      type="button"
      onClick={onToggle}
      disabled={!onToggle}
      aria-expanded={open}
      title={hint || (onToggle ? (open ? (tx('sidebarSection.collapse')) : tx('sidebarSection.expand')) : undefined)}
      className="flex items-center gap-2 min-w-0 text-left rounded-md text-body"
    >
      {icon && <span className="shrink-0 flex text-muted [&>svg]:h-[18px] [&>svg]:w-[18px]">{icon}</span>}
      <span className="text-base leading-6 font-semibold truncate">{title}</span>
      {onToggle && open && (
        <ChevronUp data-testid="sidebar-section-chevron" aria-hidden="true" className="imp-sb-chevron h-3.5 w-3.5 shrink-0 text-subtle" />
      )}
    </button>
    {badge && <span className="shrink-0 flex">{badge}</span>}
    <span className="flex-1" />
    {extra}
    {action && (
      <span className="shrink-0 flex" data-testid={action.testId}>
        <button
          type="button"
          onClick={action.onClick}
          aria-label={action.label}
          title={action.title}
          data-size="xs"
          className="imp-sb-reveal icon-btn button-ghost text-muted hover:text-body"
        >
          <Plus aria-hidden="true" className="h-[17px] w-[17px]" />
        </button>
      </span>
    )}
  </div>
);

/** A divided block of a sidebar: a hairline above every section but the first with 10 px on both sides of it;
 * what is under the header starts 16 px in (the header itself stays at the edge). */
export const sidebarSectionClass =
  'flex flex-col gap-0.5 py-2.5 ps-4 [&>.imp-sb-head]:-ms-4 border-t divide-hairline first:border-t-0 first:pt-1';

/** One row of a sidebar list (chat, agent, room): no box, radius 8, soft grey hover, a dark blue tint when chosen
 * (its text and type icon then near white). */
export const sidebarRowClass = (active: boolean) =>
  `group rounded-lg px-2.5 py-1.5 min-h-9 text-[13px] transition-colors ${
    active ? 'bg-primary/25 text-body [&_svg]:text-body' : 'text-muted hover:bg-card'
  }`;

/** A group label inside a project (AGENTS / AUTOMATIONS / CHATS ...): small spaced capitals, no line. */
export const SidebarGroupLabel: React.FC<{ label: string; title?: string }> = ({ label, title }) => (
  <div
    data-testid="sidebar-group-label"
    title={title}
    className="flex items-center h-[22px] px-2.5 mt-2.5 first:mt-[3px] text-[9px] leading-none font-medium uppercase tracking-[0.12em] text-muted truncate"
  >
    {label}
  </div>
);

/** What a sidebar section says when it is empty: quiet text, no frame. */
export const sidebarEmptyClass = 'px-2.5 py-1.5 text-xs text-subtle leading-relaxed';

/**
 * The top of every sidebar (Chats, Coworking, Agents): one primary action of the screen + small icon buttons.
 * Same height as the page bar on the right (PAGE_BAR_H), so both lines meet (owner 12-13: one layout, not a mix).
 */
export const PAGE_BAR_H = 'h-14';
export const sidebarIconButtonClass =
  'h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg bg-card hover:bg-raised text-muted hover:text-body transition-colors disabled:opacity-50';

export const SidebarTop: React.FC<{
  primary?: { label: string; icon?: React.ReactNode; title: string; onClick: () => void; testId?: string };
  children?: React.ReactNode;
}> = ({ primary, children }) => (
  <div className={`${PAGE_BAR_H} px-3 border-b divide-hairline flex items-center gap-1.5 shrink-0`}>
    {primary && (
      <button
        type="button"
        data-testid={primary.testId}
        onClick={primary.onClick}
        title={primary.title}
        className="button-base button-primary text-sm flex-1 min-w-0 transition-opacity"
      >
        {primary.icon}
        <span className="truncate">{primary.label}</span>
      </button>
    )}
    {children}
  </div>
);

/** The bar on top of the work area right of a sidebar: title + one-line hint on the left, actions on the right. */
export const PageBar: React.FC<{
  title: React.ReactNode;
  hint?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, hint, leading, actions }) => (
  <div className={`${PAGE_BAR_H} px-4 border-b divide-hairline bg-panel flex items-center justify-between gap-3 shrink-0`}>
    <div className="flex items-center gap-2.5 min-w-0">
      {leading}
      <div className="min-w-0">
        <div className="flex items-center gap-2 min-w-0 text-sm font-semibold text-body">{title}</div>
        {hint && <div className="text-xs text-muted truncate">{hint}</div>}
      </div>
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
  </div>
);
