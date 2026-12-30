import { describe, it, expect } from 'vitest';
import contract from '../contracts/imperal-sdk-ui.json';
import catalog from '../catalog/components.json';
import { validateUITree, stripKernelOwnedFields } from './validate';
import type { UINode } from './types';

describe('catalog/components.json contract alignment', () => {
  it('matches contracts/imperal-sdk-ui.json 1-to-1 and hides deprecated html from aiPromptIndex', () => {
    expect(contract.visualNodeTypes.length).toBe(65);
    expect(catalog.components.length).toBe(65);
    expect(catalog.summary.totalVisualTypes).toBe(65);
    expect(catalog.summary.stableCount).toBe(64);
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
    expect(promptTypes.has('modal')).toBe(true);
    expect(promptTypes.has('toast')).toBe(true);
    expect(promptTypes.has('deferred')).toBe(true);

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

    const shellInsideModal: UINode = {
      type: 'Modal',
      props: {
        title: 'Bad',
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
    const res3 = validateUITree(shellInsideModal, { source: 'author' });
    expect(res3.valid).toBe(false);
    expect(res3.errors.some((e) => e.code === 'FORBIDDEN_CHILD')).toBe(true);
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

  it('validates slideover.mode strictly against contract (modal | docked), rejecting dock', () => {
    expect(validateUITree({ type: 'SlideOver', props: { mode: 'modal' } }, { source: 'author' }).valid).toBe(true);
    expect(validateUITree({ type: 'SlideOver', props: { mode: 'docked' } }, { source: 'author' }).valid).toBe(true);
    const bad = validateUITree({ type: 'SlideOver', props: { mode: 'dock' } }, { source: 'author' });
    expect(bad.valid).toBe(false);
    expect(bad.errors[0].code).toBe('INVALID_ENUM');
    expect(bad.errors[0].expected).toEqual(['modal', 'docked']);
  });

  it('treats gatecard.status as free-form string without enum restriction (live gateway values like released or omitted)', () => {
    const waiting = validateUITree({
      type: 'GateCard',
      props: { confirmation_id: 'c1', action: 'ssh.restart', user_id: 'u1', requires_panel_release: false },
    }, { source: 'kernel' });
    expect(waiting.valid).toBe(true);

    const released = validateUITree({
      type: 'GateCard',
      props: { confirmation_id: 'c2', action: 'billing.charge', user_id: 'u1', status: 'released', requires_panel_release: true },
    }, { source: 'kernel' });
    expect(released.valid).toBe(true);

    const customStatus = validateUITree({
      type: 'GateCard',
      props: { confirmation_id: 'c3', action: 'billing.charge', user_id: 'u1', status: 'custom_gateway_state', requires_panel_release: false },
    }, { source: 'kernel' });
    expect(customStatus.valid).toBe(true);
  });

  it('validates messagefeed messages[].role and kind per contract v2.1 for kernel and strips them for author', () => {
    const validKernel = validateUITree({
      type: 'MessageFeed',
      props: {
        messages: [
          { id: 'm1', role: 'user', kind: 'request', content: 'Hi', ts: '2026-12-01T00:00:00Z' },
          { id: 'm2', role: 'assistant', kind: 'final', content: 'Hello', ts: '2026-12-01T00:00:01Z' },
          { id: 'm3', role: 'user', kind: 'tool', content: 'step', ts: '2026-12-01T00:00:02Z' },
          { id: 'm4', role: 'user', kind: 'note', content: 'note', ts: '2026-12-01T00:00:03Z' },
          { id: 'm5', role: 'user', kind: 'steer', content: 'steer', ts: '2026-12-01T00:00:04Z' },
          { id: 'm6', role: 'assistant', kind: 'agent', content: 'agent msg', ts: '2026-12-01T00:00:05Z' },
          { id: 'm7', role: 'user', content: 'panel chat without kind', ts: '2026-12-01T00:00:06Z' },
        ],
      },
    }, { source: 'kernel' });
    expect(validKernel.valid).toBe(true);
    expect(validKernel.errors).toEqual([]);

    const badKernel = validateUITree({
      type: 'MessageFeed',
      props: {
        messages: [
          { id: 'm1', role: 'system', kind: 'text', content: 'bad', ts: '2026-12-01T00:00:00Z' },
          { id: 'm2', role: 'assistant', kind: 'answer', content: 'no answer kind', ts: '2026-12-01T00:00:01Z' },
        ],
      },
    }, { source: 'kernel' });
    expect(badKernel.valid).toBe(false);
    expect(badKernel.errors.map((e) => e.path)).toEqual(
      expect.arrayContaining([
        '$.props.messages[0].role',
        '$.props.messages[0].kind',
        '$.props.messages[1].kind',
      ]),
    );
  });

  it('blocks unsafe URL schemes (http://, protocol-relative //, /\\, whitespace/mixed-case javascript:, data:, vbscript:) and allows https:, mailto:, single-slash routes', () => {
    const unsafeUrls = [
      'http://insecure.example/x',
      '//evil.example/x',
      '/\\evil.example',
      ' javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
    ];
    for (const url of unsafeUrls) {
      const res = validateUITree({ type: 'Link', props: { label: 'Click', href: url } });
      expect(res.valid, `expected unsafe URL to fail: ${url}`).toBe(false);
      expect(res.errors[0].code, `expected UNSAFE_URL for: ${url}`).toBe('UNSAFE_URL');
    }

    const badImg = validateUITree({ type: 'Image', props: { src: 'data:text/html,<script>alert(1)</script>' } });
    expect(badImg.valid).toBe(false);
    expect(badImg.errors[0].code).toBe('UNSAFE_URL');

    const okUrls = [
      'https://docs.imperal.io',
      '/workspace/talk',
      'mailto:hi@imperal.io',
      '#section-1',
      './relative',
      '../parent',
    ];
    for (const url of okUrls) {
      const res = validateUITree({ type: 'Link', props: { label: 'Safe', href: url } });
      expect(res.valid, `expected safe URL to pass: ${url}`).toBe(true);
    }
  });

  it('validates all 3 Part 1 reference examples from room-nodes-contract-v2.md (kernel passes with 0 errors; author strips exact kernelOwnedFields)', async () => {
    const fs = await import('node:fs');
    const mdUrl = new URL('../../phase0/room-nodes-contract-v2.md', import.meta.url);
    if (!fs.existsSync(mdUrl)) return;
    const md = fs.readFileSync(mdUrl, 'utf8');
    const s15 = md.indexOf('## 1.5.');
    const s2 = md.indexOf('# ЧАСТЬ 2.');
    const block = md.slice(s15, s2);
    const jsonBlocks = [...block.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]) as UINode);
    expect(jsonBlocks).toHaveLength(3);

    // 1. Every reference example passes validateUITree with source='kernel' and 0 errors
    for (let i = 0; i < jsonBlocks.length; i++) {
      const res = validateUITree(jsonBlocks[i], { source: 'kernel' });
      expect(res.errors, `Example ${i + 1} failed kernel validation: ${JSON.stringify(res.errors)}`).toEqual([]);
      expect(res.valid).toBe(true);
      expect(res.strippedFields).toEqual([]);
    }

    // 2. Same examples with source='author' strip kernelOwnedFields and raise only KERNEL_OWNED_FIELD errors
    const ex1Author = validateUITree(jsonBlocks[0], { source: 'author' });
    expect(ex1Author.valid).toBe(false);
    expect(ex1Author.errors.every((e) => e.code === 'KERNEL_OWNED_FIELD')).toBe(true);
    expect(ex1Author.strippedFields).toEqual(
      expect.arrayContaining([
        '$.props.header.props.status_summary',
        '$.props.center.props.building',
        '$.props.center.props.version',
        '$.props.center.props.board_version',
        '$.props.center.props.nodes[0].state',
        '$.props.center.props.links[0].about',
        '$.props.right_dock.props.children[0].props.status',
        '$.props.right_dock.props.children[0].props.need',
      ]),
    );

    const ex2Author = validateUITree(jsonBlocks[1], { source: 'author' });
    expect(ex2Author.valid).toBe(false);
    expect(ex2Author.errors.every((e) => e.code === 'KERNEL_OWNED_FIELD')).toBe(true);
    expect(ex2Author.strippedFields).toEqual(
      expect.arrayContaining([
        '$.props.header.props.status_summary',
        '$.props.header.props.actions[0].props.requires_panel_release',
        '$.props.center.children[0].props.has_more',
        '$.props.center.children[0].props.messages[0].role',
        '$.props.center.children[0].props.messages[0].kind',
        '$.props.center.children[0].props.messages[1].cards[1].props.confirmation_id',
        '$.props.center.children[0].props.messages[1].cards[1].props.requires_panel_release',
      ]),
    );
    // human_only is host-owned, NOT stripped
    const ex2Gate = (((ex2Author.sanitized?.props.center as { children?: UINode[] })?.children?.[0]?.props.messages as Array<{ cards?: UINode[] }>)?.[1]?.cards?.[1]);
    expect(ex2Gate?.props.human_only).toBe(true);
    expect('requires_panel_release' in (ex2Gate?.props ?? {})).toBe(false);

    const ex3Author = validateUITree(jsonBlocks[2], { source: 'author' });
    expect(ex3Author.valid).toBe(false);
    expect(ex3Author.errors.every((e) => e.code === 'KERNEL_OWNED_FIELD')).toBe(true);
    expect(ex3Author.strippedFields).toEqual(
      expect.arrayContaining([
        '$.props.center.props.turns',
        '$.props.center.props.active_tasks',
        '$.props.center.props.processes',
      ]),
    );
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
