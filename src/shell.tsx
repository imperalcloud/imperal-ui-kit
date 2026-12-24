/** @imperal/ui-kit/shell - the shell every surface shares: header frame, rail, Start, tray badges, rows, sections. */
export * from './parts/components/HeaderBar';
export * from './parts/components/NavRail';
export * from './parts/components/StartLauncher';
export * from './parts/components/RailTooltip';
export * from './parts/components/AppIcon';
export * from './parts/components/BrandIcons';
export { HiveAtmosphere, type HiveAtmosphereProps } from './components/HiveAtmosphere';
export {
  PortalStage,
  PortalLoader,
  PortalDots,
  PortalStatus,
  PortalCard,
  PortalEmblem,
  type PortalStageProps,
  type PortalLoaderProps,
  type PortalDotsProps,
  type PortalStatusProps,
  type PortalCardProps,
  type PortalEmblemProps,
} from './components/PortalStage';
export * from './parts/components/KeyCaps';
export * from './parts/components/SidebarSection';
export * from './parts/components/ProjectRow';
export * from './parts/components/KitButton';
export * from './parts/components/NotificationBell';
export * from './parts/components/ConnectionBadge';
export * from './parts/components/CloudSyncBadge';
export * from './parts/components/DesktopShellContext';
export * from './parts/lib/appIconSvg';
export * from './parts/lib/launchpadSections';
export * from './parts/lib/marketplaceFilters';
export type { BellNotification, BellTarget } from './parts/lib/api';
export { TextProvider, setTextSource, type TextSource, type TxParams } from './text';
