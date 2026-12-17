import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useBlockedDirections } from '@/hooks/artwork/editor/useBlockedDirections';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { computeAdjacentPosition } from '@/stores/artworkEditorStore';

function board(id: string, x: number, y: number): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: x,
    yCoordinate: y,
    width: 100,
    height: 100,
    zCoordinate: 0,
  } as ArtworkLayoutItem;
}

describe('useBlockedDirections', () => {
  it('keeps the same non-empty Set reference for an unaffected board across a layouts rerender', () => {
    // 'a' is blocked on its right by 'blockerRight', which never moves. 'c'
    // moves nearby (a brand-new array on every rerender, as the real caller
    // produces) but never close enough to change 'a's blocked directions —
    // 'a' should keep the exact same Set on every rerender.
    const a = board('a', 0, 0);
    const adjacentRight = computeAdjacentPosition(a, 'right');
    const blockerRight = board('blocker', adjacentRight.xCoordinate, adjacentRight.yCoordinate);

    const { result, rerender } = renderHook(
      ({ layouts }: { layouts: ArtworkLayoutItem[] }) => useBlockedDirections(layouts),
      { initialProps: { layouts: [a, blockerRight, board('c', 5000, 5000)] } },
    );

    const firstSetForA = result.current.get('a');
    expect(firstSetForA?.has('right')).toBe(true);

    rerender({ layouts: [a, blockerRight, board('c', 5010, 5010)] });

    const secondSetForA = result.current.get('a');
    expect(secondSetForA).toBe(firstSetForA);
  });

  it('gives a board a new Set with the right members when its blocked directions change', () => {
    const a = board('a', 0, 0);
    // The exact rect a neighbour must occupy to block 'a' on its right, per
    // the same adjacency math getBlockedDirections uses.
    const adjacentRight = computeAdjacentPosition(a, 'right');
    const bBlockingRight = board('b', adjacentRight.xCoordinate, adjacentRight.yCoordinate);

    const { result, rerender } = renderHook(
      ({ layouts }: { layouts: ArtworkLayoutItem[] }) => useBlockedDirections(layouts),
      { initialProps: { layouts: [a, board('b', 1000, 1000)] } },
    );

    const firstSetForA = result.current.get('a');
    expect(firstSetForA?.has('right')).toBe(false);

    // Move 'b' onto that spot — 'a' is now blocked to the right.
    rerender({ layouts: [a, bBlockingRight] });

    const secondSetForA = result.current.get('a');
    expect(secondSetForA).not.toBe(firstSetForA);
    expect(secondSetForA?.has('right')).toBe(true);
  });

  it('shares the same EMPTY_SET reference across boards with no blocked directions', () => {
    const { result } = renderHook(() =>
      useBlockedDirections([board('a', 0, 0), board('b', 1000, 1000)]),
    );

    const setForA = result.current.get('a');
    const setForB = result.current.get('b');
    expect(setForA?.size).toBe(0);
    expect(setForA).toBe(setForB);
  });
});
