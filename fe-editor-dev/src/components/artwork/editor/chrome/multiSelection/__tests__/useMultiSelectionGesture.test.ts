import { act, renderHook } from '@testing-library/react';
import type Konva from 'konva';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canvasGestureState } from '@/lib/artwork/canvasGestureState';
import { textResizeDragState } from '@/lib/artwork/textResizeDragState';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

const calls: string[] = [];
const applyLayerBounds = vi.fn((..._args: unknown[]) => {
  calls.push('layer');
});
vi.mock('@/lib/artwork/applyLayerBounds', () => ({
  applyLayerBounds: (...args: unknown[]) => applyLayerBounds(...args),
}));

const { useMultiSelectionGesture } = await import('../useMultiSelectionGesture');
import type { Box } from '../multiSelectionChromeHelpers';

const BOX: Box = { x: 0, y: 0, width: 100, height: 50, rotation: 0 };

function dragEvent(x = 0, y = 0): Konva.KonvaEventObject<DragEvent> {
  const stage = {
    getPointerPosition: () => ({ x, y }),
    scaleX: () => 1,
    x: () => 0,
    y: () => 0,
    findOne: () => null,
  };
  return {
    cancelBubble: false,
    target: { getStage: () => stage },
  } as unknown as Konva.KonvaEventObject<DragEvent>;
}

const IMAGE = {
  id: 'img-1',
  type: 'IMAGE',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 100,
  height: 50,
  rotation: 0,
} as unknown as SelectableArtworkLayer;

function setup(setBox = vi.fn(), layers: SelectableArtworkLayer[] = []) {
  return renderHook(() =>
    useMultiSelectionGesture({
      layoutId: 'layout-1',
      variant: 'multi',
      box: BOX,
      coordinateOffset: { x: 0, y: 0 },
      pointerOffset: { x: 0, y: 0 },
      effectiveByLayout: new Map([['layout-1', layers]]),
      getLayoutOffset: () => ({ x: 0, y: 0 }),
      pivotOf: (target) => ({ x: target.x + target.width / 2, y: target.y + target.height / 2 }),
      chromeGroupRef: { current: null },
      setBox,
    }),
  );
}

// The selected layers move through rAF-batched store writes. The frame must move in
// that same flush — moving it straight from the drag event put it a frame (or more)
// ahead of the layer images while dragging.
describe('useMultiSelectionGesture frame follows the layers', () => {
  let frames: FrameRequestCallback[] = [];
  const runFrame = () => {
    const pending = frames;
    frames = [];
    for (const cb of pending) cb(0);
  };

  beforeEach(() => {
    frames = [];
    calls.length = 0;
    applyLayerBounds.mockClear();
    canvasGestureState.active = false;
    textResizeDragState.active = false;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', () => {
      frames = [];
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('does not move the frame straight from the drag event', () => {
    const setBox = vi.fn();
    const { result } = setup(setBox);

    act(() => result.current.beginGesture(dragEvent(0, 0), null));
    act(() => result.current.handleMoveDrag(dragEvent(10, 5)));

    expect(setBox).not.toHaveBeenCalled();

    act(() => runFrame());

    expect(setBox).toHaveBeenLastCalledWith({ ...BOX, x: 10, y: 5 });
  });

  it('writes the moved layer and the frame together, in the next animation frame', () => {
    const setBox = vi.fn(() => {
      calls.push('frame');
    });
    const { result } = setup(setBox, [IMAGE]);

    act(() => result.current.beginGesture(dragEvent(0, 0), null));
    act(() => result.current.handleMoveDrag(dragEvent(10, 5)));

    expect(calls).toEqual([]);

    act(() => runFrame());

    expect(calls).toEqual(['layer', 'frame']);
    expect(applyLayerBounds).toHaveBeenCalledWith(
      expect.anything(),
      'layout-1',
      IMAGE,
      expect.objectContaining({ xCoordinate: 10, yCoordinate: 5 }),
    );
    expect(setBox).toHaveBeenLastCalledWith(expect.objectContaining({ x: 10, y: 5 }));
  });

  it('rotates the layer and the frame together, in the next animation frame', () => {
    const setBox = vi.fn(() => {
      calls.push('frame');
    });
    const { result } = setup(setBox, [IMAGE]);

    // Box centre is (50, 25): start right of it, end below it — a 90° turn.
    act(() => result.current.beginGesture(dragEvent(150, 25), null));
    act(() => result.current.handleRotateDrag(dragEvent(50, 125)));

    expect(calls).toEqual([]);

    act(() => runFrame());

    expect(calls).toEqual(['layer', 'frame']);
    expect(applyLayerBounds).toHaveBeenCalledWith(
      expect.anything(),
      'layout-1',
      IMAGE,
      expect.objectContaining({ rotation: 90 }),
    );
    expect(setBox).toHaveBeenLastCalledWith(expect.objectContaining({ rotation: 90 }));
  });

  it('applies only the latest frame position when several moves land in one frame', () => {
    const setBox = vi.fn();
    const { result } = setup(setBox);

    act(() => result.current.beginGesture(dragEvent(0, 0), null));
    act(() => result.current.handleMoveDrag(dragEvent(10, 5)));
    act(() => result.current.handleMoveDrag(dragEvent(20, 8)));
    act(() => runFrame());

    expect(setBox).toHaveBeenCalledTimes(1);
    expect(setBox).toHaveBeenLastCalledWith({ ...BOX, x: 20, y: 8 });
  });

  it('places the frame at the final position when the drag ends before the next frame', () => {
    const setBox = vi.fn();
    const { result } = setup(setBox);

    act(() => result.current.beginGesture(dragEvent(0, 0), null));
    act(() => result.current.handleMoveDrag(dragEvent(10, 5)));
    act(() => result.current.endGesture(dragEvent(10, 5)));

    expect(setBox).toHaveBeenLastCalledWith({ ...BOX, x: 10, y: 5 });
  });
});

describe('useMultiSelectionGesture drag flags', () => {
  beforeEach(() => {
    canvasGestureState.active = false;
    textResizeDragState.active = false;
  });

  it('raises the plain-text resize flag for a corner drag', () => {
    const { result } = setup();

    act(() => result.current.beginGesture(dragEvent(), 'bottom-right'));

    expect(canvasGestureState.active).toBe(true);
    expect(textResizeDragState.active).toBe(true);
    expect(result.current.isResizeGesture.current).toBe(true);
    expect(result.current.isGesturing.current).toBe(true);
  });

  it('leaves the resize flag down for a move or rotate drag', () => {
    const { result } = setup();

    act(() => result.current.beginGesture(dragEvent(), null));

    expect(canvasGestureState.active).toBe(true);
    expect(textResizeDragState.active).toBe(false);
    expect(result.current.isResizeGesture.current).toBe(false);
    expect(result.current.isGesturing.current).toBe(true);
  });

  it('clears both flags when the gesture ends', () => {
    const { result } = setup();

    act(() => result.current.beginGesture(dragEvent(), 'top-left'));
    act(() => result.current.endGesture(dragEvent(10, 10)));

    expect(canvasGestureState.active).toBe(false);
    expect(textResizeDragState.active).toBe(false);
    expect(result.current.isResizeGesture.current).toBe(false);
    expect(result.current.isGesturing.current).toBe(false);
  });

  it('clears both flags when the chrome unmounts mid-gesture', () => {
    const { result, unmount } = setup();

    act(() => result.current.beginGesture(dragEvent(), 'top-right'));
    unmount();

    expect(canvasGestureState.active).toBe(false);
    expect(textResizeDragState.active).toBe(false);
  });

  it('leaves a foreign resize flag alone when unmounting without a gesture', () => {
    textResizeDragState.active = true;
    const { unmount } = setup();

    unmount();

    expect(textResizeDragState.active).toBe(true);
  });

  it('starts no gesture when the pointer is unavailable', () => {
    const { result } = setup();
    const event = {
      cancelBubble: false,
      target: { getStage: () => ({ getPointerPosition: () => null }) },
    } as unknown as Konva.KonvaEventObject<DragEvent>;

    act(() => result.current.beginGesture(event, 'bottom-right'));

    expect(canvasGestureState.active).toBe(false);
    expect(textResizeDragState.active).toBe(false);
    expect(result.current.isResizeGesture.current).toBe(false);
  });
});
