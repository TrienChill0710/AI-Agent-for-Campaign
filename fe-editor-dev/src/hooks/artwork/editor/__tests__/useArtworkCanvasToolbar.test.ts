import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkCanvasToolbar } from '@/hooks/artwork/editor/useArtworkCanvasToolbar';
import type { ArtworkLayoutCamera, ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const VIEWPORT = { width: 1000, height: 800 };

function makeViewportRef(bounds = VIEWPORT) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: bounds.width,
      bottom: bounds.height,
      ...bounds,
      toJSON: () => ({}),
    }) as DOMRect;
  document.body.appendChild(el);
  return { current: el } as React.RefObject<HTMLDivElement | null>;
}

function layout(id: string, x: number, y: number, w = 100, h = 100): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
    zCoordinate: 0,
  } as ArtworkLayoutItem;
}

function imageLayer(id: string, x: number, y: number, w = 100, h = 100): SelectableArtworkLayer {
  return {
    id,
    type: 'image',
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
  } as unknown as SelectableArtworkLayer;
}

function setStoreCamera(camera: ArtworkLayoutCamera) {
  useArtworkEditorStore.setState({ camera });
}

beforeEach(() => {
  setStoreCamera({ x: 0, y: 0, zoom: 1 });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useArtworkCanvasToolbar', () => {
  it('derives zoomPercent rounded from the camera zoom', () => {
    const setCamera = vi.fn();
    const viewportRef = makeViewportRef();
    setStoreCamera({ x: 0, y: 0, zoom: 1.234 });
    const { result } = renderHook(() =>
      useArtworkCanvasToolbar({ layoutItems: [], setCamera, viewportRef }),
    );
    expect(result.current.zoomPercent).toBe(1234);
  });

  describe('handleZoomChange', () => {
    it('zooms around the viewport center, keeping the center world-point fixed', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      setStoreCamera({ x: 0, y: 0, zoom: 1 });
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({ layoutItems: [], setCamera, viewportRef }),
      );

      act(() => result.current.handleZoomChange(200));

      // 100% = 1:10 (zoom 0.1), nên "200%" = zoom 0.2. center (500,400) world-point
      // is (500,400) at the base zoom; at 0.2 the camera must shift so that same
      // world-point stays under the viewport center.
      expect(setCamera).toHaveBeenCalledWith({
        x: 500 - 500 * 0.2,
        y: 400 - 400 * 0.2,
        zoom: 0.2,
      });
    });

    it('is a no-op when the viewport ref is empty', () => {
      const setCamera = vi.fn();
      const viewportRef = { current: null } as React.RefObject<HTMLDivElement | null>;
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: [],
          setCamera,
          viewportRef,
        }),
      );
      act(() => result.current.handleZoomChange(200));
      expect(setCamera).not.toHaveBeenCalled();
    });
  });

  describe('handleZoomToFit', () => {
    it('fits all layouts centered within padding', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      // two layouts spanning x:[0,300], y:[0,200]
      const items = [layout('a', 0, 0, 100, 100), layout('b', 200, 100, 100, 100)];
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: items,
          setCamera,
          viewportRef,
        }),
      );

      // The auto-fit effect also calls setCamera on mount; assert the explicit call.
      setCamera.mockClear();
      act(() => result.current.handleZoomToFit());

      // bbox 300x200; available = (1000-320)x(800-320) = 680x480
      // zoom = min(680/300, 480/200) = min(2.266, 2.4) = 2.266..
      const call = setCamera.mock.calls.at(-1)?.[0] as ArtworkLayoutCamera;
      expect(call.zoom).toBeCloseTo(680 / 300);
      // center of bbox = (150, 100)
      expect(call.x).toBeCloseTo(1000 / 2 - 150 * (680 / 300));
      expect(call.y).toBeCloseTo(800 / 2 - 100 * (680 / 300));
    });

    it('is a no-op with no layouts', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: [],
          setCamera,
          viewportRef,
        }),
      );
      setCamera.mockClear();
      act(() => result.current.handleZoomToFit());
      expect(setCamera).not.toHaveBeenCalled();
    });
  });

  describe('handleZoomToSelection', () => {
    it('fits the union bounds of the selected layers', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      // board a spans (0..300, 0..200); layer inside spans (10..210, 20..120)
      const items = [layout('a', 0, 0, 300, 200)];
      const byLayout = new Map([['a', [imageLayer('layer-1', 10, 20, 200, 100)]]]);
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: items,
          setCamera,
          viewportRef,
          selectedLayoutIds: ['a'],
          selectedByLayout: byLayout,
        }),
      );

      setCamera.mockClear();
      act(() => result.current.handleZoomToSelection());

      // bbox 200x100; available = (1000-320)x(800-320) = 680x480
      // zoom = min(680/200, 480/100) = min(3.4, 4.8) = 3.4
      const call = setCamera.mock.calls.at(-1)?.[0] as ArtworkLayoutCamera;
      expect(call.zoom).toBeCloseTo(3.4);
      // center of bbox = (110, 70)
      expect(call.x).toBeCloseTo(1000 / 2 - 110 * 3.4);
      expect(call.y).toBeCloseTo(800 / 2 - 70 * 3.4);
    });

    it('fits board bounds when only boards are selected', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      const items = [layout('a', 0, 0, 300, 200), layout('b', 500, 0, 100, 100)];
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: items,
          setCamera,
          viewportRef,
          selectedLayoutIds: ['a'],
          selectedByLayout: new Map(),
        }),
      );

      setCamera.mockClear();
      act(() => result.current.handleZoomToSelection());

      // only board a (300x200) counts: zoom = min(680/300, 480/200)
      const call = setCamera.mock.calls.at(-1)?.[0] as ArtworkLayoutCamera;
      expect(call.zoom).toBeCloseTo(680 / 300);
      expect(call.x).toBeCloseTo(1000 / 2 - 150 * (680 / 300));
      expect(call.y).toBeCloseTo(800 / 2 - 100 * (680 / 300));
    });

    it('falls back to zoom-to-fit when nothing is selected', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      // two layouts spanning x:[0,300], y:[0,200] — same fixtures as the fit test
      const items = [layout('a', 0, 0, 100, 100), layout('b', 200, 100, 100, 100)];
      const { result } = renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: items,
          setCamera,
          viewportRef,
          selectedLayoutIds: [],
          selectedByLayout: new Map(),
        }),
      );

      setCamera.mockClear();
      act(() => result.current.handleZoomToSelection());

      const call = setCamera.mock.calls.at(-1)?.[0] as ArtworkLayoutCamera;
      expect(call.zoom).toBeCloseTo(680 / 300);
      expect(call.x).toBeCloseTo(1000 / 2 - 150 * (680 / 300));
      expect(call.y).toBeCloseTo(800 / 2 - 100 * (680 / 300));
    });
  });

  describe('auto-fit on mount', () => {
    it('auto-fits when layouts are present and the user has not moved the camera', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      const items = [layout('a', 0, 0)];
      renderHook(() =>
        useArtworkCanvasToolbar({
          layoutItems: items,
          setCamera,
          viewportRef,
        }),
      );
      // The mount effect schedules a rAF (synchronous here) that fits.
      expect(setCamera).toHaveBeenCalled();
    });

    it('stops auto-fitting once the user pans (pointerdown) the viewport', () => {
      const setCamera = vi.fn();
      const viewportRef = makeViewportRef();
      const { rerender } = renderHook(
        ({ items }: { items: ArtworkLayoutItem[] }) =>
          useArtworkCanvasToolbar({
            layoutItems: items,
            setCamera,
            viewportRef,
          }),
        { initialProps: { items: [layout('a', 0, 0)] } },
      );
      setCamera.mockClear();

      // User takes over the camera.
      act(() => {
        viewportRef.current?.dispatchEvent(new Event('pointerdown'));
      });

      // New layouts arrive — auto-fit must NOT fire anymore.
      act(() => rerender({ items: [layout('a', 0, 0), layout('b', 500, 500)] }));
      expect(setCamera).not.toHaveBeenCalled();
    });
  });
});
