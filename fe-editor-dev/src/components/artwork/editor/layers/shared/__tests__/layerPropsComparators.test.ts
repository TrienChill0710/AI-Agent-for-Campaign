import { describe, expect, it } from 'vitest';
import { createLayerPropsComparator } from '../createLayerPropsComparator';
import {
  areObjectCanvasItemPropsEqual,
  areTextCanvasItemPropsEqual,
} from '../canvasItemPropsEqual';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

// These comparators are the guard that keeps sibling canvas items from
// re-rendering when ONE layer in the board changes (e.g. a warp knot
// drag-end store write). Regression-test the three properties they must hold:
// 1) callback identity churn alone is ignored, 2) selection/prop flips are not,
// 3) the compared layer signal (reference for text / display fields for simple
// items) still forces a re-render.

const noop = () => undefined;

function imageLayer(over: Partial<ArtworkImageLayer> = {}): ArtworkImageLayer {
  return {
    id: 'img-1',
    type: 'IMAGE',
    mode: 'image',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 100,
    height: 100,
    zCoordinate: 0,
    rotation: 0,
    opacity: 100,
    blendingMode: 'normal',
    transform: { flipX: false, flipY: false },
    ...over,
  } as ArtworkImageLayer;
}

describe('createLayerPropsComparator (image/vector simple items)', () => {
  const compare = createLayerPropsComparator(['src']);

  it('is equal when only callback identities change (sibling churn)', () => {
    const layer = imageLayer();
    const prev = { layoutId: 'l', layer, isSelected: false, zoom: 1, onSelect: noop };
    const next = {
      layoutId: 'l',
      layer,
      isSelected: false,
      zoom: 1,
      // Board renderer rebuilds every callback as a fresh closure — must not
      // defeat the memo.
      onSelect: () => undefined,
      onDragStart: () => undefined,
    };
    expect(compare(prev, next)).toBe(true);
  });

  it('is NOT equal when selection flips', () => {
    const layer = imageLayer();
    const base = { layoutId: 'l', layer, isSelected: false, zoom: 1, onSelect: noop };
    expect(compare(base, { ...base, isSelected: true })).toBe(false);
  });

  it('is NOT equal when a compared display field of the layer changes', () => {
    const base = { layoutId: 'l', layer: imageLayer(), isSelected: false, zoom: 1, onSelect: noop };
    expect(compare(base, { ...base, layer: imageLayer({ width: 200 }) })).toBe(false);
  });

  it('is NOT equal when the layer lock flips (draggable/listening follow it)', () => {
    const base = { layoutId: 'l', layer: imageLayer(), isSelected: false, zoom: 1, onSelect: noop };
    expect(compare(base, { ...base, layer: { ...imageLayer(), locked: true } })).toBe(false);
  });

  it('is equal when a non-compared field changes (path-scope only)', () => {
    const base = {
      layoutId: 'l',
      layer: imageLayer({ config: { dynamic: true } }),
      isSelected: false,
      zoom: 1,
      onSelect: noop,
    };
    const next = { ...base, layer: imageLayer({ config: { dynamic: false } }) };
    expect(compare(base, next)).toBe(true);
  });
});

describe('areTextCanvasItemPropsEqual (text item)', () => {
  const makeLayer = (): ArtworkTextLayer => ({ id: 'txt-1' }) as unknown as ArtworkTextLayer;
  const layer = makeLayer();
  const base = {
    layoutId: 'l',
    layer,
    isSelected: false,
    isMultiSelected: false,
    isEditing: false,
    onSelect: noop,
  };

  it('is equal when only callback identities change (sibling churn)', () => {
    const next = { ...base, onSelect: () => undefined };
    expect(areTextCanvasItemPropsEqual(base, next)).toBe(true);
  });

  it('is NOT equal when the layer reference changes (any payload edit rewrites it)', () => {
    expect(areTextCanvasItemPropsEqual(base, { ...base, layer: makeLayer() })).toBe(false);
  });

  it('is NOT equal when selection/editing state flips', () => {
    expect(areTextCanvasItemPropsEqual(base, { ...base, isSelected: true })).toBe(false);
    expect(areTextCanvasItemPropsEqual(base, { ...base, isEditing: true })).toBe(false);
  });
});

describe('areObjectCanvasItemPropsEqual (object item)', () => {
  const makeLayer = (): ArtworkObjectLayer =>
    ({ id: 'obj-1', type: 'OBJECT', layers: [] }) as unknown as ArtworkObjectLayer;
  const base = {
    layoutId: 'l',
    layer: makeLayer(),
    isSelected: false,
    isMultiSelected: false,
    rotateIcon: null,
    hideChildren: false,
    onSelect: noop,
    onSnapDragMove: noop,
    onEnterChild: noop,
    onContextMenu: noop,
  };

  it('is equal when only callback identities change (adding a sibling object)', () => {
    const next = {
      ...base,
      onSelect: () => undefined,
      onSnapDragMove: () => undefined,
      onEnterChild: () => undefined,
      onContextMenu: () => undefined,
    };
    expect(areObjectCanvasItemPropsEqual(base, next)).toBe(true);
  });

  it('is NOT equal when the layer reference changes (any child edit rewrites it)', () => {
    expect(areObjectCanvasItemPropsEqual(base, { ...base, layer: makeLayer() })).toBe(false);
  });

  it('is NOT equal when selection, drill-down or callback presence flips', () => {
    expect(areObjectCanvasItemPropsEqual(base, { ...base, isSelected: true })).toBe(false);
    expect(areObjectCanvasItemPropsEqual(base, { ...base, hideChildren: true })).toBe(false);
    expect(areObjectCanvasItemPropsEqual(base, { ...base, onSnapDragMove: undefined })).toBe(false);
  });
});
