import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ImperalUIProvider } from '../ImperalUIProvider';
import { DeclarativeRenderer } from '../DeclarativeRenderer';

afterEach(cleanup);
import {
  CARD_H,
  CARD_W,
  computeAutoLayout,
  computePairFrames,
  foldCanvasLinks,
  rectsOverlap,
  resolveNodePositions,
  routeCanvasLinks,
  touchesPairFrameBorder,
  type CanvasBoardData,
  type CanvasLinkData,
  type CanvasNodeData,
} from './canvas-layout';

/**
 * Fully synthetic stress dataset (no real owner/project data):
 * 34 nodes (30 session + 4 automation, incl. node without label, node with empty task,
 * long titles/tasks/needs, mix of work/wait/fail/idle), 2 pairs on the board,
 * nodes both on-board and off-board, and 34 links with multi-link pairs for "+N" folding.
 */
function buildSyntheticStressCanvas(): {
  nodes: CanvasNodeData[];
  links: CanvasLinkData[];
  board: CanvasBoardData;
  first: string[];
} {
  const surfaces = ['terminal', 'panel', 'telegram', 'mcp'];
  const nodes: CanvasNodeData[] = [];

  for (let i = 0; i < 30; i += 1) {
    const id = `sess-synth-${String(i + 1).padStart(2, '0')}`;
    const state = i < 9 ? 'work' : i < 15 ? 'wait' : i < 27 ? 'idle' : 'fail';
    const isNoLabel = i === 4;
    const isEmptyTask = i === 7;
    nodes.push({
      id,
      kind: 'session',
      surface: surfaces[i % surfaces.length],
      name: `Agent-${i + 1}`,
      title:
        i === 0
          ? 'Сборка и проверка модульной сетки пространства комнат и токенов обеих тем'
          : `Поток задачи #${i + 1} · модуль ${['ядра', 'хоста', 'токенов', 'холста'][i % 4]}`,
      state,
      task: isEmptyTask
        ? ''
        : `Проверяет сценарий ${i + 1}: раскладка, стрелки, контрастность и события без наложений`,
      done: (i * 2) % 7,
      all: 7,
      need: state === 'wait' ? `Ждёт подтверждения шага #${i + 1} от владельца` : '',
      needs: state === 'wait' ? (i % 3) + 1 : 0,
      error: state === 'fail' ? `Таймаут проверки узла #${i + 1}` : '',
      project: ['alpha-grid', 'beta-shell', 'gamma-tokens', ''][i % 4],
      moved_at: 1764550000 - i * 45,
      online: i % 5 !== 0,
      mode: i % 3 === 0 ? 'autopilot' : 'assist',
      control: i % 4 === 0,
      ...(isNoLabel ? {} : { label: `Канал ${i + 1}` }),
    });
  }

  for (let j = 0; j < 4; j += 1) {
    const id = `automation:synth-rule-${j + 1}`;
    nodes.push({
      id,
      kind: 'automation',
      surface: 'automation',
      name: `Rule-${j + 1}`,
      title: `Автоправило синтетического мониторинга #${j + 1}`,
      state: j === 3 ? 'fail' : 'idle',
      task: j === 3 ? 'Повторная проверка расписания' : '',
      done: 1,
      all: 1,
      need: '',
      needs: 0,
      error: j === 3 ? 'Код выхода 2 при ночном прогоне' : '',
      project: 'ops-synth',
      moved_at: 1764548000 - j * 120,
      online: true,
    });
  }

  const board: CanvasBoardData = {
    id: 'board-synth-stress',
    name: 'Синтетический стенд',
    goal: 'Проверка 34 карточек и 34 связей без наложений',
    color: 'blue',
    agents: {
      'sess-synth-01': { x: 80, y: 90 },
      'sess-synth-02': { x: 430, y: 90 },
      'sess-synth-03': { x: 80, y: 310 },
      'sess-synth-04': { x: 430, y: 310 },
      'sess-synth-05': { x: 800, y: 90 },
      'sess-synth-06': { x: 800, y: 310 },
    },
    pairs: [
      {
        id: 'pair-synth-alpha',
        a: 'sess-synth-01',
        b: 'sess-synth-02',
        name: 'Связка 1 · Сборка и ревью',
        goal: 'Ведущий и проверяющий',
      },
      {
        id: 'pair-synth-beta',
        a: 'sess-synth-03',
        b: 'sess-synth-04',
        name: 'Связка 2 · Контракт',
        goal: 'Сверка полей и тестов',
      },
    ],
  };

  const links: CanvasLinkData[] = [
    // Multi-link pair (3 links on sess-synth-01 -> sess-synth-02 => folds to +2)
    {
      id: 'lnk-01',
      from: 'sess-synth-01',
      to: 'sess-synth-02',
      about: 'сверка контракта',
      expects: 'check',
      at: 1764550100,
    },
    {
      id: 'lnk-02',
      from: 'sess-synth-01',
      to: 'sess-synth-02',
      about: 'кадры токенов',
      expects: 'answer',
      at: 1764550200,
    },
    {
      id: 'lnk-03',
      from: 'sess-synth-01',
      to: 'sess-synth-02',
      about: 'итог тестов холста',
      expects: 'check',
      at: 1764550300,
    },
    // Reverse direction pair (2 links => +1)
    {
      id: 'lnk-04',
      from: 'sess-synth-02',
      to: 'sess-synth-01',
      about: 'замечания по стрелкам',
      expects: '',
      at: 1764550310,
    },
    {
      id: 'lnk-05',
      from: 'sess-synth-02',
      to: 'sess-synth-01',
      about: 'одобрение макета',
      expects: '',
      at: 1764550350,
    },
  ];

  // Fill up to 34 links across the synthetic graph (never duplicating 0->1)
  for (let k = 0; k < 29; k += 1) {
    const fromIdx = ((k + 1) * 3) % nodes.length;
    const toIdx = (fromIdx + 1 + (k % 5)) % nodes.length;
    links.push({
      id: `lnk-${String(k + 6).padStart(2, '0')}`,
      from: nodes[fromIdx].id,
      to: nodes[toIdx].id,
      about: `сигнал #${k + 1}`,
      expects: k % 4 === 0 ? 'answer' : '',
      at: 1764549000 + k * 15,
    });
  }

  return {
    nodes,
    links,
    board,
    first: ['sess-synth-10', 'sess-synth-11'],
  };
}

function renderWithProvider(
  node: Parameters<typeof DeclarativeRenderer>[0]['node'],
  dispatch?: Parameters<typeof DeclarativeRenderer>[0]['onAction'],
  locale: 'ru' | 'en' = 'ru',
) {
  const onAction = dispatch ?? vi.fn();
  return render(
    <ImperalUIProvider locale={locale} onAction={onAction}>
      <DeclarativeRenderer node={node} onAction={onAction} />
    </ImperalUIProvider>,
  );
}

describe('DCanvas v2 (Part 1 contract)', () => {
  it('renders explicit building state when building=true', () => {
    renderWithProvider({
      type: 'canvas',
      props: {
        building: true,
        nodes: [],
        links: [],
      },
    });

    expect(screen.getByTestId('spatial-canvas').getAttribute('data-building')).toBe('true');
    expect(screen.getByTestId('canvas-building')).toBeTruthy();
    expect(screen.queryByTestId('canvas-empty')).toBeNull();
    expect(screen.queryByTestId('canvas-stage')).toBeNull();
  });

  it('renders empty state when nodes is empty and building=false', () => {
    renderWithProvider({
      type: 'canvas',
      props: {
        building: false,
        nodes: [],
        links: [],
      },
    });

    expect(screen.getByTestId('canvas-empty')).toBeTruthy();
    expect(screen.queryByTestId('canvas-building')).toBeNull();
  });

  it('renders human Russian status labels (not raw work/wait/fail/idle), arrow markers, folded +N link badges, pair frames, and board_names', async () => {
    const nodes: CanvasNodeData[] = [
      {
        id: 'node-a',
        kind: 'session',
        surface: 'terminal',
        name: 'A',
        title: 'Рабочий поток',
        state: 'work',
        task: 'Реализует холст',
        done: 3,
        all: 5,
        need: '',
        needs: 0,
        error: '',
        project: 'demo',
        moved_at: 1764550000,
        online: true,
        label: 'Терминал',
      },
      {
        id: 'node-b',
        kind: 'session',
        surface: 'panel',
        name: 'B',
        title: 'Ожидающий поток',
        state: 'wait',
        task: '',
        done: 1,
        all: 4,
        need: 'Нужно подтверждение',
        needs: 2,
        error: '',
        project: 'demo',
        moved_at: 1764550010,
        online: true,
      },
      {
        id: 'automation:nightly',
        kind: 'automation',
        surface: 'automation',
        name: 'Nightly',
        title: 'Ночная проверка',
        state: 'fail',
        task: '',
        done: 0,
        all: 1,
        need: '',
        needs: 0,
        error: 'Exit code 1',
        project: 'ops',
        moved_at: 1764550020,
      },
      {
        id: 'node-d',
        kind: 'session',
        surface: 'telegram',
        name: 'D',
        title: 'Спокойный поток',
        state: 'idle',
        task: '',
        done: 0,
        all: 0,
        need: '',
        needs: 0,
        error: '',
        project: '',
        moved_at: 1764550030,
      },
    ];

    const links: CanvasLinkData[] = [
      { id: 'l1', from: 'node-a', to: 'node-b', about: 'первая тема', expects: 'answer', at: 100 },
      { id: 'l2', from: 'node-a', to: 'node-b', about: 'вторая тема', expects: 'check', at: 200 },
      { id: 'l3', from: 'node-a', to: 'node-b', about: 'свежая тема', expects: 'check', at: 300 },
    ];

    const board: CanvasBoardData = {
      id: 'board-main',
      name: 'Основная доска',
      goal: 'Проверка пары',
      color: 'violet',
      agents: {
        'node-a': { x: 80, y: 100 },
        'node-b': { x: 460, y: 100 },
      },
      pairs: [
        {
          id: 'pair-ab',
          a: 'node-a',
          b: 'node-b',
          name: 'Пара A-B',
          goal: 'Совместная задача',
        },
      ],
    };

    const { container } = renderWithProvider({
      type: 'canvas',
      props: {
        nodes,
        links,
        board,
        board_version: 7,
        board_names: { 'node-a': 'Ведущий агент' },
        first: ['node-b'],
        selected_node_id: 'node-a',
      },
    });

    // Human status labels present, raw kernel tokens absent as visible status text
    expect(await screen.findByText('В работе')).toBeTruthy();
    expect(screen.getByText('Ждёт тебя')).toBeTruthy();
    expect(screen.getByText('Ошибка')).toBeTruthy();
    expect(screen.getByText('Спокоен')).toBeTruthy();

    // board_names overrides displayed node name
    expect(screen.getByText('Ведущий агент')).toBeTruthy();

    // Pair frame rendered
    expect(screen.getByTestId('canvas-pair-pair-ab')).toBeTruthy();

    // Folded link has arrowhead marker-end and "+2" badge (3 links folded into 1)
    const linkPaths = container.querySelectorAll('path[marker-end^="url(#imp-arrow-"]');
    expect(linkPaths.length).toBe(1);
    expect(screen.getByText(/свежая тема.*\+2/)).toBeTruthy();

    // First waiting node highlighted with data attribute
    expect(screen.getByTestId('canvas-node-node-b').getAttribute('data-first')).toBe('true');
  });

  it('dispatches on_node_click on click, on_node_move on drag without firing click, and on_auto_layout from toolbar', async () => {
    const dispatch = vi.fn();
    renderWithProvider(
      {
        type: 'canvas',
        props: {
          nodes: [
            {
              id: 'node-1',
              kind: 'session',
              surface: 'terminal',
              name: 'Alpha',
              title: 'Тест клика и перетаскивания',
              state: 'work',
              task: 'Работает',
              done: 1,
              all: 2,
              need: '',
              needs: 0,
              error: '',
              project: 'p',
              moved_at: 1000,
            },
          ],
          links: [],
          board: {
            id: 'board-drag',
            name: 'Drag board',
            goal: '',
            color: 'green',
            agents: { 'node-1': { x: 100, y: 120 } },
            pairs: [],
          },
          board_version: 12,
          on_node_click: { action: 'canvas.node.select', params: {} },
          on_node_move: { action: 'canvas.node.move', params: {} },
          on_auto_layout: { action: 'canvas.layout.auto', params: { board_id: 'board-drag' } },
        },
      },
      dispatch,
    );

    const card = await screen.findByTestId('canvas-node-node-1');

    // 1. Plain click dispatches canvas.node.select
    fireEvent.click(card);
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'canvas.node.select',
        params: expect.objectContaining({ node_id: 'node-1' }),
      }),
    );

    dispatch.mockClear();

    // 2. Drag card >= 4px dispatches canvas.node.move and suppresses follow-up click
    // jsdom lacks native PointerEvent, so MouseEvent with pointer* types preserves button & clientX/Y
    fireEvent(card, new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 100, clientY: 120 }));
    fireEvent(card, new MouseEvent('pointermove', { bubbles: true, clientX: 180, clientY: 170 }));
    fireEvent(card, new MouseEvent('pointerup', { bubbles: true, clientX: 180, clientY: 170 }));
    fireEvent.click(card);

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'canvas.node.move',
        params: expect.objectContaining({
          board_id: 'board-drag',
          board_version: 12,
          node_id: 'node-1',
          x: 180,
          y: 170,
        }),
      }),
    );

    dispatch.mockClear();

    // 3. Auto-layout button dispatches canvas.layout.auto
    fireEvent.click(screen.getByTestId('canvas-auto-layout'));
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'canvas.layout.auto',
        params: expect.objectContaining({ board_id: 'board-drag' }),
      }),
    );
  });

  it('handles 34 synthetic nodes and 34 links with zero card overlap and clean label placement outside cards & pair frame borders', async () => {
    const { nodes, links, board, first } = buildSyntheticStressCanvas();
    expect(nodes.length).toBe(34);
    expect(links.length).toBe(34);

    // Verify auto-layout places all 34 nodes with zero card-on-card overlaps
    const autoPos = computeAutoLayout(nodes, board, CARD_W, CARD_H);
    expect(Object.keys(autoPos).length).toBe(34);

    const cardRects = nodes.map((n) => ({
      id: n.id,
      x: autoPos[n.id].x,
      y: autoPos[n.id].y,
      w: CARD_W,
      h: CARD_H,
    }));

    for (let i = 0; i < cardRects.length; i += 1) {
      for (let j = i + 1; j < cardRects.length; j += 1) {
        expect(
          rectsOverlap(cardRects[i], cardRects[j], 4),
          `Cards ${cardRects[i].id} and ${cardRects[j].id} should not overlap`,
        ).toBe(false);
      }
    }

    // Verify resolveNodePositions keeps pinned board coords and places off-board nodes without overlap
    const resolved = resolveNodePositions(nodes, board, undefined, CARD_W, CARD_H);
    expect(resolved['sess-synth-01']).toEqual({ x: 80, y: 90 });
    const frames = computePairFrames(board, resolved, CARD_W, CARD_H);
    expect(frames.length).toBe(2);

    const folded = foldCanvasLinks(links);
    // 3 links on sess-synth-01 -> sess-synth-02 fold into 1 with extraCount=2
    const ab = folded.find((l) => l.from === 'sess-synth-01' && l.to === 'sess-synth-02');
    expect(ab?.extraCount).toBe(2);

    const routed = routeCanvasLinks({
      links: folded,
      positions: resolved,
      pairFrames: frames,
      selectedNodeId: 'sess-synth-01',
      hoveredLinkKey: null,
      cardW: CARD_W,
      cardH: CARD_H,
    });

    // Check visible labels (selected/hovered or non-empty) don't collide with cards or pair frame borders
    const resolvedCardRects = nodes.map((n) => ({
      x: resolved[n.id].x,
      y: resolved[n.id].y,
      w: CARD_W,
      h: CARD_H,
    }));

    const visibleLabels = routed.filter((r) => r.labelRect !== null);
    expect(visibleLabels.length).toBeGreaterThan(0);

    for (const r of visibleLabels) {
      const rect = r.labelRect!;
      for (const cr of resolvedCardRects) {
        expect(rectsOverlap(rect, cr, 0)).toBe(false);
      }
      for (const pf of frames) {
        expect(touchesPairFrameBorder(rect, pf.rect)).toBe(false);
      }
    }

    // Mount full 34-node canvas in DOM
    renderWithProvider({
      type: 'canvas',
      props: {
        nodes,
        links,
        board,
        board_version: 3,
        first,
        selected_node_id: 'sess-synth-01',
      },
    });
    expect(await screen.findByTestId('canvas-node-sess-synth-01')).toBeTruthy();
    expect(screen.getByTestId('canvas-node-automation:synth-rule-4')).toBeTruthy();
  });

  it('renders link lines beneath opaque cards, draws arrowheads above pair frames, routes around pair headers/cards, and dims unrelated links on node hover', async () => {
    const nodes: CanvasNodeData[] = [
      { id: 'top-left', kind: 'session', surface: 'terminal', name: 'Webbee', state: 'work', task: 'A', done: 1, all: 2 },
      { id: 'top-mid', kind: 'session', surface: 'mcp', name: 'Claude', state: 'wait', task: 'B', done: 1, all: 2 },
      { id: 'top-right', kind: 'automation', surface: 'automation', name: 'WCAG CI', state: 'idle', task: 'C', done: 1, all: 1 },
      { id: 'bot-left', kind: 'session', surface: 'terminal', name: 'Desktop', state: 'work', task: 'D', done: 1, all: 2 },
      { id: 'bot-mid', kind: 'session', surface: 'panel', name: 'Panel', state: 'idle', task: 'E', done: 1, all: 1 },
    ];
    const board: CanvasBoardData = {
      id: 'board-route',
      name: 'Route test',
      goal: '',
      color: 'blue',
      agents: {
        'top-left': { x: 80, y: 120 },
        'top-mid': { x: 470, y: 120 },
        'top-right': { x: 860, y: 120 },
        'bot-left': { x: 80, y: 400 },
        'bot-mid': { x: 470, y: 400 },
      },
      pairs: [
        { id: 'p-top', a: 'top-left', b: 'top-mid', name: 'Ревью UI Kit', goal: '' },
        { id: 'p-bot', a: 'bot-left', b: 'bot-mid', name: 'Синхронизация клиентов', goal: '' },
      ],
    };
    const links: CanvasLinkData[] = [
      { id: 'l-vert', from: 'bot-left', to: 'top-left', about: 'ключ вида', at: 100 },
      { id: 'l-horiz', from: 'top-right', to: 'top-left', about: 'токены', at: 200 },
      { id: 'l-side', from: 'bot-mid', to: 'top-mid', about: 'обновление', at: 300 },
    ];

    // Check routing avoids the intermediate card (top-mid) and pair title header
    const positions = resolveNodePositions(nodes, board, undefined, CARD_W, CARD_H);
    const frames = computePairFrames(board, positions, CARD_W, CARD_H);
    const routed = routeCanvasLinks({ links: foldCanvasLinks(links), positions, pairFrames: frames });

    const horiz = routed.find((r) => r.link.from === 'top-right' && r.link.to === 'top-left')!;
    // Midpoint of the quadratic Bezier should bow clearly outside top-mid's y range (120..248)
    const horizMidY = 0.25 * horiz.y1 + 0.5 * horiz.cy + 0.25 * horiz.y2;
    expect(horizMidY < 114 || horizMidY > 254).toBe(true);

    const vert = routed.find((r) => r.link.from === 'bot-left' && r.link.to === 'top-left')!;
    // Vertical link should steer clear of the left-aligned "Синхронизация клиентов" pair header text
    expect(vert.x1 > 275 || vert.x1 < 70).toBe(true);

    renderWithProvider({
      type: 'canvas',
      props: { nodes, links, board, board_version: 2 },
    });

    // Layer stacking order: links SVG (zIndex=2) < opaque nodes layer (zIndex=3) < overlay arrowheads/labels (zIndex=4)
    const linksSvg = await screen.findByTestId('canvas-links-svg');
    const nodesLayer = screen.getByTestId('canvas-nodes-layer');
    const overlaySvg = screen.getByTestId('canvas-overlay-svg');
    expect(Number(linksSvg.style.zIndex)).toBeLessThan(Number(nodesLayer.style.zIndex));
    expect(Number(nodesLayer.style.zIndex)).toBeLessThan(Number(overlaySvg.style.zIndex));

    // Arrowhead for top-right -> top-left exists in the top overlay layer
    expect(screen.getByTestId('canvas-link-arrow-top-right-top-left')).toBeTruthy();

    // Hovering a node highlights its connected links and dims unrelated links
    const botMidCard = screen.getByTestId('canvas-node-bot-mid');
    fireEvent.mouseEnter(botMidCard);
    expect(screen.getByTestId('canvas-link-bot-mid-top-mid').getAttribute('data-highlighted')).toBe('true');
    expect(screen.getByTestId('canvas-link-bot-mid-top-mid').getAttribute('data-dimmed')).toBe('false');
    expect(screen.getByTestId('canvas-link-top-right-top-left').getAttribute('data-dimmed')).toBe('true');
    expect(screen.getByTestId('canvas-link-arrow-top-right-top-left').getAttribute('data-dimmed')).toBe('true');

    fireEvent.mouseLeave(botMidCard);
    expect(screen.getByTestId('canvas-link-top-right-top-left').getAttribute('data-dimmed')).toBe('false');
  });

  it('keeps backward compatibility with legacy edges & status props', async () => {
    renderWithProvider({
      type: 'canvas',
      props: {
        nodes: [
          { id: 'leg-1', title: 'Legacy Worker', status: 'running', x: 40, y: 50 },
          { id: 'leg-2', title: 'Legacy Target', status: 'idle', x: 320, y: 50 },
        ],
        edges: [{ from: 'leg-1', to: 'leg-2', label: 'sync' }],
      },
    });

    expect(await screen.findByText('Legacy Worker')).toBeTruthy();
    expect(screen.getByTestId('spatial-canvas').getAttribute('data-canvas-mode')).toBe('legacy');
    expect(screen.getByText('Legacy Target')).toBeTruthy();
  });
});
