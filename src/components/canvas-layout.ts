// Pure layout, edge folding (+N), Bezier routing, and collision-free label placement for DCanvas v2.

export type CanvasState = 'work' | 'wait' | 'fail' | 'idle';
export type BoardColor = 'blue' | 'violet' | 'green' | 'amber' | 'red' | 'gray';

export interface CanvasPairData {
  id: string;
  a: string;
  b: string;
  name: string;
  goal: string;
}

export interface CanvasBoardData {
  id: string;
  name: string;
  goal: string;
  color: BoardColor;
  agents: Record<string, { x: number; y: number }>;
  pairs: CanvasPairData[];
}

export interface CanvasNodeData {
  id: string;
  kind?: 'session' | 'automation';
  surface?: string;
  name?: string;
  title?: string;
  state?: CanvasState;
  task?: string;
  done?: number;
  all?: number;
  need?: string;
  needs?: number;
  error?: string;
  project?: string;
  moved_at?: number;
  online?: boolean;
  mode?: string;
  control?: boolean;
  label?: string;
  x?: number;
  y?: number;
  // Deprecated 0.2.6 compatibility fields
  type?: 'service' | 'database' | 'worker' | 'gateway' | 'custom' | string;
  status?: 'healthy' | 'warning' | 'error' | 'idle' | string;
  metrics?: Record<string, unknown>;
  icon?: string;
  on_click?: import('../types').UIAction;
}

export interface CanvasLinkData {
  id: string;
  from: string;
  to: string;
  about: string;
  expects?: string;
  at: number;
}

export interface CanvasEdgeData {
  from: string;
  to: string;
  protocol?: string;
  status?: 'active' | 'congested' | 'failed' | string;
  latency_ms?: number | null;
  animated?: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FoldedLink {
  key: string;
  id: string;
  from: string;
  to: string;
  about: string;
  expects: string;
  at: number;
  totalCount: number;
  extraCount: number;
  bidirectional: boolean;
  curveSign: number; // 0 = gentle/straight, +1 / -1 = offset opposite directions
  failed?: boolean;
  animated?: boolean;
  latencyMs?: number | null;
}

export interface PairFrame {
  pair: CanvasPairData;
  rect: Rect;
}

export interface RoutedLink {
  link: FoldedLink;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  pathD: string;
  labelText: string;
  labelRect: Rect | null; // null if suppressed to prevent overlap unless focused/hovered
  fallbackPoint: { x: number; y: number };
}

export const CARD_W = 240;
export const CARD_H = 128;
export const LEGACY_CARD_W = 150;
export const LEGACY_CARD_H = 60;
export const COORD_MIN = 0;
export const COORD_MAX = 20000;

export function clampCoord(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(Math.max(COORD_MIN, Math.min(COORD_MAX, n)));
}

export function normalizeNodeState(node: CanvasNodeData): CanvasState {
  if (node.state === 'work' || node.state === 'wait' || node.state === 'fail' || node.state === 'idle') {
    return node.state;
  }
  switch (node.status) {
    case 'healthy':
      return 'work';
    case 'warning':
      return 'wait';
    case 'error':
      return 'fail';
    default:
      return 'idle';
  }
}

export function foldCanvasLinks(links: CanvasLinkData[]): FoldedLink[] {
  const byDir = new Map<string, CanvasLinkData[]>();
  for (const link of links) {
    if (!link.from || !link.to) continue;
    const key = `${link.from}→${link.to}`;
    const arr = byDir.get(key);
    if (arr) arr.push(link);
    else byDir.set(key, [link]);
  }

  const folded: FoldedLink[] = [];
  for (const [key, list] of byDir.entries()) {
    list.sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
    const latest = list[0];
    const reverseKey = `${latest.to}→${latest.from}`;
    const bidirectional = byDir.has(reverseKey);
    const curveSign = bidirectional ? (latest.from < latest.to ? 1 : -1) : 0;
    folded.push({
      key,
      id: latest.id,
      from: latest.from,
      to: latest.to,
      about: latest.about ?? '',
      expects: latest.expects ?? '',
      at: latest.at ?? 0,
      totalCount: list.length,
      extraCount: Math.max(0, list.length - 1),
      bidirectional,
      curveSign,
    });
  }
  return folded;
}

export function foldLegacyEdges(edges: CanvasEdgeData[]): FoldedLink[] {
  return edges.map((edge, idx) => ({
    key: `legacy-${edge.from}-${edge.to}-${idx}`,
    id: `legacy-${idx}`,
    from: edge.from,
    to: edge.to,
    about: edge.latency_ms !== null && edge.latency_ms !== undefined ? `${edge.latency_ms}ms` : (edge.protocol ?? ''),
    expects: '',
    at: 0,
    totalCount: 1,
    extraCount: 0,
    bidirectional: false,
    curveSign: 0,
    failed: edge.status === 'failed',
    animated: edge.animated,
    latencyMs: edge.latency_ms,
  }));
}

export function computeAutoLayout(
  nodes: CanvasNodeData[],
  board?: CanvasBoardData,
  cardW = CARD_W,
  cardH = CARD_H,
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {};
  if (nodes.length === 0) return positions;

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const placed = new Set<string>();
  const margin = 48;
  const gapX = 96;
  const gapY = 92;
  const pairGapX = 76;

  // 1. Place valid pairs first in top rows (2 pairs per row)
  const validPairs = (board?.pairs ?? []).filter((p) => nodeById.has(p.a) && nodeById.has(p.b) && p.a !== p.b);
  const pairBlockW = cardW * 2 + pairGapX + 76;
  const pairBlockH = cardH + 116;
  const pairsPerRow = 2;

  let nextY = margin;
  validPairs.forEach((pair, idx) => {
    if (placed.has(pair.a) || placed.has(pair.b)) return;
    const col = idx % pairsPerRow;
    const row = Math.floor(idx / pairsPerRow);
    const bx = margin + col * (pairBlockW + 64);
    const by = margin + 40 + row * (pairBlockH + 48);
    positions[pair.a] = { x: clampCoord(bx), y: clampCoord(by) };
    positions[pair.b] = { x: clampCoord(bx + cardW + pairGapX), y: clampCoord(by) };
    placed.add(pair.a);
    placed.add(pair.b);
    nextY = Math.max(nextY, by + cardH + 96);
  });

  // 2. Remaining on-board nodes (or all nodes if no board)
  const boardAgentIds = board ? new Set(Object.keys(board.agents ?? {})) : null;
  const onBoardRest: CanvasNodeData[] = [];
  const offBoardRest: CanvasNodeData[] = [];

  for (const n of nodes) {
    if (placed.has(n.id)) continue;
    if (boardAgentIds && !boardAgentIds.has(n.id)) {
      offBoardRest.push(n);
    } else {
      onBoardRest.push(n);
    }
  }

  const cols = Math.max(3, Math.min(6, Math.ceil(Math.sqrt(Math.max(1, onBoardRest.length) * 1.4))));
  onBoardRest.forEach((n, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = margin + col * (cardW + gapX);
    const y = nextY + row * (cardH + gapY);
    positions[n.id] = { x: clampCoord(x), y: clampCoord(y) };
    placed.add(n.id);
  });

  if (onBoardRest.length > 0) {
    const rows = Math.ceil(onBoardRest.length / cols);
    nextY += rows * (cardH + gapY) + 56;
  }

  // 3. Off-board nodes placed cleanly below board nodes
  if (offBoardRest.length > 0) {
    const offCols = Math.max(
      3,
      Math.min(6, Math.ceil(Math.sqrt(Math.max(1, offBoardRest.length) * 1.4))),
    );
    offBoardRest.forEach((n, idx) => {
      const col = idx % offCols;
      const row = Math.floor(idx / offCols);
      const x = margin + col * (cardW + gapX);
      const y = nextY + row * (cardH + gapY);
      positions[n.id] = { x: clampCoord(x), y: clampCoord(y) };
      placed.add(n.id);
    });
  }

  return positions;
}

export function resolveNodePositions(
  nodes: CanvasNodeData[],
  board?: CanvasBoardData,
  overrides?: Record<string, { x: number; y: number }>,
  cardW = CARD_W,
  cardH = CARD_H,
): Record<string, { x: number; y: number }> {
  const auto = computeAutoLayout(nodes, board, cardW, cardH);
  const resolved: Record<string, { x: number; y: number }> = {};

  for (const n of nodes) {
    const ov = overrides?.[n.id];
    if (ov && Number.isFinite(ov.x) && Number.isFinite(ov.y)) {
      resolved[n.id] = { x: clampCoord(ov.x), y: clampCoord(ov.y) };
      continue;
    }
    const fromBoard = board?.agents?.[n.id];
    if (fromBoard && Number.isFinite(fromBoard.x) && Number.isFinite(fromBoard.y)) {
      resolved[n.id] = { x: clampCoord(fromBoard.x), y: clampCoord(fromBoard.y) };
      continue;
    }
    if (typeof n.x === 'number' && typeof n.y === 'number' && Number.isFinite(n.x) && Number.isFinite(n.y)) {
      resolved[n.id] = { x: clampCoord(n.x), y: clampCoord(n.y) };
      continue;
    }
    resolved[n.id] = auto[n.id] ?? { x: 48, y: 48 };
  }

  return resolved;
}

export function computePairFrames(
  board: CanvasBoardData | undefined,
  positions: Record<string, { x: number; y: number }>,
  cardW = CARD_W,
  cardH = CARD_H,
): PairFrame[] {
  if (!board?.pairs?.length) return [];
  const padX = 18;
  const padTop = 44;
  const padBottom = 18;
  const frames: PairFrame[] = [];

  for (const pair of board.pairs) {
    const posA = positions[pair.a];
    const posB = positions[pair.b];
    if (!posA || !posB) continue;
    const minX = Math.min(posA.x, posB.x) - padX;
    const minY = Math.min(posA.y, posB.y) - padTop;
    const maxX = Math.max(posA.x + cardW, posB.x + cardW) + padX;
    const maxY = Math.max(posA.y + cardH, posB.y + cardH) + padBottom;
    frames.push({
      pair,
      rect: { x: minX, y: minY, w: maxX - minX, h: maxY - minY },
    });
  }
  return frames;
}

export function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  return (
    a.x - pad < b.x + b.w &&
    a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h &&
    a.y + a.h + pad > b.y
  );
}

/** Checks whether `r` intersects any of the 4 border edges or header band of a pair frame. */
export function touchesPairFrameBorder(r: Rect, frame: Rect): boolean {
  const borderPad = 6;
  const headerBand: Rect = { x: frame.x - 4, y: frame.y - 4, w: frame.w + 8, h: 42 };
  if (rectsOverlap(r, headerBand, 2)) return true;
  const topEdge: Rect = { x: frame.x, y: frame.y - borderPad, w: frame.w, h: borderPad * 2 };
  const bottomEdge: Rect = { x: frame.x, y: frame.y + frame.h - borderPad, w: frame.w, h: borderPad * 2 };
  const leftEdge: Rect = { x: frame.x - borderPad, y: frame.y, w: borderPad * 2, h: frame.h };
  const rightEdge: Rect = { x: frame.x + frame.w - borderPad, y: frame.y, w: borderPad * 2, h: frame.h };
  return (
    rectsOverlap(r, topEdge) ||
    rectsOverlap(r, bottomEdge) ||
    rectsOverlap(r, leftEdge) ||
    rectsOverlap(r, rightEdge)
  );
}

/** Ray-box anchor point on the perimeter of a card centered at (cx, cy) toward (tx, ty). */
function rectAnchor(cx: number, cy: number, halfW: number, halfH: number, tx: number, ty: number): { x: number; y: number } {
  const dx = tx - cx;
  const dy = ty - cy;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: cx, y: cy };
  const sx = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(sx, sy);
  return { x: cx + dx * t, y: cy + dy * t };
}

function quadPoint(x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, t: number): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * x1 + 2 * u * t * cx + t * t * x2,
    y: u * u * y1 + 2 * u * t * cy + t * t * y2,
  };
}

function formatLinkLabel(link: FoldedLink): string {
  const raw = (link.about || '').trim();
  const base = raw.length > 24 ? `${raw.slice(0, 23)}…` : raw;
  if (link.extraCount > 0) {
    return base ? `${base} +${link.extraCount}` : `+${link.extraCount}`;
  }
  return base;
}

function sampleQuadHitsRect(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  rect: Rect,
  pad: number,
): number {
  let hits = 0;
  const steps = 14;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const pt = quadPoint(x1, y1, cx, cy, x2, y2, t);
    if (
      pt.x >= rect.x - pad &&
      pt.x <= rect.x + rect.w + pad &&
      pt.y >= rect.y - pad &&
      pt.y <= rect.y + rect.h + pad
    ) {
      hits += 1;
    }
  }
  return hits;
}

export function routeCanvasLinks(params: {
  links: FoldedLink[];
  positions: Record<string, { x: number; y: number }>;
  pairFrames: PairFrame[];
  selectedNodeId?: string;
  hoveredLinkKey?: string | null;
  cardW?: number;
  cardH?: number;
}): RoutedLink[] {
  const {
    links,
    positions,
    pairFrames,
    selectedNodeId,
    hoveredLinkKey,
    cardW = CARD_W,
    cardH = CARD_H,
  } = params;

  const cardRectEntries = Object.entries(positions).map(([id, p]) => ({
    id,
    rect: { x: p.x, y: p.y, w: cardW, h: cardH } as Rect,
  }));
  const cardRects: Rect[] = cardRectEntries.map((entry) => entry.rect);

  // Header label area of each pair frame (where the pair title text is drawn)
  const pairTitleRects: Rect[] = pairFrames.map((pf) => ({
    x: pf.rect.x + 6,
    y: pf.rect.y + 2,
    w: Math.min(pf.rect.w - 28, Math.max(120, Math.ceil((pf.pair.name || '').length * 8.5 + 32))),
    h: 34,
  }));

  // Sort priority: hovered -> connected to selected -> has extraCount -> newer `at`
  const ordered = [...links].sort((a, b) => {
    const score = (l: FoldedLink) =>
      (hoveredLinkKey === l.key ? 10000 : 0) +
      (selectedNodeId && (l.from === selectedNodeId || l.to === selectedNodeId) ? 5000 : 0) +
      (l.extraCount > 0 ? 500 : 0) +
      (l.expects ? 100 : 0);
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    return (b.at ?? 0) - (a.at ?? 0);
  });

  const placedLabels: Rect[] = [];
  const results: RoutedLink[] = [];

  for (const link of ordered) {
    const fromPos = positions[link.from];
    const toPos = positions[link.to];
    if (!fromPos || !toPos) continue;

    const fromCx = fromPos.x + cardW / 2;
    const fromCy = fromPos.y + cardH / 2;
    const toCx = toPos.x + cardW / 2;
    const toCy = toPos.y + cardH / 2;

    const dx = toCx - fromCx;
    const dy = toCy - fromCy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const baseBend =
      link.curveSign !== 0
        ? link.curveSign * Math.min(44, Math.max(24, len * 0.12))
        : Math.min(18, len * 0.05);

    const bendCandidates =
      link.curveSign !== 0
        ? [
            baseBend,
            link.curveSign * 90,
            link.curveSign * 160,
            link.curveSign * 220,
            link.curveSign * 290,
          ]
        : [baseBend, -baseBend, 80, -80, 150, -150, 220, -220, 290, -290];

    const otherCards = cardRectEntries
      .filter((entry) => entry.id !== link.from && entry.id !== link.to)
      .map((entry) => entry.rect);

    let bestMidX = (fromCx + toCx) / 2 + nx * baseBend;
    let bestMidY = (fromCy + toCy) / 2 + ny * baseBend;
    let bestStart = rectAnchor(fromCx, fromCy, cardW / 2 + 2, cardH / 2 + 2, bestMidX, bestMidY);
    let bestEnd = rectAnchor(toCx, toCy, cardW / 2 + 4, cardH / 2 + 4, bestMidX, bestMidY);
    let bestScore = Infinity;

    for (const candBend of bendCandidates) {
      const cMidX = (fromCx + toCx) / 2 + nx * candBend;
      const cMidY = (fromCy + toCy) / 2 + ny * candBend;
      const cStart = rectAnchor(fromCx, fromCy, cardW / 2 + 2, cardH / 2 + 2, cMidX, cMidY);
      const cEnd = rectAnchor(toCx, toCy, cardW / 2 + 4, cardH / 2 + 4, cMidX, cMidY);

      let penalty = 0;
      for (const cr of otherCards) {
        penalty += sampleQuadHitsRect(cStart.x, cStart.y, cMidX, cMidY, cEnd.x, cEnd.y, cr, 6) * 100;
      }
      for (const tr of pairTitleRects) {
        penalty += sampleQuadHitsRect(cStart.x, cStart.y, cMidX, cMidY, cEnd.x, cEnd.y, tr, 3) * 45;
        if (
          (cStart.x >= tr.x - 3 && cStart.x <= tr.x + tr.w + 3 && cStart.y >= tr.y - 3 && cStart.y <= tr.y + tr.h + 3) ||
          (cEnd.x >= tr.x - 3 && cEnd.x <= tr.x + tr.w + 3 && cEnd.y >= tr.y - 3 && cEnd.y <= tr.y + tr.h + 3)
        ) {
          penalty += 45;
        }
      }

      const totalScore = penalty + Math.abs(candBend) * 0.02;
      if (totalScore < bestScore) {
        bestScore = totalScore;
        bestMidX = cMidX;
        bestMidY = cMidY;
        bestStart = cStart;
        bestEnd = cEnd;
      }
      if (penalty === 0) break;
    }

    const midX = bestMidX;
    const midY = bestMidY;
    const start = bestStart;
    const end = bestEnd;
    const pathD = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;

    const labelText = formatLinkLabel(link);
    const fallbackPoint = quadPoint(start.x, start.y, midX, midY, end.x, end.y, 0.5);

    let chosenRect: Rect | null = null;
    if (labelText) {
      const labelW = Math.min(196, Math.max(52, Math.ceil(labelText.length * 6.8 + 18)));
      const labelH = 22;

      const tCandidates = [0.5, 0.36, 0.64, 0.28, 0.72];
      const offsetCandidates = [0, 18, -18, 36, -36, 56, -56, 82, -82, 108, -108];

      outer: for (const t of tCandidates) {
        const pt = quadPoint(start.x, start.y, midX, midY, end.x, end.y, t);
        for (const off of offsetCandidates) {
          const cand: Rect = {
            x: pt.x + nx * off - labelW / 2,
            y: pt.y + ny * off - labelH / 2,
            w: labelW,
            h: labelH,
          };

          let collides = false;
          for (const cr of cardRects) {
            if (rectsOverlap(cand, cr, 6)) {
              collides = true;
              break;
            }
          }
          if (collides) continue;

          for (const pf of pairFrames) {
            if (touchesPairFrameBorder(cand, pf.rect)) {
              collides = true;
              break;
            }
          }
          if (collides) continue;

          for (const pl of placedLabels) {
            if (rectsOverlap(cand, pl, 4)) {
              collides = true;
              break;
            }
          }
          if (collides) continue;

          chosenRect = cand;
          placedLabels.push(cand);
          break outer;
        }
      }
    }

    results.push({
      link,
      x1: start.x,
      y1: start.y,
      cx: midX,
      cy: midY,
      x2: end.x,
      y2: end.y,
      pathD,
      labelText,
      labelRect: chosenRect,
      fallbackPoint,
    });
  }

  return results;
}

export function computeContentBounds(
  positions: Record<string, { x: number; y: number }>,
  pairFrames: PairFrame[],
  cardW = CARD_W,
  cardH = CARD_H,
): Rect | null {
  const pts = Object.values(positions);
  if (pts.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + cardW);
    maxY = Math.max(maxY, p.y + cardH);
  }
  for (const pf of pairFrames) {
    minX = Math.min(minX, pf.rect.x);
    minY = Math.min(minY, pf.rect.y);
    maxX = Math.max(maxX, pf.rect.x + pf.rect.w);
    maxY = Math.max(maxY, pf.rect.y + pf.rect.h);
  }
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}
