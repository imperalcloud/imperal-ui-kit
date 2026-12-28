'use client';
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useImperalUI } from '../ImperalUIProvider';

export interface CodeBlockLabels {
  plainText?: string;
  wrap?: string;
  wrapTitle?: string;
  copy?: string;
  copied?: string;
  copyTitle?: string;
  pin?: string;
  pinned?: string;
  pinTitle?: string;
  unpinTitle?: string;
}

export interface CodeBlockProps {
  language?: string;
  filename?: string;
  labels?: CodeBlockLabels;
  children: string;
}

const LANG_LABELS: Record<string, string> = {
  css: 'CSS',
  scss: 'SCSS',
  ts: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  jsx: 'JSX',
  json: 'JSON',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  zsh: 'Shell',
  html: 'HTML',
  xml: 'XML',
  md: 'Markdown',
  markdown: 'Markdown',
  py: 'Python',
  python: 'Python',
  rs: 'Rust',
  rust: 'Rust',
  go: 'Go',
  sql: 'SQL',
  yaml: 'YAML',
  yml: 'YAML',
  toml: 'TOML',
  diff: 'Diff',
};

function formatLangLabel(lang?: string): string {
  if (!lang) return 'Plain text';
  const key = lang.trim().toLowerCase();
  return LANG_LABELS[key] ?? (key.length <= 4 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1));
}

interface CodeToken {
  text: string;
  cls?: string;
}

/** Exact 4173 Notion Dark Mode tokenizer (highlightNotionCode) */
function tokenizeNotionCode(source: string, lang = ''): CodeToken[] {
  const key = (lang || '').toLowerCase();
  const patterns = {
    css: /(?<com>\/\*[\s\S]*?\*\/)|(?<str>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<kw>@(?:media|supports|layer|keyframes|import|font-face|property)\b)|(?<var>--[a-zA-Z0-9_-]+)|(?<num>#(?:[0-9a-fA-F]{3,8})\b|-?\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|fr|deg)?\b)|(?<fn>\b(?:clamp|minmax|repeat|calc|var|min|max|rgb|rgba|hsl|url|linear-gradient)\b(?=\())|(?<prop>\b[a-z-]+(?=\s*:))|(?<pun>[{};:,()>])/g,
    tsx: /(?<com>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<str>`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<kw>\b(?:import|export|from|default|const|let|var|function|return|type|interface|extends|async|await|if|else|for|of|in|new|true|false|null|undefined|as|readonly)\b)|(?<tag><\/?[A-Za-z][A-Za-z0-9.-]*|\/>)|(?<attr>\b[a-zA-Z_:][a-zA-Z0-9_:-]*(?==))|(?<fn>\b[A-Za-z_$][A-Za-z0-9_$]*(?=\s*\())|(?<num>\b\d+(?:\.\d+)?\b)|(?<pun>[{}()[\];,.:?=>])/g,
    json: /(?<prop>"(?:\\.|[^"\\])*"(?=\s*:))|(?<str>"(?:\\.|[^"\\])*")|(?<kw>\b(?:true|false|null)\b)|(?<num>-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(?<pun>[{}[\]:,])/g,
    bash: /(?<com>#[^\n]*)|(?<str>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<kw>\b(?:curl|npx|npm|pnpm|node|git|lighthouse|if|then|fi|for|do|done|echo|export|set)\b)|(?<var>\$[A-Za-z0-9_{}]+)|(?<prop>\s--?[a-zA-Z0-9-]+)|(?<num>\b\d+(?:\.\d+)?\b)|(?<pun>[|&;><])/g,
  };
  const rx =
    key === 'css' || key === 'scss'
      ? patterns.css
      : key === 'json'
        ? patterns.json
        : key === 'bash' || key === 'sh' || key === 'shell' || key === 'zsh'
          ? patterns.bash
          : patterns.tsx;

  rx.lastIndex = 0;
  const out: CodeToken[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const groupOrder = ['com', 'str', 'kw', 'var', 'tag', 'attr', 'fn', 'prop', 'num', 'pun'] as const;

  while ((m = rx.exec(source)) !== null) {
    if (m.index > last) {
      out.push({ text: source.slice(last, m.index) });
    }
    const groups = m.groups || {};
    let cls = '';
    for (const k of groupOrder) {
      if (groups[k] !== undefined) {
        cls = `tok-${k}`;
        break;
      }
    }
    out.push(cls ? { text: m[0], cls } : { text: m[0] });
    last = m.index + m[0].length;
    if (m[0].length === 0) {
      rx.lastIndex += 1;
    }
  }
  if (last < source.length) {
    out.push({ text: source.slice(last) });
  }
  return out;
}

function fallbackCopy(text: string) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  } catch {
    // ignore fallback copy errors
  }
}

export default function CodeBlock({ language, filename, labels, children }: CodeBlockProps) {
  const { locale } = useImperalUI();
  const isRu = locale.toLowerCase().startsWith('ru');
  const [wrapped, setWrapped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pinned, setPinned] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const wrapText = labels?.wrap ?? (isRu ? 'Перенос' : 'Wrap');
  const wrapTitle = labels?.wrapTitle ?? (isRu ? 'Перенос строк' : 'Toggle word wrap');
  const copyText = labels?.copy ?? (isRu ? 'Копировать' : 'Copy');
  const copiedText = labels?.copied ?? (isRu ? 'Скопировано' : 'Copied');
  const copyTitle = labels?.copyTitle ?? (isRu ? 'Скопировать код' : 'Copy code');
  const pinText = labels?.pin ?? (isRu ? 'Закрепить' : 'Pin');
  const pinnedText = labels?.pinned ?? (isRu ? 'Закреплено' : 'Pinned');
  const pinTitle = labels?.pinTitle ?? (isRu ? 'Закрепить блок кода' : 'Pin code block');
  const unpinTitle = labels?.unpinTitle ?? (isRu ? 'Открепить блок кода' : 'Unpin code block');

  const langLabel = useMemo(() => {
    if (!language || !language.trim()) {
      return labels?.plainText ?? (isRu ? 'Текст' : 'Plain text');
    }
    return formatLangLabel(language);
  }, [language, labels?.plainText, isRu]);
  const tokens = useMemo(() => tokenizeNotionCode(children, language || ''), [children, language]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const onDone = () => {
        setCopied(true);
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopied(false), 1400);
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard
          .writeText(children)
          .then(onDone)
          .catch(() => {
            fallbackCopy(children);
            onDone();
          });
      } else {
        fallbackCopy(children);
        onDone();
      }
    },
    [children]
  );

  const handleWrap = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setWrapped((v) => !v);
  }, []);

  const handlePin = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const next = !pinned;
      setPinned(next);
      const target = rootRef.current;
      if (target) {
        target.dispatchEvent(
          new CustomEvent('webbee:pin-code-block', {
            bubbles: true,
            detail: {
              code: children,
              lang: langLabel,
              filename: filename || '',
              pinned: next,
            },
          })
        );
      }
    },
    [children, filename, langLabel, pinned]
  );

  return (
    <div
      ref={rootRef}
      className={`imp-code-block chatCodeBlock w-full min-w-0 max-w-full${wrapped ? ' isWrapped' : ''}${pinned ? ' isPinnedBlock' : ''}`}
      data-code-lang={langLabel}
      data-code-file={filename || undefined}
      data-testid="chat-code-block"
    >
      <div className="chatCodeSurface">
        <div className="chatCodeHead">
          <div className="chatCodeLangWrap">
            <span className="chatCodeLang">
              <span>{langLabel}</span>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </span>
            {filename ? <span className="chatCodeFile">{filename}</span> : null}
          </div>

          <div className="chatCodeActions">
            <button
              type="button"
              className={`chatCodeBtn${wrapped ? ' isActive' : ''}`}
              title={wrapTitle}
              aria-label={wrapTitle}
              aria-pressed={wrapped}
              onClick={handleWrap}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M3 6h18M3 12h14a3 3 0 0 1 0 6h-4m0 0l2.5-2.5M13 18l2.5 2.5M3 18h5" />
              </svg>
              <span>{wrapText}</span>
            </button>

            <button
              type="button"
              className={`chatCodeBtn${copied ? ' copied' : ''}`}
              title={copyTitle}
              aria-label={copyTitle}
              onClick={handleCopy}
            >
              {copied ? (
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1ZM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                </svg>
              )}
              <span>{copied ? copiedText : copyText}</span>
            </button>

            <button
              type="button"
              className={`chatBlockPinBtn${pinned ? ' isPinned' : ''}`}
              title={pinned ? unpinTitle : pinTitle}
              aria-label={pinned ? unpinTitle : pinTitle}
              aria-pressed={pinned}
              onClick={handlePin}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M12 17v5" />
                <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
              </svg>
              <span>{pinned ? pinnedText : pinText}</span>
            </button>
          </div>
        </div>

        <pre className="chatCodePre">
          <code>
            {tokens.map((tok, i) =>
              tok.cls ? (
                <span key={i} className={tok.cls}>
                  {tok.text}
                </span>
              ) : (
                <React.Fragment key={i}>{tok.text}</React.Fragment>
              )
            )}
          </code>
        </pre>
      </div>
    </div>
  );
}
