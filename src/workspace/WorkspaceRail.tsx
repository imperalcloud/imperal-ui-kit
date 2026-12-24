import React, { createContext, useContext } from 'react';
import { WorkspaceCoinIcon } from './icons';

const WorkspaceRailAppsContext = createContext(false);

function hasRenderableChildren(node: React.ReactNode): boolean {
  if (node === null || node === undefined || typeof node === 'boolean') return false;
  if (Array.isArray(node)) return node.some(hasRenderableChildren);
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment) {
    return hasRenderableChildren(node.props.children);
  }
  return true;
}

export interface WorkspaceRailProps {
  /** Top navigation icons (Home, Activity, Notifications, Security Center, Marketplace). */
  top?: React.ReactNode;
  /**
   * Middle scrollable slot for pinned/installed apps (1-to-1 across Webbee Desktop and Web Panel,
   * e.g. populated from `/v1/me/extensions`). Strictly monochrome `currentColor` icons (or
   * auto-desaturated `<img>` icons). Renders a `WorkspaceRailDivider` and `.imp-ws-rail-scroll`
   * container only when at least one renderable child is present (including inside Fragments).
   * Buttons inside `apps` automatically use native `title` tooltips so labels are never clipped
   * by the vertical scroll container.
   */
  apps?: React.ReactNode;
  /** Accessible label for the installed apps group when `apps` is rendered. */
  appsAriaLabel?: string;
  /** Bottom footer icons (Credits, BYO LLM, Settings, User Avatar). */
  bottom?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Zone 1: Left Icon Rail (50px desktop, 44px compact `<=640px`).
 * Shared 1-to-1 by Webbee Desktop and Imperal Web Panel.
 * Pure monochrome `currentColor` chrome with semantic exceptions for
 * pulsing Activity/Notifications badges, gold Credits icon, and BYO LLM text.
 */
export const WorkspaceRail: React.FC<WorkspaceRailProps> = ({
  top,
  apps,
  appsAriaLabel = 'Installed apps',
  bottom,
  ariaLabel = 'Workspace navigation',
  className,
  'data-testid': testId = 'workspace-rail',
}) => {
  const hasApps = hasRenderableChildren(apps);
  return (
    <nav
      className={['imp-ws-rail', className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <div className="imp-ws-rail-group imp-ws-rail-top" data-testid={`${testId}-top`}>
        {top}
      </div>

      {hasApps ? (
        <>
          <WorkspaceRailDivider />
          <div
            className="imp-ws-rail-group imp-ws-rail-scroll imp-ws-rail-apps"
            role="group"
            aria-label={appsAriaLabel}
            data-testid={`${testId}-apps`}
          >
            <WorkspaceRailAppsContext.Provider value={true}>
              {apps}
            </WorkspaceRailAppsContext.Provider>
          </div>
        </>
      ) : (
        <div className="imp-ws-rail-spacer" aria-hidden="true" />
      )}

      {bottom ? (
        <div className="imp-ws-rail-group imp-ws-rail-bottom" data-testid={`${testId}-bottom`}>
          {bottom}
        </div>
      ) : null}
    </nav>
  );
};

export const WorkspaceRailDivider: React.FC<{ className?: string }> = ({ className }) => (
  <div className={['imp-ws-rail-divider', className].filter(Boolean).join(' ')} role="separator" />
);

export interface WorkspaceRailButtonProps {
  icon: React.ReactNode;
  label: string;
  tooltip?: string;
  active?: boolean;
  expanded?: boolean;
  hasPopup?: React.AriaAttributes['aria-haspopup'];
  disabled?: boolean;
  /** Optional numeric badge (e.g. active runs or unread notifications). */
  badgeCount?: number;
  /** Badge visual tone + pulse animation. */
  badgeVariant?: 'activity' | 'notifications';
  /** Enables subtle bell-rattle motion when unread notifications are present. */
  bellRattle?: boolean;
  /** Optional ref to the underlying button (useful for anchoring WorkspaceRailPopover). */
  buttonRef?: React.Ref<HTMLButtonElement>;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceRailButton: React.FC<WorkspaceRailButtonProps> = ({
  icon,
  label,
  tooltip,
  active = false,
  expanded,
  hasPopup,
  disabled = false,
  badgeCount,
  badgeVariant,
  bellRattle = false,
  buttonRef,
  onClick,
  className,
  'data-testid': testId,
}) => {
  const inAppsSlot = useContext(WorkspaceRailAppsContext);
  const resolvedTip = tooltip ?? label;
  const showBadge = typeof badgeCount === 'number' && badgeCount > 0;
  const formattedBadge = showBadge ? (badgeCount > 99 ? '99+' : String(badgeCount)) : null;

  return (
    <button
      ref={buttonRef}
      type="button"
      className={['imp-ws-rail-btn', active ? 'is-active' : '', className].filter(Boolean).join(' ')}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      aria-expanded={expanded}
      aria-haspopup={hasPopup}
      data-tip={inAppsSlot ? undefined : resolvedTip}
      title={inAppsSlot ? resolvedTip : undefined}
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
    >
      <span className={bellRattle ? 'imp-ws-bell-rattle' : undefined} aria-hidden="true">
        {icon}
      </span>
      {formattedBadge ? (
        <span
          className={[
            'imp-ws-rail-badge',
            badgeVariant ? `imp-ws-rail-badge--${badgeVariant}` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
        >
          {formattedBadge}
        </span>
      ) : null}
    </button>
  );
};

export interface WorkspaceRailCreditsProps {
  /** Formatted balance string (e.g. "4.2k", "$12.50", "1240"). */
  amount: string;
  label?: string;
  tooltip?: string;
  active?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  'data-testid'?: string;
}

/** Rail footer Credits control — semantic gold coin icon exception (--imp-ws-gold). */
export const WorkspaceRailCredits: React.FC<WorkspaceRailCreditsProps> = ({
  amount,
  label = 'Credits balance',
  tooltip,
  active = false,
  onClick,
  className,
  'data-testid': testId = 'workspace-rail-credits',
}) => (
  <button
    type="button"
    className={['imp-ws-credits-btn', active ? 'is-active' : '', className].filter(Boolean).join(' ')}
    aria-label={`${label}: ${amount}`}
    aria-current={active ? 'page' : undefined}
    data-tip={tooltip ?? `${label}: ${amount}`}
    onClick={onClick}
    data-testid={testId}
  >
    <span className="imp-ws-credits-icon" aria-hidden="true">
      <WorkspaceCoinIcon size={17} />
    </span>
    <span className="imp-ws-credits-value">{amount}</span>
  </button>
);

export interface WorkspaceRailByoButtonProps {
  /** Two-line display label (default: "BYO" + "LLM"). */
  topLine?: string;
  bottomLine?: string;
  ariaLabel?: string;
  tooltip?: string;
  active?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  'data-testid'?: string;
}

/** Rail footer BYO LLM control — animated conic-gradient text exception (--imp-ws-byo-1..6). */
export const WorkspaceRailByoButton: React.FC<WorkspaceRailByoButtonProps> = ({
  topLine = 'BYO',
  bottomLine = 'LLM',
  ariaLabel = 'BYO LLM routing',
  tooltip = 'BYO LLM',
  active = false,
  onClick,
  className,
  'data-testid': testId = 'workspace-rail-byo',
}) => (
  <button
    type="button"
    className={['imp-ws-byo-btn', active ? 'is-active' : '', className].filter(Boolean).join(' ')}
    aria-label={ariaLabel}
    aria-current={active ? 'page' : undefined}
    data-tip={tooltip}
    onClick={onClick}
    data-testid={testId}
  >
    <span className="imp-ws-byo-label">
      {topLine}
      <br />
      {bottomLine}
    </span>
  </button>
);

export interface WorkspaceRailAvatarProps {
  /** Image URL for user avatar; falls back to initials when absent. */
  src?: string;
  initials: string;
  label?: string;
  tooltip?: string;
  active?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  'data-testid'?: string;
}

export const WorkspaceRailAvatar: React.FC<WorkspaceRailAvatarProps> = ({
  src,
  initials,
  label = 'Account',
  tooltip,
  active = false,
  onClick,
  className,
  'data-testid': testId = 'workspace-rail-avatar',
}) => (
  <button
    type="button"
    className={['imp-ws-rail-btn', 'imp-ws-rail-avatar-btn', active ? 'is-active' : '', className]
      .filter(Boolean)
      .join(' ')}
    aria-label={label}
    aria-current={active ? 'page' : undefined}
    data-tip={tooltip ?? label}
    onClick={onClick}
    data-testid={testId}
  >
    {src ? (
      <img src={src} alt="" className="imp-ws-rail-avatar-img" />
    ) : (
      <span className="imp-ws-rail-avatar-initials" aria-hidden="true">
        {initials}
      </span>
    )}
  </button>
);
