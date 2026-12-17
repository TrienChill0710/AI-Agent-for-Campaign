import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkLayout } from '@/hooks/artwork/editor/useArtworkLayout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

// jsdom doesn't lay out elements, so getBoundingClientRect returns zeros and
// setPointerCapture is undefined. We attach a real <div> to the ref, stub its
// bounds to a fixed viewport, and stub requestAnimationFrame to run synchronously.

const VIEWPORT = { width: 1000, height: 800 } as const;

function makeViewport(bounds: Partial<DOMRect> = {}) {
  const el = document.createElement('div');
  const rect: DOMRect = {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: VIEWPORT.width,
    bottom: VIEWPORT.height,
    width: VIEWPORT.width,
    height: VIEWPORT.height,
    toJSON: () => ({}),
    ...bounds,
  } as DOMRect;
  el.getBoundingClientRect = () => rect;
  // jsdom has no pointer capture
  el.setPointerCapture = vi.fn();
  el.releasePointerCapture = vi.fn();
  document.body.appendChild(el);
  return el;
}

/**
 * Render the hook with a viewport element already attached to viewportRef.
 * Returns the renderHook result plus the viewport element.
 */
function renderLayout(options?: Parameters<typeof useArtworkLayout>[0], bounds?: Partial<DOMRect>) {
  const viewport = makeViewport(bounds);
  const utils = renderHook(() => {
    const hook = useArtworkLayout(options);
    // Assign during render so the mount effect (which depends only on stable
    // callbacks, not the ref) sees the viewport and attaches the wheel listener.
    hook.viewportRef.current = viewport;
    return hook;
  });
  return { ...utils, viewport };
}

function pointerEvent(props: Partial<PointerEvent> & { target?: EventTarget }) {
  return {
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    currentTarget: makeViewport(),
    preventDefault: vi.fn(),
    ...props,
    target: props.target ?? document.createElement('div'),
  } as unknown as React.PointerEvent<HTMLDivElement>;
}

// jsdom's WheelEvent constructor ignores the dictionary for deltaX/deltaY/
// deltaMode and hardcodes them to 0, so define them explicitly (jsdom#2102).
function wheelEvent(init: WheelEventInit = {}) {
  const event = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  Object.defineProperties(event, {
    deltaX: { value: init.deltaX ?? 0 },
    deltaY: { value: init.deltaY ?? 0 },
    deltaMode: { value: init.deltaMode ?? 0 },
  });
  return event;
}

beforeEach(() => {
  // Reset store camera/isPanning to defaults so tests don't leak state.
  useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 1 }, isPanning: false });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  });
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useArtworkLayout', () => {
  describe('initial state', () => {
    it('starts with the default camera and idle flags', () => {
      renderHook(() => useArtworkLayout());
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(useArtworkEditorStore.getState().isPanning).toBe(false);
    });

    it('honours a custom defaultCamera', () => {
      const defaultCamera = { x: 10, y: 20, zoom: 2 };
      renderHook(() => useArtworkLayout({ defaultCamera }));
      expect(useArtworkEditorStore.getState().camera).toEqual(defaultCamera);
    });
  });

  describe('fitRect', () => {
    it('centers the rect and scales it to fit within padding', () => {
      const { result } = renderLayout({ fitPadding: 0 });
      // viewport 1000x800, rect 500x400 → zoom = min(1000/500, 800/400) = 2
      act(() => result.current.fitRect({ x: 0, y: 0, width: 500, height: 400 }));
      const camera = useArtworkEditorStore.getState().camera;
      expect(camera.zoom).toBe(2);
      // center of viewport minus rect-center * zoom
      expect(camera.x).toBe(1000 / 2 - 250 * 2);
      expect(camera.y).toBe(800 / 2 - 200 * 2);
    });

    it('clamps the fit zoom to maxZoom for a tiny rect', () => {
      const { result } = renderLayout({ fitPadding: 0, maxZoom: 4 });
      act(() => result.current.fitRect({ x: 0, y: 0, width: 10, height: 10 }));
      expect(useArtworkEditorStore.getState().camera.zoom).toBe(4);
    });

    it('ignores rects with non-positive dimensions', () => {
      const { result } = renderLayout();
      act(() => result.current.fitRect({ x: 0, y: 0, width: 0, height: 100 }));
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('does nothing when the viewport has no size', () => {
      const { result } = renderLayout({ fitPadding: 0 }, { width: 0, height: 0 });
      act(() => result.current.fitRect({ x: 0, y: 0, width: 500, height: 400 }));
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });

  describe('initialRect', () => {
    it('centers the camera on the initial rect using the default zoom', () => {
      // The mount effect schedules its work via rAF, which fires before we can
      // attach a viewport synchronously. Queue rAF callbacks so we can attach
      // the ref first, then flush.
      const raf: FrameRequestCallback[] = [];
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        raf.push(cb);
        return raf.length;
      });

      const initialRect = { x: 0, y: 0, width: 200, height: 100 };
      const viewport = makeViewport();
      const { result } = renderHook(() => useArtworkLayout({ initialRect }));
      act(() => {
        result.current.viewportRef.current = viewport;
        raf.splice(0).forEach((cb) => {
          cb(0);
        });
      });

      // zoom stays at defaultCamera.zoom (1), camera centers the rect.
      expect(useArtworkEditorStore.getState().camera.zoom).toBe(1);
      expect(useArtworkEditorStore.getState().camera.x).toBe(1000 / 2 - 100);
      expect(useArtworkEditorStore.getState().camera.y).toBe(800 / 2 - 50);
    });
  });

  describe('panning via pointer', () => {
    it('pans the camera by the pointer delta while dragging', () => {
      const { result } = renderLayout();
      // background drag (target is not a board) starts panning
      act(() => {
        result.current.eventHandlers.onPointerDown(pointerEvent({ clientX: 100, clientY: 100 }));
      });
      expect(useArtworkEditorStore.getState().isPanning).toBe(true);

      act(() => {
        result.current.eventHandlers.onPointerMove(pointerEvent({ clientX: 130, clientY: 120 }));
      });
      expect(useArtworkEditorStore.getState().camera.x).toBe(30);
      expect(useArtworkEditorStore.getState().camera.y).toBe(20);

      act(() => result.current.eventHandlers.onPointerUp());
      expect(useArtworkEditorStore.getState().isPanning).toBe(false);
    });

    it('does not pan on board drag when panOnBackgroundDrag is false', () => {
      const board = document.createElement('div');
      board.setAttribute('data-board', '');
      const { result } = renderLayout({ panOnBackgroundDrag: false });
      act(() => {
        result.current.eventHandlers.onPointerDown(pointerEvent({ target: board }));
      });
      expect(useArtworkEditorStore.getState().isPanning).toBe(false);
    });

    it('ignores pointer down inside a panel', () => {
      const panel = document.createElement('div');
      panel.setAttribute('data-panel', '');
      const { result } = renderLayout();
      act(() => {
        result.current.eventHandlers.onPointerDown(pointerEvent({ target: panel }));
      });
      expect(useArtworkEditorStore.getState().isPanning).toBe(false);
    });

    it('does not move the camera if move arrives without a prior down', () => {
      const { result } = renderLayout();
      act(() => {
        result.current.eventHandlers.onPointerMove(pointerEvent({ clientX: 50, clientY: 50 }));
      });
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('batches multiple pointer moves into a single rAF flush', () => {
      const rafCallbacks: FrameRequestCallback[] = [];
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });

      const { result } = renderLayout();
      // Flush any rAF queued during mount
      act(() => {
        rafCallbacks.splice(0).forEach((cb) => {
          cb(0);
        });
      });

      act(() => {
        result.current.eventHandlers.onPointerDown(pointerEvent({ clientX: 0, clientY: 0 }));
      });

      // Fire 3 pointer moves without flushing rAF — camera should NOT update yet
      act(() => {
        result.current.eventHandlers.onPointerMove(pointerEvent({ clientX: 10, clientY: 10 }));
        result.current.eventHandlers.onPointerMove(pointerEvent({ clientX: 25, clientY: 20 }));
        result.current.eventHandlers.onPointerMove(pointerEvent({ clientX: 40, clientY: 30 }));
      });
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

      // Flush rAF — camera should jump by total delta (40, 30) in one update
      act(() => {
        rafCallbacks.splice(0).forEach((cb) => {
          cb(0);
        });
      });
      expect(useArtworkEditorStore.getState().camera.x).toBe(40);
      expect(useArtworkEditorStore.getState().camera.y).toBe(30);
    });

    it('flushes pending pan delta immediately on pointer up', () => {
      const rafCallbacks: FrameRequestCallback[] = [];
      const cancelledIds = new Set<number>();
      let rafIdCounter = 0;
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        const id = ++rafIdCounter;
        rafCallbacks.push([id, cb] as unknown as FrameRequestCallback);
        return id;
      });
      vi.stubGlobal('cancelAnimationFrame', (id: number) => {
        cancelledIds.add(id);
      });

      const { result } = renderLayout();
      // Flush any rAF queued during mount
      act(() => {
        rafCallbacks.splice(0).forEach((entry) => {
          const [id, cb] = entry as unknown as [number, FrameRequestCallback];
          if (!cancelledIds.has(id)) cb(0);
        });
      });

      act(() => {
        result.current.eventHandlers.onPointerDown(pointerEvent({ clientX: 0, clientY: 0 }));
      });

      act(() => {
        result.current.eventHandlers.onPointerMove(pointerEvent({ clientX: 15, clientY: 25 }));
      });
      // rAF not flushed yet, camera still at origin
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

      // pointerUp should flush pending delta immediately
      act(() => result.current.eventHandlers.onPointerUp());
      expect(useArtworkEditorStore.getState().camera.x).toBe(15);
      expect(useArtworkEditorStore.getState().camera.y).toBe(25);
      expect(useArtworkEditorStore.getState().isPanning).toBe(false);
      // No unflushed, uncancelled rAF callback
      const pending = rafCallbacks.filter(
        (entry) => !cancelledIds.has((entry as unknown as [number])[0]),
      );
      expect(pending.length).toBe(0);
    });
  });

  describe('keyboard shortcuts', () => {
    function keydown(init: KeyboardEventInit) {
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true }));
      });
    }

    it('tracks space press/release', () => {
      const { result } = renderLayout();
      keydown({ code: 'Space' });
      expect(result.current.isSpacePressed).toBe(true);
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
      });
      expect(result.current.isSpacePressed).toBe(false);
    });

    it('marks pointer down as handled while space is held', () => {
      const { result } = renderLayout({ panOnBackgroundDrag: false });
      keydown({ code: 'Space' });
      const ev = pointerEvent({});
      act(() => result.current.eventHandlers.onPointerDown(ev));
      // Lets the marquee-selection wrapper bail on defaultPrevented so space+drag
      // pans instead of drawing a selection box on empty canvas.
      expect(ev.preventDefault).toHaveBeenCalled();
    });

    it('does not mark pointer down as handled without a pan trigger', () => {
      const { result } = renderLayout({ panOnBackgroundDrag: false });
      const ev = pointerEvent({});
      act(() => result.current.eventHandlers.onPointerDown(ev));
      expect(ev.preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('wheel zoom', () => {
    const MOUSE = 0.004;
    const PINCH = 0.014375;

    it('zooms by exp(100 × mouse sensitivity) per ctrl+wheel mouse notch', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -120, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(100 * MOUSE), 6);
    });

    it('zooms for metaKey+wheel with the mouse sensitivity', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -120, metaKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(100 * MOUSE), 6);
    });

    it('normalizes DOM_DELTA_LINE (Firefox mouse) to 16px per line', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: 3, deltaMode: 1, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(-48 * MOUSE), 6);
    });

    it('uses the pinch sensitivity for small ctrl+wheel pixel deltas', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -10, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(10 * PINCH), 6);
    });

    it('treats a small ctrl+wheel delta as a mouse while Control is physically held', () => {
      const rafCallbacks: FrameRequestCallback[] = [];
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });
      const flush = () =>
        act(() => {
          rafCallbacks.splice(0).forEach((cb) => {
            cb(0);
          });
        });
      const { viewport } = renderLayout();
      flush();
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Control', ctrlKey: true }));
      });
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -10, ctrlKey: true })));
      flush();
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(10 * MOUSE), 6);

      act(() => {
        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Control', ctrlKey: false }));
      });
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -10, ctrlKey: true })));
      flush();
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(
        Math.exp(10 * MOUSE) * Math.exp(10 * PINCH),
        6,
      );
    });

    it('accumulates pinch events within one frame', () => {
      const rafCallbacks: FrameRequestCallback[] = [];
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });
      const { viewport } = renderLayout();
      act(() => {
        viewport.dispatchEvent(wheelEvent({ deltaY: -10, ctrlKey: true }));
        viewport.dispatchEvent(wheelEvent({ deltaY: -15, ctrlKey: true }));
      });
      expect(useArtworkEditorStore.getState().camera.zoom).toBe(1);
      act(() => {
        rafCallbacks.splice(0).forEach((cb) => {
          cb(0);
        });
      });
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(25 * PINCH), 6);
    });

    it('clamps freak large deltas so one event cannot blow up the zoom', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -5000, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(100 * MOUSE), 6);
    });

    it('clamps to maxZoom', () => {
      const { viewport } = renderLayout({ maxZoom: 1.2 });
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: -120, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBe(1.2);
    });

    it('zooms around the cursor position', () => {
      const { viewport } = renderLayout();
      act(() =>
        viewport.dispatchEvent(
          wheelEvent({ clientX: 200, clientY: 150, deltaY: -150, ctrlKey: true }),
        ),
      );
      const camera = useArtworkEditorStore.getState().camera;
      const zoom = Math.exp(100 * MOUSE);
      expect(camera.zoom).toBeCloseTo(zoom, 6);
      expect(camera.x).toBeCloseTo(200 - 200 * zoom);
      expect(camera.y).toBeCloseTo(150 - 150 * zoom);
    });

    it('does not zoom the canvas on a zoom gesture inside a panel but blocks browser zoom', () => {
      const { viewport } = renderLayout();
      const panel = document.createElement('div');
      panel.setAttribute('data-panel', '');
      viewport.appendChild(panel);
      const event = wheelEvent({ deltaY: -120, ctrlKey: true });
      act(() => panel.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(true);
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('blocks browser zoom gestures outside the viewport', () => {
      renderLayout();
      const toolbar = document.createElement('div');
      document.body.appendChild(toolbar);
      const event = wheelEvent({ deltaY: -10, ctrlKey: true });
      act(() => toolbar.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(true);
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('zooms the canvas from a panel that forwards wheel input', () => {
      const { viewport } = renderLayout();
      const panel = document.createElement('div');
      panel.setAttribute('data-panel', '');
      panel.setAttribute('data-canvas-wheel', '');
      const inner = document.createElement('div');
      panel.appendChild(inner);
      viewport.appendChild(panel);
      act(() => inner.dispatchEvent(wheelEvent({ deltaY: -10, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(10 * PINCH), 6);
    });

    it('pans the canvas from a panel that forwards wheel input', () => {
      const { viewport } = renderLayout();
      const panel = document.createElement('div');
      panel.setAttribute('data-panel', '');
      panel.setAttribute('data-canvas-wheel', '');
      viewport.appendChild(panel);
      const event = wheelEvent({ deltaX: 20, deltaY: 40 });
      act(() => panel.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(true);
      const camera = useArtworkEditorStore.getState().camera;
      expect(camera.x).toBeCloseTo(-20 * 1.15);
      expect(camera.y).toBe(-40);
    });

    it('leaves plain scrolling to an overflowing scroll area inside a forwarding panel', () => {
      const { viewport } = renderLayout();
      const panel = document.createElement('div');
      panel.setAttribute('data-panel', '');
      panel.setAttribute('data-canvas-wheel', '');
      const scrollArea = document.createElement('div');
      scrollArea.style.overflowY = 'auto';
      Object.defineProperties(scrollArea, {
        scrollHeight: { value: 400 },
        clientHeight: { value: 100 },
      });
      const inner = document.createElement('div');
      scrollArea.appendChild(inner);
      panel.appendChild(scrollArea);
      viewport.appendChild(panel);

      const scroll = wheelEvent({ deltaY: 40 });
      act(() => inner.dispatchEvent(scroll));
      expect(scroll.defaultPrevented).toBe(false);
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

      act(() => inner.dispatchEvent(wheelEvent({ deltaY: -10, ctrlKey: true })));
      expect(useArtworkEditorStore.getState().camera.zoom).toBeCloseTo(Math.exp(10 * PINCH), 6);
    });
  });

  describe('wheel pan', () => {
    it('pans 1.15× horizontally and 1× vertically for pixel deltas', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaX: 30, deltaY: 120 })));
      const camera = useArtworkEditorStore.getState().camera;
      expect(camera.x).toBeCloseTo(-30 * 1.15);
      expect(camera.y).toBe(-120);
    });

    it('pans horizontally with shift+wheel when there is no deltaX', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaY: 50, shiftKey: true })));
      const camera = useArtworkEditorStore.getState().camera;
      expect(camera.x).toBe(-50);
      expect(camera.y).toBe(0);
    });

    it('scales DOM_DELTA_LINE deltas by 16px per line without the horizontal gain', () => {
      const { viewport } = renderLayout();
      act(() => viewport.dispatchEvent(wheelEvent({ deltaX: 2, deltaY: 3, deltaMode: 1 })));
      const camera = useArtworkEditorStore.getState().camera;
      expect(camera.x).toBe(-2 * 16);
      expect(camera.y).toBe(-3 * 16);
    });

    it('ignores plain scrolling inside panels', () => {
      const { viewport } = renderLayout();
      const panel = document.createElement('div');
      panel.setAttribute('data-panel', '');
      viewport.appendChild(panel);
      act(() => panel.dispatchEvent(wheelEvent({ deltaY: 40 })));
      expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });
});
