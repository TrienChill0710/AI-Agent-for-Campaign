/**
 * Regression: canvas resize must zoom-to-fit exactly once with fresh dimensions,
 * and a same-size Apply must be a full no-op (no zoom now, no armed zoom later).
 *
 * Before the fix `resizeArtworkCanvas` always allocated new layoutItems (even for
 * identical sizes) and `useArtworkResize` unconditionally armed its pending flag,
 * so a same-size Apply left a stale pending zoom that fired on the next unrelated
 * layout change — and every Apply churned memos/timers for nothing.
 *
 * Mirrors ArtworkEditorViewInner's hook wiring with real rAF timing.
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
import { useArtworkResize } from '@/hooks/artwork/editor/useArtworkResize';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const VIEWPORT = { width: 1440, height: 900 };
// FIT_PADDING = 160 on every side in useArtworkCanvasToolbar.
const AVAILABLE = { width: 1440 - 320, height: 900 - 320 };

function board(id: string, w: number, h: number): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: w,
    height: h,
    zCoordinate: 1,
    isCanvas: false,
  } as ArtworkLayoutItem;
}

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

/** Combines the resize-related wiring of ArtworkEditorViewInner. */
function useResizeWiring() {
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
  const resizeArtworkCanvas = useArtworkEditorStore((s) => s.resizeArtworkCanvas);
  const handleResize = useArtworkResize(resizeArtworkCanvas, toolbar.handleZoomToFit);
  return { ...layout, ...toolbar, handleResize };
}

const fitZoomFor = (w: number, h: number) => Math.min(AVAILABLE.width / w, AVAILABLE.height / h);

beforeEach(() => {
  useArtworkEditorStore.setState({
    layoutItems: [board('board-1', 500, 500)],
    camera: { x: 0, y: 0, zoom: 1 },
    isPanning: false,
  });
  document.body.innerHTML = '';
});

afterEach(() => {
  document.body.innerHTML = '';
});

async function settle(frames = 3) {
  await act(async () => {
    for (let i = 0; i < frames; i += 1) {
      await nextFrame();
    }
  });
}

describe('useArtworkResize (integrated wiring, real frames)', () => {
  it('zooms to fit with the fresh dimensions after a real resize', async () => {
    const viewport = makeViewport();
    const hook = renderHook(() => useResizeWiring());
    hook.result.current.viewportRef.current = viewport;
    await settle();

    act(() => {
      hook.result.current.handleResize(800, 600);
    });
    await settle();

    const camera = useArtworkEditorStore.getState().camera;
    // A stale-closure zoom would reuse the old 500x500 geometry (zoom 1.16).
    expect(Math.abs(camera.zoom - fitZoomFor(800, 600))).toBeLessThan(0.01);
  });

  it('same-size Apply is a full no-op and arms no deferred zoom', async () => {
    const viewport = makeViewport();
    const hook = renderHook(() => useResizeWiring());
    hook.result.current.viewportRef.current = viewport;
    await settle();

    // Sync everything to 800x600 first (real change), then Apply the same size.
    act(() => {
      hook.result.current.handleResize(800, 600);
    });
    await settle();
    const fitted = useArtworkEditorStore.getState().camera;

    act(() => {
      hook.result.current.handleResize(800, 600);
    });
    await settle();
    const afterNoOp = useArtworkEditorStore.getState().camera;
    expect(afterNoOp.zoom).toBe(fitted.zoom);
    expect(afterNoOp.x).toBe(fitted.x);
    expect(afterNoOp.y).toBe(fitted.y);

    // Unrelated layer-only change grows the fit bbox without touching board
    // geometry: a leaked pending flag would zoom out here, correct code stays.
    act(() => {
      const { layoutItems } = useArtworkEditorStore.getState();
      useArtworkEditorStore.setState({
        layoutItems: layoutItems.map((item) =>
          item.isCanvas
            ? item
            : {
                ...item,
                layers: [
                  {
                    id: 'far-layer',
                    xCoordinate: 5000,
                    yCoordinate: 5000,
                    width: 100,
                    height: 100,
                  } as ArtworkPersistedLayer,
                ],
              },
        ),
      });
    });
    await settle();
    const afterLayerChange = useArtworkEditorStore.getState().camera;
    expect(afterLayerChange.zoom).toBe(fitted.zoom);
    expect(afterLayerChange.x).toBe(fitted.x);
    expect(afterLayerChange.y).toBe(fitted.y);
  });
});
