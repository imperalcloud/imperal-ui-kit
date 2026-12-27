import type React from 'react';

export interface WorkspacePointerDragItem {
  type: 'item' | 'project';
  id: string;
  /** Item kind (e.g. 'chat', 'automation', 'orchestra', 'agent') when `type === 'item'`. */
  kind?: string;
  /** Origin drop-zone identifier (e.g. 'project:p1' or 'section:chats'). */
  originZoneId: string;
}

export interface WorkspacePointerDropResult {
  dragged: WorkspacePointerDragItem;
  /** Non-null when dropped onto a different valid `[data-drop-zone]` container. */
  targetZoneId: string | null;
  /** Target sibling item/project ID if dropped over a specific row. */
  targetSiblingId: string | null;
  /** Insertion position relative to `targetSiblingId` (`before` | `after`). */
  position: 'before' | 'after';
}

export interface StartWorkspacePointerDragOptions {
  event: React.PointerEvent<HTMLElement>;
  /** The visible row element being dragged (used to build the floating `.imp-ws-drag-ghost`). */
  rowEl: HTMLElement;
  /** The reorderable unit element (usually `rowEl` for items, or `.imp-ws-project-block` for projects). */
  unitEl: HTMLElement;
  /** Scrollable sidebar container (`[data-testid="ws-sidebar-scroll"]` or `.imp-ws-sidebar-scroll`). */
  scrollContainerEl: HTMLElement | null;
  item: WorkspacePointerDragItem;
  /** Predicate deciding whether another `[data-drop-zone]` element accepts this dragged item. */
  canDropInZone?: (targetZoneId: string, dragged: WorkspacePointerDragItem) => boolean;
  /** Called once when the user releases the pointer over a valid target. */
  onCommit: (result: WorkspacePointerDropResult) => void;
  /** Movement threshold in px before activating drag (default: 5 — exact 4173 parity). */
  thresholdPx?: number;
  /** Render compact square ghost (e.g. for rail / top-nav icons). */
  compactGhost?: boolean;
}

const IGNORED_TARGET_SELECTOR =
  '.imp-ws-icon-btn, input, textarea, select, .imp-ws-working, .imp-ws-signal, .imp-ws-sharing';

function createDragGhost(
  sourceEl: HTMLElement,
  startEvent: { clientX: number; clientY: number },
  compact = false,
): { el: HTMLElement; move: (ev: { clientX: number; clientY: number }) => void; remove: () => void } {
  const rect = sourceEl.getBoundingClientRect();
  const ghost = sourceEl.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('id');
  ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
  ghost.classList.remove(
    'is-dragging',
    'is-drag-source',
    'drop-before',
    'drop-after',
    'drop-inside',
  );
  ghost.classList.add('imp-ws-drag-ghost');
  if (compact) ghost.classList.add('is-compact');
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  const offsetX = startEvent.clientX - rect.left;
  const offsetY = startEvent.clientY - rect.top;
  ghost.style.left = `${Math.round(rect.left)}px`;
  ghost.style.top = `${Math.round(rect.top)}px`;
  document.body.appendChild(ghost);
  return {
    el: ghost,
    move(ev) {
      ghost.style.left = `${Math.round(ev.clientX - offsetX)}px`;
      ghost.style.top = `${Math.round(ev.clientY - offsetY)}px`;
    },
    remove() {
      ghost.remove();
    },
  };
}

/**
 * Canonical Imperal Design System pointer-event drag-and-drop controller for Sidebar items
 * and projects (1-to-1 parity with 4173 reference):
 *  - 5px pointer threshold before starting drag (preserves clicks & double-click rename)
 *  - Cloned floating `.imp-ws-drag-ghost` rotated `1.4deg` scaled `1.02`
 *  - Dimmed `.is-drag-source` (opacity 0.28)
 *  - Emerald `.is-drop-zone-valid` & `.is-drop-zone-over` outlines for cross-zone targets
 *  - Crisp `.drop-before` / `.drop-after` insertion bars inside both own and cross-zone lists
 *  - 32px edge auto-scroll at ±9px/frame inside the sidebar scroll container
 *  - Escape / blur / pointercancel safe abort + post-drag click suppression
 */
export function startWorkspacePointerDrag(options: StartWorkspacePointerDragOptions): void {
  const {
    event: start,
    rowEl,
    unitEl,
    scrollContainerEl,
    item,
    canDropInZone,
    onCommit,
    thresholdPx = 5,
    compactGhost = false,
  } = options;

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!start.isPrimary || start.button !== 0) return;
  const targetEl = start.target as HTMLElement | null;
  if (targetEl?.closest(IGNORED_TARGET_SELECTOR)) return;

  const isProject = item.type === 'project';
  const parent = unitEl.parentElement;
  if (!parent) return;

  const siblingSelector = isProject ? '.imp-ws-project-block' : '.imp-ws-item';
  const siblingNodes = Array.from(parent.children).filter((child): child is HTMLElement =>
    child instanceof HTMLElement && child.matches(siblingSelector),
  );

  const searchRoot = scrollContainerEl ?? document;
  const validOtherZones = isProject
    ? []
    : Array.from(searchRoot.querySelectorAll<HTMLElement>('[data-drop-zone]')).filter((zoneEl) => {
        const zid = zoneEl.dataset.dropZone;
        if (!zid || zid === item.originZoneId) return false;
        if (canDropInZone) return canDropInZone(zid, item);
        if (zid.startsWith('project:')) return true;
        if (item.kind && zid === `section:${item.kind}`) return true;
        return false;
      });

  if (siblingNodes.length < 2 && validOtherZones.length === 0) return;

  const fromIdx = siblingNodes.indexOf(unitEl);
  const pointerId = start.pointerId;
  const startClientX = start.clientX;
  const startClientY = start.clientY;

  let dragging = false;
  let ghost: ReturnType<typeof createDragGhost> | null = null;
  let frame = 0;
  let pointX = startClientX;
  let pointY = startClientY;
  let ownTargetEl: HTMLElement | null = null;
  let ownPlaceAfter = false;
  let hoveredOtherZone: HTMLElement | null = null;
  let otherTargetRow: HTMLElement | null = null;
  let otherPlaceAfter = false;

  const listeners = new AbortController();
  const opts: AddEventListenerOptions = { signal: listeners.signal };

  const clearDropVisuals = () => {
    for (const node of siblingNodes) {
      node.classList.remove('drop-before', 'drop-after');
      const innerRow = isProject ? node.querySelector<HTMLElement>(':scope > .imp-ws-project') : node;
      innerRow?.classList.remove('drop-before', 'drop-after');
    }
    for (const z of validOtherZones) {
      z.classList.remove('is-drop-zone-over');
    }
    if (otherTargetRow) {
      otherTargetRow.classList.remove('drop-before', 'drop-after');
      otherTargetRow = null;
    }
    hoveredOtherZone = null;
    ownTargetEl = null;
  };

  const updateTarget = () => {
    clearDropVisuals();

    // 1. Check cross-zone drop targets first (emerald highlight + row insertion indicator)
    for (const z of validOtherZones) {
      const zBox = z.getBoundingClientRect();
      if (pointX >= zBox.left && pointX <= zBox.right && pointY >= zBox.top && pointY <= zBox.bottom) {
        hoveredOtherZone = z;
        z.classList.add('is-drop-zone-over');
        const zItems = Array.from(z.querySelectorAll<HTMLElement>('.imp-ws-row.imp-ws-item'));
        for (const itemNode of zItems) {
          const ib = itemNode.getBoundingClientRect();
          if (pointY >= ib.top && pointY <= ib.bottom) {
            otherTargetRow = itemNode;
            otherPlaceAfter = pointY > ib.top + ib.height / 2;
            itemNode.classList.add(otherPlaceAfter ? 'drop-after' : 'drop-before');
            break;
          }
        }
        return;
      }
    }

    // 2. Otherwise check reorder inside own zone (insertion line only, no green zone highlight)
    const hitIdx = siblingNodes.findIndex((node) => {
      const box = node.getBoundingClientRect();
      return pointX >= box.left && pointX < box.right && pointY >= box.top && pointY < box.bottom;
    });

    if (hitIdx >= 0 && hitIdx !== fromIdx) {
      const hitNode = siblingNodes[hitIdx];
      const box = hitNode.getBoundingClientRect();
      ownTargetEl = hitNode;
      ownPlaceAfter = pointY > box.top + box.height / 2;
      const visualEl = isProject
        ? hitNode.querySelector<HTMLElement>(':scope > .imp-ws-project') ?? hitNode
        : hitNode;
      visualEl.classList.add(ownPlaceAfter ? 'drop-after' : 'drop-before');
    }
  };

  const autoScroll = () => {
    if (!rowEl.isConnected) {
      finish(false);
      return;
    }
    if (scrollContainerEl) {
      const box = scrollContainerEl.getBoundingClientRect();
      const dy = pointY < box.top + 32 ? -9 : pointY > box.bottom - 32 ? 9 : 0;
      if (dy) {
        scrollContainerEl.scrollBy(0, dy);
        updateTarget();
      }
    }
    frame = window.requestAnimationFrame(autoScroll);
  };

  const finish = (commit: boolean) => {
    listeners.abort();
    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
    if (!dragging) return;
    try {
      if (rowEl.hasPointerCapture(pointerId)) rowEl.releasePointerCapture(pointerId);
    } catch {
      // ignore if capture was already lost
    }
    if (ghost) {
      ghost.remove();
      ghost = null;
    }
    document.body.classList.remove('imp-ws-dragging');
    unitEl.classList.remove('is-dragging', 'is-drag-source');
    rowEl.classList.remove('is-dragging', 'is-drag-source');
    for (const z of validOtherZones) {
      z.classList.remove('is-drop-zone-valid', 'is-drop-zone-over');
    }

    const commitZoneId = hoveredOtherZone?.dataset.dropZone ?? null;
    const commitOtherSibId = otherTargetRow?.dataset.itemId ?? null;
    const commitOtherAfter = otherPlaceAfter;
    const commitOwnSibId =
      ownTargetEl?.dataset.projectId ?? ownTargetEl?.dataset.itemId ?? null;
    const commitOwnAfter = ownPlaceAfter;

    clearDropVisuals();

    if (!commit) return;

    if (commitZoneId) {
      onCommit({
        dragged: item,
        targetZoneId: commitZoneId,
        targetSiblingId: commitOtherSibId,
        position: commitOtherAfter ? 'after' : 'before',
      });
    } else if (commitOwnSibId) {
      onCommit({
        dragged: item,
        targetZoneId: null,
        targetSiblingId: commitOwnSibId,
        position: commitOwnAfter ? 'after' : 'before',
      });
    }
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== pointerId) return;
      pointX = e.clientX;
      pointY = e.clientY;
      if (!dragging) {
        if (Math.hypot(e.clientX - startClientX, e.clientY - startClientY) < thresholdPx) return;
        if (!rowEl.isConnected || !e.buttons) {
          finish(false);
          return;
        }
        dragging = true;
        try {
          rowEl.setPointerCapture(pointerId);
        } catch {
          // synthetic pointer events in tests may not support capture
        }
        unitEl.classList.add('is-dragging', 'is-drag-source');
        rowEl.classList.add('is-dragging', 'is-drag-source');
        document.body.classList.add('imp-ws-dragging');
        ghost = createDragGhost(rowEl, { clientX: startClientX, clientY: startClientY }, compactGhost);
        for (const z of validOtherZones) {
          z.classList.add('is-drop-zone-valid');
        }
        frame = window.requestAnimationFrame(autoScroll);

        // Suppress the trailing click emitted by the browser right after pointerup
        const blockClick = (ev: MouseEvent) => {
          if (ev.detail) ev.stopImmediatePropagation();
        };
        rowEl.addEventListener('click', blockClick, { capture: true, once: true });
        window.addEventListener(
          'pointerdown',
          () => rowEl.removeEventListener('click', blockClick, true),
          { once: true, capture: true },
        );
      }
      if (ghost) ghost.move(e);
      updateTarget();
    },
    opts,
  );

  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== pointerId) return;
      if (dragging) {
        pointX = e.clientX;
        pointY = e.clientY;
        updateTarget();
      }
      finish(true);
    },
    opts,
  );

  window.addEventListener(
    'pointercancel',
    (e) => {
      if (e.pointerId === pointerId) finish(false);
    },
    opts,
  );

  rowEl.addEventListener(
    'lostpointercapture',
    (e) => {
      if (e.target === rowEl) finish(false);
    },
    opts,
  );

  window.addEventListener('blur', () => finish(false), opts);
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') finish(false);
    },
    opts,
  );
}
