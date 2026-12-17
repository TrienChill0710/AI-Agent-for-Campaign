import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type Konva from 'konva';

import { useArtworkTextItemDrag } from '@/hooks/artwork/editor/warpText/useArtworkTextItemDrag';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

// Geometry fixture: frame 120x60, padding (8,8), shift (5,7). The drag math must
// produce: boardLocal = center - frameHalf + pad - shift.
const GEO = {
  frameWidth: 120,
  frameHeight: 60,
  frameX: 100,
  frameY: 200,
  padLeft: 8,
  padTop: 8,
  frameShiftX: 5,
  frameShiftY: 7,
};

function fakeGroup(center: { x: number; y: number }) {
  const layer = { batchDraw: vi.fn() };
  const group = {
    x: vi.fn(() => center.x),
    y: vi.fn(() => center.y),
    getLayer: () => layer,
    _batchDraw: layer.batchDraw,
  };
  return group as unknown as Konva.Group & { _batchDraw: ReturnType<typeof vi.fn> };
}

function fakeEvent(target: unknown) {
  return {
    target,
    cancelBubble: false,
    evt: { stopPropagation: vi.fn() },
  } as unknown as Konva.KonvaEventObject<DragEvent>;
}

function setup(
  groupCenter: { x: number; y: number },
  callbacks: Partial<Parameters<typeof useArtworkTextItemDrag>[0]> = {},
) {
  const group = fakeGroup(groupCenter);
  const groupRef = { current: group };
  const layer: ArtworkTextLayer = {
    ...createDefaultArtworkTextLayer({ x: 100, y: 200, zCoordinate: 1 }),
  };
  const onMove = vi.fn();
  const onSelect = vi.fn();
  const onLayerDragMove = vi.fn();
  const onDragStart = vi.fn();
  const onDragCommit = vi.fn();
  const onDragEndSelect = vi.fn();
  const { result } = renderHook(() =>
    useArtworkTextItemDrag({
      layer,
      layerId: layer.id,
      layoutId: 'layout-1',
      isSelected: false,
      groupRef,
      ...GEO,
      onSelect,
      onMove,
      onLayerDragMove,
      onDragStart,
      onDragCommit,
      onDragEndSelect,
      ...callbacks,
    }),
  );
  return {
    api: result.current,
    group,
    layer,
    onMove,
    onSelect,
    onLayerDragMove,
    onDragStart,
    onDragCommit,
    onDragEndSelect,
  };
}

afterEach(() => {
  distortDragState.active = false;
  waveDragState.active = false;
});

describe('useArtworkTextItemDrag', () => {
  it('converts the group center to board-local coords on drag end', () => {
    // center (300,400) → x: 300 - 60 + 8 - 5 = 243 ; y: 400 - 30 + 8 - 7 = 371
    const onMove = vi.fn(() => ({ layoutId: 'layout-1', x: 243, y: 371 }));
    const { api, group, layer, onDragCommit } = setup({ x: 300, y: 400 }, { onMove });
    api.handleDragEnd(fakeEvent(group));
    expect(onMove).toHaveBeenCalledWith(layer.id, 243, 371);
    expect(onDragCommit).toHaveBeenCalledWith(layer.id, {
      layoutId: 'layout-1',
      x: 243,
      y: 371,
      isText: true,
    });
  });

  it('reports the live effective coord on drag move', () => {
    const { api, group, layer, onLayerDragMove } = setup({ x: 300, y: 400 });
    api.handleGroupDragMove(fakeEvent(group));
    expect(onLayerDragMove).toHaveBeenCalledWith(layer.id, 243, 371);
  });

  it('emits the effective board-local position on drag move', () => {
    const { api, group, layer, onLayerDragMove } = setup({ x: 300, y: 400 });
    api.handleDragStart(fakeEvent(group)); // origin = layer coords (100, 200)
    api.handleGroupDragMove(fakeEvent(group)); // effective (243, 371)
    expect(onLayerDragMove).toHaveBeenCalledWith(layer.id, 243, 371);
  });

  it('does NOT select on drag start; defers selection to drag end (stutter fix)', () => {
    const { api, group, layer, onSelect, onDragStart, onDragEndSelect } = setup({ x: 0, y: 0 });
    api.handleDragStart(fakeEvent(group));
    // onDragStart receives isSelected so the cohort is decided without a store read.
    expect(onDragStart).toHaveBeenCalledWith(layer.id, false);
    // The store selection is NOT committed on drag start (that would re-render the editor
    // + mount the property panel and stutter the first drag-move frame).
    expect(onSelect).not.toHaveBeenCalled();
    expect(onDragEndSelect).not.toHaveBeenCalled();

    api.handleDragEnd(fakeEvent(group));
    // Selection is committed on drag end, after the drag has settled.
    expect(onDragEndSelect).toHaveBeenCalledWith(layer.id);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('does not re-select on drag end when the layer was already selected', () => {
    const { api, group, onDragEndSelect } = setup({ x: 0, y: 0 }, { isSelected: true });
    api.handleDragStart(fakeEvent(group));
    api.handleDragEnd(fakeEvent(group));
    expect(onDragEndSelect).not.toHaveBeenCalled();
  });

  it('cancels the group drag (stopDrag) when a mesh handle drag is active', () => {
    distortDragState.active = true;
    const stopDrag = vi.fn();
    const { api } = setup({ x: 0, y: 0 });
    const target = { stopDrag } as unknown;
    api.handleDragStart(fakeEvent(target));
    expect(stopDrag).toHaveBeenCalled();
  });

  it('restores the visual position and does NOT persist on dragEnd during a handle drag', () => {
    waveDragState.active = true;
    const { api, group, onMove } = setup({ x: 999, y: 999 });
    api.handleDragEnd(fakeEvent(group));
    expect(onMove).not.toHaveBeenCalled();
    // visual reset back to frame center: frameX + frameWidth/2 = 160 ; frameY + frameHeight/2 = 230
    expect(group.x).toHaveBeenCalledWith(160);
    expect(group.y).toHaveBeenCalledWith(230);
  });

  it('ignores a bubbled dragend from a child node', () => {
    const { api, onMove } = setup({ x: 300, y: 400 });
    api.handleDragEnd(fakeEvent({ x: () => 0, y: () => 0 })); // target !== groupRef.current
    expect(onMove).not.toHaveBeenCalled();
  });
});
