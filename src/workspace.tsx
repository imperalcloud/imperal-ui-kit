/**
 * @imperal/ui-kit/workspace — Canonical 4-Zone Webbee Workspace Shell & Sidebar Vlad v4.
 *
 * Strictly headless/presentational primitives driven by --imp-ws-* design tokens.
 * Pair with `@imperal/ui-kit/workspace.css` (and `@imperal/ui-kit/styles.css` or `@imperal/design-tokens`).
 */
export * from './workspace/types';
export * from './workspace/icons';
export * from './workspace/WorkspaceShell';
export * from './workspace/WorkspaceLeftTopBar';
export * from './workspace/WorkspaceRail';
export * from './workspace/WorkspaceSidebar';
export * from './workspace/WorkspaceStage';
export * from './workspace/WorkspaceComposerIsland';
export * from './workspace/WorkspaceVoiceEqualizer';
export * from './workspace/WorkspaceComposerSettingsPopover';
export * from './workspace/WorkspaceRightDrawer';
export * from './workspace/WorkspaceOverlays';
export * from './workspace/WorkspaceMetrics';
export * from './workspace/WorkspaceRailPopover';
export * from './workspace/WorkspaceSidebarDnd';
export * from './workspace/WorkspaceChatOutline';
export * from './workspace/WorkspaceTandemPopover';
export * from './workspace/WorkspaceSecurityCenter';
export * from './workspace/performance';
export * from './workspace/VirtualizedChatFeed';
export * from './workspace/UnifiedChatStage';
export * from './workspace/ModularBillingPanel';
export * from './parts/components/ChatFeed';
export { useExclusivePopover, closeAllPopovers } from './parts/lib/popover';
export {
  detectLowPowerHardware,
  shouldDisableEffects,
  isEffectsDisabledInDom,
  applyEffectsMode,
  useEffectsDisabled,
} from './effects';
export type { ImperalEffectsMode, LowPowerReason, LowPowerDetection, LowPowerEnv } from './effects';
