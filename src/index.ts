// @imperal/ui-kit — declarative React renderer
import { registerAllComponents } from './register-all';

registerAllComponents();

export { DeclarativeRenderer, renderChildren, useOnConfirm, OnConfirmContext } from './DeclarativeRenderer';
export type { DeclarativeRendererProps } from './DeclarativeRenderer';
export { ImperalUIProvider, ImperalUIRoot, useImperalUI, useUIAction } from './ImperalUIProvider';
export type { ImperalUIProviderProps, ImperalUIConfig, ImperalMessages, ImperalTheme, ImperalDirection, ImperalEffectsMode } from './ImperalUIProvider';
export {
  detectLowPowerHardware,
  shouldDisableEffects,
  isEffectsDisabledInDom,
  applyEffectsMode,
  useEffectsDisabled,
} from './effects';
export type { LowPowerReason, LowPowerDetection, LowPowerEnv } from './effects';
export type { OnConfirmFn } from './DeclarativeRenderer';
export { registerComponent, getComponent, hasComponent, listRegistered } from './registry';
export { registerAllComponents } from './register-all';

export type {
  UINode,
  UIAction,
  UIComponent,
  ListItemData,
  Column,
  ChartDataPoint,
  ViewSkeletonVariant,
  ViewSkeletonHint,
  ViewPriority,
  OnLoadDeferredFn,
  UploadedFileRef,
  UploadFilesContext,
  OnUploadFilesFn,
} from './types';

export { MorphingCard } from './components/MorphingCard';
export { HiveAtmosphere } from './components/HiveAtmosphere';
export type { HiveAtmosphereProps } from './components/HiveAtmosphere';
export type { MorphingStateProps, AffordanceItem, CognitiveContextData } from './components/MorphingCard';

export { Stack } from './components/Stack';
export { Grid } from './components/Grid';
export { DTabs } from './components/DTabs';
export { DText } from './components/DText';
export { DBadge } from './components/DBadge';
export { DAvatar } from './components/DAvatar';
export { DStat } from './components/DStat';
export { DList } from './components/DList';
export { DButton } from './components/DButton';
export { DIcon } from './components/DIcon';
export { DAppIcon, configureAppIconRenderer } from './components/DAppIcon';
export type { AppIconRenderer, AppIconRenderProps } from './components/DAppIcon';
export { DCard } from './components/DCard';
export { DAlert } from './components/DAlert';
export { DProgress } from './components/DProgress';
export { DChart } from './components/DChart';
export { DDataTable } from './components/DDataTable';
export { DGraph } from './components/DGraph';
export { DForm } from './components/DForm';
export { DAccordion } from './components/DAccordion';
export { DAudio } from './components/DAudio';
export { DBulkUpload } from './components/DBulkUpload';
export { DCode } from './components/DCode';
export { DDatePicker } from './components/DDatePicker';
export { DDialog } from './components/DDialog';
export { DModal } from './components/DModal';
export type { ModalProps, ModalSize } from './components/DModal';
export { DDivider } from './components/DDivider';
export { DEmpty } from './components/DEmpty';
export { DError } from './components/DError';
export { DFileUpload } from './components/DFileUpload';
export { DHeader } from './components/DHeader';
export { DHtml } from './components/DHtml';
export { DImage } from './components/DImage';
export { DInput } from './components/DInput';
export { DKeyValue } from './components/DKeyValue';
export { DLink } from './components/DLink';
export { DLoading } from './components/DLoading';
export { DGhost } from './components/DGhost';
export { ViewSkeleton } from './components/ViewSkeleton';
export type { ViewSkeletonProps } from './components/ViewSkeleton';
export { DDeferred } from './components/DDeferred';
export type { DeferredNodeProps } from './components/DDeferred';
export {
  ViewSpecRenderer,
  sanitizeSafeNavigationUrl,
  isSafeNavigationUrl,
  VIEW_LAYOUTS,
  VIEW_BLOCK_KINDS,
  VIEW_COLUMN_KINDS,
  VIEW_COLUMN_ALIGNS,
  VIEW_FIELD_KINDS,
  VIEW_ACTION_VARIANTS,
  VIEW_ACTION_SCOPES,
  VIEW_SOURCE_KINDS,
  VIEW_REFRESH_MODES,
  VIEW_PRIORITIES,
} from './view-spec';
export type {
  ViewSpecRendererProps,
  ViewLayout,
  ViewBlockKind,
  ViewColumnKind,
  ViewColumnAlign,
  ViewFieldKind,
  ViewActionVariant,
  ViewActionScope,
  ViewSourceKind,
  ViewRefreshMode,
  ViewColumn,
  ViewField,
  ViewAction,
  ViewSource,
  ViewBlock,
  ViewSpec,
  CommandEffect,
  CommandResult,
  ViewSourceFetchContext,
  ViewCommandContext,
  OnFetchViewSourceFn,
  OnExecuteViewCommandFn,
  OnViewNavigateFn,
  OnViewRefreshFn,
  OnViewEmitSignalsFn,
  OnViewFileRefsFn,
  OnViewUploadFilesFn,
} from './view-spec';
export { DMarkdown } from './components/DMarkdown';
export { DMenu } from './components/DMenu';
export { DMultiSelect } from './components/DMultiSelect';
export { DPage } from './components/DPage';
export { DRichEditor } from './components/DRichEditor';
export { DSection } from './components/DSection';
export { DSelect } from './components/DSelect';
export { DSlideOver } from './components/DSlideOver';
export { DSlider } from './components/DSlider';
export { DStats } from './components/DStats';
export { DTagInput } from './components/DTagInput';
export { DTextArea } from './components/DTextArea';
export { DTimeline } from './components/DTimeline';
export type {
  TimelineProps,
  TimelineItem,
  TimelineTurn,
  TimelineStep,
  TaskData,
  ProcessData,
} from './components/DTimeline';
export { DStage } from './components/DStage';
export { DAgentPresence } from './components/DAgentPresence';
export type { AgentPresenceProps, CanonicalAgentState } from './components/DAgentPresence';
export { DToggle } from './components/DToggle';
export { DCheckbox } from './components/DCheckbox';
export { DRadioGroup } from './components/DRadioGroup';
export { DTooltip } from './components/DTooltip';
export { DToast } from './components/DToast';
export type { ToastProps, ToastVariant } from './components/DToast';
export { DTree } from './components/DTree';
export { DVideo } from './components/DVideo';
export { DCanvas } from './components/DCanvas';
export type {
  CanvasProps,
  CanvasNodeData,
  CanvasLinkData,
  CanvasEdgeData,
  CanvasBoardData,
  CanvasPairData,
  CanvasState,
  BoardColor,
} from './components/DCanvas';
export { DWorkspaceShell } from './components/DWorkspaceShell';
export type {
  WorkspaceShellProps,
  WorkspaceViewDef,
  WorkspaceViewId,
  WorkspaceCommandBar,
  WorkspaceCommandItem,
} from './components/DWorkspaceShell';
export { DMessageFeed } from './components/DMessageFeed';
export type {
  MessageFeedProps,
  FeedMessage,
  FeedMessageKind,
} from './components/DMessageFeed';
export { DMessageComposer } from './components/DMessageComposer';
export type {
  MessageComposerProps,
  ComposerAttachment,
} from './components/DMessageComposer';
export { DGateCard } from './components/DGateCard';
export type {
  GateCardProps,
  GateDecision,
} from './components/DGateCard';
export { DDiffView } from './components/DDiffView';
export type {
  DiffViewProps,
  DiffHunk,
  DiffLine,
} from './components/DDiffView';
export type { HeaderStatusSummary, HeaderBadge } from './components/DHeader';
export type { TabDef } from './components/DTabs';
export { Field, InlineError, Skeleton, ActionProgress, ToastProvider, useToast } from './components/primitives';
export type { FieldProps } from './components/primitives';
export { validateUITree, stripKernelOwnedFields } from './validate';
export type {
  ValidationSource,
  ValidationIssueCode,
  ValidationIssue,
  ValidateUITreeOptions,
  ValidateUITreeResult,
} from './validate';
