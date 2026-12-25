import React, { useState } from 'react';
import { ArrowUpRight, Bot, Cog } from 'lucide-react';
import { UiMarkdown } from '../lib/ui-helpers';
import { parseAgentMessage } from '../lib/agentMessage';
import { ANSWER_COLUMN, AVATAR_GUTTER, MESSAGE_TEXT } from './chatLayout';
import { IdChip } from './IdChip';
import { CopyMessageButton } from './CopyMessageButton';
import { tx } from '../lib/i18n';

/**
 * A message between agents, in Webbee's column like her answers (owner 12-13: incoming ones were heavy blue cards,
 * outgoing ones a grey line with the delivery receipt). Incoming: who, topic, the body. Outgoing (direction "out"):
 * Webbee's own message to `to`. Never the person's bubble. The person sees every agent's message (owner 12-14) - in
 * the answer column, a long one folded to its start; the session id only on hover, the models' own reminder that
 * agent words approve nothing is not shown (it is for the models, not for people).
 */
export const AgentMessageCard: React.FC<{
  content: string;
  time?: string;
  direction?: 'in' | 'out';
  to?: string;
}> = ({ content, time, direction = 'in', to }) => {
  const out = direction === 'out';
  const m = out ? { kind: 'agent', who: to || '', session: '', about: '', body: content } : parseAgentMessage(content);
  const isJob = m.kind === 'job';
  const Icon = out ? ArrowUpRight : isJob ? Cog : Bot;
  const label = out
    ? tx('agentMessageCard.webbee_agent')
    : isJob ? (tx('agentMessageCard.job')) : tx('agentMessageCard.agent');
  const long = (m.body || '').length > 700;
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full min-w-0 max-w-full justify-start">
      <div className={AVATAR_GUTTER} aria-hidden="true" />
      <div
        data-testid={out ? 'agent-message-out' : 'agent-message-card'}
        className={`group ${ANSWER_COLUMN} max-w-full overflow-hidden rounded-2xl rounded-bl-sm border border-hair bg-panel/70 px-3.5 py-2.5 select-text`}
      >
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-2xs min-w-0 max-w-full text-muted">
          <Icon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="font-semibold text-body shrink-0">{label}</span>
          {(isJob || m.who) && <span className="min-w-0 max-w-full truncate">· {isJob ? (tx('agentMessageCard.kernel')) : m.who}</span>}
          {/* the agent's id in plain sight, copied in one click - to paste into a share (owner 12-12, 12-14) */}
          {m.session && <IdChip id={m.session} className="shrink-0 max-w-full" />}
          {time && <span className="text-subtle shrink-0 ml-auto">{time}</span>}
        </div>
        {m.about && <div className="mt-0.5 text-2xs text-subtle truncate max-w-full" title={m.about}>{m.about}</div>}
        <div className={`mt-1 min-w-0 max-w-full overflow-x-hidden ${MESSAGE_TEXT} text-body ${long && !open ? 'max-h-40 overflow-hidden [mask-image:linear-gradient(to_bottom,black_70%,transparent)]' : ''}`}>
          {m.body ? (
            <UiMarkdown content={m.body} />
          ) : (
            <span className="text-subtle">{tx('agentMessageCard.empty_message')}</span>
          )}
        </div>
        {/* 12-18: copy at the bottom, like every message - clean HTML and plain text (copyMessage) */}
        <div className="mt-1 flex h-6 items-center gap-2">
          {m.body && (
            <CopyMessageButton
              content={m.body}
              className="-ml-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
            />
          )}
          {long && (
            <button type="button" onClick={() => setOpen((v) => !v)} className="text-2xs font-medium text-primary hover:underline">
              {open ? (tx('agentMessageCard.show_less')) : tx('agentMessageCard.show_all')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
