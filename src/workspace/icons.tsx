import React from 'react';
import type {
  WorkspaceItemKind,
  WorkspaceMetricIconKind,
  WorkspaceProjectEnvironment,
  WorkspaceSectionId,
} from './types';

export interface WorkspaceIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

const baseProps = (size: number, props: React.SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
});

export const WorkspaceHomeIcon: React.FC<WorkspaceIconProps> = ({ size = 19, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
  </svg>
);

/**
 * Activity ECG icon with subtle traveling pulse dot along the heartbeat line.
 * Pure monochrome currentColor; respects prefers-reduced-motion via CSS.
 */
export const WorkspaceActivityPulseIcon: React.FC<WorkspaceIconProps & { active?: boolean }> = ({
  size = 19,
  active = true,
  ...props
}) => {
  const pathD = 'M2 12h4.2l2.3-6.5L12 18.5l2.6-8 1.6 1.5H22';
  return (
    <svg {...baseProps(size, props)}>
      <path d={pathD} className="imp-ws-pulse-base" />
      {active ? (
        <circle r="1.75" className="imp-ws-pulse-dot" stroke="none">
          <animateMotion dur="4.2s" repeatCount="indefinite" path={pathD} />
        </circle>
      ) : null}
    </svg>
  );
};

export const WorkspaceBellIcon: React.FC<WorkspaceIconProps> = ({ size = 19, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M6.5 9a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5h-15s2-1.5 2-6.5" />
    <path d="M10 19a2 2 0 0 0 4 0" />
  </svg>
);

export const WorkspaceShieldIcon: React.FC<WorkspaceIconProps> = ({ size = 19, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 3 4.5 6v6c0 4.6 3.2 7.8 7.5 9 4.3-1.2 7.5-4.4 7.5-9V6L12 3Z" />
  </svg>
);

export const WorkspaceMarketplaceIcon: React.FC<WorkspaceIconProps> = ({ size = 19, ...props }) => (
  <svg {...baseProps(size, props)}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </svg>
);

export const WorkspaceCoinIcon: React.FC<WorkspaceIconProps> = ({ size = 18, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M14.5 9.5a2.6 2.6 0 0 0-2.5-1.8c-1.4 0-2.5.8-2.5 2s1 1.7 2.6 2.1c1.6.4 2.5 1 2.5 2.2s-1.1 2-2.6 2a2.7 2.7 0 0 1-2.6-1.8" />
    <path d="M12 6.5v11" />
  </svg>
);

export const WorkspaceSettingsIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
);

export const WorkspacePlusIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

export const WorkspaceSearchIcon: React.FC<WorkspaceIconProps> = ({ size = 18, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.8-3.8" />
  </svg>
);

export const WorkspaceChevronUpIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="m6 15 6-6 6 6" />
  </svg>
);

export const WorkspaceChevronDownIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const WorkspaceChevronRightIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export const WorkspaceFolderIcon: React.FC<WorkspaceIconProps> = ({ size = 18, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M3.5 6.5a2 2 0 0 1 2-2h4.2l2 2.2h6.8a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V6.5Z" />
  </svg>
);

export const WorkspaceFolderOpenIcon: React.FC<WorkspaceIconProps> = ({ size = 18, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M3.5 18V6.5a2 2 0 0 1 2-2h4.1l1.9 2.2h6.5a2 2 0 0 1 2 2V11" />
    <path d="M5.1 19.5h13.3a1.7 1.7 0 0 0 1.65-1.28l1.2-4.72A1.5 1.5 0 0 0 19.8 11.6H7.2a1.7 1.7 0 0 0-1.65 1.28L3.7 18.1a1.15 1.15 0 0 0 1.4 1.4Z" />
  </svg>
);

export const WorkspaceCloudIcon: React.FC<WorkspaceIconProps> = ({ size = 12, ...props }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" stroke="none" aria-hidden="true" {...props}>
    <path d="M7.2 19.5h10.3a4.5 4.5 0 0 0 .8-8.93A6 6 0 0 0 6.7 8.4a4.6 4.6 0 0 0 .5 11.1Z" />
  </svg>
);

export const WorkspaceMonitorIcon: React.FC<WorkspaceIconProps> = ({ size = 12, ...props }) => (
  <svg {...baseProps(size, props)}>
    <rect x="3" y="4.5" width="18" height="12" rx="2" />
    <path d="M8.5 20h7" />
    <path d="M12 16.5V20" />
  </svg>
);

export const WorkspaceUsersIcon: React.FC<WorkspaceIconProps> = ({ size = 13, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" />
    <circle cx="10" cy="7.5" r="3" />
    <path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35" />
    <path d="M15.5 4.7a3 3 0 0 1 0 5.6" />
  </svg>
);

export const WorkspaceBoardIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <rect x="3.5" y="4" width="17" height="16" rx="2" />
    <path d="M9.5 4v16" />
    <path d="M15 4v10" />
  </svg>
);

export const WorkspaceChatIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M20 11.5a7.5 7.5 0 0 1-10.7 6.8L4 19.5l1.3-4.6A7.5 7.5 0 1 1 20 11.5Z" />
  </svg>
);

export const WorkspaceAgentIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <rect x="4" y="7" width="16" height="11" rx="3" />
    <path d="M12 3.5V7" />
    <circle cx="9.25" cy="12.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="14.75" cy="12.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const WorkspaceAutomationIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M13 2.5 5.5 13h6l-1 8.5L18.5 11h-6l.5-8.5Z" />
  </svg>
);

export const WorkspaceOrchestraIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="12" cy="5.5" r="2.25" />
    <circle cx="5.5" cy="17.5" r="2.25" />
    <circle cx="18.5" cy="17.5" r="2.25" />
    <path d="M10.8 7.5 6.8 15.5" />
    <path d="M13.2 7.5 17.2 15.5" />
    <path d="M7.8 17.5h8.4" />
  </svg>
);

export const WorkspaceErrorTriangleIcon: React.FC<WorkspaceIconProps> = ({ size = 11, ...props }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" {...props}>
    <path d="M7.15 2.1a1 1 0 0 1 1.7 0l6 10.4A1 1 0 0 1 14 14H2a1 1 0 0 1-.85-1.5l6-10.4Z" />
    <rect x="7.3" y="5.8" width="1.4" height="4.1" rx="0.7" fill="var(--imp-ws-bg-sidebar)" />
    <circle cx="8" cy="11.6" r="0.85" fill="var(--imp-ws-bg-sidebar)" />
  </svg>
);

export const WorkspaceSidebarToggleIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)} strokeWidth={props.strokeWidth ?? 1.8}>
    <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM9 5v14" />
  </svg>
);

export const WorkspaceRightDrawerToggleIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)} strokeWidth={props.strokeWidth ?? 1.8}>
    <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM15 5v14" />
  </svg>
);

export const WorkspaceMicIcon: React.FC<WorkspaceIconProps> = ({ size = 18, ...props }) => (
  <svg {...baseProps(size, props)}>
    <rect x="9" y="3.5" width="6" height="10.5" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
    <path d="M12 18v3" />
  </svg>
);

export const WorkspaceSendIcon: React.FC<WorkspaceIconProps> = ({ size = 17, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 19V5" />
    <path d="m6 11 6-6 6 6" />
  </svg>
);

export const WorkspaceStopIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="currentColor" stroke="none" aria-hidden="true" {...props}>
    <rect x="3" y="3" width="10" height="10" rx="2" />
  </svg>
);

export const WorkspaceCloseIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M6 6l12 12" />
    <path d="M18 6 6 18" />
  </svg>
);

export const WorkspaceClockIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const WorkspaceStepsIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
  </svg>
);

export const WorkspaceTokensInIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 3v12" />
    <path d="m8 11 4 4 4-4" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

export const WorkspaceCacheIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <ellipse cx="12" cy="5.5" rx="7.5" ry="2.75" />
    <path d="M4.5 5.5v13c0 1.52 3.36 2.75 7.5 2.75s7.5-1.23 7.5-2.75v-13" />
    <path d="M4.5 12c0 1.52 3.36 2.75 7.5 2.75s7.5-1.23 7.5-2.75" />
  </svg>
);

export const WorkspaceTokensOutIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 15V3" />
    <path d="m8 7 4-4 4 4" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

export const WorkspaceShareIcon: React.FC<WorkspaceIconProps> = ({ size = 14, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="18" cy="5" r="2.75" />
    <circle cx="6" cy="12" r="2.75" />
    <circle cx="18" cy="19" r="2.75" />
    <path d="m8.5 13.4 7 4.2" />
    <path d="m15.5 6.4-7 4.2" />
  </svg>
);

export const WorkspaceTandemIcon: React.FC<WorkspaceIconProps> = ({ size = 15, ...props }) => (
  <svg {...baseProps(size, props)}>
    <circle cx="8.5" cy="9" r="3" />
    <path d="M3.5 18.5a5 5 0 0 1 10 0" />
    <circle cx="16.5" cy="8.5" r="2.5" />
    <path d="M15.5 18.5h5a4 4 0 0 0-4-4c-.7 0-1.35.18-1.92.5" />
  </svg>
);

export const WorkspaceOutlineIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M4 6h16" />
    <path d="M4 12h11" />
    <path d="M4 18h14" />
  </svg>
);

export const WorkspacePinIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 17v5" />
    <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
  </svg>
);

export const WorkspaceSpaceIcon: React.FC<WorkspaceIconProps> = ({ size = 18, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M6.5 19h11a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.8 8.3 4.5 4.5 0 0 0 6.5 19Z" />
    <path d="M9 15.2h6" />
    <path d="M10.5 12.2h3" />
  </svg>
);

export const WorkspaceAttentionIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden="true" {...props}>
    <path
      d="M8 2.15 14.15 13a.88.88 0 0 1-.77 1.32H2.62A.88.88 0 0 1 1.85 13L8 2.15Z"
      fill="color-mix(in srgb, currentColor 22%, transparent)"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="9.9" r="1.35" fill="currentColor" stroke="none" />
  </svg>
);

export const WorkspaceStoppedCircleIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden="true" {...props}>
    <circle
      cx="8"
      cy="8"
      r="6.2"
      fill="color-mix(in srgb, currentColor 24%, transparent)"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path d="M5.1 8h5.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const WorkspaceTrashIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M4.5 7h15" />
    <path d="M9.5 7V4.75a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7" />
    <path d="M6.5 7 7.4 19a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7" />
    <path d="M10 11v5.5" />
    <path d="M14 11v5.5" />
  </svg>
);

export const WorkspaceLoaderIcon: React.FC<WorkspaceIconProps> = ({ size = 16, ...props }) => (
  <svg {...baseProps(size, props)}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);

export const WorkspaceReturnIcon: React.FC<WorkspaceIconProps> = ({ size = 13, ...props }) => (
  <svg {...baseProps(size, props)}>
    <polyline points="9 10 4 15 9 20" />
    <path d="M20 4v7a4 4 0 0 1-4 4H4" />
  </svg>
);

export const WorkspaceVolumeIcon: React.FC<WorkspaceIconProps> = ({ size = 13, ...props }) => (
  <svg {...baseProps(size, props)}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);

export const WorkspaceVolumeOffIcon: React.FC<WorkspaceIconProps> = ({ size = 13, ...props }) => (
  <svg {...baseProps(size, props)}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </svg>
);

export function renderMetricIcon(kind: WorkspaceMetricIconKind, size = 14): React.ReactNode {
  switch (kind) {
    case 'clock':
      return <WorkspaceClockIcon size={size} />;
    case 'steps':
      return <WorkspaceStepsIcon size={size} />;
    case 'tokens-in':
      return <WorkspaceTokensInIcon size={size} />;
    case 'cache':
      return <WorkspaceCacheIcon size={size} />;
    case 'tokens-out':
      return <WorkspaceTokensOutIcon size={size} />;
    case 'credits':
      return <WorkspaceCoinIcon size={size} />;
  }
}

export function renderSectionIcon(
  section: WorkspaceSectionId,
  size = 18,
  open = false,
): React.ReactNode {
  switch (section) {
    case 'chats':
      return <WorkspaceChatIcon size={size} />;
    case 'agents':
      return <WorkspaceAgentIcon size={size} />;
    case 'projects':
      return open ? <WorkspaceFolderOpenIcon size={size} /> : <WorkspaceFolderIcon size={size} />;
    case 'automations':
      return <WorkspaceAutomationIcon size={size} />;
    case 'orchestra':
      return <WorkspaceOrchestraIcon size={size} />;
  }
}

export function renderItemKindIcon(kind: WorkspaceItemKind, size = 16): React.ReactNode {
  switch (kind) {
    case 'chat':
      return <WorkspaceChatIcon size={size} />;
    case 'agent':
      return <WorkspaceAgentIcon size={size} />;
    case 'automation':
      return <WorkspaceAutomationIcon size={size} />;
    case 'orchestra':
      return <WorkspaceOrchestraIcon size={size} />;
  }
}

export function renderProjectEnvironmentIcon(env: WorkspaceProjectEnvironment, size = 12): React.ReactNode {
  return env === 'cloud' ? <WorkspaceCloudIcon size={size} /> : <WorkspaceMonitorIcon size={size} />;
}
