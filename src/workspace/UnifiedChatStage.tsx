'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  File as FileIcon,
  FileAudio,
  FileText,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { DecisionCard } from '../parts/components/DecisionCard';
import type {
  ConfirmationGate,
  DecisionRequestOptions,
  GateDecision,
} from '../parts/features/verification/types';
import {
  formatAttachmentSize,
  getFileExtensionLabel,
} from '../parts/components/FileAttachmentStrip';
import { isEffectsDisabledInDom } from '../effects';
import { sanitizeSafeNavigationUrl } from '../view-spec/url-safety';
import { MediaAspectBox } from './performance';
import {
  VirtualizedChatFeed,
  type VirtualizedChatFeedProps,
} from './VirtualizedChatFeed';
import {
  WorkspaceChatOutline,
  type WorkspaceChatOutlineProps,
} from './WorkspaceChatOutline';
import {
  WorkspaceStageBody,
  WorkspaceTopbar,
  type WorkspaceTopbarProps,
} from './WorkspaceStage';

/* ─── Unified Multimodal Media Attachment (File Bus Contract) ─────────────── */

export type UnifiedMediaKind = 'image' | 'audio' | 'video' | 'file';

export interface UnifiedMediaAttachment {
  /** Canonical File Bus ID (`file_...`). */
  file_id: string;
  /** Display filename. */
  name: string;
  /** MIME type (`image/png`, `audio/mpeg`, `application/pdf`, ...). */
  mime_type?: string;
  /** Explicit media kind (inferred from mime_type/name when omitted). */
  kind?: UnifiedMediaKind;
  /** Byte size for display. */
  size_bytes?: number;
  /** Canonical File Bus content URL (`/v1/files/{id}/content` or signed https URL). */
  url?: string;
  /** Optional thumbnail URL (`/v1/files/{id}/thumb`). */
  thumb_url?: string;
  /** Intrinsic width for zero-CLS aspect-ratio reservation. */
  width?: number;
  /** Intrinsic height for zero-CLS aspect-ratio reservation. */
  height?: number;
  /** Optional audio/video duration in seconds. */
  duration_sec?: number;
  /** True only for local client object URLs (`blob:`) before upload finishes. */
  is_local_preview?: boolean;
}

export interface UnifiedLiveThinkingStep {
  id: string;
  label: string;
  detail?: string;
  status?: 'running' | 'done' | 'error';
}

export interface UnifiedLiveThinkingState {
  active: boolean;
  title?: string;
  summary?: string;
  steps?: readonly UnifiedLiveThinkingStep[];
}

export type UnifiedChatDecideFn = (
  confirmationId: string,
  decision: GateDecision,
  options?: DecisionRequestOptions,
) => Promise<{ ok: boolean; panelOnly?: boolean; alreadyResolved?: boolean; error?: string }>;

function inferMediaKind(att: UnifiedMediaAttachment): UnifiedMediaKind {
  if (att.kind) return att.kind;
  const mime = (att.mime_type ?? '').toLowerCase();
  const name = (att.name ?? '').toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i.test(name)) {
    return 'image';
  }
  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i.test(name)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/i.test(name)) {
    return 'video';
  }
  return 'file';
}

function resolveSafeMediaUrl(raw?: string, allowBlob = false): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (allowBlob && trimmed.startsWith('blob:')) return trimmed;
  return sanitizeSafeNavigationUrl(trimmed);
}

function formatDuration(sec?: number): string {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

/* ─── Inline Image / Audio / Video / File Preview (Zero-CLS) ──────────────── */

export interface UnifiedMediaGalleryProps {
  attachments: readonly UnifiedMediaAttachment[];
  onOpenFile?: (attachment: UnifiedMediaAttachment) => void;
  className?: string;
  'data-testid'?: string;
}

export const UnifiedMediaGallery: React.FC<UnifiedMediaGalleryProps> = ({
  attachments,
  onOpenFile,
  className,
  'data-testid': testId = 'unified-media-gallery',
}) => {
  const [lightboxItem, setLightboxItem] = useState<UnifiedMediaAttachment | null>(null);

  useEffect(() => {
    if (!lightboxItem || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  if (!attachments.length) return null;

  const images = attachments.filter((a) => inferMediaKind(a) === 'image');
  const audios = attachments.filter((a) => inferMediaKind(a) === 'audio');
  const videos = attachments.filter((a) => inferMediaKind(a) === 'video');
  const files = attachments.filter((a) => inferMediaKind(a) === 'file');

  const lightboxUrl = lightboxItem
    ? resolveSafeMediaUrl(lightboxItem.url ?? lightboxItem.thumb_url, lightboxItem.is_local_preview)
    : null;

  return (
    <div
      data-testid={testId}
      className={['imp-ustage-media', className].filter(Boolean).join(' ')}
    >
      {images.length > 0 ? (
        <div
          className={
            images.length === 1
              ? 'imp-ustage-media-grid imp-ustage-media-grid--single'
              : 'imp-ustage-media-grid'
          }
          data-count={images.length === 1 ? 'single' : 'multi'}
          data-testid={`${testId}-images`}
        >
          {images.map((att) => {
            const src = resolveSafeMediaUrl(
              att.thumb_url ?? att.url,
              att.is_local_preview,
            );
            return (
              <button
                key={att.file_id}
                type="button"
                data-testid={`${testId}-image-${att.file_id}`}
                onClick={() => {
                  if (onOpenFile) onOpenFile(att);
                  else setLightboxItem(att);
                }}
                className="imp-ustage-media-card focus-ring"
                title={att.name}
              >
                <MediaAspectBox
                  width={att.width ?? 16}
                  height={att.height ?? 10}
                  maxWidth={images.length === 1 ? '420px' : '240px'}
                  className="w-full"
                >
                  {src ? (
                    <img
                      src={src}
                      alt={att.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center imp-d-tx-m">
                      <ImageIcon className="size-5" aria-hidden="true" />
                    </span>
                  )}
                </MediaAspectBox>
                <span className="imp-ustage-media-caption truncate">{att.name}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {audios.length > 0 ? (
        <div className="flex flex-col gap-1.5" data-testid={`${testId}-audios`}>
          {audios.map((att) => {
            const src = resolveSafeMediaUrl(att.url, att.is_local_preview);
            const dur = formatDuration(att.duration_sec);
            return (
              <div
                key={att.file_id}
                data-testid={`${testId}-audio-${att.file_id}`}
                className="imp-ustage-audio-row"
              >
                <div className="flex items-center justify-between gap-2 text-xs min-w-0">
                  <span className="inline-flex items-center gap-1.5 min-w-0 font-medium text-body">
                    <FileAudio className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{att.name}</span>
                  </span>
                  {dur ? <span className="font-mono text-2xs imp-d-tx-m shrink-0">{dur}</span> : null}
                </div>
                {src ? (
                  <audio controls preload="metadata" src={src} className="w-full h-8">
                    <track kind="captions" label={att.name} />
                    {att.name}
                  </audio>
                ) : (
                  <span className="text-2xs imp-d-tx-m">Audio file ({att.file_id})</span>
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {videos.length > 0 ? (
        <div className="flex flex-col gap-2" data-testid={`${testId}-videos`}>
          {videos.map((att) => {
            const src = resolveSafeMediaUrl(att.url, att.is_local_preview);
            const poster = resolveSafeMediaUrl(att.thumb_url, att.is_local_preview) ?? undefined;
            return (
              <div
                key={att.file_id}
                data-testid={`${testId}-video-${att.file_id}`}
                className="imp-ustage-video-card"
              >
                <MediaAspectBox width={att.width ?? 16} height={att.height ?? 9} maxWidth="480px">
                  {src ? (
                    <video
                      controls
                      preload="metadata"
                      poster={poster}
                      src={src}
                      className="h-full w-full object-contain"
                    >
                      <track kind="captions" label={att.name} />
                    </video>
                  ) : (
                    <span className="flex h-full w-full items-center justify-center imp-d-tx-m gap-1.5 text-xs">
                      <FileVideo className="size-4" aria-hidden="true" />
                      <span>{att.name}</span>
                    </span>
                  )}
                </MediaAspectBox>
              </div>
            );
          })}
        </div>
      ) : null}

      {files.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" data-testid={`${testId}-files`}>
          {files.map((att) => {
            const ext = getFileExtensionLabel(att.name, att.mime_type);
            const sizeLabel = formatAttachmentSize(att.size_bytes);
            const safeHref = resolveSafeMediaUrl(att.url, att.is_local_preview);
            const content = (
              <>
                {ext === 'PDF' || ext === 'MD' || ext === 'TXT' ? (
                  <FileText className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <FileIcon className="size-3.5 shrink-0 imp-d-tx-m" aria-hidden="true" />
                )}
                <span className="truncate max-w-[14rem] font-medium text-body">{att.name}</span>
                <span className="font-mono text-2xs imp-d-tx-m uppercase">{ext}</span>
                {sizeLabel ? <span className="text-2xs imp-d-tx-m">{sizeLabel}</span> : null}
              </>
            );

            if (onOpenFile) {
              return (
                <button
                  key={att.file_id}
                  type="button"
                  data-testid={`${testId}-file-${att.file_id}`}
                  onClick={() => onOpenFile(att)}
                  className="imp-ustage-file-chip focus-ring"
                >
                  {content}
                </button>
              );
            }
            if (safeHref) {
              return (
                <a
                  key={att.file_id}
                  data-testid={`${testId}-file-${att.file_id}`}
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="imp-ustage-file-chip focus-ring"
                >
                  {content}
                </a>
              );
            }
            return (
              <span
                key={att.file_id}
                data-testid={`${testId}-file-${att.file_id}`}
                className="imp-ustage-file-chip"
              >
                {content}
              </span>
            );
          })}
        </div>
      ) : null}

      {lightboxItem && lightboxUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.name}
          data-testid={`${testId}-lightbox`}
          className="imp-ustage-lightbox"
        >
          <button
            type="button"
            aria-label="Close preview backdrop"
            onClick={() => setLightboxItem(null)}
            className="imp-ustage-lightbox-backdrop"
          />
          <div className="imp-ustage-lightbox-card relative z-10 p-3 gap-2">
            <div className="flex items-center justify-between gap-3 text-xs text-body">
              <span className="truncate font-medium">{lightboxItem.name}</span>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setLightboxItem(null)}
                className="button-base button-ghost focus-ring p-1.5"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={lightboxUrl}
              alt={lightboxItem.name}
              className="max-h-[82vh] max-w-[90vw] rounded-lg object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};

/* ─── Canonical UnifiedChatStage (Web Panel + Desktop + Mobile) ───────────── */

export interface UnifiedChatStageProps<T> {
  /** Optional WorkspaceTopbar props (ignored when custom `topbar` node is supplied). */
  topbarProps?: WorkspaceTopbarProps;
  /** Optional custom topbar element. */
  topbar?: React.ReactNode;
  /** Optional left-docked Outline + Pinned Messages configuration. */
  outlineProps?: WorkspaceChatOutlineProps;
  /** Virtualized feed props (reuses canonical VirtualizedChatFeed 1-to-1). */
  feedProps: VirtualizedChatFeedProps<T>;
  /** Optional live thinking / agent progress card shown at the tail of the stream. */
  liveThinking?: UnifiedLiveThinkingState | null;
  /** Custom live thinking card node (overrides built-in card). */
  liveThinkingSlot?: React.ReactNode;
  /** Pending confirmation / consent gates rendered with canonical DecisionCard. */
  pendingDecisions?: readonly ConfirmationGate[];
  /** Decision handler for pendingDecisions. */
  onDecide?: UnifiedChatDecideFn;
  /** Busy confirmation ID while submitting a decision. */
  busyDecisionId?: string | null;
  /** Device can release human-only decisions locally (e.g. Touch ID on Desktop). */
  canReleaseHere?: boolean;
  /** Fallback to open pending control in web panel when device cannot release locally. */
  onOpenPendingControl?: () => void;
  /** Optional active File Bus attachments staged on the stage (above composer). */
  stagedAttachments?: readonly UnifiedMediaAttachment[];
  /** Callback when a staged attachment is opened. */
  onOpenAttachment?: (attachment: UnifiedMediaAttachment) => void;
  /** Callback to remove a staged attachment. */
  onRemoveAttachment?: (fileId: string) => void;
  /** Active streaming / running state for Stop & Steer controls. */
  isStreaming?: boolean;
  /** Stop the current run immediately. */
  onStop?: () => void;
  /** Send a mid-run steering message without waiting for completion. */
  onSteer?: (message: string) => void | Promise<void>;
  /** Stop button label (default: "Stop"). */
  stopLabel?: string;
  /** Steer input placeholder (default: "Steer Webbee while running..."). */
  steerPlaceholder?: string;
  /** Steer button label (default: "Steer"). */
  steerLabel?: string;
  /** Optional bottom composer node (WorkspaceComposerIsland / UnifiedPromptComposer). */
  composer?: React.ReactNode;
  /** Force GPU-free mode (`data-effects="off"`). */
  disableEffects?: boolean;
  className?: string;
  'data-testid'?: string;
}

function UnifiedChatStageInner<T>({
  topbarProps,
  topbar,
  outlineProps,
  feedProps,
  liveThinking,
  liveThinkingSlot,
  pendingDecisions,
  onDecide,
  busyDecisionId,
  canReleaseHere = false,
  onOpenPendingControl,
  stagedAttachments,
  onOpenAttachment,
  onRemoveAttachment,
  isStreaming = false,
  onStop,
  onSteer,
  stopLabel = 'Stop',
  steerPlaceholder = 'Steer Webbee while running...',
  steerLabel = 'Steer',
  composer,
  disableEffects,
  className,
  'data-testid': testId = 'unified-chat-stage',
}: UnifiedChatStageProps<T>) {
  const [steerDraft, setSteerDraft] = useState('');
  const [steering, setSteering] = useState(false);
  const [internalJump, setInternalJump] = useState<{ key: string | null; nonce: number }>({
    key: null,
    nonce: 0,
  });

  const effectsOff = Boolean(disableEffects ?? isEffectsDisabledInDom());

  const handleOutlineSelect = useCallback(
    (item: Parameters<NonNullable<WorkspaceChatOutlineProps['onSelect']>>[0]) => {
      outlineProps?.onSelect?.(item);
      setInternalJump((prev) => ({ key: item.id, nonce: prev.nonce + 1 }));
    },
    [outlineProps],
  );

  const handlePinSelect = useCallback(
    (pin: Parameters<NonNullable<WorkspaceChatOutlineProps['onSelectPin']>>[0]) => {
      outlineProps?.onSelectPin?.(pin);
      const targetId = pin.messageId ?? pin.id;
      setInternalJump((prev) => ({ key: targetId, nonce: prev.nonce + 1 }));
    },
    [outlineProps],
  );

  const submitSteer = useCallback(async () => {
    if (!onSteer) return;
    const text = steerDraft.trim();
    if (!text) return;
    setSteering(true);
    try {
      await onSteer(text);
      setSteerDraft('');
    } finally {
      setSteering(false);
    }
  }, [onSteer, steerDraft]);

  const effectiveFooterSlot = useMemo(() => {
    const existingFooter = feedProps.footerSlot ?? feedProps.footer;
    const hasThinking = Boolean(liveThinkingSlot || liveThinking?.active);
    const hasDecisions = Boolean(pendingDecisions && pendingDecisions.length > 0);
    if (!existingFooter && !hasThinking && !hasDecisions) return null;

    return (
      <div className="imp-ustage-tail" data-testid={`${testId}-tail`}>
        {existingFooter}

        {liveThinkingSlot ? (
          liveThinkingSlot
        ) : liveThinking?.active ? (
          <div
            data-testid={`${testId}-thinking`}
            className="imp-ustage-thinking surface imp-d-panel"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-body">
              {effectsOff ? (
                <Sparkles className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" aria-hidden="true" />
              )}
              <span className="truncate">{liveThinking.title ?? 'Webbee is working...'}</span>
            </div>
            {liveThinking.summary ? (
              <p className="text-xs imp-d-tx-m mt-1 leading-relaxed">{liveThinking.summary}</p>
            ) : null}
            {liveThinking.steps && liveThinking.steps.length > 0 ? (
              <ul className="mt-2 flex flex-col gap-1 text-xs">
                {liveThinking.steps.map((step) => (
                  <li key={step.id} className="flex items-start gap-2 min-w-0">
                    <span
                      className="mt-1 inline-block size-1.5 rounded-full shrink-0 bg-primary"
                      data-step-status={step.status ?? 'running'}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words text-body">
                      {step.label}
                      {step.detail ? (
                        <span className="imp-d-tx-m"> - {step.detail}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {hasDecisions && pendingDecisions ? (
          <div
            data-testid={`${testId}-decisions`}
            className="flex flex-col gap-2"
            aria-label="Pending approvals"
          >
            {pendingDecisions.map((gate) => (
              <DecisionCard
                key={gate.confirmation_id}
                gate={gate}
                busy={busyDecisionId === gate.confirmation_id}
                onDecide={onDecide}
                canReleaseHere={canReleaseHere}
                onOpenPendingControl={onOpenPendingControl}
                size="large"
              />
            ))}
          </div>
        ) : null}
      </div>
    );
  }, [
    busyDecisionId,
    canReleaseHere,
    effectsOff,
    feedProps.footer,
    feedProps.footerSlot,
    liveThinking,
    liveThinkingSlot,
    onDecide,
    onOpenPendingControl,
    pendingDecisions,
    testId,
  ]);

  const effectiveScrollKey = feedProps.scrollToKey ?? internalJump.key;
  const effectiveScrollNonce =
    feedProps.scrollToNonce ?? feedProps.scrollToTrigger ?? internalJump.nonce;

  return (
    <div
      data-testid={testId}
      data-effects={effectsOff ? 'off' : undefined}
      className={['imp-ustage', className].filter(Boolean).join(' ')}
    >
      {topbar ? topbar : topbarProps ? <WorkspaceTopbar {...topbarProps} /> : null}

      <WorkspaceStageBody className="imp-ustage-body">
        {outlineProps ? (
          <WorkspaceChatOutline
            {...outlineProps}
            onSelect={handleOutlineSelect}
            onSelectPin={handlePinSelect}
          />
        ) : null}

        <VirtualizedChatFeed<T>
          {...feedProps}
          scrollToKey={effectiveScrollKey}
          scrollToNonce={effectiveScrollNonce}
          disableEffects={feedProps.disableEffects ?? disableEffects}
          footerSlot={effectiveFooterSlot}
        />
      </WorkspaceStageBody>

      {isStreaming && (onStop || onSteer) ? (
        <div
          data-testid={`${testId}-run-controls`}
          className="imp-ustage-run-bar"
          role="region"
          aria-label="Active run controls"
        >
          {onSteer ? (
            <form
              className="flex flex-1 min-w-0 items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void submitSteer();
              }}
            >
              <input
                type="text"
                data-testid={`${testId}-steer-input`}
                value={steerDraft}
                onChange={(e) => setSteerDraft(e.target.value)}
                placeholder={steerPlaceholder}
                disabled={steering}
                className="input-base imp-ustage-steer-input flex-1 min-w-0 h-9 text-xs"
              />
              <button
                type="submit"
                data-testid={`${testId}-steer-btn`}
                disabled={steering || !steerDraft.trim()}
                className="button-base button-secondary focus-ring inline-flex items-center gap-1.5 shrink-0"
              >
                <Send className="size-3.5" aria-hidden="true" />
                <span>{steerLabel}</span>
              </button>
            </form>
          ) : (
            <span className="text-xs imp-d-tx-m">Webbee is running...</span>
          )}
          {onStop ? (
            <button
              type="button"
              data-testid={`${testId}-stop-btn`}
              onClick={onStop}
              className="button-base button-danger focus-ring inline-flex items-center gap-1.5 shrink-0"
            >
              <Square className="size-3 fill-current" aria-hidden="true" />
              <span>{stopLabel}</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {stagedAttachments && stagedAttachments.length > 0 ? (
        <div
          data-testid={`${testId}-staged-attachments`}
          className="imp-ustage-staged"
          aria-label="Attached files"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {stagedAttachments.map((att) => (
              <div
                key={att.file_id}
                className="imp-ustage-file-chip"
                data-testid={`${testId}-staged-${att.file_id}`}
              >
                <button
                  type="button"
                  onClick={() => onOpenAttachment?.(att)}
                  className="inline-flex items-center gap-1.5 min-w-0 text-left focus-ring"
                >
                  <Paperclip className="size-3 shrink-0 imp-d-tx-m" aria-hidden="true" />
                  <span className="truncate max-w-[12rem] text-xs text-body">{att.name}</span>
                </button>
                {onRemoveAttachment ? (
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() => onRemoveAttachment(att.file_id)}
                    className="rounded p-0.5 imp-d-tx-m hover:text-body focus-ring"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {composer ? (
        <div className="imp-ustage-composer" data-testid={`${testId}-composer`}>
          {composer}
        </div>
      ) : null}
    </div>
  );
}

export const UnifiedChatStage = UnifiedChatStageInner as <T>(
  props: UnifiedChatStageProps<T>,
) => React.ReactElement;
