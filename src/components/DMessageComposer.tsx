'use client';

import React, { useRef, useState } from 'react';
import { Loader2, Paperclip, Send, X } from 'lucide-react';
import type { UIAction, UIComponent } from '../types';
import { useImperalUI, useUIAction } from '../ImperalUIProvider';

export interface ComposerAttachment {
  name: string;
  size: number;
  type: string;
}

export interface MessageComposerProps {
  placeholder?: string;
  disabled?: boolean;
  sending?: boolean;
  allow_attachments?: boolean;
  on_send?: UIAction;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const DMessageComposer: UIComponent = ({ node, onAction }) => {
  const ui = useImperalUI();
  const action = useUIAction(onAction);
  const {
    placeholder,
    disabled = false,
    sending = false,
    allow_attachments = false,
    on_send,
  } = node.props as MessageComposerProps;

  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isSending = sending || action.pending;
  const isDisabled = disabled || isSending;
  const canSend = !isDisabled && Boolean(on_send) && (text.trim().length > 0 || attachments.length > 0);

  const resolvedPlaceholder =
    placeholder ?? (ui.locale === 'ru' ? 'Написать сообщение…' : 'Write a message…');

  const submit = async () => {
    if (!canSend || !on_send) return;
    const trimmed = text.trim();
    const nextParams: Record<string, unknown> = {
      ...(on_send.params ?? {}),
      content: trimmed,
    };
    if (attachments.length > 0) {
      nextParams.attachments = attachments;
    }
    const ok = await action.run({ ...on_send, params: nextParams });
    if (ok) {
      setText('');
      setAttachments([]);
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: ComposerAttachment[] = Array.from(files).map((f) => ({
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
    }));
    setAttachments((prev) => [...prev, ...added]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <form
      data-testid="message-composer"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-2 rounded-xl border border-[var(--imp-color-border-input)] bg-[var(--imp-color-surface-input)] p-2.5 focus-within:border-[var(--imp-color-primary)]"
    >
      {attachments.length > 0 && (
        <div data-testid="composer-attachments" className="flex flex-wrap gap-1.5">
          {attachments.map((att, idx) => (
            <span
              key={`${att.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--imp-color-border-subtle)] bg-[var(--imp-color-surface-2)] px-2 py-1 text-xs text-[var(--imp-color-text)]"
            >
              <span className="max-w-[180px] truncate font-medium">{att.name}</span>
              <span className="text-[11px] text-[var(--imp-color-text-muted)]">{formatFileSize(att.size)}</span>
              <button
                type="button"
                aria-label={`${ui.messages.close} ${att.name}`}
                disabled={isDisabled}
                onClick={() => removeAttachment(idx)}
                className="rounded p-0.5 text-[var(--imp-color-text-muted)] hover:bg-[var(--imp-color-surface-3)] hover:text-[var(--imp-color-text)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        {allow_attachments && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              data-testid="composer-file-input"
              disabled={isDisabled}
              onChange={(event) => handleFilesSelected(event.target.files)}
              className="sr-only"
              tabIndex={-1}
            />
            <button
              type="button"
              data-testid="composer-attach"
              aria-label={ui.messages.attachFile}
              title={ui.messages.attachFile}
              disabled={isDisabled}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-[var(--imp-color-border-subtle)] bg-[var(--imp-color-surface-2)] text-[var(--imp-color-text-muted)] transition-colors hover:bg-[var(--imp-color-surface-3)] hover:text-[var(--imp-color-text)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--imp-color-primary)]"
            >
              <Paperclip className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}

        <textarea
          data-testid="composer-textarea"
          aria-label={resolvedPlaceholder}
          placeholder={resolvedPlaceholder}
          rows={2}
          value={text}
          disabled={isDisabled}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            const isComposing = (event.nativeEvent as { isComposing?: boolean })?.isComposing;
            if (isComposing) return;
            if (event.key === 'Enter' && (!event.shiftKey || event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              void submit();
            }
          }}
          className="min-h-[44px] max-h-40 flex-1 resize-y rounded-lg bg-transparent px-2 py-2 text-sm text-[var(--imp-color-text)] placeholder:text-[var(--imp-color-text-muted)] focus:outline-none disabled:opacity-60"
        />

        <button
          type="submit"
          data-testid="composer-send"
          disabled={!canSend}
          aria-busy={isSending}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-[var(--imp-color-primary)] px-3.5 py-2 text-xs font-medium text-[var(--imp-color-text-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--imp-color-primary)] focus-visible:ring-offset-1"
        >
          {isSending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isSending ? ui.messages.sending : ui.messages.send}</span>
        </button>
      </div>

      {Boolean(action.error) && (
        <span role="alert" className="text-xs text-[var(--imp-status-fail-ink)]">
          {action.error instanceof Error ? action.error.message : ui.messages.sectionFailed}
        </span>
      )}
    </form>
  );
};
