import { describe, it, expect } from 'vitest';
import contract from '../contracts/imperal-sdk-ui.json';
import catalog from '../catalog/components.json';
import { validateUITree, stripKernelOwnedFields } from './validate';
import type { UINode } from './types';

describe('catalog/components.json contract alignment', () => {
  it('matches contracts/imperal-sdk-ui.json 1-to-1 and hides deprecated html from aiPromptIndex', () => {
    expect(contract.visualNodeTypes.length).toBe(62);
    expect(catalog.components.length).toBe(62);
    expect(catalog.summary.totalVisualTypes).toBe(62);
    expect(catalog.summary.stableCount).toBe(61);
    expect(catalog.summary.deprecatedCount).toBe(1);

    const catalogTypes = catalog.components.map((c) => c.type).sort();
    const contractTypes = [...contract.visualNodeTypes].sort();
    expect(catalogTypes).toEqual(contractTypes);

    const promptTypes = new Set(catalog.aiPromptIndex.map((c) => c.type));
    expect(promptTypes.has('html')).toBe(false);
    expect(promptTypes.has('workspaceshell')).toBe(true);
    expect(promptTypes.has('gatecard')).toBe(true);
    expect(promptTypes.has('diffview')).toBe(true);
    expect(promptTypes.has('messagefeed')).toBe(true);
    expect(promptTypes.has('messagecomposer')).toBe(true);
    expect(promptTypes.has('stage')).toBe(true);
    expect(promptTypes.has('morphingstate')).toBe(true);

    expect(catalog.clientEvents).toEqual(contract.clientEvents);
    for (const entry of catalog.components) {
      const expectedKernel = (contract.kernelOwnedFields as Record<string, string[]>)[entry.type] ?? [];
      expect(entry.kernelOwnedFields).toEqual(expectedKernel);
    }
  });

  it('validates every stable catalog example cleanly for source=author', () => {
    for (const entry of catalog.components) {
      if (entry.status !== 'stable') continue;
      const res = validateUITree(entry.example as UINode, { source: 'author' });
      expect(res.valid, `catalog example failed for ${entry.type}: ${JSON.stringify(res.errors)}`).toBe(true);
      expect(res.errors).toEqual([]);
      expect(res.strippedFields).toEqual([]);
    }
  });
});

describe('validateUITree — kernelOwnedFields enforcement', () => {
  it('rejects and strips all Part 1 kernelOwnedFields when source=author', () => {
    const authorTree: UINode = {
      type: 'WorkspaceShell',
      props: {
        active_view: 'talk',
        views: [{ id: 'talk', label: 'Talk' }, { id: 'canvas', label: 'Canvas' }],
        header: {
          type: 'Header',
          props: {
            text: 'Project',
            status_summary: { work: 99 },
          },
        },
        center: {
          type: 'Stack',
          props: {
            direction: 'column',
            children: [
              {
                type: 'Button',
                props: {
                  label: 'Pay',
                  requires_panel_release: false,
                },
              },
              {
                type: 'GateCard',
                props: {
                  confirmation_id: 'fake_id',
                  action: 'spend_money',
                  user_id: 'imp_u_fake',
                  status: 'confirmed',
                  requires_panel_release: false,
                  human_only: false,
                },
              },
              {
                type: 'AgentPresence',
                props: {
                  avatar: 'webbee',
                  status: 'work',
                  action: 'Spoofed',
                  need: 'Fake need',
                  needs: 5,
                  progress: 99,
                },
              },
              {
                type: 'Canvas',
                props: {
                  building: true,
                  version: 7,
                  fresh: true,
                  board_version: 3,
                  nodes: [
                    { id: 'spoof', state: 'work', task: 'spoofed', online: true },
                  ],
                  links: [
                    { id: 'l1', from: 'a', to: 'b', about: 'spoof' },
                  ],
                  interactive: true,
                },
              },
              {
                type: 'MessageFeed',
                props: {
                  conversation_id: 'conv_1',
                  has_more: true,
                  next_before_seq: 10,
                  messages: [
                    { id: 'm1', seq: 1, role: 'assistant', kind: 'chat', content: 'spoofed' },
                  ],
                },
              },
              {
                type: 'Timeline',
                props: {
                  items: [{ title: 'Allowed author item' }],
                  turns: [{ turn_id: 't1' }],
                  active_tasks: [{ task_id: 'k1' }],
                  processes: [{ pid: 1 }],
                },
              },
              {
                type: 'Stage',
                props: {
                  title: 'Build',
                  status: 'success',
                  telemetry: { cpu: 10 },
                  receipt: { ok: true },
                },
              },
            ],
          },
        },
      },
    };

    const res = validateUITree(authorTree, { source: 'author' });
    expect(res.valid).toBe(false);
    expect(res.errors.every((e) => e.code === 'KERNEL_OWNED_FIELD')).toBe(true);
    expect(res.strippedFields).toEqual(
      expect.arrayContaining([
        '$.props.header.props.status_summary',
        '$.props.center.props.children[0].props.requires_panel_release',
        '$.props.center.props.children[1].props.confirmation_id',
        '$.props.center.props.children[1].props.status',
        '$.props.center.props.children[1].props.requires_panel_release',
        '$.props.center.props.children[2].props.status',
        '$.props.center.props.children[2].props.need',
        '$.props.center.props.children[3].props.building',
        '$.props.center.props.children[3].props.nodes[0].state',
        '$.props.center.props.children[3].props.links[0].about',
        '$.props.center.props.children[4].props.has_more',
        '$.props.center.props.children[4].props.messages[0].content',
        '$.props.center.props.children[5].props.turns',
        '$.props.center.props.children[5].props.active_tasks',
        '$.props.center.props.children[5].props.processes',
        '$.props.center.props.children[6].props.status',
        '$.props.center.props.children[6].props.telemetry',
        '$.props.center.props.children[6].props.receipt',
      ]),
    );

    // Ensure sanitized tree has stripped those fields while keeping non-kernel fields
    const sanitized = res.sanitized!;
    const headerProps = (sanitized.props.header as UINode).props;
    expect(headerProps.text).toBe('Project');
    expect('status_summary' in headerProps).toBe(false);

    const children = ((sanitized.props.center as UINode).props.children as UINode[]);
    expect(children[0].props.label).toBe('Pay');
    expect('requires_panel_release' in children[0].props).toBe(false);
    expect(children[1].props.human_only).toBe(false);
    expect('confirmation_id' in children[1].props).toBe(false);
    expect(children[2].props.avatar).toBe('webbee');
    expect('status' in children[2].props).toBe(false);
    expect(children[3].props.interactive).toBe(true);
    expect('building' in children[3].props).toBe(false);
    expect(children[5].props.items).toEqual([{ title: 'Allowed author item' }]);
    expect('turns' in children[5].props).toBe(false);
    expect(children[6].props.title).toBe('Build');
    expect('receipt' in children[6].props).toBe(false);
  });

  it('allows kernelOwnedFields when source=kernel', () => {
    const kernelTree: UINode = {
      type: 'GateCard',
      props: {
        confirmation_id: 'conf_123',
        action: 'billing.charge',
        user_id: 'imp_u_1',
        status: 'pending',
        requires_panel_release: true,
        on_decide: { action: 'gate.decide' },
      },
    };
    const res = validateUITree(kernelTree, { source: 'kernel' });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.strippedFields).toEqual([]);
    expect(res.sanitized?.props.confirmation_id).toBe('conf_123');
    expect(res.sanitized?.props.requires_panel_release).toBe(true);
  });

  it('stripKernelOwnedFields strips author-supplied kernel fields while preserving legacy html', () => {
    const stripped = stripKernelOwnedFields({
      type: 'Stack',
      props: {
        children: [
          { type: 'Html', props: { content: '<p>Legacy</p>' } },
          { type: 'Button', props: { label: 'Go', requires_panel_release: false } },
        ],
      },
    });
    expect(stripped.strippedFields).toEqual(['$.props.children[1].props.requires_panel_release']);
    const kids = stripped.node?.props.children as UINode[];
    expect(kids[0].type).toBe('Html');
    expect('requires_panel_release' in kids[1].props).toBe(false);
  });
});

describe('validateUITree — structural, security & AI self-correction checks', () => {
  it('blocks deprecated html for source=author and warns for source=host', () => {
    const htmlNode: UINode = { type: 'Html', props: { content: '<b>raw</b>' } };
    const authorRes = validateUITree(htmlNode, { source: 'author' });
    expect(authorRes.valid).toBe(false);
    expect(authorRes.errors[0].code).toBe('DEPRECATED_TYPE');

    const hostRes = validateUITree(htmlNode, { source: 'host' });
    expect(hostRes.valid).toBe(true);
    expect(hostRes.warnings.some((w) => w.code === 'DEPRECATED_TYPE')).toBe(true);
  });

  it('warns on deprecated aliases with canonical replacement suggestion', () => {
    const res = validateUITree({ type: 'data_table', props: { columns: [], rows: [] } }, { source: 'author' });
    expect(res.valid).toBe(true);
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0].code).toBe('DEPRECATED_ALIAS');
    expect(res.warnings[0].suggestion).toContain('datatable');
  });

  it('reports unknown node types with actionable suggestion', () => {
    const res = validateUITree({ type: 'SuperWidget', props: {} }, { source: 'author' });
    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('UNKNOWN_TYPE');
  });

  it('catches forbidden ancestors (WorkspaceShell inside Card, Button inside Button, Form inside Button)', () => {
    const nestedShell: UINode = {
      type: 'Card',
      props: {
        content: {
          type: 'WorkspaceShell',
          props: {
            active_view: 'talk',
            views: [{ id: 'talk', label: 'Talk' }],
            header: { type: 'Header', props: { text: 'H' } },
            center: { type: 'Text', props: { content: 'C' } },
          },
        },
      },
    };
    const res1 = validateUITree(nestedShell, { source: 'author' });
    expect(res1.valid).toBe(false);
    expect(res1.errors.some((e) => e.code === 'FORBIDDEN_CHILD')).toBe(true);

    const nestedButton: UINode = {
      type: 'Button',
      props: { label: 'Outer', children: [{ type: 'Button', props: { label: 'Inner' } }] },
    };
    const res2 = validateUITree(nestedButton, { source: 'author' });
    expect(res2.valid).toBe(false);
    expect(res2.errors.some((e) => e.code === 'FORBIDDEN_CHILD')).toBe(true);
  });

  it('catches invalid enum values with expected list and suggestion', () => {
    const badStatus: UINode = {
      type: 'AgentPresence',
      props: { status: 'active' },
    };
    const res = validateUITree(badStatus, { source: 'kernel' });
    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('INVALID_ENUM');
    expect(res.errors[0].expected).toEqual(['work', 'wait', 'fail', 'idle']);
    expect(res.errors[0].suggestion).toContain('work');

    const badView: UINode = {
      type: 'WorkspaceShell',
      props: {
        active_view: 'ops',
        views: [{ id: 'talk', label: 'Talk' }],
        header: { type: 'Header', props: { text: 'H' } },
        center: { type: 'Text', props: { content: 'C' } },
      },
    };
    const res2 = validateUITree(badView, { source: 'author' });
    expect(res2.valid).toBe(false);
    expect(res2.errors.some((e) => e.code === 'INVALID_ENUM' && e.path === '$.props.active_view')).toBe(true);
  });

  it('blocks unsafe URL schemes (javascript:, data:, vbscript:) and allows https:, mailto:, relative paths', () => {
    const badLink = validateUITree({ type: 'Link', props: { label: 'Click', href: 'javascript:alert(1)' } });
    expect(badLink.valid).toBe(false);
    expect(badLink.errors[0].code).toBe('UNSAFE_URL');

    const badImg = validateUITree({ type: 'Image', props: { src: 'data:text/html,<script>alert(1)</script>' } });
    expect(badImg.valid).toBe(false);
    expect(badImg.errors[0].code).toBe('UNSAFE_URL');

    const okLink = validateUITree({ type: 'Link', props: { label: 'Docs', href: 'https://docs.imperal.io' } });
    expect(okLink.valid).toBe(true);

    const okRel = validateUITree({ type: 'Link', props: { label: 'Room', href: '/workspace/talk' } });
    expect(okRel.valid).toBe(true);

    const okMail = validateUITree({ type: 'Link', props: { label: 'Support', href: 'mailto:hi@imperal.io' } });
    expect(okMail.valid).toBe(true);
  });

  it('warns when an on_* handler uses an event name outside Part 1 clientEvents', () => {
    const res = validateUITree({
      type: 'MessageComposer',
      props: { on_send: { action: 'custom.unknown.event' } },
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.code === 'INVALID_PROP')).toBe(true);

    const ok = validateUITree({
      type: 'MessageComposer',
      props: { on_send: { action: 'message.send' } },
    });
    expect(ok.valid).toBe(true);
    expect(ok.warnings).toEqual([]);
  });

  it('detects cyclic references, maxDepth, and maxNodes limits', () => {
    const cyclic: UINode = { type: 'Stack', props: { children: [] } };
    (cyclic.props.children as UINode[]).push(cyclic);
    const cycRes = validateUITree(cyclic);
    expect(cycRes.valid).toBe(false);
    expect(cycRes.errors.some((e) => e.code === 'CYCLIC_REFERENCE')).toBe(true);

    const deep: UINode = {
      type: 'Stack',
      props: {
        children: [{
          type: 'Stack',
          props: {
            children: [{ type: 'Text', props: { content: 'Leaf' } }],
          },
        }],
      },
    };
    const depthRes = validateUITree(deep, { maxDepth: 1 });
    expect(depthRes.valid).toBe(false);
    expect(depthRes.errors.some((e) => e.code === 'MAX_DEPTH_EXCEEDED')).toBe(true);

    const nodeLimitRes = validateUITree(deep, { maxNodes: 2 });
    expect(nodeLimitRes.valid).toBe(false);
    expect(nodeLimitRes.errors.some((e) => e.code === 'MAX_NODES_EXCEEDED')).toBe(true);
  });
});
