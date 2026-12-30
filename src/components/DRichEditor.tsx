'use client';

import { useCallback, useContext, useEffect, useId, useRef } from 'react';
import { useEditor, EditorContent, Extension } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import type { UIComponent, UIAction } from '../types';
import { FormContext } from './DForm';
import { Field } from './primitives';

// ── Toolbar helpers ──────────────────────────────────────────────────────────

function ToolbarBtn({
  children, active, onClick, title,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={[
        'imp-touch-icon inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-md px-2 py-1 text-xs transition-colors focus-ring',
        active
          ? 'imp-d-bg-sel imp-d-tx-act'
          : 'imp-d-tx-m imp-d-hv-tx imp-d-hv-bg',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-px h-4 imp-d-bg-bd mx-1 flex-shrink-0" />;
}

// ── Main component ───────────────────────────────────────────────────────────

export const DRichEditor: UIComponent = ({ node, onAction }) => {
  const form = useContext(FormContext);
  const {
    content: initContent = '',
    placeholder = 'Start writing...',
    on_save,
    on_change,
    param_name = 'content',
    toolbar = true,
    label,
    description,
    error,
    required = false,
  } = node.props as {
    content?: string;
    placeholder?: string;
    on_save?: UIAction;
    on_change?: UIAction;
    param_name?: string;
    toolbar?: boolean;
    label?: string;
    description?: string;
    error?: string;
    required?: boolean;
  };

  // A contenteditable is not a labelable element, so the association is made
  // with aria-labelledby against the Field's own <label> instead of for/id.
  const labelId = useId();
  const controlId = useId();
  const descriptionId = description ? `${controlId}-description` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  // Debounce timer for on_change
  const changeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fire on_change action (debounced 500ms)
  const fireChange = useCallback((html: string) => {
    if (!on_change || !onAction) return;
    if (changeTimer.current) clearTimeout(changeTimer.current);
    changeTimer.current = setTimeout(() => {
      onAction({
        ...on_change,
        params: { ...(on_change.params || {}), [param_name]: html },
      });
    }, 500);
  }, [on_change, onAction, param_name]);

  // Ctrl+S / Cmd+S keyboard shortcut extension
  const SaveShortcut = Extension.create({
    name: 'saveShortcut',
    addKeyboardShortcuts() {
      return {
        'Mod-s': () => {
          if (on_save && onAction) {
            const html = this.editor.getHTML();
            onAction({
              ...on_save,
              params: { ...(on_save.params || {}), [param_name]: html },
            });
          }
          return true; // prevent browser save dialog
        },
      };
    },
  });

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
      SaveShortcut,
    ],
    content: initContent,
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none imp-d-tx focus:outline-none min-h-[7.5rem] px-3 py-2',
        role: 'textbox',
        'aria-multiline': 'true',
        id: controlId,
        ...(label ? { 'aria-labelledby': labelId } : {}),
        ...(descriptionId || errorId
          ? { 'aria-describedby': [descriptionId, errorId].filter(Boolean).join(' ') }
          : {}),
        ...(error ? { 'aria-invalid': 'true' } : {}),
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      // In form mode: keep form state in sync
      if (form) {
        form.setField(param_name, html);
      }
      // Fire on_change action (debounced)
      fireChange(html);
    },
  });

  // Sync initial content into form if inside a Form
  useEffect(() => {
    if (form && initContent) {
      form.setField(param_name, initContent);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external content changes from a form reset or a refreshed declarative payload.
  useEffect(() => {
    if (!editor) return;
    const external = form ? form.values[param_name] as string | undefined : initContent;
    if (external !== undefined && external !== editor.getHTML()) {
      editor.commands.setContent(external, { emitUpdate: false });
    }
  }, [editor, form, form?.values[param_name], initContent, param_name]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (changeTimer.current) clearTimeout(changeTimer.current);
    };
  }, []);

  return (
    <Field label={label} labelId={labelId} controlId={controlId} description={description} error={error} required={required}>{() => (
    <div className="surface imp-d-well flex flex-col overflow-hidden focus-within:outline focus-within:outline-2 focus-within:outline-[var(--imp-color-focus-ring)] focus-within:outline-offset-2">
      {/* Toolbar */}
      {toolbar && editor && (
        <div className="flex items-center flex-nowrap overflow-x-auto overscroll-x-contain gap-0.5 px-2 py-1.5 border-b imp-d-bd imp-d-bg-s">
          <ToolbarBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
            <span className="font-bold">B</span>
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
            <span className="italic">I</span>
          </ToolbarBtn>
          <ToolbarDivider />
          <ToolbarBtn active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">
            H1
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">
            H2
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3">
            H3
          </ToolbarBtn>
          <ToolbarDivider />
          <ToolbarBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeWidth={2} d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Ordered list">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeWidth={2} d="M8 6h13M8 12h13M8 18h13" />
              <text x="1" y="8" fontSize="7" fill="currentColor" stroke="none">1</text>
              <text x="1" y="14" fontSize="7" fill="currentColor" stroke="none">2</text>
              <text x="1" y="20" fontSize="7" fill="currentColor" stroke="none">3</text>
            </svg>
          </ToolbarBtn>
          <ToolbarDivider />
          <ToolbarBtn active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} title="Inline code">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </ToolbarBtn>
          <ToolbarBtn active={false} onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal rule">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeWidth={2} d="M3 12h18" />
            </svg>
          </ToolbarBtn>
          {on_save && (
            <>
              <ToolbarDivider />
              <ToolbarBtn
                active={false}
                onClick={() => {
                  if (onAction && on_save) {
                    onAction({
                      ...on_save,
                      params: { ...(on_save.params || {}), [param_name]: editor.getHTML() },
                    });
                  }
                }}
                title="Save (Ctrl+S)"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
              </ToolbarBtn>
            </>
          )}
        </div>
      )}

      {/* Editor content */}
      <EditorContent editor={editor} />
    </div>
    )}</Field>
  );
};
