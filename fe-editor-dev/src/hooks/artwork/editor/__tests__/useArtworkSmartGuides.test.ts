import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkSmartGuides } from '@/hooks/artwork/editor/useArtworkSmartGuides';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

function layout(id: string, x: number, y: number, w = 200, h = 200): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
    zCoordinate: 0,
    hidden: false,
    locked: false,
    background: {
      mode: 'transparent',
      customColorHex: '#000',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#fff', opacity: 100 },
        end: { color: '#000', opacity: 100 },
      },
    },
  };
}

describe('useArtworkSmartGuides', () => {
  beforeEach(() => {
    vi.spyOn(window, 'addEventListener');
    vi.spyOn(window, 'removeEventListener');
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns empty guides initially', () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    expect(result.current.guides).toEqual([]);
    expect(result.current.spacingGuides).toEqual([]);
  });

  it('registers keydown/keyup listeners and cleans up on unmount', () => {
    const { unmount } = renderHook(() => useArtworkSmartGuides());
    expect(window.addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(window.addEventListener).toHaveBeenCalledWith('keyup', expect.any(Function));
    unmount();
    expect(window.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(window.removeEventListener).toHaveBeenCalledWith('keyup', expect.any(Function));
  });

  it('computeLayoutSnap returns snapped coords and updates guides', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const drag = layout('drag', 298, 500);
    const all = [drag, layout('ref', 300, 100)];

    let snapped: { x: number; y: number } = { x: 0, y: 0 };
    act(() => {
      snapped = result.current.computeLayoutSnap(drag, 298, 500, all);
    });
    expect(snapped.x).toBe(300);
    // rAF-batched setState — wait for the guide state to flush.
    await waitFor(() => {
      expect(result.current.guides.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('computeLayoutSnap skips snap when enabled=false', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const drag = layout('drag', 298, 500);
    const all = [drag, layout('ref', 300, 100)];

    let snapped: { x: number; y: number } = { x: 0, y: 0 };
    act(() => {
      snapped = result.current.computeLayoutSnap(drag, 298, 500, all, false);
    });
    expect(snapped).toEqual({ x: 298, y: 500 });
    // rAF-batched setState — wait for the flush to confirm guides stay empty.
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });
  });

  it('computeLayoutSnap skips snap when Alt is held', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const drag = layout('drag', 298, 500);
    const all = [drag, layout('ref', 300, 100)];

    act(() => {
      // Simulate Alt key down
      const down = new KeyboardEvent('keydown', { altKey: true });
      window.dispatchEvent(down);
    });

    let snapped: { x: number; y: number } = { x: 0, y: 0 };
    act(() => {
      snapped = result.current.computeLayoutSnap(drag, 298, 500, all);
    });
    expect(snapped).toEqual({ x: 298, y: 500 });
    // rAF-batched setState — wait for the flush to confirm guides stay empty.
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });

    act(() => {
      const up = new KeyboardEvent('keyup', { altKey: false });
      window.dispatchEvent(up);
    });
  });

  it('clearGuides empties guide state', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const drag = layout('drag', 298, 500);
    const all = [drag, layout('ref', 300, 100)];

    act(() => {
      result.current.computeLayoutSnap(drag, 298, 500, all);
    });
    // rAF-batched setState — wait for the guide state to flush.
    await waitFor(() => {
      expect(result.current.guides.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.clearGuides();
    });
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
      expect(result.current.spacingGuides).toEqual([]);
    });
  });

  it('computeLayerSnapInLayout returns snapped board-local coords and world guides', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const board = layout('board', 500, 300, 400, 400);
    const drag = createDefaultArtworkTextLayer({
      warps: artworkTextWarps,
      id: 'drag',
      x: 2,
      y: 3,
      zCoordinate: 0,
      warp: { type: 'none', payload: null },
    }) as SelectableArtworkLayer;

    let snapped: { x: number; y: number; snapped: boolean } = { x: -1, y: -1, snapped: false };
    act(() => {
      snapped = result.current.computeLayerSnapInLayout(drag, 2, 3, board, [drag]);
    });
    expect(snapped.x).toBe(0);
    expect(snapped.y).toBe(0);
    expect(snapped.snapped).toBe(true);
    // rAF-batched setState — wait for the guide state to flush.
    await waitFor(() => {
      expect(result.current.guides.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('computeLayerSnapInLayout skips snap when enabled=false', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const board = layout('board', 500, 300, 400, 400);
    const drag = createDefaultArtworkTextLayer({
      warps: artworkTextWarps,
      id: 'drag',
      x: 2,
      y: 3,
      zCoordinate: 0,
      warp: { type: 'none', payload: null },
    }) as SelectableArtworkLayer;

    let snapped: { x: number; y: number; snapped: boolean } = { x: -1, y: -1, snapped: false };
    act(() => {
      snapped = result.current.computeLayerSnapInLayout(drag, 2, 3, board, [drag], false);
    });
    expect(snapped).toEqual({ x: 2, y: 3, snapped: false });
    // rAF-batched setState — wait for the flush to confirm guides stay empty.
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });
  });

  it('computeLayerSnapInLayout holds the layer on its guide past the capture band (hysteresis)', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const board = layout('board', 500, 300, 400, 400);
    const drag = createDefaultArtworkTextLayer({
      warps: artworkTextWarps,
      id: 'drag',
      x: 4,
      y: 3,
      zCoordinate: 0,
      warp: { type: 'none', payload: null },
    }) as SelectableArtworkLayer;

    // Tick 1: within the 4.8px capture band (100% zoom in tests) → snaps to the board edges.
    let snapped: { x: number; y: number; snapped: boolean } = { x: -1, y: -1, snapped: false };
    act(() => {
      snapped = result.current.computeLayerSnapInLayout(drag, 4, 3, board, [drag]);
    });
    expect(snapped).toEqual({ x: 0, y: 0, snapped: true });

    // Tick 2: pointer 6px past the guide (> capture 4.8, ≤ release 7.2) → still glued.
    act(() => {
      snapped = result.current.computeLayerSnapInLayout(drag, 6, 3, board, [drag]);
    });
    expect(snapped).toEqual({ x: 0, y: 0, snapped: true });
    await waitFor(() => {
      expect(result.current.guides.length).toBeGreaterThanOrEqual(1);
    });

    // Tick 3: pointer 8px past the guide (> release 7.2) → released on both axes.
    act(() => {
      snapped = result.current.computeLayerSnapInLayout(drag, 8, 8, board, [drag]);
    });
    expect(snapped).toEqual({ x: 8, y: 8, snapped: false });
  });

  it('clearGuides resets the held state so a stale hold never survives a drag', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const board = layout('board', 500, 300, 400, 400);
    const drag = createDefaultArtworkTextLayer({
      warps: artworkTextWarps,
      id: 'drag',
      x: 4,
      y: 3,
      zCoordinate: 0,
      warp: { type: 'none', payload: null },
    }) as SelectableArtworkLayer;

    act(() => {
      // Snap once so the hold state is populated, then clear (drag end).
      result.current.computeLayerSnapInLayout(drag, 4, 3, board, [drag]);
      result.current.clearGuides();
    });
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });

    // A new drag must not re-snap to the old guide: (10, 100) is > capture (8)
    // from every board edge, but would be inside the release band of the stale
    // X hold (origin 0, release 12) if clearGuides had not reset it.
    let snapped: { x: number; y: number; snapped: boolean } = { x: -1, y: -1, snapped: false };
    act(() => {
      snapped = result.current.computeLayerSnapInLayout(drag, 10, 100, board, [drag]);
    });
    expect(snapped).toEqual({ x: 10, y: 100, snapped: false });
  });

  it('clearGuides on board drag end prevents a stale board hold from re-snapping', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());
    const drag = layout('drag', 298, 500);
    const ref = layout('ref', 300, 100);

    act(() => {
      // Board drag snaps to the reference board edge, then the drag ends
      // (ArtworkEditorView wires onBoardDragEnd → clearGuides).
      result.current.computeLayoutSnap(drag, 298, 500, [drag, ref]);
      result.current.clearGuides();
    });
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });

    // A new board drag starting inside the OLD release band (dist 9 ≤ 12) must
    // not re-glue to 300 — a stale hold would have done exactly that.
    let snapped: { x: number; y: number } = { x: -1, y: -1 };
    act(() => {
      snapped = result.current.computeLayoutSnap(drag, 309, 500, [drag, ref]);
    });
    expect(snapped).toEqual({ x: 309, y: 500 });
  });
});

describe('useArtworkSmartGuides computeDropSnapInLayout', () => {
  const board = layout('board', 500, 300, 400, 400);
  const reference = createDefaultArtworkVectorLayer({
    id: 'ref',
    x: 100,
    y: 100,
    zCoordinate: 0,
    width: 50,
    height: 50,
  }) as SelectableArtworkLayer;

  it('snaps x to a nearby layer edge and leaves y alone', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());

    let snapped: { x: number; y: number } = { x: -1, y: -1 };
    act(() => {
      snapped = result.current.computeDropSnapInLayout(
        { x: 153, y: 300, width: 40, height: 40 },
        board,
        [reference],
      );
    });
    expect(snapped).toEqual({ x: 150, y: 300 });
    await waitFor(() => {
      expect(result.current.guides.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('snaps y to a nearby layer center and leaves x alone', () => {
    const { result } = renderHook(() => useArtworkSmartGuides());

    let snapped: { x: number; y: number } = { x: -1, y: -1 };
    act(() => {
      snapped = result.current.computeDropSnapInLayout(
        { x: 300, y: 122, width: 40, height: 10 },
        board,
        [reference],
      );
    });
    expect(snapped).toEqual({ x: 300, y: 120 });
  });

  it('returns the placement unchanged when nothing is within tolerance', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());

    let snapped: { x: number; y: number } = { x: -1, y: -1 };
    act(() => {
      snapped = result.current.computeDropSnapInLayout(
        { x: 250, y: 250, width: 20, height: 20 },
        board,
        [reference],
      );
    });
    expect(snapped).toEqual({ x: 250, y: 250 });
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });
  });

  it('returns the same point when the layout has no layers', () => {
    const { result } = renderHook(() => useArtworkSmartGuides());

    let snapped: { x: number; y: number } = { x: -1, y: -1 };
    act(() => {
      snapped = result.current.computeDropSnapInLayout(
        { x: 50, y: 60, width: 20, height: 20 },
        board,
        [],
      );
    });
    expect(snapped).toEqual({ x: 50, y: 60 });
  });

  it('skips snapping while Alt is held', async () => {
    const { result } = renderHook(() => useArtworkSmartGuides());

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { altKey: true }));
    });
    let snapped: { x: number; y: number } = { x: -1, y: -1 };
    act(() => {
      snapped = result.current.computeDropSnapInLayout(
        { x: 153, y: 300, width: 40, height: 40 },
        board,
        [reference],
      );
    });
    expect(snapped).toEqual({ x: 153, y: 300 });
    await waitFor(() => {
      expect(result.current.guides).toEqual([]);
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { altKey: false }));
    });
  });
});
