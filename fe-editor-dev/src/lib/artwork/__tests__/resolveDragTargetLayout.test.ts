import { describe, expect, it, vi } from 'vitest';
import {
  resolveCrossLayoutDrop,
  resolveLayerCrossLayoutDrop,
} from '@/lib/artwork/resolveDragTargetLayout';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';

const moveLayerToLayout = vi.fn();

vi.mock('@/stores/artworkEditorStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/stores/artworkEditorStore')>();
  return {
    ...actual,
    useArtworkEditorStore: {
      getState: () => ({ moveLayerToLayout }),
    },
  };
});

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

const A = layout({
  id: 'a',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 500,
  height: 500,
  zCoordinate: 1,
});
const B = layout({
  id: 'b',
  xCoordinate: 600,
  yCoordinate: 0,
  width: 500,
  height: 500,
  zCoordinate: 2,
});

describe('resolveCrossLayoutDrop', () => {
  it('returns handled: false when drop is on the same layout', () => {
    moveLayerToLayout.mockClear();
    const result = resolveCrossLayoutDrop('layer-1', 100, 100, A, [A, B]);
    expect(result.handled).toBe(false);
    expect(result.outOfBounds).toBe(false);
    expect(result.worldX).toBe(100);
    expect(result.worldY).toBe(100);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
  });

  it('moves layer to target layout when drop is on a different layout', () => {
    moveLayerToLayout.mockClear();
    // A is at (0,0), B is at (600,0). Board-local (700,100) in A → world (700,100) → in B.
    // target-local = (700-600, 100) = (100, 100).
    const result = resolveCrossLayoutDrop('layer-1', 700, 100, A, [A, B]);
    expect(result.handled).toBe(true);
    expect(result.outOfBounds).toBe(false);
    expect(result.worldX).toBe(700);
    expect(result.worldY).toBe(100);
    expect(moveLayerToLayout).toHaveBeenCalledWith('layer-1', 'a', 'b', 100, 100);
  });

  it('keeps the drop point in the gap when no layout overlaps (no clamp)', () => {
    moveLayerToLayout.mockClear();
    // World (550, 0) is in the gap between A (0..500) and B (600..1100).
    // No layout overlaps the drop point: keep the source layout and do NOT clamp —
    // the layer stays at the drop position so it doesn't jump back.
    const result = resolveCrossLayoutDrop('layer-1', 550, 0, A, [A, B]);
    expect(result.handled).toBe(false);
    expect(result.outOfBounds).toBe(false);
    expect(result.worldX).toBe(550);
    expect(result.worldY).toBe(0);
    expect(result.clampedBoardLocalX).toBe(550);
    expect(result.clampedBoardLocalY).toBe(0);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
  });

  it('returns outOfBounds: true for empty layouts', () => {
    moveLayerToLayout.mockClear();
    const result = resolveCrossLayoutDrop('layer-1', 100, 100, A, []);
    expect(result.handled).toBe(false);
    expect(result.outOfBounds).toBe(true);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
  });
});

describe('resolveLayerCrossLayoutDrop', () => {
  it('clamps mesh-warp text back to source layout when the visual frame leaves every layout', () => {
    moveLayerToLayout.mockClear();
    const meshText = {
      id: 'text-1',
      type: 'TEXT',
      content: 'hello',
      xCoordinate: 30,
      yCoordinate: 100,
      width: 100,
      height: 50,
      rotation: 0,
      warp: {
        type: 'distort',
        payload: {
          topLeft: { x: -60, y: 0 },
          topMid: {
            point: { x: 40, y: 0 },
            handleIn: { x: -20, y: 0 },
            handleOut: { x: 20, y: 0 },
          },
          topRight: { x: 140, y: 0 },
          bottomLeft: { x: 0, y: 50 },
          bottomMid: {
            point: { x: 50, y: 50 },
            handleIn: { x: -20, y: 0 },
            handleOut: { x: 20, y: 0 },
          },
          bottomRight: { x: 100, y: 50 },
          mode: 'normal',
        },
      },
      font: { size: 24, family: 'Arial' },
      shadow: { enabled: false },
    } as unknown as import('@makeit-pod/core/artwork/layers/types').SelectableArtworkLayer;

    // Stored origin (30, 100) is inside A (0..500), but the mesh shifts the visual
    // frame left. The visual frame overflows A on the left; when it does not overlap
    // any other layout we clamp back to A instead of reporting outOfBounds.
    const result = resolveLayerCrossLayoutDrop(meshText, 30, 100, A, [A, B]);
    expect(result.outOfBounds).toBe(false);
    expect(result.handled).toBe(false);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
    expect(result.worldY).toBe(100);
  });

  it('falls back to resolveCrossLayoutDrop for a non-text layer', () => {
    moveLayerToLayout.mockClear();
    const image = {
      id: 'img-1',
      type: 'IMAGE',
      xCoordinate: 100,
      yCoordinate: 100,
      width: 50,
      height: 50,
      rotation: 0,
    } as unknown as import('@makeit-pod/core/artwork/layers/types').SelectableArtworkLayer;

    const result = resolveLayerCrossLayoutDrop(image, 100, 100, A, [A, B]);
    expect(result.outOfBounds).toBe(false);
    expect(result.handled).toBe(false);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
  });

  it('clamps mesh-warp text on the right/bottom using the full visual AABB', () => {
    moveLayerToLayout.mockClear();
    const meshText = {
      id: 'text-2',
      type: 'TEXT',
      content: 'hello',
      xCoordinate: 420,
      yCoordinate: 420,
      width: 100,
      height: 50,
      rotation: 0,
      warp: {
        type: 'distort',
        payload: {
          topLeft: { x: 0, y: 0 },
          topMid: {
            point: { x: 50, y: 0 },
            handleIn: { x: -20, y: 0 },
            handleOut: { x: 20, y: 0 },
          },
          topRight: { x: 140, y: 0 },
          bottomLeft: { x: 0, y: 50 },
          bottomMid: {
            point: { x: 50, y: 50 },
            handleIn: { x: -20, y: 0 },
            handleOut: { x: 20, y: 0 },
          },
          bottomRight: { x: 140, y: 50 },
          mode: 'normal',
        },
      },
      font: { size: 24, family: 'Arial' },
      shadow: { enabled: false },
    } as unknown as import('@makeit-pod/core/artwork/layers/types').SelectableArtworkLayer;

    // Stored origin (420, 420) is still inside A (0..500), but the mesh stretches the
    // visual frame so its right/bottom edges leave A. With clampOriginToLayout we only
    // clamp the origin point (not the bottom-right edge), so the origin stays at 420
    // and the layer is kept in source A (majority overlap).
    const result = resolveLayerCrossLayoutDrop(meshText, 420, 420, A, [A, B]);
    expect(result.outOfBounds).toBe(false);
    expect(result.handled).toBe(false);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
    expect(result.worldX).toBe(420);
    expect(result.worldY).toBe(420);
  });

  it('keeps source layout when drop is in the gap with no overlap (no clamp)', () => {
    moveLayerToLayout.mockClear();
    // A is at (0,0) width 500. B is at (600,0) width 500. Drop at world (520,100):
    // the 1px point is outside both A (520>500) and B (520<600). No overlap → keep
    // source A, do NOT clamp → the layer stays at the drop position.
    const result = resolveCrossLayoutDrop('layer-1', 520, 100, A, [A, B]);
    expect(result.handled).toBe(false);
    expect(result.outOfBounds).toBe(false);
    expect(result.worldX).toBe(520);
    expect(result.worldY).toBe(100);
    expect(result.clampedBoardLocalX).toBe(520);
    expect(result.clampedBoardLocalY).toBe(100);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
  });

  it('moves to target layout when majority of the layer overlaps it (>50%)', () => {
    moveLayerToLayout.mockClear();
    // A is at (0,0) width 500. B is at (600,0) width 500. Layer 400x400 dropped at
    // world (500,50): AABB spans x 500..900, y 50..450.
    // Overlap with A = x 500..500, y 50..450 → 0 width → 0 area.
    // Overlap with B = x 600..900, y 50..450 → 300x400 = 120000. layerArea=160000.
    // ratio = 0.75 > 0.5 → move to B.
    const result = resolveCrossLayoutDrop(
      'layer-1',
      500,
      50,
      A,
      [A, B],
      { activeLayoutId: 'a' },
      { width: 400, height: 400 },
    );
    expect(result.handled).toBe(true);
    expect(result.outOfBounds).toBe(false);
    expect(moveLayerToLayout).toHaveBeenCalled();
  });

  it('keeps source layout when minority of the layer overlaps target (<=50%)', () => {
    moveLayerToLayout.mockClear();
    // A is at (0,0) width 500. B is at (600,0) width 500. Layer 400x400 dropped at
    // world (200,50): AABB spans x 200..600, y 50..450.
    // Overlap with A = x 200..500 → 300x400 = 120000. Overlap with B = x 600..600 → 0.
    // top = A (source) → keep source. No move.
    const result = resolveCrossLayoutDrop(
      'layer-1',
      200,
      50,
      A,
      [A, B],
      { activeLayoutId: 'a' },
      { width: 400, height: 400 },
    );
    expect(result.handled).toBe(false);
    expect(moveLayerToLayout).not.toHaveBeenCalled();
  });
});
