import { describe, expect, it } from 'vitest';
import {
  applyAncestorTransform,
  sumAncestorRotation,
} from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import type { RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { getBoardCardLayouts } from '@/components/artwork/editor/canvas/ArtworkChromeLayer';

// T7: when the selected image layer is nested inside an OBJECT group,
// ArtworkChromeLayer must resolve it recursively and compute the toolbar
// anchor in world space (layout offset + ancestor translate + ancestor
// rotation). This test exercises the same helpers the component uses so
// the nested-image anchor equals the top-level-image anchor at the
// equivalent world position.

function image(id: string, over: Partial<ArtworkImageLayer> = {}): ArtworkImageLayer {
  return {
    id,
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
  };
}

function group(
  id: string,
  layers: ArtworkImageLayer[],
  over: Partial<ArtworkObjectLayer> = {},
): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 100,
    height: 100,
    zCoordinate: 0,
    rotation: 0,
    layers,
    ...over,
  } as ArtworkObjectLayer;
}

function layout(
  x: number,
  y: number,
  layers: (ArtworkImageLayer | ArtworkObjectLayer)[],
  over: Partial<ArtworkLayoutItem> = {},
): ArtworkLayoutItem {
  return {
    id: 'layout-1',
    name: 'L',
    xCoordinate: x,
    yCoordinate: y,
    width: 500,
    height: 500,
    zCoordinate: 0,
    background: {
      mode: 'transparent',
      customColorHex: '#fff',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#fff', opacity: 100 },
        end: { color: '#000', opacity: 100 },
      },
    },
    hidden: false,
    locked: false,
    layers,
    ...over,
  } as ArtworkLayoutItem;
}

function computeAnchor(
  selectedLayer: ArtworkImageLayer,
  ancestors: ArtworkObjectLayer[],
  layoutOffset: { x: number; y: number },
): RotatedRect {
  const localCorner = { x: selectedLayer.xCoordinate, y: selectedLayer.yCoordinate };
  const worldPoint = applyAncestorTransform(ancestors, localCorner);
  return {
    x: layoutOffset.x + worldPoint.x,
    y: layoutOffset.y + worldPoint.y,
    width: selectedLayer.width,
    height: selectedLayer.height,
    rotation: (selectedLayer.rotation ?? 0) + sumAncestorRotation(ancestors),
  };
}

describe('ArtworkChromeLayer nested image anchor (T7)', () => {
  it('resolves a nested image layer via findNodeContext', () => {
    const nested = image('img-1', { xCoordinate: 10, yCoordinate: 20 });
    const grp = group('grp-1', [nested]);
    const lay = layout(0, 0, [grp]);
    const selectable = (lay.layers ?? []).filter(isSelectableArtworkLayer);
    const ctx = findNodeContext(selectable, 'img-1');
    expect(ctx).not.toBeNull();
    expect(ctx?.layer.id).toBe('img-1');
    expect(ctx?.ancestors.length).toBe(1);
    expect(ctx?.ancestors[0].id).toBe('grp-1');
  });

  it('returns null for a missing layer (flat lookup would also miss)', () => {
    const lay = layout(0, 0, [group('grp-1', [image('img-1')])]);
    const selectable = (lay.layers ?? []).filter(isSelectableArtworkLayer);
    expect(findNodeContext(selectable, 'nope')).toBeNull();
  });

  it('nested anchor equals top-level anchor at the equivalent world position', () => {
    // Top-level image at world (100, 50), no rotation.
    const top = image('top', { xCoordinate: 100, yCoordinate: 50 });
    const topAnchor = computeAnchor(top, [], { x: 0, y: 0 });

    // Same image nested in a group translated to (100, 50); child at local (0,0).
    const child = image('child', { xCoordinate: 0, yCoordinate: 0 });
    const grp = group('grp', [child], {
      xCoordinate: 100,
      yCoordinate: 50,
      width: 100,
      height: 100,
      rotation: 0,
    });
    const ctx = findNodeContext([grp], 'child');
    const nestedAnchor = computeAnchor(child, ctx?.ancestors ?? [], { x: 0, y: 0 });

    expect(nestedAnchor.x).toBeCloseTo(topAnchor.x, 5);
    expect(nestedAnchor.y).toBeCloseTo(topAnchor.y, 5);
    expect(nestedAnchor.rotation).toBe(topAnchor.rotation);
  });

  it('adds ancestor rotation to effective rotation', () => {
    const child = image('child', { xCoordinate: 0, yCoordinate: 0, rotation: 10 });
    const grp = group('grp', [child], { xCoordinate: 0, yCoordinate: 0, rotation: 25 });
    const ctx = findNodeContext([grp], 'child');
    const anchor = computeAnchor(child, ctx?.ancestors ?? [], { x: 0, y: 0 });
    expect(anchor.rotation).toBe(35);
  });

  it('top-level image (no ancestors) is identity — regression-safe', () => {
    const top = image('top', { xCoordinate: 30, yCoordinate: 40, rotation: 15 });
    const anchor = computeAnchor(top, [], { x: 5, y: 7 });
    expect(anchor.x).toBe(35);
    expect(anchor.y).toBe(47);
    expect(anchor.rotation).toBe(15);
  });
});

describe('getBoardCardLayouts — hidden boards skip the overlay card', () => {
  it('excludes the virtual canvas and hidden boards; visible boards keep their card', () => {
    const visible = layout(0, 0, [], { id: 'board-visible', name: 'Visible' });
    const hidden = layout(0, 0, [], { id: 'board-hidden', name: 'Hidden', hidden: true });
    const canvas = layout(0, 0, [], { id: '__canvas__', name: 'Canvas', isCanvas: true });

    const cards = getBoardCardLayouts([visible, hidden, canvas]);

    expect(cards.map((board) => board.id)).toEqual(['board-visible']);
  });

  it('keeps a visible non-canvas board when it is the only layout', () => {
    const only = layout(0, 0, [], { id: 'board-only' });
    expect(getBoardCardLayouts([only])).toHaveLength(1);
  });

  it('returns an empty list when every board is hidden or canvas', () => {
    const hidden = layout(0, 0, [], { id: 'board-hidden', hidden: true });
    const canvas = layout(0, 0, [], { id: '__canvas__', isCanvas: true });
    expect(getBoardCardLayouts([hidden, canvas])).toEqual([]);
  });
});
