import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Copy that pastes clean (owner 12-18: "the cleanest and best in the world"). A message is copied from its own words,
 * never from the page: the HTML is drawn from the Markdown by the same renderer the chat uses, in a detached element,
 * so hover tools, buttons, app classes and the kernel's claim marks never reach the clipboard.
 */

/** The kernel's claim marks ([L1 read], [L3 checked], [unchecked]) are for the kernel's own check, not for reading
 *  (owner 12-06: no kernel debug on chat surfaces) - the check is the one word under the answer. */
export function withoutClaimMarks(text: string): string {
  return text.replace(/ ?\[(?:L[1-4] (?:read|done|checked|live)|unchecked)\]/g, '');
}

/** the plain text of a message: its Markdown without claim marks, with \n line ends, trimmed */
export function messageClipboardText(markdown: string): string {
  return withoutClaimMarks(markdown || '').replace(/\r\n?/g, '\n').trim();
}

const DROP = 'button,svg,script,style,input,textarea,select,iframe,object,embed,noscript,template';
const KEEP_ATTR: Record<string, string[]> = { a: ['href', 'title'], img: ['src', 'alt', 'title'], ol: ['start'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan'] };

/** the HTML of a message for the clipboard: headings, lists, links, bold, italic, code, tables - and no class, data-*,
 *  style or control of the app. Returns '' where there is no DOM to draw in. */
export function messageClipboardHtml(markdown: string): string {
  const text = messageClipboardText(markdown);
  if (!text || typeof document === 'undefined') return '';
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>));
    host.querySelectorAll(DROP).forEach((el) => el.remove());
    host.querySelectorAll('*').forEach((el) => {
      const keep = KEEP_ATTR[el.tagName.toLowerCase()] ?? [];
      for (const attr of Array.from(el.attributes)) {
        const href = attr.name === 'href' || attr.name === 'src';
        if (!keep.includes(attr.name) || (href && /^\s*javascript:/i.test(attr.value))) el.removeAttribute(attr.name);
      }
    });
    return host.innerHTML.trim();
  } catch {
    return '';
  } finally {
    root.unmount();
  }
}

export interface CopyMessageOptions {
  /** the person's own message: plain text only (no HTML flavour) */
  plainOnly?: boolean;
}

function copyByCommand(plain: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false;
  const area = document.createElement('textarea');
  area.value = plain;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/**
 * Copy one message: one ClipboardItem with text/html and text/plain, so a rich editor gets headings, lists, links and
 * tables and a plain field gets clean text. Where ClipboardItem or clipboard.write is missing (or refused) the plain
 * text is written alone. Resolves true when something reached the clipboard.
 */
export async function copyMessage(markdown: string, options: CopyMessageOptions = {}): Promise<boolean> {
  const plain = messageClipboardText(markdown);
  if (!plain) return false;
  const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (!options.plainOnly && clip && typeof clip.write === 'function' && typeof ClipboardItem !== 'undefined') {
    const html = messageClipboardHtml(markdown);
    if (html) {
      try {
        await clip.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          }),
        ]);
        return true;
      } catch {
        /* refused or unsupported type: the plain text below */
      }
    }
  }
  if (clip && typeof clip.writeText === 'function') {
    try {
      await clip.writeText(plain);
      return true;
    } catch {
      /* no permission: the old command below */
    }
  }
  return copyByCommand(plain);
}
