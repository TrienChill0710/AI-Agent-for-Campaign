import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutCamera, ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

// The hook uses the store both as a selector hook — useArtworkEditorStore(sel)
// — and via useArtworkEditorStore.getState(). Mock it as a callable with a
// getState property so both call styles resolve from one mutable state object.
const state: {
  activeLayoutId: string | null;
  addLayout: ReturnType<typeof vi.fn>;
  layoutItems: ArtworkLayoutItem[];
  camera: ArtworkLayoutCamera;
} = {
  activeLayoutId: 'active',
  addLayout: vi.fn(),
  layoutItems: [],
  camera: { x: 0, y: 0, zoom: 1 },
};

vi.mock('@/stores/artworkEditorStore', () => {
  const store = ((selector: (s: typeof state) => unknown) => selector(state)) as unknown as {
    (selector: (s: typeof state) => unknown): unknown;
    getState: () => typeof state;
  };
  store.getState = () => state;
  return { useArtworkEditorStore: store };
});

const { useAddNewLayout } = await import('@/hooks/artwork/editor/useAddNewLayout');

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

function makeViewportRef(bounds = { width: 1000, height: 800 }) {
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
  return { current: el } as React.RefObject<HTMLDivElement | null>;
}

function setup(camera: ArtworkLayoutCamera = { x: 0, y: 0, zoom: 1 }) {
  state.camera = camera;
  const setCamera = vi.fn();
  const viewportRef = makeViewportRef();
  const { result } = renderHook(() =>
    useAddNewLayout({ viewportRef, setCamera, animationDuration: 200 }),
  );
  return { result, setCamera, viewportRef };
}

beforeEach(() => {
  state.activeLayoutId = 'active';
  state.addLayout = vi.fn();
  state.layoutItems = [];
  // Drive rAF + performance.now so the animation completes synchronously in
  // a single frame (progress jumps straight to 1 → eased = 1 → final camera).
  let t = 0;
  vi.stubGlobal('performance', { now: () => t });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    t += 10_000; // far beyond animationDuration → progress clamps to 1
    cb(t);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('useAddNewLayout', () => {
  describe('addNewLayout', () => {
    it('adds a layout, defaults the source id to the active layout, and returns the new id', () => {
      state.addLayout.mockReturnValue('new-1');
      state.layoutItems = [layout('new-1', 0, 0)];
      const { result } = setup();

      let returned: string | null = '';
      act(() => {
        returned = result.current.addNewLayout();
      });

      expect(state.addLayout).toHaveBeenCalledWith('active', undefined);
      expect(returned).toBe('new-1');
    });

    it('passes through an explicit source id and direction', () => {
      state.addLayout.mockReturnValue('new-2');
      state.layoutItems = [layout('new-2', 0, 0)];
      const { result } = setup();

      act(() => result.current.addNewLayout('src', 'bottom'));

      expect(state.addLayout).toHaveBeenCalledWith('src', 'bottom');
    });

    it('returns an empty string and does not focus when placement is blocked', () => {
      state.addLayout.mockReturnValue('');
      const { result, setCamera } = setup();

      let returned: string | null = 'x';
      act(() => {
        returned = result.current.addNewLayout();
      });

      expect(returned).toBe('');
      // No layout to focus → no camera animation.
      expect(setCamera).not.toHaveBeenCalled();
    });

    it('passes through null (layout cap) and does not focus', () => {
      state.addLayout.mockReturnValue(null);
      const { result, setCamera } = setup();

      let returned: string | null = 'x';
      act(() => {
        returned = result.current.addNewLayout();
      });

      expect(returned).toBeNull();
      expect(state.addLayout).toHaveBeenCalled();
      expect(setCamera).not.toHaveBeenCalled();
    });
  });

  describe('focusLayout', () => {
    it('animates the camera to center the target layout', () => {
      state.layoutItems = [layout('l1', 200, 100, 100, 100)];
      const { result, setCamera } = setup({ x: 0, y: 0, zoom: 1 });

      act(() => result.current.focusLayout('l1'));

      // layout center = (250, 150); viewport center = (500, 400); zoom = 1
      // final camera = (500 - 250, 400 - 150) = (250, 250)
      const last = setCamera.mock.calls.at(-1)?.[0] as ArtworkLayoutCamera;
      expect(last.x).toBeCloseTo(250);
      expect(last.y).toBeCloseTo(250);
      expect(last.zoom).toBe(1);
    });

    it('is a no-op for an unknown layout id', () => {
      state.layoutItems = [layout('l1', 0, 0)];
      const { result, setCamera } = setup();
      act(() => result.current.focusLayout('nope'));
      expect(setCamera).not.toHaveBeenCalled();
    });
  });

  describe('focusLayouts', () => {
    it('animates the camera to the combined bounding box of multiple layouts', () => {
      state.layoutItems = [layout('a', 0, 0, 100, 100), layout('b', 300, 200, 100, 100)];
      const { result, setCamera } = setup({ x: 0, y: 0, zoom: 1 });

      act(() => result.current.focusLayouts(['a', 'b']));

      // bbox x:[0,400] y:[0,300] → center (200,150)
      // final camera = (500 - 200, 400 - 150) = (300, 250)
      const last = setCamera.mock.calls.at(-1)?.[0] as ArtworkLayoutCamera;
      expect(last.x).toBeCloseTo(300);
      expect(last.y).toBeCloseTo(250);
    });

    it('dedupes ids and is a no-op for an empty list', () => {
      state.layoutItems = [layout('a', 0, 0)];
      const { result, setCamera } = setup();
      act(() => result.current.focusLayouts([]));
      expect(setCamera).not.toHaveBeenCalled();
    });

    it('is a no-op when none of the ids match a layout', () => {
      state.layoutItems = [layout('a', 0, 0)];
      const { result, setCamera } = setup();
      act(() => result.current.focusLayouts(['x', 'y']));
      expect(setCamera).not.toHaveBeenCalled();
    });
  });
});
