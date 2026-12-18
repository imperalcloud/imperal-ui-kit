import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyMessage } from '../lib/copyMessage';
import { tx } from '../lib/i18n';

/** the shape of a message action without its colour: a 24 px high ghost button, no frame, no shadow, no panel */
export const MESSAGE_ACTION_BASE = 'inline-flex h-6 items-center gap-1 rounded-md px-1 text-2xs leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus';
/** the quiet look of a message action: a 14 px ghost icon in the subtle text colour, the body colour on hover */
export const MESSAGE_ACTION = `${MESSAGE_ACTION_BASE} text-subtle hover:text-body`;

/**
 * Copy one message (owner 12-18): the answer as clean HTML and plain text, the person's own line as plain text only.
 * The icon turns into a check and "Copied" for 1.5 s, read out politely.
 */
export const CopyMessageButton: React.FC<{
  /** the message's own words: Markdown for an answer, plain text for the person */
  content: string;
  plainOnly?: boolean;
  className?: string;
}> = ({ content, plainOnly, className }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const label = tx('chatBubble.copy');
  return (
    <button
      type="button"
      data-action="copy"
      onClick={() => {
        void copyMessage(content, { plainOnly }).then((ok) => {
          if (!ok) return;
          setCopied(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setCopied(false), 1500);
        });
      }}
      className={className ? `${MESSAGE_ACTION} ${className}` : MESSAGE_ACTION}
      title={label}
      aria-label={label}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      <span aria-live="polite">{copied ? tx('chat.copied') : ''}</span>
    </button>
  );
};
