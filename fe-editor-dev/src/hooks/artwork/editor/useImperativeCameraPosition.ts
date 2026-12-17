'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  clampToolbarToViewport,
  type ToolbarClampMode,
  type ToolbarMargin,
  type ToolbarSelectionRect,
  type ViewportBounds,
} from '@/lib/artwork/toolbarClamp';
import type { SelectionRect } from '@/utils/artworkEditor.util';
import { TOOLBAR_DRAG_DELTA_EVENT } from '@/hooks/artwork/editor/useArtworkToolbarDragDelta';
import { VIEWPORT_BOUNDS_CHANGE_EVENT } from '@/components/artwork/editor/canvas/ViewportBoundsContext';

/**
 * Optional viewport clamp applied to the anchor before `left`/`top` are
 * written. Keeps the toolbar's visual box inside the visible canvas viewport
 * when the anchored object/board is panned or zoomed off-screen.
 */
export interface ImperativeClampConfig {
  /** Window-space bounds of the visible canvas viewport. */
  getViewportRect: () => ViewportBounds | null;
  /** Whether the element centers itself like the floating shell or the selection toolbar. */
  mode: ToolbarClampMode;
  /** Overrides for the chrome-safe default insets. */
  margin?: Partial<ToolbarMargin>;
  /**
   * Board-local rect of the selection (layer/layout) the toolbar belongs to.
   * When the clamped toolbar would cover it, the toolbar flips below instead.
   */
  selection?: SelectionRect | null;
  /** Screen-space gap kept under the selection when the toolbar flips below it. */
  flipGapScreen?: number;
  /** Screen-space gap for the beside-the-selection fallback; omitted = no side fallback. */
  sideGapScreen?: number;
  /** Height of content drawn above the element's box that must not cover the selection either. */
  extentTopScreen?: number;
  /** Other screen-space rects the toolbar must not cover, read on every pass. */
  getObstacles?: () => ToolbarSelectionRect[];
  /** Window event that re-runs the clamp (an obstacle moved without the camera changing). */
  repositionEvent?: string;
  /** Re-runs the clamp whenever it changes. */
  repositionKey?: unknown;
}

/**
 * Subscribe to `camera` changes imperatively and write the resulting screen
 * position (`left`/`top`) to a DOM ref's style, without triggering a React
 * re-render on pan. Use this instead of subscribing to `camera.x`/`camera.y`
 * when the component only needs to keep a DOM element visually pinned to a
 * board-local anchor during pan/zoom.
 *
 * Returns `setPositionEl` to attach to the positioned DOM element. The caller
 * must provide `anchorX`/`anchorY` (board-local) and optional `extraX`/`extraY`
 * offsets that are applied in screen space (not scaled by zoom).
 *
 * `cameraZoom` IS subscribed via React (returned) because most consumers need
 * it for handle sizes / other geometry that requires re-rendering on zoom.
 *
 * When `clampConfig` is provided, the anchor is additionally clamped to the
 * viewport rect in the same imperative pass, so panning can never push the
 * toolbar off-screen. Element size is measured lazily (the first pass that
 * finds the element — which may mount after the hook, e.g. select-then-show
 * toolbars) and tracked by a ResizeObserver; the observer is re-targeted
 * whenever the element is remounted. Live drags (CSS `--drag-dx/dy` changes)
 * and viewport resizes also wake this pass so the toolbar stays clamped
 * mid-drag and after window/sidebar size changes.
 *
 * Attach `setPositionEl` as the element's `ref`: it assigns the internal ref
 * and applies/clamps the position the moment the element mounts, so a toolbar
 * that mounts, unmounts and remounts is positioned without waiting for a
 * camera/anchor change.
 */
export function useImperativeCameraPosition(
  anchorX: number,
  anchorY: number,
  extraX = 0,
  extraY = 0,
  clampConfig?: ImperativeClampConfig,
): {
  setPositionEl: (node: HTMLDivElement | null) => void;
  cameraZoom: number;
} {
  const cameraZoom = useArtworkEditorStore((s) => s.camera.zoom);
  const positionRef = useRef<HTMLDivElement | null>(null);
  const anchorRef = useRef({ anchorX, anchorY, extraX, extraY });
  anchorRef.current = { anchorX, anchorY, extraX, extraY };
  const clampConfigRef = useRef(clampConfig);
  clampConfigRef.current = clampConfig;
  const sizeRef = useRef({ width: 0, height: 0 });
  const observerRef = useRef<ResizeObserver | null>(null);
  const observedElRef = useRef<HTMLDivElement | null>(null);

  /**
   * Ensure the element size is measured and a ResizeObserver is attached to
   * the *current* element. Runs on every apply pass, so a toolbar whose div
   * mounts after this hook (selection toolbars) still gets measured, and a
   * remounted div re-targets the observer instead of leaving it watching a
   * detached node.
   */
  const ensureSizeAndObserver = (el: HTMLDivElement) => {
    if (sizeRef.current.width === 0) {
      sizeRef.current = { width: el.offsetWidth, height: el.offsetHeight };
    }
    if (observedElRef.current !== el) {
      observerRef.current?.disconnect();
      observerRef.current = null;
      observedElRef.current = el;
      const measure = () => {
        sizeRef.current = { width: el.offsetWidth, height: el.offsetHeight };
        applyPosition();
      };
      observerRef.current = new ResizeObserver(measure);
      observerRef.current.observe(el);
    }
  };

  const applyPosition = () => {
    const el = positionRef.current;
    if (!el) return;
    const { anchorX, anchorY, extraX, extraY } = anchorRef.current;
    const cam = useArtworkEditorStore.getState().camera;
    let left = cam.x + anchorX * cam.zoom + extraX;
    let top = cam.y + anchorY * cam.zoom + extraY;
    const config = clampConfigRef.current;
    if (config) {
      ensureSizeAndObserver(el);
      const { width, height } = sizeRef.current;
      // The drag delta lives on the element as `--drag-dx/dy` CSS variables
      // (set by useArtworkToolbarDragDelta on the same ref). Read them fresh
      // on every pass so a clamped toolbar keeps tracking the drag between
      // size changes, instead of relying on a cache that only updates on
      // resize.
      const dragX = Number.parseFloat(el.style.getPropertyValue('--drag-dx')) || 0;
      const dragY = Number.parseFloat(el.style.getPropertyValue('--drag-dy')) || 0;
      // Convert the board-local selection rect to screen space with the same
      // camera transform as the anchor. Width/height scale with zoom too.
      let selection: ToolbarSelectionRect | undefined;
      if (config.selection) {
        const { x, y, width: selWidth, height: selHeight } = config.selection;
        selection = {
          left: cam.x + x * cam.zoom,
          top: cam.y + y * cam.zoom,
          width: selWidth * cam.zoom,
          height: selHeight * cam.zoom,
        };
      }
      const clamped = clampToolbarToViewport({
        left,
        top,
        mode: config.mode,
        width,
        height,
        zoom: cam.zoom,
        dragX,
        dragY,
        viewport: config.getViewportRect(),
        margin: config.margin,
        selection,
        flipGap: config.flipGapScreen,
        sideGap: config.sideGapScreen,
        extentTop: config.extentTopScreen,
        obstacles: config.getObstacles?.(),
      });
      left = clamped.left;
      top = clamped.top;
    }
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  };

  // Ref callback for the positioned element: assigns the ref and, on mount,
  // applies/clamps the position immediately (during commit, before paint, so
  // there is no flicker). A toolbar that mounts, unmounts and remounts is
  // positioned on every mount without waiting for a camera/anchor change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: ref callback is stable; all inputs are read from refs
  const setPositionEl = useCallback((node: HTMLDivElement | null) => {
    positionRef.current = node;
    if (node) applyPosition();
  }, []);

  // Subscribe to camera changes imperatively — pan/zoom at 60fps without React re-renders.
  // Also wakes on live drag deltas and viewport resizes (see event constants),
  // since those change the toolbar's effective position without touching the
  // camera or anchor. Cleans up the ResizeObserver here so every subscription
  // path (mount or unmount) leaves no dangling observer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: subscription is intentional once; applyPosition reads refs
  useEffect(() => {
    applyPosition();
    let last = useArtworkEditorStore.getState().camera;
    // The drag-delta event fires for every toolbar, but only the one whose
    // delta is live needs this pass — unrelated toolbars would pay a layout
    // read (viewport rect) for nothing on every drag frame.
    const wakeOnDragDelta = () => {
      const el = positionRef.current;
      if (
        el &&
        (el.style.getPropertyValue('--drag-dx') || el.style.getPropertyValue('--drag-dy'))
      ) {
        applyPosition();
      }
    };
    const wakeOnViewportChange = () => applyPosition();
    document.addEventListener(TOOLBAR_DRAG_DELTA_EVENT, wakeOnDragDelta);
    window.addEventListener(VIEWPORT_BOUNDS_CHANGE_EVENT, wakeOnViewportChange);
    const repositionEvent = clampConfigRef.current?.repositionEvent;
    if (repositionEvent) window.addEventListener(repositionEvent, wakeOnViewportChange);
    const unsub = useArtworkEditorStore.subscribe((state) => {
      const cam = state.camera;
      if (cam.x !== last.x || cam.y !== last.y || cam.zoom !== last.zoom) {
        last = cam;
        applyPosition();
      }
    });
    return () => {
      unsub();
      document.removeEventListener(TOOLBAR_DRAG_DELTA_EVENT, wakeOnDragDelta);
      window.removeEventListener(VIEWPORT_BOUNDS_CHANGE_EVENT, wakeOnViewportChange);
      if (repositionEvent) window.removeEventListener(repositionEvent, wakeOnViewportChange);
      observerRef.current?.disconnect();
      observerRef.current = null;
      observedElRef.current = null;
    };
  }, []);

  // Anchor changes (e.g. selecting a different board) happen at interaction frequency,
  // not 60fps. A React effect is the right tool here — no need to mix this concern
  // into the camera subscription.
  // biome-ignore lint/correctness/useExhaustiveDependencies: anchor changes intentionally trigger reposition; applyPosition reads refs
  useEffect(() => {
    applyPosition();
  }, [anchorX, anchorY, extraX, extraY, clampConfig?.repositionKey]);

  return { setPositionEl, cameraZoom };
}
