'use client';

import React from 'react';
import { AlertTriangle, FileCode2 } from 'lucide-react';
import type { UIComponent } from '../types';
import { useImperalUI } from '../ImperalUIProvider';

export interface DiffLine {
  kind: 'context' | 'add' | 'del';
  old_line?: number;
  new_line?: number;
  text: string;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface DiffViewProps {
  path: string;
  language?: string;
  additions?: number;
  deletions?: number;
  truncated?: boolean;
  hunks: DiffHunk[];
}

export const DDiffView: UIComponent = ({ node }) => {
  const ui = useImperalUI();
  const isRu = ui.locale.toLowerCase().startsWith('ru');
  const {
    path,
    language,
    additions,
    deletions,
    truncated = false,
    hunks: rawHunks = [],
  } = node.props as unknown as DiffViewProps;

  const hunks = Array.isArray(rawHunks) ? rawHunks : [];

  const computedAdditions =
    typeof additions === 'number'
      ? additions
      : hunks.reduce(
          (acc, h) => acc + (Array.isArray(h.lines) ? h.lines.filter((l) => l.kind === 'add').length : 0),
          0,
        );
  const computedDeletions =
    typeof deletions === 'number'
      ? deletions
      : hunks.reduce(
          (acc, h) => acc + (Array.isArray(h.lines) ? h.lines.filter((l) => l.kind === 'del').length : 0),
          0,
        );

  return (
    <section
      data-testid="diffview"
      data-truncated={String(Boolean(truncated))}
      aria-label={isRu ? `Изменения в файле ${path}` : `Diff for ${path}`}
      className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] text-[var(--imp-color-text)]"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-2)] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 className="h-4 w-4 shrink-0 text-[var(--imp-color-text-muted)]" aria-hidden="true" />
          <span
            data-testid="diffview-path"
            className="truncate font-mono text-xs font-medium text-[var(--imp-color-text)]"
            title={path}
          >
            {path}
          </span>
          {language && (
            <span className="rounded border border-[var(--imp-color-border-card)] bg-[var(--imp-color-surface-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--imp-color-text-muted)]">
              {language}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span
            data-testid="diffview-additions"
            className="font-semibold text-[var(--imp-diff-add-ink)]"
          >
            +{computedAdditions}
          </span>
          <span
            data-testid="diffview-deletions"
            className="font-semibold text-[var(--imp-diff-del-ink)]"
          >
            -{computedDeletions}
          </span>
        </div>
      </header>

      {hunks.length === 0 ? (
        <div
          data-testid="diffview-empty"
          className="px-4 py-6 text-center text-xs text-[var(--imp-color-text-muted)]"
        >
          {isRu ? 'Изменений строк нет.' : 'No line changes.'}
        </div>
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 font-mono text-xs leading-5">
            <tbody>
              {hunks.map((hunk, hunkIdx) => (
                <React.Fragment key={`hunk-${hunkIdx}`}>
                  <tr className="border-y border-[var(--imp-color-border-card)] bg-[var(--imp-diff-hunk-bg)] text-[var(--imp-diff-hunk-ink)]">
                    <td colSpan={4} className="px-3 py-1 text-[11px]">
                      {hunk.header}
                    </td>
                  </tr>
                  {(Array.isArray(hunk.lines) ? hunk.lines : []).map((line, lineIdx) => {
                    const isAdd = line.kind === 'add';
                    const isDel = line.kind === 'del';
                    const rowClass = isAdd
                      ? 'bg-[var(--imp-diff-add-bg)]'
                      : isDel
                        ? 'bg-[var(--imp-diff-del-bg)]'
                        : '';
                    const sign = isAdd ? '+' : isDel ? '-' : ' ';
                    const signColor = isAdd
                      ? 'text-[var(--imp-diff-add-ink)]'
                      : isDel
                        ? 'text-[var(--imp-diff-del-ink)]'
                        : 'text-[var(--imp-color-text-muted)]';

                    return (
                      <tr
                        key={`hunk-${hunkIdx}-line-${lineIdx}`}
                        data-diff-kind={line.kind}
                        className={rowClass}
                      >
                        <td className="w-10 select-none border-r border-[var(--imp-color-border-subtle)] px-2 py-0.5 text-right text-[11px] tabular-nums text-[var(--imp-color-text-muted)]">
                          {line.old_line ?? ''}
                        </td>
                        <td className="w-10 select-none border-r border-[var(--imp-color-border-subtle)] px-2 py-0.5 text-right text-[11px] tabular-nums text-[var(--imp-color-text-muted)]">
                          {line.new_line ?? ''}
                        </td>
                        <td className={`w-5 select-none px-1.5 py-0.5 text-center font-semibold ${signColor}`}>
                          {sign}
                        </td>
                        <td className="whitespace-pre px-2 py-0.5 text-[var(--imp-color-text)]">
                          {line.text}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {truncated && (
        <footer
          data-testid="diffview-truncated"
          className="flex items-center gap-1.5 border-t border-[var(--imp-color-border-card)] bg-[var(--imp-status-wait-bg)] px-3.5 py-2 text-xs text-[var(--imp-status-wait-ink)]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {isRu
              ? 'Дифф показан частично: оставшиеся строки обрезаны для экономии места.'
              : 'Diff truncated: remaining lines were omitted.'}
          </span>
        </footer>
      )}
    </section>
  );
};
