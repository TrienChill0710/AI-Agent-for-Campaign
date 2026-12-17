import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkBoardEdges } from '@/hooks/artwork/editor/useArtworkBoardEdges';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';

const BOARD_PADDING = 64;
const BOARD = layout({ id: 'layout-1', width: 500, height: 400 });

function setup({ zoom = 1, isLayerDragging = false } = {}) {
  const container = document.createElement('div');
  const width = (BOARD.width + BOARD_PADDING * 2) * zoom;
  const height = (BOARD.height + BOARD_PADDING * 2) * zoom;
  container.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
  const containerRef = { current: container };
  const hook = renderHook(
    (props: { isLayerDragging: boolean }) =>
      useArtworkBoardEdges({ board: BOARD, zoom, containerRef, ...props }),
    { initialProps: { isLayerDragging } },
  );
  const moveTo = (boardX: number, boardY: number) =>
    act(() => {
      fireEvent.pointerMove(window, {
        clientX: (boardX + BOARD_PADDING) * zoom,
        clientY: (boardY + BOARD_PADDING) * zoom,
      });
      vi.advanceTimersToNextFrame();
    });
  return { ...hook, moveTo };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  act(() => {
    fireEvent.pointerMove(window, { clientX: -9999, clientY: -9999 });
    vi.advanceTimersToNextFrame();
  });
  vi.useRealTimers();
});

describe('useArtworkBoardEdges', () => {
  it('detects each edge at its midpoint', () => {
    const { result, moveTo } = setup();

    moveTo(250, -20);
    expect(result.current.hoverEdge).toBe('top');
    moveTo(520, 200);
    expect(result.current.hoverEdge).toBe('right');
    moveTo(250, 420);
    expect(result.current.hoverEdge).toBe('bottom');
    moveTo(-20, 200);
    expect(result.current.hoverEdge).toBe('left');
  });

  it('limits the hover zone to 60px either side of the edge midpoint', () => {
    const { result, moveTo } = setup();

    moveTo(310, -20);
    expect(result.current.hoverEdge).toBe('top');
    moveTo(311, -20);
    expect(result.current.hoverEdge).toBeNull();
    moveTo(189, -20);
    expect(result.current.hoverEdge).toBeNull();
    moveTo(-20, 261);
    expect(result.current.hoverEdge).toBeNull();
  });

  it('reaches 56px outside the edge and 16px inside it', () => {
    const { result, moveTo } = setup();

    moveTo(250, -56);
    expect(result.current.hoverEdge).toBe('top');
    moveTo(250, -57);
    expect(result.current.hoverEdge).toBeNull();
    moveTo(250, 15);
    expect(result.current.hoverEdge).toBe('top');
    moveTo(250, 16);
    expect(result.current.hoverEdge).toBeNull();
  });

  it('ignores the corners and the middle of the board', () => {
    const { result, moveTo } = setup();

    moveTo(-20, -20);
    expect(result.current.hoverEdge).toBeNull();
    moveTo(250, 200);
    expect(result.current.hoverEdge).toBeNull();
  });

  it('keeps the hover zone a constant on-screen size when zoomed out', () => {
    const { result, moveTo } = setup({ zoom: 0.5 });

    moveTo(250 + 120, -100);
    expect(result.current.hoverEdge).toBe('top');
    moveTo(250 + 122, -100);
    expect(result.current.hoverEdge).toBeNull();
    moveTo(250, -114);
    expect(result.current.hoverEdge).toBeNull();
  });

  it('reports no edge while suppressed and clears the current one when suppression starts', () => {
    const { result, moveTo, rerender } = setup();
    moveTo(250, -20);
    expect(result.current.hoverEdge).toBe('top');

    rerender({ isLayerDragging: true });
    expect(result.current.hoverEdge).toBeNull();

    moveTo(520, 200);
    expect(result.current.hoverEdge).toBeNull();

    rerender({ isLayerDragging: false });
    moveTo(250, 420);
    expect(result.current.hoverEdge).toBe('bottom');
  });

  it('clears the edge when the pointer is cancelled', () => {
    const { result, moveTo } = setup();
    moveTo(250, -20);

    act(() => {
      fireEvent.pointerCancel(window);
    });

    expect(result.current.hoverEdge).toBeNull();
  });

  it('stops tracking after unmount', () => {
    const { result, moveTo, unmount } = setup();
    unmount();

    moveTo(250, -20);

    expect(result.current.hoverEdge).toBeNull();
  });
});
