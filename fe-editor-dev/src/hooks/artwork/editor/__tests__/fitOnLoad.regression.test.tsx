/**
 * Regression: fit-to-screen on load must run for every content shape —
 * including artworks whose content lives only on the virtual canvas
 * (free-floating layers, no boards). Before the fix the view passed
 * `boardLayoutItems` (canvas filtered out) to useArtworkCanvasToolbar, so
 * `handleZoomToFit` no-opped on an empty board list and the camera stayed
 * at the default zoom 1 = 1000% — the reported "layout zoomed in too far
 * after load / after save + return".
 *
 * Mirrors ArtworkEditorViewInner's hook wiring (both hooks + the canvas
 * filter) with real rAF timing.
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_ARTWORK_CAMERA,
  INITIAL_ARTWORK_VIEWPORT_RECT,
} from '@/constants/artworkEditor.constants';
import { useArtworkLayout } from '@/hooks/artwork/editor/useArtworkLayout';
import { useArtworkCanvasToolbar } from '@/hooks/artwork/editor/useArtworkCanvasToolbar';
import { useArtworkSafeLayouts } from '@/hooks/artwork/editor/useArtworkSafeLayouts';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const VIEWPORT = { width: 1440, height: 900 };

const PLACEHOLDER_LAYOUT: ArtworkLayoutItem = {
  id: 'layout-1',
  name: 'Layout #1',
  xCoordinate: 438,
  yCoordinate: 40,
  width: 500,
  height: 500,
  zCoordinate: 1,
  isCanvas: false,
} as ArtworkLayoutItem;

function layout(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
    zCoordinate: z,
    isCanvas: false,
  } as ArtworkLayoutItem;
}

function canvasLayout(layers: ArtworkPersistedLayer[]): ArtworkLayoutItem {
  return {
    id: '__canvas__',
    name: 'Canvas',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 0,
    height: 0,
    zCoordinate: 0,
    isCanvas: true,
    layers,
  } as ArtworkLayoutItem;
}

function textLayer(id: string, x: number, y: number, w: number, h: number): ArtworkPersistedLayer {
  return {
    id,
    type: 'TEXT',
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
    zCoordinate: 0,
  } as unknown as ArtworkPersistedLayer;
}

/** Canvas-only artwork: virtual canvas with free-floating layers, NO boards. */
const CANVAS_ONLY_LAYOUTS: ArtworkLayoutItem[] = [
  canvasLayout([textLayer('floating-layer-1', 200, 150, 300, 80)]),
];

/** Boards far from the origin + a free-floating canvas layer beside them. */
const BOARDS_WITH_FLOATING_LAYER: ArtworkLayoutItem[] = [
  canvasLayout([textLayer('floating-layer-1', 1400, 160, 200, 80)]),
  layout('layout-1', 0, 0, 1200, 800, 1),
];

const REAL_LAYOUTS: ArtworkLayoutItem[] = [
  layout('layout-1', 0, 0, 1200, 800, 1),
  layout('layout-2', 1400, 100, 600, 400, 2),
];

function makeViewport(bounds = VIEWPORT) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: bounds.width,
      bottom: bounds.height,
      width: bounds.width,
      height: bounds.height,
      toJSON: () => ({}),
    }) as DOMRect;
  el.setPointerCapture = vi.fn();
  el.releasePointerCapture = vi.fn();
  document.body.appendChild(el);
  return el;
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

/** Combines the fixed camera wiring of ArtworkEditorViewInner. */
function useInnerWiring() {
  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);
  const safeLayoutItems = useArtworkSafeLayouts(layoutItems);
  const layout = useArtworkLayout({
    defaultCamera: DEFAULT_ARTWORK_CAMERA,
    initialRect: INITIAL_ARTWORK_VIEWPORT_RECT,
    panOnBackgroundDrag: false,
  });
  const toolbar = useArtworkCanvasToolbar({
    layoutItems: safeLayoutItems,
    setCamera: layout.setCamera,
    viewportRef: layout.viewportRef,
  });
  return { ...layout, ...toolbar };
}

beforeEach(() => {
  // Fresh store like a full page load: placeholder layouts + default camera.
  useArtworkEditorStore.setState({ layoutItems: [PLACEHOLDER_LAYOUT] });
  useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 1 }, isPanning: false });
  document.body.innerHTML = '';
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('fit-on-load (integrated wiring, real frames)', () => {
  it('ends fitted after the placeholder→real hydrate transition', async () => {
    const viewport = makeViewport();
    const hook = renderHook(() => useInnerWiring());
    hook.result.current.viewportRef.current = viewport;

    await act(async () => {
      await nextFrame();
      await nextFrame();
    });

    // Real artwork hydrates (server fetch / draft restore).
    act(() => {
      useArtworkEditorStore.setState({ layoutItems: [...REAL_LAYOUTS] });
    });

    await act(async () => {
      await nextFrame();
      await nextFrame();
    });

    const camera = useArtworkEditorStore.getState().camera;
    // bbox x 0..2000, y 0..800 → 2000x800; available (1440-320)x(900-320) = 1120x580
    // zoom = min(1120/2000, 580/800) = 0.56
    expect(camera.zoom).not.toBe(1); // NOT the 1000% default
    expect(Math.abs(camera.zoom - 0.56)).toBeLessThan(0.01);
  });

  it('hydrates BEFORE mount (draft-restore path): camera must still end fitted', async () => {
    useArtworkEditorStore.setState({ layoutItems: [...REAL_LAYOUTS] });
    const viewport = makeViewport();
    const hook = renderHook(() => useInnerWiring());
    hook.result.current.viewportRef.current = viewport;

    await act(async () => {
      await nextFrame();
    });

    const camera = useArtworkEditorStore.getState().camera;
    expect(camera.zoom).not.toBe(1);
    expect(Math.abs(camera.zoom - 0.56)).toBeLessThan(0.01);
  });

  it('canvas-only artwork (no boards): fits the free-floating layers instead of staying at 1000%', async () => {
    useArtworkEditorStore.setState({ layoutItems: [...CANVAS_ONLY_LAYOUTS] });
    const viewport = makeViewport();
    const hook = renderHook(() => useInnerWiring());
    hook.result.current.viewportRef.current = viewport;

    await act(async () => {
      await nextFrame();
    });

    const camera = useArtworkEditorStore.getState().camera;
    // Only content = 300x80 layer at (200,150); fit zoom = min(1120/300, 580/80) = 3.73
    expect(camera.zoom).not.toBe(1); // the regression: stuck at 1000%
    expect(Math.abs(camera.zoom - 3.733)).toBeLessThan(0.01);
  });
});

describe('handleZoomToFit with canvas content', () => {
  it('includes a free-floating canvas layer in the fit bbox (does not look hidden)', async () => {
    useArtworkEditorStore.setState({ layoutItems: [...BOARDS_WITH_FLOATING_LAYER] });
    const viewport = makeViewport();
    const hook = renderHook(() => useInnerWiring());
    hook.result.current.viewportRef.current = viewport;

    await act(async () => {
      await nextFrame();
    });

    const camera = useArtworkEditorStore.getState().camera;
    // Content bbox: board x 0..1200,y 0..800 plus layer x 1400..1600,y 160..240
    // → x 0..1600, y 0..800. zoom = min(1120/1600, 580/800) = 0.7
    expect(Math.abs(camera.zoom - 0.7)).toBeLessThan(0.01);
    // Center of the union bbox = (800, 400): camera must center it.
    expect(Math.abs(camera.x - (1440 / 2 - 800 * 0.7))).toBeLessThan(0.01);
    expect(Math.abs(camera.y - (900 / 2 - 400 * 0.7))).toBeLessThanOrEqual(0.01);
  });
});
