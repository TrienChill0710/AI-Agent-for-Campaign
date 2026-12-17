import type Konva from 'konva';
import type React from 'react';
import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { ArtworkLayoutPoint } from '@/hooks/artwork/editor/useArtworkLayout';
import type { ArtworkSelectedLayer } from '@makeit-pod/core/artwork/model/layerKind';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { EMPTY_MARQUEE_HIT_LAYER_IDS } from '@/stores/artwork/artworkSnapshot';
import { getArtworkLayerKind, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import {
  doesRectIntersectBounds,
  isRectFullyContained,
} from '@makeit-pod/core/shared/geometry/bounds';
import {
  createSelectionRect,
  doesRectIntersectLayout,
  type SelectionRect,
} from '@/utils/artworkEditor.util';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { measureViewportPanelInsets } from '@/components/artwork/editor/canvas/ViewportBoundsContext';
import { TOOLBAR_VIEWPORT_MARGIN } from '@/lib/artwork/toolbarClamp';

type PointerHandler = React.PointerEventHandler<HTMLDivElement>;

type ViewportEventHandlers = {
  onPointerDown: PointerHandler;
  onPointerMove: PointerHandler;
  onPointerUp: () => void;
  onPointerCancel?: () => void;
};

type Params = {
  viewportRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<Konva.Stage | null>;
  eventHandlers: ViewportEventHandlers;
  isDisabled: boolean;
  safeLayoutItems: ArtworkLayoutItem[];
  setSelectedLayoutIds: (ids: string[], active?: string) => void;
  clearSelection: () => void;
  overlayRef: RefObject<HTMLDivElement | null>;
  suppressNextBoardClickRef: React.RefObject<boolean>;
};

const HIT_TEST_THROTTLE_MS = 16;
const DRAG_THRESHOLD_PX = 3;
const AUTO_PAN_EDGE_PX = 8;
const AUTO_PAN_RAMP_PX = 24;
const AUTO_PAN_MAX_SPEED_PX_PER_SECOND = 900;
const AUTO_PAN_MAX_FRAME_SECONDS = 0.05;

type MarqueeBaseSelection = {
  layers: readonly ArtworkSelectedLayer[];
  layoutIds: readonly string[];
};

function resolveAutoPanSpeed(position: number, min: number, max: number): number {
  const before = min + AUTO_PAN_EDGE_PX - position;
  const after = position - (max - AUTO_PAN_EDGE_PX);
  const depth = Math.max(before, after);
  if (depth <= 0) return 0;
  const speed = Math.min(1, depth / AUTO_PAN_RAMP_PX) * AUTO_PAN_MAX_SPEED_PX_PER_SECOND;
  return before > after ? -speed : speed;
}

function xorBy<T>(base: readonly T[], next: readonly T[], keyOf: (item: T) => string): T[] {
  const baseKeys = new Set(base.map(keyOf));
  const nextKeys = new Set(next.map(keyOf));
  return [
    ...base.filter((item) => !nextKeys.has(keyOf(item))),
    ...next.filter((item) => !baseKeys.has(keyOf(item))),
  ];
}

function dropNestedLayers(
  layers: readonly ArtworkSelectedLayer[],
  layouts: readonly ArtworkLayoutItem[],
): ArtworkSelectedLayer[] {
  const selectedIds = new Set(layers.map((layer) => String(layer.id)));
  const nestedIds = new Set<string>();
  const walk = (nodes: readonly SelectableArtworkLayer[], insideSelected: boolean): void => {
    for (const node of nodes) {
      const id = String(node.id);
      if (insideSelected && selectedIds.has(id)) nestedIds.add(id);
      const children = (node as { layers?: readonly SelectableArtworkLayer[] }).layers;
      if (children?.length) walk(children, insideSelected || selectedIds.has(id));
    }
  };
  for (const layout of layouts) {
    walk((layout.layers ?? []) as unknown as readonly SelectableArtworkLayer[], false);
  }
  return layers.filter((layer) => !nestedIds.has(String(layer.id)));
}

export function toggleMarqueeSelection(
  base: MarqueeBaseSelection,
  next: MarqueeBaseSelection,
  layouts: readonly ArtworkLayoutItem[],
): { layers: ArtworkSelectedLayer[]; layoutIds: string[] } {
  const ownersOf = (layers: readonly ArtworkSelectedLayer[]): string[] =>
    layouts
      .filter((layout) => {
        const nodes = (layout.layers ?? []).filter(isSelectableArtworkLayer);
        return layers.some((layer) => findNodeContext(nodes, String(layer.id)) !== null);
      })
      .map((layout) => layout.id);
  const wholeLayoutsOf = (selection: MarqueeBaseSelection): string[] => {
    const owners = new Set(ownersOf(selection.layers));
    return selection.layoutIds.filter((id) => !owners.has(id));
  };
  const toggledLayers = xorBy(base.layers, next.layers, (layer) => String(layer.id));
  if (base.layers.length > 0) {
    const layers = dropNestedLayers(toggledLayers, layouts);
    return { layers, layoutIds: ownersOf(layers) };
  }
  const layers = toggledLayers;
  const wholeLayoutIds = xorBy(wholeLayoutsOf(base), wholeLayoutsOf(next), String);
  return { layers, layoutIds: [...new Set([...ownersOf(layers), ...wholeLayoutIds])] };
}

/** Removes the marquee highlight preview, if any is on screen. */
function clearMarqueePreview(): void {
  const state = useArtworkEditorStore.getState();
  if (state.marqueeHitLayerIds.size > 0) state.setMarqueeHitLayerIds(EMPTY_MARQUEE_HIT_LAYER_IDS);
}

function rectsEqual(a: SelectionRect, b: SelectionRect): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

/**
 * Recursively traverse layers within a layout (or within a group/object layer),
 * applying the accumulated ancestor offset. Returns the list of layers that
 * should be selected:
 *
 * - **Group (Object layer)**: if the marquee fully contains the group's frame,
 *   select the group itself (mode `'object'`). Otherwise, if the marquee
 *   intersects, drill into the group's children.
 * - **Leaf layer**: select if the marquee intersects the layer's world bounds.
 */
function traverseLayersForHitTest(
  layers: readonly SelectableArtworkLayer[],
  offsetX: number,
  offsetY: number,
  rect: SelectionRect,
): ArtworkSelectedLayer[] {
  const hits: ArtworkSelectedLayer[] = [];

  for (const layer of layers) {
    if (!isSelectableArtworkLayer(layer)) continue;
    if (isNodeHidden(layer) || isNodeLocked(layer)) continue;

    const bounds = {
      x: offsetX + layer.xCoordinate,
      y: offsetY + layer.yCoordinate,
      width: layer.width,
      height: layer.height,
    };

    if (isArtworkObjectLayer(layer) && layer.layers.length > 0) {
      if (isRectFullyContained(rect, bounds)) {
        hits.push({ id: layer.id, mode: getArtworkLayerKind(layer) });
        continue;
      }
      if (!doesRectIntersectBounds(rect, bounds)) continue;
      hits.push(...traverseLayersForHitTest(layer.layers, bounds.x, bounds.y, rect));
    } else {
      if (!doesRectIntersectBounds(rect, bounds)) continue;
      hits.push({ id: layer.id, mode: getArtworkLayerKind(layer) });
    }
  }

  return hits;
}

type MarqueeHits = {
  hitLayers: readonly ArtworkSelectedLayer[];
  layoutsWithHitLayers: readonly string[];
  fullyContainedLayoutIds: readonly string[];
  intersectingLayoutIds: readonly string[];
};

/**
 * What releasing the marquee selects for a hit set: the hit layers together
 * with their boards and the fully contained boards; else the fully contained
 * boards; else the boards it intersects. `layers` is empty for a board-only
 * selection. The drag preview and the release commit both read this, so the
 * highlight always shows exactly what will be selected.
 */
export function resolveMarqueeSelection(hits: MarqueeHits): {
  layers: readonly ArtworkSelectedLayer[];
  layoutIds: string[];
} {
  if (hits.hitLayers.length > 0) {
    return {
      layers: hits.hitLayers,
      layoutIds: [...new Set([...hits.layoutsWithHitLayers, ...hits.fullyContainedLayoutIds])],
    };
  }
  if (hits.fullyContainedLayoutIds.length > 0) {
    return { layers: [], layoutIds: [...hits.fullyContainedLayoutIds] };
  }
  return { layers: [], layoutIds: [...hits.intersectingLayoutIds] };
}

export function useMarqueeSelection({
  viewportRef,
  stageRef,
  eventHandlers,
  isDisabled,
  safeLayoutItems,
  setSelectedLayoutIds,
  clearSelection,
  overlayRef,
  suppressNextBoardClickRef,
}: Params) {
  const startPointRef = useRef<ArtworkLayoutPoint | null>(null);
  const currentRectRef = useRef<SelectionRect | null>(null);
  const intersectingLayoutIdsRef = useRef<string[]>([]);
  const hitLayersRef = useRef<ArtworkSelectedLayer[]>([]);
  const layoutsWithHitLayersRef = useRef<string[]>([]);
  const fullyContainedLayoutIdsRef = useRef<string[]>([]);
  const lastHitTestTimeRef = useRef<number>(0);
  const hasDraggedRef = useRef(false);
  /** Ids of the highlight preview last written to the store, joined — skips no-op writes. */
  const previewKeyRef = useRef('');
  const baseSelectionRef = useRef<MarqueeBaseSelection | null>(null);
  const downPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const autoPanFrameRef = useRef<number | null>(null);
  const windowListenersRef = useRef<(() => void) | null>(null);
  const panelInsetsRef = useRef({ left: 0, right: 0 });
  const autoPanTimeRef = useRef<number | null>(null);

  const updateOverlay = useCallback(
    (rect: SelectionRect | null) => {
      const el = overlayRef.current;
      if (!el) return;
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        el.style.display = 'none';
        return;
      }
      el.style.display = 'block';
      el.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
      el.style.width = `${rect.width}px`;
      el.style.height = `${rect.height}px`;
    },
    [overlayRef],
  );

  const resolveCurrentSelection = useCallback(
    () =>
      resolveMarqueeSelection({
        hitLayers: hitLayersRef.current,
        layoutsWithHitLayers: layoutsWithHitLayersRef.current,
        fullyContainedLayoutIds: fullyContainedLayoutIdsRef.current,
        intersectingLayoutIds: intersectingLayoutIdsRef.current,
      }),
    [],
  );

  const resolveCommit = useCallback(() => {
    const base = baseSelectionRef.current;
    if (!base) return resolveCurrentSelection();
    if (base.layers.length > 0) {
      return toggleMarqueeSelection(
        base,
        { layers: hitLayersRef.current, layoutIds: [] },
        safeLayoutItems,
      );
    }
    if (base.layoutIds.length > 0) {
      return toggleMarqueeSelection(
        base,
        { layers: [], layoutIds: intersectingLayoutIdsRef.current },
        safeLayoutItems,
      );
    }
    return resolveCurrentSelection();
  }, [resolveCurrentSelection, safeLayoutItems]);

  const updatePreview = useCallback(() => {
    const { layers, layoutIds } = resolveCommit();
    const base = baseSelectionRef.current;
    const baseIds = new Set(
      base ? [...base.layers.map((layer) => String(layer.id)), ...base.layoutIds] : [],
    );
    const previewLayoutIds = base && base.layers.length > 0 ? [] : layoutIds;
    const ids = [...layers.map((layer) => String(layer.id)), ...previewLayoutIds].filter(
      (id) => !baseIds.has(id),
    );
    const key = ids.join('\n');
    if (key === previewKeyRef.current) return;
    previewKeyRef.current = key;
    useArtworkEditorStore.getState().setMarqueeHitLayerIds(new Set(ids));
  }, [resolveCommit]);

  /** Runs the hit test; returns whether the hit set changed since the previous run. */
  const runHitTest = useCallback(
    (nextRect: SelectionRect): boolean => {
      const intersectingLayoutIds: string[] = [];
      const hitLayoutIds: string[] = [];
      const hitLayers: ArtworkSelectedLayer[] = [];
      const fullyContainedLayoutIds: string[] = [];
      const isLayerOnly = (baseSelectionRef.current?.layers.length ?? 0) > 0;

      for (const layout of safeLayoutItems) {
        // Hidden boards are invisible on canvas (like hidden layers) — the
        // marquee must not select them or the layers they contain.
        if (!layout.isCanvas && layout.hidden) continue;

        if (!layout.isCanvas) {
          const layoutBounds = {
            x: layout.xCoordinate,
            y: layout.yCoordinate,
            width: layout.width,
            height: layout.height,
          };
          if (!isLayerOnly && isRectFullyContained(nextRect, layoutBounds)) {
            fullyContainedLayoutIds.push(layout.id);
            intersectingLayoutIds.push(layout.id);
            continue;
          }
          if (!doesRectIntersectLayout(nextRect, layout)) continue;
        }
        // The virtual canvas layout is not a selectable board — only its free-floating
        // layers (hit-tested below) can be selected by the marquee. Adding the canvas
        // itself here would select it alongside a board and blow up the multi-layout
        // chrome into a frame spanning both.
        if (!layout.isCanvas) {
          intersectingLayoutIds.push(layout.id);
        }

        const layers = layout.layers;
        if (!layers || layers.length === 0) continue;

        const layerHits = traverseLayersForHitTest(
          layers as unknown as readonly SelectableArtworkLayer[],
          layout.xCoordinate,
          layout.yCoordinate,
          nextRect,
        );
        if (layerHits.length > 0) {
          hitLayers.push(...layerHits);
          hitLayoutIds.push(layout.id);
        }
      }

      const prevIntersecting = intersectingLayoutIdsRef.current;
      const prevHitLayers = hitLayersRef.current;
      const prevLayoutsWithHits = layoutsWithHitLayersRef.current;
      const prevFullyContained = fullyContainedLayoutIdsRef.current;

      if (
        intersectingLayoutIds.length === prevIntersecting.length &&
        hitLayoutIds.length === prevLayoutsWithHits.length &&
        hitLayers.length === prevHitLayers.length &&
        fullyContainedLayoutIds.length === prevFullyContained.length
      ) {
        let unchanged = true;
        for (let i = 0; i < hitLayers.length && unchanged; i += 1) {
          if (hitLayers[i].id !== prevHitLayers[i]?.id) unchanged = false;
        }
        if (unchanged) {
          for (let i = 0; i < intersectingLayoutIds.length && unchanged; i += 1) {
            if (intersectingLayoutIds[i] !== prevIntersecting[i]) unchanged = false;
          }
        }
        if (unchanged) {
          for (let i = 0; i < fullyContainedLayoutIds.length && unchanged; i += 1) {
            if (fullyContainedLayoutIds[i] !== prevFullyContained[i]) unchanged = false;
          }
        }
        if (unchanged) return false;
      }

      intersectingLayoutIdsRef.current = intersectingLayoutIds;
      hitLayersRef.current = hitLayers;
      layoutsWithHitLayersRef.current = hitLayoutIds;
      fullyContainedLayoutIdsRef.current = fullyContainedLayoutIds;
      return true;
    },
    [safeLayoutItems],
  );

  // The preview lives in the store: an unmount mid-drag must not leave it behind.
  useEffect(() => clearMarqueePreview, []);

  const updateMarquee = useCallback(
    (clientX: number, clientY: number) => {
      const startPoint = startPointRef.current;
      const viewport = viewportRef.current;
      if (!startPoint || !viewport) return;

      const bounds = viewport.getBoundingClientRect();
      const cam = useArtworkEditorStore.getState().camera;
      const currentPoint: ArtworkLayoutPoint = {
        x: (clientX - bounds.left - cam.x) / cam.zoom,
        y: (clientY - bounds.top - cam.y) / cam.zoom,
      };
      const downPoint = downPointRef.current;
      if (
        !hasDraggedRef.current &&
        downPoint &&
        Math.hypot(clientX - downPoint.x, clientY - downPoint.y) < DRAG_THRESHOLD_PX
      ) {
        return;
      }
      const nextRect = createSelectionRect(startPoint, currentPoint);
      hasDraggedRef.current = true;

      if (currentRectRef.current && rectsEqual(currentRectRef.current, nextRect)) {
        return;
      }
      currentRectRef.current = nextRect;
      updateOverlay(nextRect);

      const now = performance.now();
      if (now - lastHitTestTimeRef.current < HIT_TEST_THROTTLE_MS) {
        return;
      }
      lastHitTestTimeRef.current = now;
      // Highlight what the marquee would select while dragging (#646). Only the
      // borders that change re-render; committing the selection here instead
      // re-renders the editor, toolbars and property panel on every hit change
      // and makes the drag stutter.
      if (runHitTest(nextRect)) updatePreview();
    },
    [runHitTest, updatePreview, updateOverlay, viewportRef],
  );

  const stepAutoPan = useCallback(
    (time: number) => {
      autoPanFrameRef.current = null;
      const pointer = lastPointerRef.current;
      const viewport = viewportRef.current;
      const elapsed =
        autoPanTimeRef.current === null
          ? 0
          : Math.min(AUTO_PAN_MAX_FRAME_SECONDS, (time - autoPanTimeRef.current) / 1000);
      autoPanTimeRef.current = null;
      if (!pointer || !viewport || !startPointRef.current || !hasDraggedRef.current) return;

      const bounds = viewport.getBoundingClientRect();
      const insets = panelInsetsRef.current;
      const speedX = resolveAutoPanSpeed(
        pointer.x,
        bounds.left + insets.left,
        bounds.right - insets.right,
      );
      const speedY = resolveAutoPanSpeed(
        pointer.y,
        bounds.top + TOOLBAR_VIEWPORT_MARGIN.top,
        bounds.bottom,
      );
      if (speedX === 0 && speedY === 0) return;

      if (elapsed > 0) {
        useArtworkEditorStore.getState().setCamera((camera) => ({
          ...camera,
          x: camera.x - speedX * elapsed,
          y: camera.y - speedY * elapsed,
        }));
        updateMarquee(pointer.x, pointer.y);
      }
      autoPanTimeRef.current = time;
      autoPanFrameRef.current = requestAnimationFrame(autoPanStepRef.current);
    },
    [updateMarquee, viewportRef],
  );

  const autoPanStepRef = useRef(stepAutoPan);
  autoPanStepRef.current = stepAutoPan;

  const dragMarqueeTo = useCallback(
    (clientX: number, clientY: number) => {
      lastPointerRef.current = { x: clientX, y: clientY };
      updateMarquee(clientX, clientY);
      if (autoPanFrameRef.current === null) {
        autoPanFrameRef.current = requestAnimationFrame(autoPanStepRef.current);
      }
    },
    [updateMarquee],
  );

  const stopAutoPan = useCallback(() => {
    if (autoPanFrameRef.current !== null) cancelAnimationFrame(autoPanFrameRef.current);
    autoPanFrameRef.current = null;
    autoPanTimeRef.current = null;
    lastPointerRef.current = null;
    windowListenersRef.current?.();
    windowListenersRef.current = null;
  }, []);

  const dragMarqueeToRef = useRef(dragMarqueeTo);
  dragMarqueeToRef.current = dragMarqueeTo;
  const stopInteractionsRef = useRef<() => void>(() => {});

  const attachWindowListeners = useCallback(() => {
    windowListenersRef.current?.();
    const handleMove = (event: PointerEvent) => {
      const viewport = viewportRef.current;
      if (viewport && event.target instanceof Node && viewport.contains(event.target)) return;
      dragMarqueeToRef.current(event.clientX, event.clientY);
    };
    const handleEnd = () => stopInteractionsRef.current();
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    windowListenersRef.current = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [viewportRef]);

  useEffect(() => stopAutoPan, [stopAutoPan]);

  const handleViewportPointerDown: PointerHandler = useCallback(
    (event) => {
      // A release outside the viewport never reaches stopViewportInteractions —
      // drop that marquee's leftover highlight on the next press.
      clearMarqueePreview();
      previewKeyRef.current = '';
      eventHandlers.onPointerDown(event);
      if (event.defaultPrevented || isDisabled || event.button !== 0) return;

      const target = event.target;
      const isBoard = target instanceof Element && Boolean(target.closest('[data-board]'));
      const isPanel = target instanceof Element && Boolean(target.closest('[data-panel]'));
      const isColorPicker =
        target instanceof Element && Boolean(target.closest('[data-color-picker-modal]'));
      if (isBoard || isPanel || isColorPicker) return;

      let hitShape: ReturnType<Konva.Stage['getIntersection']> = null;
      if (target instanceof HTMLCanvasElement) {
        const stage = stageRef.current;
        if (stage) {
          const viewport = viewportRef.current;
          const bounds = viewport?.getBoundingClientRect();
          if (bounds) {
            const pointerPos = {
              x: event.clientX - bounds.left,
              y: event.clientY - bounds.top,
            };
            hitShape = stage.getIntersection(pointerPos);
            // Only bail out if clicking on a real layer shape, not the board background
            // Empty boards are draggable — do not start marquee over them.
            if (hitShape && hitShape.name() !== '__board_background__') return;
            if (hitShape && hitShape.getAttr('isEmpty') === true) return;
          }
        }
      }

      // Click on truly empty canvas (no Konva shape) → deselect all
      if (!hitShape && !event.shiftKey) {
        clearSelection();
      }
      // If hitShape is the board background, the Konva handler already selected the board.
      // Don't clear — let the board stay selected until/unless the user drags.

      const viewport = viewportRef.current;
      if (!viewport) return;

      const bounds = viewport.getBoundingClientRect();
      const cam = useArtworkEditorStore.getState().camera;
      const startPoint: ArtworkLayoutPoint = {
        x: (event.clientX - bounds.left - cam.x) / cam.zoom,
        y: (event.clientY - bounds.top - cam.y) / cam.zoom,
      };

      startPointRef.current = startPoint;
      currentRectRef.current = { x: startPoint.x, y: startPoint.y, width: 0, height: 0 };
      intersectingLayoutIdsRef.current = [];
      hitLayersRef.current = [];
      layoutsWithHitLayersRef.current = [];
      fullyContainedLayoutIdsRef.current = [];
      hasDraggedRef.current = false;
      downPointRef.current = { x: event.clientX, y: event.clientY };
      if (event.shiftKey) {
        const { selectedLayers, selectedLayoutIds } = useArtworkEditorStore.getState();
        baseSelectionRef.current = { layers: selectedLayers, layoutIds: selectedLayoutIds };
      } else {
        baseSelectionRef.current = null;
      }
      lastPointerRef.current = null;
      panelInsetsRef.current = measureViewportPanelInsets(viewport);
      attachWindowListeners();
      updateOverlay(null);
    },
    [
      attachWindowListeners,
      clearSelection,
      eventHandlers,
      isDisabled,
      stageRef,
      updateOverlay,
      viewportRef,
    ],
  );

  const handleViewportPointerMove: PointerHandler = useCallback(
    (event) => {
      if (!startPointRef.current) {
        if (useArtworkEditorStore.getState().isPanning) {
          eventHandlers.onPointerMove(event);
        }
        return;
      }
      dragMarqueeTo(event.clientX, event.clientY);
    },
    [dragMarqueeTo, eventHandlers],
  );

  const stopViewportInteractions = useCallback(() => {
    stopAutoPan();
    clearMarqueePreview();
    previewKeyRef.current = '';
    if (hasDraggedRef.current && startPointRef.current) {
      if (currentRectRef.current) {
        runHitTest(currentRectRef.current);
      }

      const { layers, layoutIds } = resolveCommit();
      if (layers.length > 0) {
        useArtworkEditorStore.getState().setLayerSelection([...layers], layoutIds);
      } else {
        setSelectedLayoutIds(layoutIds, layoutIds.at(-1));
      }

      // Suppress the subsequent Konva `click` on the board background so it
      // doesn't call setActiveLayoutId and clear the marquee selection.
      suppressNextBoardClickRef.current = true;
    }

    eventHandlers.onPointerUp();
    startPointRef.current = null;
    currentRectRef.current = null;
    intersectingLayoutIdsRef.current = [];
    hitLayersRef.current = [];
    layoutsWithHitLayersRef.current = [];
    fullyContainedLayoutIdsRef.current = [];
    hasDraggedRef.current = false;
    baseSelectionRef.current = null;
    updateOverlay(null);
  }, [
    eventHandlers,
    resolveCommit,
    runHitTest,
    setSelectedLayoutIds,
    stopAutoPan,
    suppressNextBoardClickRef,
    updateOverlay,
  ]);
  stopInteractionsRef.current = stopViewportInteractions;

  return {
    handleViewportPointerDown,
    handleViewportPointerMove,
    stopViewportInteractions,
  };
}
