import { beforeEach, describe, expect, it } from 'vitest';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { applyLayerBounds } from '@/lib/artwork/applyLayerBounds';
import {
  getArtworkLayersContentBounds,
  getArtworkObjectLocalContentBounds,
} from '@makeit-pod/core/artwork/queries/selectionBounds';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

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

function textLayer(id: string, x: number, y: number, zCoordinate: number) {
  return { ...createDefaultArtworkTextLayer({ x, y, zCoordinate }), id };
}

function groupLayer(id: string): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
    name: 'Group',
    xCoordinate: 100,
    yCoordinate: 200,
    width: 120,
    height: 80,
    naturalWidth: 120,
    naturalHeight: 80,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers: [textLayer('child-a', 10, 20, 1), textLayer('child-b', 50, 60, 2)],
  };
}

const store = () => useArtworkEditorStore.getState();

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  store().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

beforeEach(() => {
  seed([layout({ id: 'layout-1' })]);
});

describe('artwork object grouping', () => {
  it('marks local groups separately from reusable objects', () => {
    const first = textLayer('t1', 10, 20, 1);
    const second = textLayer('t2', 70, 80, 2);
    seed([layout({ id: 'layout-1', layers: [first, second] })]);

    const groupId = store().convertLayersToObject(
      'layout-1',
      ['t1', 't2'],
      [
        { ...first, xCoordinate: 0, yCoordinate: 0 },
        { ...second, xCoordinate: 60, yCoordinate: 60 },
      ],
      10,
      20,
      160,
      120,
      'Group',
      'group',
    );

    const group = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(groupId).toBe(group.id);
    expect(group.objectRole).toBe('group');
    expect(store().selectedLayers).toEqual([{ id: group.id, mode: 'object' }]);
  });

  it('stores object frame width and height as integers', () => {
    const first = textLayer('t1', 10, 20, 1);
    const second = textLayer('t2', 70, 80, 2);
    seed([layout({ id: 'layout-1', layers: [first, second] })]);

    store().convertLayersToObject(
      'layout-1',
      ['t1', 't2'],
      [
        { ...first, xCoordinate: 0, yCoordinate: 0 },
        { ...second, xCoordinate: 60, yCoordinate: 60 },
      ],
      10.25,
      20.75,
      160.4,
      120.6,
      'Object',
      'object',
    );

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(object.width).toBe(160);
    expect(object.height).toBe(121);
    expect(object.naturalWidth).toBe(160);
    expect(object.naturalHeight).toBe(121);
  });

  it('resizes object frames so content fits the typed frame exactly', () => {
    const sourceGroup = groupLayer('group-1');
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, { width: 240, height: 160 });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(object.width).toBe(240);
    expect(object.height).toBe(160);
    const bounds = getArtworkLayersContentBounds(
      artworkTextWarps,
      editorTextMeasurements,
      object.layers,
    );
    expect(Math.abs(bounds.x)).toBeLessThanOrEqual(0.4);
    expect(Math.abs(bounds.y)).toBeLessThanOrEqual(0.4);
    expect(Math.abs(bounds.width - 240)).toBeLessThanOrEqual(0.4);
    expect(Math.abs(bounds.height - 160)).toBeLessThanOrEqual(0.4);
    // Typed value survives the commit-time auto-fit unchanged.
    store().commitCanvas();
    const committed = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(committed.width).toBe(240);
    expect(committed.height).toBe(160);
  });

  it('scales reusable object content linearly with the typed frame', () => {
    const sourceObject = { ...groupLayer('object-1'), objectRole: 'object' as const };
    seed([layout({ id: 'layout-1', layers: [sourceObject] })]);
    const sx = 240 / sourceObject.width;
    const sy = 160 / sourceObject.height;

    applyLayerBounds(store(), 'layout-1', sourceObject, { width: 240, height: 160 });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(object.width).toBe(240);
    expect(object.height).toBe(160);
    object.layers.forEach((child, index) => {
      const original = sourceObject.layers[index];
      expect(child.xCoordinate).toBeCloseTo(original.xCoordinate * sx, 6);
      expect(child.yCoordinate).toBeCloseTo(original.yCoordinate * sy, 6);
      expect(child.width).toBeCloseTo(original.width * sx, 6);
      expect(child.height).toBeCloseTo(original.height * sy, 6);
    });
  });

  it('keeps child typography on a proportional group resize', () => {
    const sourceGroup = groupLayer('group-1');
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, { width: 240, height: 160 });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    object.layers.forEach((child, index) => {
      const original = sourceGroup.layers[index];
      if (!isArtworkTextLayer(child) || !isArtworkTextLayer(original)) return;
      expect(child.width).toBeGreaterThan(original.width);
      expect(child.font.size).toBe(original.font.size);
      expect(child.layout.maxSize).toBe(original.layout.maxSize);
      expect(child.layout.minSize).toBe(original.layout.minSize);
      expect(child.layout.mode).toBe('scale-text');
    });
  });

  it('does not scale child typography on a one-axis group resize', () => {
    const sourceGroup = groupLayer('group-1');
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, { width: 240 });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(object.width).toBe(240);
    expect(object.height).toBe(sourceGroup.height);
    object.layers.forEach((child, index) => {
      const original = sourceGroup.layers[index];
      if (!isArtworkTextLayer(child) || !isArtworkTextLayer(original)) return;
      expect(child.font.size).toBe(original.font.size);
      expect(child.width).toBeGreaterThan(original.width);
      expect(child.layout.mode).toBe(original.layout.mode);
    });
  });

  it('scales nested group children when resizing the outer group', () => {
    const innerGroup = { ...groupLayer('group-inner'), xCoordinate: 0, yCoordinate: 0 };
    const outerGroup: ArtworkObjectLayer = {
      ...groupLayer('group-outer'),
      width: 200,
      height: 200,
      layers: [innerGroup, textLayer('t-outer', 20, 120, 3)],
    };
    seed([layout({ id: 'layout-1', layers: [outerGroup] })]);
    store().commitCanvas();
    const normalized = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;

    applyLayerBounds(store(), 'layout-1', normalized, {
      width: normalized.width * 2,
      height: normalized.height * 2,
    });

    const outer = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const inner = outer.layers.find(isArtworkObjectLayer) as ArtworkObjectLayer;
    const normalizedInner = normalized.layers.find(isArtworkObjectLayer) as ArtworkObjectLayer;
    expect(inner.width).toBeGreaterThan(normalizedInner.width * 1.5);
    inner.layers.forEach((child, index) => {
      const original = normalizedInner.layers[index];
      if (!isArtworkTextLayer(child) || !isArtworkTextLayer(original)) return;
      expect(child.width).toBeGreaterThan(original.width * 1.5);
      expect(child.font.size).toBe(original.font.size);
      expect(child.layout.minSize).toBe(original.layout.minSize);
      expect(child.layout.maxSize).toBe(original.layout.maxSize);
    });
  });

  it('scales the font of object text children whose mode does not fit the box', () => {
    const fixedText = (id: string, x: number, y: number) => {
      const text = textLayer(id, x, y, 1);
      return { ...text, layout: { ...text.layout, mode: 'fit-width-box' as const } };
    };
    const sourceGroup = {
      ...groupLayer('object-1'),
      objectRole: 'object' as const,
      layers: [fixedText('child-a', 10, 20), fixedText('child-b', 50, 60)],
    };
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, {
      width: sourceGroup.width / 2,
      height: sourceGroup.height / 2,
    });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    object.layers.forEach((child, index) => {
      const original = sourceGroup.layers[index];
      if (!isArtworkTextLayer(child) || !isArtworkTextLayer(original)) throw new Error('text');
      expect(child.font.size).toBeLessThan(original.font.size * 0.75);
      expect(child.layout.mode).toBe('fit-width-box');
    });
  });

  it('leaves local group text typography to the frame fit', () => {
    const fixedText = (id: string, x: number, y: number) => {
      const text = textLayer(id, x, y, 1);
      return { ...text, layout: { ...text.layout, mode: 'fit-width-box' as const } };
    };
    const sourceGroup = {
      ...groupLayer('group-1'),
      layers: [fixedText('child-a', 10, 20), fixedText('child-b', 50, 60)],
    };
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, {
      width: sourceGroup.width / 2,
      height: sourceGroup.height / 2,
    });

    const group = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    group.layers.forEach((child, index) => {
      const original = sourceGroup.layers[index];
      if (!isArtworkTextLayer(child) || !isArtworkTextLayer(original)) throw new Error('text');
      expect(child.font.size).toBe(original.font.size);
    });
  });

  it('scales a mesh-warped text child with the object, not just its box', () => {
    const plain = textLayer('child-a', 10, 20, 1);
    const warped = {
      ...textLayer('child-b', 50, 60, 2),
      width: 100,
      height: 40,
      warp: {
        type: 'distort' as const,
        payload: {
          topLeft: { x: 0, y: 0 },
          topMid: { point: { x: 50, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
          topRight: { x: 100, y: 0 },
          bottomLeft: { x: 0, y: 40 },
          bottomMid: {
            point: { x: 50, y: 40 },
            handleIn: { x: 0, y: 0 },
            handleOut: { x: 0, y: 0 },
          },
          bottomRight: { x: 100, y: 40 },
        },
      },
    };
    const sourceGroup = {
      ...groupLayer('object-1'),
      objectRole: 'object' as const,
      layers: [plain, warped],
    };
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, {
      width: sourceGroup.width * 2,
      height: sourceGroup.height * 2,
    });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const child = object.layers.find((layer) => layer.id === 'child-b');
    if (!child || !isArtworkTextLayer(child) || child.warp.type !== 'distort') {
      throw new Error('expected the distort child');
    }
    expect(child.width).toBeGreaterThan(warped.width * 1.5);
    // The warp payload carries the rendered geometry, so it must grow with the box.
    expect(child.warp.payload.topRight.x).toBeGreaterThan(warped.warp.payload.topRight.x * 1.5);
    expect(child.warp.payload.bottomLeft.y).toBeGreaterThan(warped.warp.payload.bottomLeft.y * 1.5);
  });

  it('scales font and warp geometry of warped text children linearly, up then down', () => {
    const base = textLayer('wrap-text', 0, 0, 1);
    const wrapped = {
      ...base,
      width: 400,
      height: 200,
      font: { ...base.font, size: 169 },
      warp: {
        type: 'wrap' as const,
        payload: {
          preset: 'arch' as const,
          curve: 50,
          heightScale: 1.2,
          extraKnots: [
            {
              edge: 'top' as const,
              id: 'k1',
              point: { x: 100, y: -40 },
              handleIn: { x: -10, y: 0 },
              handleOut: { x: 10, y: 0 },
            },
          ],
        },
      },
    };
    const object: ArtworkObjectLayer = {
      ...groupLayer('object-1'),
      objectRole: 'object',
      width: 400,
      height: 200,
      layers: [wrapped],
    };
    seed([layout({ id: 'layout-1', layers: [object] })]);

    const readText = () => {
      const current = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
      const text = current.layers[0];
      if (!isArtworkTextLayer(text) || text.warp.type !== 'wrap') throw new Error('wrap text');
      return { current, text, payload: text.warp.payload };
    };

    applyLayerBounds(store(), 'layout-1', object, { width: 600, height: 300 });
    const grown = readText();
    expect(grown.text.font.size).toBeCloseTo(169 * 1.5, 1);
    expect(grown.payload.extraKnots?.[0].point).toEqual({ x: 150, y: -60 });
    // heightScale is relative to the font, so it must not compound with it.
    expect(grown.payload.heightScale).toBe(1.2);

    applyLayerBounds(store(), 'layout-1', grown.current, { width: 200, height: 100 });
    const shrunk = readText();
    expect(shrunk.text.font.size).toBeCloseTo(169 * 0.5, 1);
    expect(shrunk.payload.extraKnots?.[0].point.x).toBeCloseTo(50, 6);
    expect(shrunk.payload.extraKnots?.[0].point.y).toBeCloseTo(-20, 6);
  });

  it('sizes a circle text child from its radius, not its stale stored box', () => {
    const base = textLayer('circle-text', 0, 0, 1);
    const circle = {
      ...base,
      width: 999,
      height: 999,
      font: { ...base.font, size: 40 },
      warp: {
        type: 'circle' as const,
        payload: {
          centerX: 100,
          centerY: 100,
          radius: 100,
          radiusY: 100,
          rotationAngle: 0,
          arcLength: 360,
          inverted: false,
          verticalAlign: 'center' as const,
          arcAlign: 'center' as const,
        },
      },
    };
    const object: ArtworkObjectLayer = {
      ...groupLayer('object-1'),
      objectRole: 'object',
      layers: [circle],
    };
    seed([layout({ id: 'layout-1', layers: [object] })]);

    applyLayerBounds(store(), 'layout-1', object, {
      width: object.width * 2,
      height: object.height * 2,
    });

    const current = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const text = current.layers[0];
    if (!isArtworkTextLayer(text) || text.warp.type !== 'circle') throw new Error('circle');
    expect(text.font.size).toBe(80);
    expect(text.warp.payload.radius).toBe(200);
    expect(text.width).toBe(400);
  });

  it('stretches a wrap text child vertically through heightScale on a height-only resize', () => {
    const base = textLayer('wrap-text', 0, 0, 1);
    const wrapped = {
      ...base,
      width: 400,
      height: 200,
      font: { ...base.font, size: 100 },
      warp: {
        type: 'wrap' as const,
        payload: {
          preset: 'arch' as const,
          curve: 50,
          heightScale: 1.5,
          customKnots: Array.from({ length: 6 }, (_, i) => ({
            point: { x: i * 80, y: i < 3 ? -50 : 50 },
            handleIn: { x: 0, y: 0 },
            handleOut: { x: 0, y: 0 },
          })) as never,
        },
      },
    };
    const object: ArtworkObjectLayer = {
      ...groupLayer('object-1'),
      objectRole: 'object',
      width: 400,
      height: 200,
      layers: [wrapped],
    };
    seed([layout({ id: 'layout-1', layers: [object] })]);

    applyLayerBounds(store(), 'layout-1', object, { height: 400 });

    const text = (store().layoutItems[0].layers?.[0] as ArtworkObjectLayer).layers[0];
    if (!isArtworkTextLayer(text) || text.warp.type !== 'wrap') throw new Error('wrap text');
    expect(text.font.size).toBe(100);
    // Knots stay in the font's reference frame; heightScale carries the stretch.
    expect(text.warp.payload.customKnots?.[0].point).toEqual({ x: 0, y: -50 });
    expect(text.warp.payload.heightScale).toBe(3);
    // Mesh ink starts font/2 below the payload origin; that part is made up here.
    expect(text.yCoordinate).toBe(50);
  });

  it('lets plain text children shrink below the warped-text font floor', () => {
    const plain = textLayer('plain', 0, 0, 1);
    const fixed = {
      ...plain,
      font: { ...plain.font, size: 20 },
      layout: { ...plain.layout, mode: 'fit-width-box' as const },
    };
    const object: ArtworkObjectLayer = {
      ...groupLayer('object-1'),
      objectRole: 'object',
      layers: [fixed],
    };
    seed([layout({ id: 'layout-1', layers: [object] })]);

    applyLayerBounds(store(), 'layout-1', object, {
      width: object.width / 5,
      height: object.height / 5,
    });

    const text = (store().layoutItems[0].layers?.[0] as ArtworkObjectLayer).layers[0];
    if (!isArtworkTextLayer(text)) throw new Error('text');
    expect(text.font.size).toBe(4);
  });

  it('keeps the text children layout mode on a height-only group resize', () => {
    const sourceGroup = groupLayer('group-1');
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    applyLayerBounds(store(), 'layout-1', sourceGroup, { height: 160 });

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(object.height).toBe(160);
    object.layers.forEach((child, index) => {
      const original = sourceGroup.layers[index];
      if (!isArtworkTextLayer(child) || !isArtworkTextLayer(original)) return;
      expect(child.font.size).toBe(original.font.size);
      expect(child.layout.mode).toBe(original.layout.mode);
    });
  });

  it('preserves group rotation when converting it to a reusable object layer', () => {
    const sourceGroup = { ...groupLayer('group-1'), rotation: 40 };
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    const objectId = store().convertLayersToObject(
      'layout-1',
      ['group-1'],
      sourceGroup.layers,
      sourceGroup.xCoordinate,
      sourceGroup.yCoordinate,
      sourceGroup.width,
      sourceGroup.height,
      'Saved object',
      'object',
      sourceGroup.rotation,
    );

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(objectId).toBe(object.id);
    expect(object.objectRole).toBe('object');
    expect(object.rotation).toBe(40);
  });

  it('preserves saved object rotation when placing it from the library', () => {
    const children = groupLayer('group-1').layers;
    seed([layout({ id: 'layout-1', layers: [] })]);

    const ids = store().placeObjectLayers('layout-1', children, 24, 36, 120, 80, 40);

    const object = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(ids).toEqual([object.id]);
    expect(object.objectRole).toBe('object');
    expect(object.rotation).toBe(40);
  });

  it('ungroups a local group back into board-local child layers', () => {
    seed([layout({ id: 'layout-1', layers: [groupLayer('group-1')] })]);

    const ids = store().ungroupObjectLayer('layout-1', 'group-1');
    const layers = store().layoutItems[0].layers ?? [];

    expect(ids).toEqual(['child-a', 'child-b']);
    const ungrouped = layers as Array<{
      id: string;
      zCoordinate: number;
      xCoordinate: number;
      yCoordinate: number;
    }>;
    expect(ungrouped.map((layer) => layer.id)).toEqual(['child-a', 'child-b']);
    expect(layers.map((layer) => layer.zCoordinate)).toEqual([1, 2]);
    expect(ungrouped.map((layer) => `${layer.xCoordinate},${layer.yCoordinate}`)).toEqual([
      '110,220',
      '150,260',
    ]);
    expect(store().selectedLayers).toEqual([
      { id: 'child-a', mode: 'text' },
      { id: 'child-b', mode: 'text' },
    ]);
  });

  it('bakes group rotation into children when ungrouping', () => {
    const sourceGroup = { ...groupLayer('group-1'), rotation: 90 };
    const center = { x: sourceGroup.width / 2, y: sourceGroup.height / 2 };
    const expected = sourceGroup.layers.map((layer) => {
      const childCenter = {
        x: layer.xCoordinate + layer.width / 2,
        y: layer.yCoordinate + layer.height / 2,
      };
      const nextCenter = {
        x: center.x - (childCenter.y - center.y),
        y: center.y + childCenter.x - center.x,
      };
      return {
        id: layer.id,
        xCoordinate: Math.round(sourceGroup.xCoordinate + nextCenter.x - layer.width / 2),
        yCoordinate: Math.round(sourceGroup.yCoordinate + nextCenter.y - layer.height / 2),
        rotation: 90,
      };
    });
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    store().ungroupObjectLayer('layout-1', 'group-1');
    const layers = store().layoutItems[0].layers ?? [];

    expect(
      layers.map((layer) => ({
        id: 'id' in layer ? layer.id : '',
        xCoordinate: 'xCoordinate' in layer ? layer.xCoordinate : 0,
        yCoordinate: 'yCoordinate' in layer ? layer.yCoordinate : 0,
        rotation: 'rotation' in layer ? layer.rotation : 0,
      })),
    ).toEqual(expected);
  });

  it('fits group frame to content on commit and preserves child world positions', () => {
    const sourceGroup = { ...groupLayer('group-1'), rotation: 30 };
    seed([layout({ id: 'layout-1', layers: [sourceGroup] })]);

    const worldCenterOf = (
      group: ArtworkObjectLayer,
      child: { xCoordinate: number; yCoordinate: number; width: number; height: number },
    ) => {
      const pivot = { x: group.width / 2, y: group.height / 2 };
      const rad = ((group.rotation ?? 0) * Math.PI) / 180;
      const dx = child.xCoordinate + child.width / 2 - pivot.x;
      const dy = child.yCoordinate + child.height / 2 - pivot.y;
      return {
        x: group.xCoordinate + pivot.x + dx * Math.cos(rad) - dy * Math.sin(rad),
        y: group.yCoordinate + pivot.y + dx * Math.sin(rad) + dy * Math.cos(rad),
      };
    };

    store().moveLayer('layout-1', 'child-a', -150, 20);
    const before = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const beforeCenters = before.layers.map((child) => worldCenterOf(before, child));

    store().commitCanvas();
    const after = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const afterCenters = after.layers.map((child) => worldCenterOf(after, child));

    const bounds = getArtworkLayersContentBounds(
      artworkTextWarps,
      editorTextMeasurements,
      after.layers,
    );
    expect(Math.abs(bounds.x)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(bounds.y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(bounds.width - after.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(bounds.height - after.height)).toBeLessThanOrEqual(1);
    beforeCenters.forEach((center, index) => {
      expect(Math.abs(center.x - afterCenters[index].x)).toBeLessThanOrEqual(1.5);
      expect(Math.abs(center.y - afterCenters[index].y)).toBeLessThanOrEqual(1.5);
    });
  });

  it('undo restores a group child after moving it out to root (no shared-array mutation)', () => {
    seed([layout({ id: 'layout-1', layers: [groupLayer('group-1')] })]);
    store().commitCanvas();

    store().moveLayerToRoot('layout-1', 'child-a', 0);
    store().commitCanvas();

    const rootIdsAfterMove = (store().layoutItems[0].layers ?? []).map((layer) =>
      'id' in layer ? layer.id : '',
    );
    expect(rootIdsAfterMove).toContain('child-a');
    const groupAfterMove = (store().layoutItems[0].layers ?? []).find(
      isArtworkObjectLayer,
    ) as ArtworkObjectLayer;
    expect(groupAfterMove.layers.map((child) => child.id)).toEqual(['child-b']);

    store().undo();

    const groupAfterUndo = (store().layoutItems[0].layers ?? []).find(
      isArtworkObjectLayer,
    ) as ArtworkObjectLayer;
    expect(groupAfterUndo.layers.map((child) => child.id)).toEqual(['child-a', 'child-b']);
  });

  it('fits a reusable object frame to its rendered content so it rotates about its centre', () => {
    const base = textLayer('warped', 0, 0, 1);
    // The stored box lags behind the warp envelope, as it does for mesh warps.
    const warped = {
      ...base,
      width: 100,
      height: 40,
      warp: {
        type: 'distort' as const,
        payload: {
          topLeft: { x: 0, y: -60 },
          topMid: {
            point: { x: 150, y: -60 },
            handleIn: { x: 0, y: 0 },
            handleOut: { x: 0, y: 0 },
          },
          topRight: { x: 300, y: -60 },
          bottomLeft: { x: 0, y: 60 },
          bottomMid: {
            point: { x: 150, y: 60 },
            handleIn: { x: 0, y: 0 },
            handleOut: { x: 0, y: 0 },
          },
          bottomRight: { x: 300, y: 60 },
        },
      },
    };
    const object: ArtworkObjectLayer = {
      ...groupLayer('object-1'),
      objectRole: 'object',
      rotation: 30,
      width: 116,
      height: 56,
      layers: [warped],
    };
    seed([layout({ id: 'layout-1', layers: [object] })]);
    const contentBefore = getArtworkObjectLocalContentBounds(
      artworkTextWarps,
      editorTextMeasurements,
      object,
    );
    expect(contentBefore.width).toBeGreaterThan(object.width);

    store().commitCanvas();

    const fitted = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const content = getArtworkObjectLocalContentBounds(
      artworkTextWarps,
      editorTextMeasurements,
      fitted,
    );
    // Frame centre (the rotation pivot) now sits on the content centre.
    expect(Math.abs(content.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(content.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(content.width - fitted.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(content.height - fitted.height)).toBeLessThanOrEqual(1);
    expect(fitted.rotation).toBe(30);
  });

  it('leaves a mask group frame alone on commit', () => {
    const mask: ArtworkObjectLayer = { ...groupLayer('mask-1'), objectRole: 'mask' };
    seed([layout({ id: 'layout-1', layers: [mask] })]);

    store().commitCanvas();

    const after = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(after).toMatchObject({
      xCoordinate: mask.xCoordinate,
      yCoordinate: mask.yCoordinate,
      width: mask.width,
      height: mask.height,
    });
  });

  it('does not ungroup reusable object layers', () => {
    const object = { ...groupLayer('object-1'), objectRole: 'object' as const };
    seed([layout({ id: 'layout-1', layers: [object] })]);

    expect(store().ungroupObjectLayer('layout-1', 'object-1')).toEqual([]);
    expect(store().layoutItems[0].layers?.[0]).toMatchObject({ id: 'object-1' });
  });
});
