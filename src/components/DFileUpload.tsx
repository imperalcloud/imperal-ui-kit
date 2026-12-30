'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload, X, FileText, Image as ImageIcon, Film, Music, Archive, File,
  CheckCircle2, XCircle, Loader2,
} from 'lucide-react';
import type { UIComponent, UIAction } from '../types';
import { useImperalUI } from '../ImperalUIProvider';

/**
 * DFileUpload — the one upload widget every Imperal app inherits (File Mage
 * Phase 2, 2026-07-18). The base64-batch uploader: files are read client-side,
 * validated, and handed to the kernel in ONE `on_upload` chat-tool call
 * (payload-ceiling capped — see DBulkUpload for the streaming, thousands-of-
 * files sibling). This is the surface behind `ui.FileUpload`.
 *
 * One source of truth for rows: every file is a row keyed by a stable
 * `client_id`. Optimistic local statuses (reading → ready → uploading) drive
 * the UI immediately; if the extension echoes server statuses back through a
 * panel refresh via the optional `statuses` prop (keyed by that same
 * `client_id`), the row reconciles in place — never a second list, never a
 * duplicate row (the terminal-queue dedup lesson, applied here).
 *
 * Presentational props (from ui.FileUpload): title, hint, variant
 * ("default" | "futuristic" | "compact"), show_previews (image thumbnails).
 * Accessible (keyboard-openable dropzone, ARIA, focus ring) and
 * reduced-motion aware.
 */

type Status = 'reading' | 'ready' | 'uploading' | 'queued' | 'indexing' | 'done' | 'error';

interface FileRow {
  client_id: string;
  name: string;
  size: number;
  mime_type: string;
  data_base64: string;
  status: Status;
  error?: string;
  preview?: string; // object URL for image thumbnails (show_previews)
}

// The base64 batch the kernel receives. client_id rides along so server-side
// status events can reconcile back to the exact row (forward-compat with the
// file-reader files_received events; harmless extra field for any consumer).
interface FileEntry {
  client_id: string;
  name: string;
  size: number;
  mime_type: string;
  data_base64: string;
}

interface ServerStatus {
  status?: Status;
  error?: string;
}

const ICON_MAP: Record<string, typeof File> = {
  'image/': ImageIcon, 'video/': Film, 'audio/': Music,
  'application/pdf': FileText, 'application/zip': Archive,
  'application/x-rar': Archive,
};

function getIcon(mime: string) {
  for (const [prefix, Icon] of Object.entries(ICON_MAP)) {
    if (mime.startsWith(prefix)) return Icon;
  }
  return File;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

// L1 coded errors (core/file_engine.normalize_engine_error) → friendly text,
// so a server-side rejection surfaces the same way a local one does. Any
// unknown code falls through to the raw string.
const CODED_ERROR_TEXT: Record<string, string> = {
  FILE_TOO_LARGE: 'File is too large.',
  FILE_TYPE_UNSUPPORTED: 'This file type is not supported.',
  FILE_ENGINE_UNAVAILABLE: 'The file service is temporarily unavailable — try again.',
  FILE_NOT_FOUND: 'File could not be found.',
};

function friendlyError(raw?: string): string {
  if (!raw) return 'Upload failed';
  return CODED_ERROR_TEXT[raw] || raw;
}

let _seq = 0;
function nextClientId(): string {
  _seq += 1;
  // No crypto/random needed — a monotonic per-widget id is stable across
  // re-renders and unique within the batch, which is all reconciliation needs.
  return `f${Date.now().toString(36)}-${_seq}`;
}

const READABLE_STATUS: Record<Status, string> = {
  reading: 'reading', ready: 'ready', uploading: 'uploading',
  queued: 'queued', indexing: 'indexing', done: 'ready', error: 'failed',
};

export const DFileUpload: UIComponent = ({ node, onAction }) => {
  const {
    accept = '*', max_size_mb = 10, multiple = false, on_upload,
    param_name = 'files', blocked_extensions = [], max_total_mb = 0, max_files = 0,
    title = '', hint = '', variant = 'default', show_previews = false,
    statuses, upload_mode = 'file_ref',
  } = node.props as {
    accept?: string; max_size_mb?: number; multiple?: boolean; on_upload?: UIAction;
    param_name?: string; blocked_extensions?: string[]; max_total_mb?: number; max_files?: number;
    title?: string; hint?: string; variant?: string; show_previews?: boolean;
    statuses?: Record<string, ServerStatus>;
    /**
     * SDK v6.20.0+ transport hint ('file_ref' | 'base64').
     * When upload_mode === 'file_ref' and ImperalUIProvider provides `onUploadFiles`,
     * raw File objects are uploaded through the host hook and file_ref entries are
     * passed to `on_upload`; otherwise falls back cleanly to `data_base64`.
     */
    upload_mode?: 'file_ref' | 'base64';
  };
  const resolvedUploadMode: 'file_ref' | 'base64' = upload_mode === 'base64' ? 'base64' : 'file_ref';
  const { onUploadFiles, messages } = useImperalUI();

  const [rows, setRows] = useState<FileRow[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [notice, setNotice] = useState(''); // batch-level message (e.g. "max 5 files")
  const ref = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());
  const generation = useRef(0);
  const identity = `${node.id ?? node.key ?? node.type}:${node.revision ?? ''}`;
  useEffect(() => {
    generation.current += 1;
    setRows([]);
    setNotice('');
    previewUrls.current.forEach(url => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, [identity]);

  useEffect(() => () => {
    generation.current += 1;
    previewUrls.current.forEach(url => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  const compact = variant === 'compact';
  const futuristic = variant === 'futuristic';

  // Reconcile server-provided statuses by client_id, in place. The local row
  // is the single source; a server status only *updates* it — it can never add
  // a row the user did not create, so there is exactly one list.
  const view: FileRow[] = useMemo(() => {
    if (!statuses) return rows;
    return rows.map(r => {
      const s = statuses[r.client_id];
      if (!s || !s.status) return r;
      return { ...r, status: s.status, error: s.error ?? r.error };
    });
  }, [rows, statuses]);

  const removeRow = useCallback((client_id: string) => {
    setRows(prev => {
      const gone = prev.find(r => r.client_id === client_id);
      if (gone?.preview) {
        URL.revokeObjectURL(gone.preview);
        previewUrls.current.delete(gone.preview);
      }
      return prev.filter(r => r.client_id !== client_id);
    });
    setNotice('');
  }, []);

  const clearAll = useCallback(() => {
    setRows(prev => {
      prev.forEach(r => {
        if (r.preview) {
          URL.revokeObjectURL(r.preview);
          previewUrls.current.delete(r.preview);
        }
      });
      return [];
    });
    setNotice('');
  }, []);

  const processFiles = useCallback(async (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return;
    setNotice('');

    const activeGeneration = generation.current;
    const existing = rows;
    const accepted: FileRow[] = [];
    const fileByRow = new Map<string, File>();
    let totalBytes = existing.reduce((s, r) => s + r.size, 0);
    let count = existing.length;

    for (const file of Array.from(fileList)) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (blocked_extensions.length && blocked_extensions.includes(ext)) {
        accepted.push({
          client_id: nextClientId(), name: file.name, size: file.size,
          mime_type: file.type, data_base64: '', status: 'error',
          error: `Blocked file type: .${ext}`,
        });
        continue;
      }
      if (file.size > max_size_mb * 1048576) {
        accepted.push({
          client_id: nextClientId(), name: file.name, size: file.size,
          mime_type: file.type, data_base64: '', status: 'error',
          error: `Exceeds ${max_size_mb} MB per-file limit`,
        });
        continue;
      }
      if (max_files && count >= max_files) { setNotice(`Maximum ${max_files} files`); break; }
      if (max_total_mb && totalBytes + file.size > max_total_mb * 1048576) {
        setNotice(`Total size exceeds ${max_total_mb} MB`); break;
      }
      count += 1;
      totalBytes += file.size;
      const preview = show_previews && file.type.startsWith('image/')
        ? URL.createObjectURL(file) : undefined;
      if (preview) previewUrls.current.add(preview);
      const row: FileRow = {
        client_id: nextClientId(), name: file.name, size: file.size,
        mime_type: file.type, data_base64: '', status: 'reading', preview,
      };
      accepted.push(row);
      fileByRow.set(row.client_id, file);
    }

    // Show rows immediately (reading/uploading state).
    const readingRows = accepted.filter(r => r.status === 'reading');
    if (resolvedUploadMode === 'file_ref' && onUploadFiles && readingRows.length) {
      const initialRows = accepted.map(r => r.status === 'reading' ? { ...r, status: 'uploading' as Status } : r);
      setRows(prev => [...prev, ...initialRows]);

      const batch: Array<{ client_id: string; file: File }> = [];
      for (const row of readingRows) {
        const file = fileByRow.get(row.client_id);
        if (file) batch.push({ client_id: row.client_id, file });
      }
      if (!batch.length || activeGeneration !== generation.current) return;

      try {
        const refs = await Promise.resolve(
          onUploadFiles(batch, {
            accept,
            maxSizeMb: max_size_mb,
            paramName: param_name,
            uploadMode: resolvedUploadMode,
          }),
        );
        if (activeGeneration !== generation.current) return;
        const uploadedIds = new Set(refs.map(refItem => refItem.client_id));
        setRows(previous => previous.map(row => uploadedIds.has(row.client_id)
          ? { ...row, status: 'ready' }
          : row));
        if (on_upload && onAction && refs.length) {
          await Promise.resolve(onAction({ ...on_upload, params: { ...(on_upload.params || {}), [param_name]: refs } }));
        }
      } catch (err) {
        if (activeGeneration !== generation.current) return;
        const failed = new Set(batch.map(item => item.client_id));
        const errMsg = err instanceof Error && err.message ? err.message : messages.uploadFailed;
        setRows(previous => previous.map(row => failed.has(row.client_id)
          ? { ...row, status: 'error', error: errMsg }
          : row));
      }
      return;
    }

    setRows(prev => [...prev, ...accepted]);

    const encoded: FileEntry[] = [];
    await Promise.all(readingRows.map(async (row) => {
      const file = fileByRow.get(row.client_id);
      if (!file) { setRows(prev => prev.map(r => r.client_id === row.client_id ? { ...r, status: 'error', error: 'Could not read file' } : r)); return; }
      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1] || '');
          reader.onerror = () => reject(new Error('read failed'));
          reader.readAsDataURL(file);
        });
        if (!base64 || activeGeneration !== generation.current) throw new Error('stale');
        encoded.push({ client_id: row.client_id, name: row.name, size: row.size, mime_type: row.mime_type, data_base64: base64 });
        setRows(prev => prev.map(r => r.client_id === row.client_id ? { ...r, data_base64: base64, status: 'uploading' } : r));
      } catch {
        setRows(prev => prev.map(r => r.client_id === row.client_id ? { ...r, status: 'error', error: 'Could not read this file. If it is stored online-only in the cloud, open it once, then retry.' } : r));
      }
    }));

    // Dispatch the successfully-read files in ONE on_upload call. Without a
    // server statuses feed the rows stay "uploading" (a spinner) until the
    // panel refreshes; the extension reconciles them via `statuses`.
    if (on_upload && onAction && encoded.length && activeGeneration === generation.current) {
      try {
        await Promise.resolve(onAction({ ...on_upload, params: { ...(on_upload.params || {}), [param_name]: encoded } }));
      } catch {
        const failed = new Set(encoded.map(file => file.client_id));
        setRows(previous => previous.map(row => failed.has(row.client_id)
          ? { ...row, status: 'error', error: messages.uploadFailed }
          : row));
      }
    }
  }, [rows, accept, blocked_extensions, max_size_mb, max_files, max_total_mb, show_previews, on_upload, onAction, param_name, resolvedUploadMode, onUploadFiles, messages.uploadFailed]);

  const openPicker = () => ref.current?.click();
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); }
  };

  const totalReadable = view.reduce((s, r) => s + r.size, 0);
  const errored = view.filter(r => r.status === 'error').length;

  return (
    <div className="space-y-2" data-upload-mode={resolvedUploadMode}>
      <div
        role="button"
        tabIndex={0}
        aria-label={title || 'Upload files'}
        onClick={openPicker}
        onKeyDown={onKeyDown}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); processFiles(e.dataTransfer.files); }}
        className={[
          'group relative rounded-xl border border-dashed cursor-pointer text-center',
          'outline-none transition-all duration-200 motion-reduce:transition-none',
          'focus-visible:ring-2 focus-visible:ring-focus/70 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent',
          compact ? 'p-3' : 'p-6',
          dragOver
            ? 'imp-d-bd-a bg-[color-mix(in_srgb,var(--imp-ws-accent,var(--imp-color-primary))_10%,transparent)] scale-[1.01] motion-reduce:scale-100'
            : 'imp-d-bd-p imp-d-bg-s imp-d-hv-bg',
          futuristic && dragOver ? 'shadow-[0_0_0_.25rem_color-mix(in_srgb,var(--imp-ws-accent,var(--imp-color-primary))_15%,transparent)]' : '',
        ].join(' ')}
      >
        <div className={[
          'mx-auto mb-2 flex items-center justify-center rounded-full',
          compact ? 'w-8 h-8' : 'w-12 h-12',
          dragOver
            ? 'bg-[color-mix(in_srgb,var(--imp-ws-accent,var(--imp-color-primary))_20%,transparent)] imp-d-tx-a'
            : 'imp-d-bg-c imp-d-tx-m',
          futuristic ? 'transition-transform group-hover:scale-105 motion-reduce:transition-none' : '',
        ].join(' ')}>
          <Upload className={compact ? 'w-4 h-4' : 'w-6 h-6'} />
        </div>
        <p className={['imp-d-tx', compact ? 'text-xs' : 'text-sm font-medium'].join(' ')}>
          {title || (dragOver ? 'Drop to upload' : 'Drop files or click to browse')}
        </p>
        <p className="text-xs imp-d-tx-m mt-0.5">
          {hint || `Up to ${max_size_mb} MB per file${max_total_mb ? `, ${max_total_mb} MB total` : ''}${max_files ? `, ${max_files} files max` : ''}`}
        </p>
      </div>

      <input
        ref={ref} type="file" accept={accept} multiple={multiple}
        onChange={e => { processFiles(e.target.files); e.currentTarget.value = ''; }}
        className="hidden"
      />

      {notice && <p className="text-xs text-warning" role="alert">{notice}</p>}

      {view.length > 0 && (
        <ul className="space-y-1" aria-label="Selected files">
          {view.map((r) => {
            const Icon = getIcon(r.mime_type);
            const busy = r.status === 'reading' || r.status === 'uploading' || r.status === 'indexing' || r.status === 'queued';
            const ok = r.status === 'ready' || r.status === 'done';
            const bad = r.status === 'error';
            return (
              <li
                key={r.client_id}
                className="flex items-center gap-2 imp-d-bg-s border imp-d-bd rounded-lg px-2.5 py-1.5 text-sm"
              >
                {show_previews && r.preview
                  ? <img src={r.preview} alt="" className="w-6 h-6 rounded object-cover shrink-0" />
                  : <Icon className="w-4 h-4 imp-d-tx-m shrink-0" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="imp-d-tx truncate">{r.name}</span>
                    <span className="imp-d-tx-m text-xs shrink-0 tabular-nums">{formatSize(r.size)}</span>
                  </div>
                  {bad
                    ? <p className="text-xs text-danger truncate" title={friendlyError(r.error)}>{friendlyError(r.error)}</p>
                    : (
                      <div className="mt-1 h-1 w-full imp-d-bg-c rounded-full overflow-hidden" aria-hidden="true">
                        <div className={[
                          'h-full rounded-full transition-all duration-300 motion-reduce:transition-none',
                          ok ? 'w-full bg-success' : 'w-2/3 imp-d-bg-a animate-pulse motion-reduce:animate-none',
                        ].join(' ')} />
                      </div>
                    )}
                </div>
                <span className="shrink-0" title={READABLE_STATUS[r.status]} aria-label={READABLE_STATUS[r.status]}>
                  {busy && <Loader2 className="w-4 h-4 imp-d-tx-a animate-spin motion-reduce:animate-none" />}
                  {ok && <CheckCircle2 className="w-4 h-4 text-success" />}
                  {bad && <XCircle className="w-4 h-4 text-danger" />}
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeRow(r.client_id); }}
                  aria-label={`Remove ${r.name}`}
                  className="icon-btn-sm button-ghost imp-touch-icon hover:text-danger shrink-0 focus-visible:ring-2 focus-visible:ring-focus/70 outline-none"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {view.length > 0 && (
        <div className="flex items-center justify-between text-xs imp-d-tx-m">
          <span>
            {view.length} file{view.length > 1 ? 's' : ''} · {formatSize(totalReadable)}
            {errored ? <span className="text-danger"> · {errored} failed</span> : null}
          </span>
          <button
            type="button" onClick={clearAll}
            className="imp-touch-target imp-d-tx-m imp-d-hv-tx rounded px-1.5 focus-visible:ring-2 focus-visible:ring-focus/70 outline-none"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};
