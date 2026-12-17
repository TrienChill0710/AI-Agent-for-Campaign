import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useArtworkLayoutDrag } from '@/hooks/artwork/editor/useArtworkLayoutDrag';

type Handlers = ReturnType<typeof useArtworkLayoutDrag>;

type StubPointerEvent = {
  button: number;
  pointerId: number;
  clientX: number;
  clientY: number;
  stopPropagation: ReturnType<typeof vi.fn>;
  currentTarget: {
    setPointerCapture: ReturnType<typeof vi.fn>;
    releasePointerCapture: ReturnType<typeof vi.fn>;
    hasPointerCapture: ReturnType<typeof vi.fn>;
  };
};

const asEvent = (e: StubPointerEvent) => e as unknown as React.PointerEvent<HTMLElement>;

function setup(overrides: Partial<Parameters<typeof useArtworkLayoutDrag>[0]> = {}) {
  const onSelect = vi.fn();
  const onMoveLayout = vi.fn();
  const params = {
    boardX: 100,
    boardY: 50,
    zoom: 1,
    isDraggable: true,
    onSelect,
    onMoveLayout,
    ...overrides,
  };
  const { result } = renderHook(() => useArtworkLayoutDrag(params));
  return { result, onSelect, onMoveLayout };
}

// A minimal pointer-event stub with the capture API jsdom lacks.
function pointerEvent(props: {
  button?: number;
  pointerId?: number;
  clientX?: number;
  clientY?: number;
}): StubPointerEvent {
  const captured = new Set<number>();
  const currentTarget = {
    setPointerCapture: vi.fn((id: number) => captured.add(id)),
    releasePointerCapture: vi.fn((id: number) => captured.delete(id)),
    hasPointerCapture: vi.fn((id: number) => captured.has(id)),
  };
  return {
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    stopPropagation: vi.fn(),
    ...props,
    currentTarget,
  };
}

function down(result: { current: Handlers }, props: Parameters<typeof pointerEvent>[0] = {}) {
  const evt = pointerEvent(props);
  act(() => result.current.handlePointerDown(asEvent(evt)));
  return evt;
}

function move(result: { current: Handlers }, props: Parameters<typeof pointerEvent>[0] = {}) {
  const evt = pointerEvent(props);
  act(() => result.current.handlePointerMove(asEvent(evt)));
  return evt;
}

afterEach(() => vi.clearAllMocks());

describe('useArtworkLayoutDrag', () => {
  describe('handlePointerDown', () => {
    it('selects and captures the pointer on a primary-button press', () => {
      const { result, onSelect } = setup();
      const evt = down(result, { clientX: 10, clientY: 10, pointerId: 7 });
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(evt.currentTarget.setPointerCapture).toHaveBeenCalledWith(7);
      expect(evt.stopPropagation).toHaveBeenCalled();
    });

    it('ignores non-primary buttons', () => {
      const { result, onSelect } = setup();
      const evt = down(result, { button: 2 });
      expect(onSelect).not.toHaveBeenCalled();
      expect(evt.currentTarget.setPointerCapture).not.toHaveBeenCalled();
    });

    it('does nothing when not draggable', () => {
      const { result, onSelect } = setup({ isDraggable: false });
      const evt = down(result);
      expect(onSelect).not.toHaveBeenCalled();
      expect(evt.currentTarget.setPointerCapture).not.toHaveBeenCalled();
    });
  });

  describe('handlePointerMove', () => {
    it('does not move below the 3px threshold', () => {
      const { result, onMoveLayout } = setup();
      down(result, { clientX: 0, clientY: 0 });
      move(result, { clientX: 2, clientY: 0 }); // hypot = 2 < 3
      expect(onMoveLayout).not.toHaveBeenCalled();
    });

    it('moves once the drag crosses the threshold, converting screen→world by zoom', async () => {
      const { result, onMoveLayout } = setup({ boardX: 100, boardY: 50, zoom: 2 });
      down(result, { clientX: 0, clientY: 0 });
      move(result, { clientX: 10, clientY: 6 }); // hypot ~11.6 > 3
      // rAF-batched — wait for the store write to flush.
      await waitFor(() => {
        // originX + dx/zoom = 100 + 10/2 = 105 ; 50 + 6/2 = 53
        expect(onMoveLayout).toHaveBeenCalledWith(105, 53);
      });
    });

    it('keeps moving after the threshold is first crossed (moved flag stays set)', async () => {
      const { result, onMoveLayout } = setup({ boardX: 0, boardY: 0, zoom: 1 });
      down(result, { clientX: 0, clientY: 0 });
      move(result, { clientX: 10, clientY: 0 });
      move(result, { clientX: 1, clientY: 0 }); // below threshold, but already moved
      // rAF-batched — only the latest args (1, 0) flush in one frame.
      await waitFor(() => {
        expect(onMoveLayout).toHaveBeenLastCalledWith(1, 0);
      });
    });

    it('ignores moves with no active drag', () => {
      const { result, onMoveLayout } = setup();
      move(result, { clientX: 50, clientY: 50 });
      expect(onMoveLayout).not.toHaveBeenCalled();
    });
  });

  describe('handlePointerUp', () => {
    it('releases the captured pointer and clears drag state', () => {
      const { result } = setup();
      down(result, { pointerId: 3 });
      const upEvt = pointerEvent({ pointerId: 3 });
      upEvt.currentTarget.hasPointerCapture.mockReturnValue(true);
      act(() => result.current.handlePointerUp(asEvent(upEvt)));
      expect(upEvt.currentTarget.releasePointerCapture).toHaveBeenCalledWith(3);
    });

    it('is a no-op when there is no active drag', () => {
      const { result } = setup();
      const upEvt = pointerEvent({ pointerId: 1 });
      act(() => result.current.handlePointerUp(asEvent(upEvt)));
      expect(upEvt.currentTarget.releasePointerCapture).not.toHaveBeenCalled();
    });

    it('stops moving after pointer up', () => {
      const { result, onMoveLayout } = setup({ zoom: 1 });
      down(result, { clientX: 0, clientY: 0, pointerId: 5 });
      const upEvt = pointerEvent({ pointerId: 5 });
      upEvt.currentTarget.hasPointerCapture.mockReturnValue(true);
      act(() => result.current.handlePointerUp(asEvent(upEvt)));
      move(result, { clientX: 20, clientY: 0 });
      expect(onMoveLayout).not.toHaveBeenCalled();
    });
  });

  describe('didDragRef', () => {
    it('stays false when pointer never moves past threshold', () => {
      const { result } = setup();
      down(result, { clientX: 0, clientY: 0 });
      move(result, { clientX: 2, clientY: 0 });
      expect(result.current.didDragRef.current).toBe(false);
    });

    it('becomes true once the drag crosses the threshold', () => {
      const { result } = setup();
      down(result, { clientX: 0, clientY: 0 });
      move(result, { clientX: 10, clientY: 0 });
      expect(result.current.didDragRef.current).toBe(true);
    });

    it('resets to false on the next pointer down', () => {
      const { result } = setup({ zoom: 1 });
      down(result, { clientX: 0, clientY: 0, pointerId: 5 });
      move(result, { clientX: 10, clientY: 0 });
      expect(result.current.didDragRef.current).toBe(true);
      const upEvt = pointerEvent({ pointerId: 5 });
      upEvt.currentTarget.hasPointerCapture.mockReturnValue(true);
      act(() => result.current.handlePointerUp(asEvent(upEvt)));
      down(result, { clientX: 0, clientY: 0 });
      expect(result.current.didDragRef.current).toBe(false);
    });
  });
});
