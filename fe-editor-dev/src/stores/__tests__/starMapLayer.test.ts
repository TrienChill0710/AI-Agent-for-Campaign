import { beforeEach, describe, expect, it } from 'vitest';
import { getLayerAspectLock } from '@/lib/artwork/layerAspectLock';
import {
  type ArtworkStarMapLayer,
  isArtworkStarMapLayer,
} from '@makeit-pod/core/artwork/layers/starmap/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { normalizeArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/normalize';
import {
  patchStarMapConfig,
  patchStarMapElementStyle,
  setStarMapElementEnabled,
} from '@makeit-pod/core/artwork/layers/starmap/commands';

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 600,
    height: 400,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

const store = () => useArtworkEditorStore.getState();

function findStarMap(layoutId: string, layerId: string): ArtworkStarMapLayer {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layer = item?.layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer || !isArtworkStarMapLayer(layer as never)) {
    throw new Error('star map layer not found');
  }
  return layer as unknown as ArtworkStarMapLayer;
}

const PLACEMENT = { x: 120, y: 80, width: 240, height: 240 };

/** Adds a star map the way the insert menu does: the kind's UI creates it, the store adds it. */
function addStarMap(layoutId = 'layout-1'): string {
  const board = store().layoutItems.find((item) => item.id === layoutId);
  const layer = board && layerUI.starmap.insert?.create(board, PLACEMENT);
  const id = layer ? store().addLayer(layoutId, layer) : null;
  if (!id) throw new Error('failed to create star map layer');
  return id;
}

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1' })]);
});

describe('adding a star map', () => {
  it('appends a square STARMAP layer at the placement and selects it as the primary layer', () => {
    const id = addStarMap();
    const layer = findStarMap('layout-1', id);

    const diameter = layer.width;
    expect(layer.type).toBe('STARMAP');
    expect(diameter).toBe(PLACEMENT.width);
    expect(layer.height).toBe(diameter); // square
    expect(layer.xCoordinate).toBe(PLACEMENT.x);
    expect(layer.yCoordinate).toBe(PLACEMENT.y);
    expect(layer.zCoordinate).toBe(1);

    expect(store().primarySelectedLayerId).toBe(id);
    expect(store().selectedLayers).toEqual([{ id, mode: 'starmap' }]);
  });

  it('seeds the default elements with graticule and atmosphere off', () => {
    const id = addStarMap();
    const { elements, skyBackgroundEnabled } = findStarMap('layout-1', id).starMap;
    expect(elements.map((el) => [el.id, el.enabled])).toEqual([
      ['stars', true],
      ['milky-way', true],
      ['constellation', true],
      ['graticule', false],
      ['atmosphere', false],
    ]);
    expect(skyBackgroundEnabled).toBe(true);
  });

  it('starts with its aspect ratio locked (spec 3.9.1)', () => {
    const id = addStarMap();
    expect(getLayerAspectLock(id)).toBe(1);
  });

  it('returns null for an unknown layout', () => {
    const board = store().layoutItems[0];
    const layer = layerUI.starmap.insert?.create(board, PLACEMENT);
    expect(layer && store().addLayer('missing', layer)).toBeNull();
  });
});

describe('updateLayerBounds (starmap)', () => {
  it('merges position/size/rotation/opacity onto the target layer', () => {
    const id = addStarMap();
    store().updateLayerBounds('layout-1', id, {
      xCoordinate: 5,
      yCoordinate: 15,
      width: 120,
      height: 120,
      rotation: 30,
      opacity: 50,
    });
    expect(findStarMap('layout-1', id)).toMatchObject({
      xCoordinate: 5,
      yCoordinate: 15,
      width: 120,
      height: 120,
      rotation: 30,
      opacity: 50,
    });
  });
});

describe('updateLayer + patchStarMapConfig', () => {
  it('merges sky-background config without dropping siblings', () => {
    const id = addStarMap();
    const beforeLocation = findStarMap('layout-1', id).starMap.location;
    store().updateLayer('layout-1', id, (layer: ArtworkStarMapLayer) =>
      patchStarMapConfig(layer, {
        skyBackgroundColor: '#123456',
        skyBackgroundOpacity: 40,
      }),
    );
    const sm = findStarMap('layout-1', id).starMap;
    expect(sm.skyBackgroundColor).toBe('#123456');
    expect(sm.skyBackgroundOpacity).toBe(40);
    expect(sm.location).toEqual(beforeLocation); // untouched
  });

  it('updates the selected style', () => {
    const id = addStarMap();
    store().updateLayer('layout-1', id, (layer: ArtworkStarMapLayer) =>
      patchStarMapConfig(layer, { selectedStyle: 'paper' }),
    );
    expect(findStarMap('layout-1', id).starMap.selectedStyle).toBe('paper');
  });
});

describe('updateLayerTransform (starmap)', () => {
  it('toggles flipX/flipY independently', () => {
    const id = addStarMap();
    store().updateLayerTransform('layout-1', id, { flipX: true });
    expect(findStarMap('layout-1', id).transform).toEqual({ flipX: true, flipY: false });
    store().updateLayerTransform('layout-1', id, { flipY: true });
    expect(findStarMap('layout-1', id).transform).toEqual({ flipX: true, flipY: true });
  });
});

describe('updateLayer + patchStarMapElementStyle', () => {
  it('merges a patch into one element style without touching the others', () => {
    const id = addStarMap();
    const beforeStars = findStarMap('layout-1', id).starMap.elementStyles.stars;
    store().updateLayer('layout-1', id, (layer: ArtworkStarMapLayer) =>
      patchStarMapElementStyle(layer, 'constellation', {
        color: '#ABCDEF',
        width: 5,
      }),
    );
    const styles = findStarMap('layout-1', id).starMap.elementStyles;
    expect(styles.constellation.color).toBe('#ABCDEF');
    expect(styles.constellation.width).toBe(5);
    expect(styles.stars).toEqual(beforeStars); // sibling untouched
  });
});

describe('updateLayer + setStarMapElementEnabled', () => {
  it('toggles a single element by id', () => {
    const id = addStarMap();
    store().updateLayer('layout-1', id, (layer: ArtworkStarMapLayer) =>
      setStarMapElementEnabled(layer, 'graticule', false),
    );
    const elements = findStarMap('layout-1', id).starMap.elements;
    expect(elements.find((el) => el.id === 'graticule')?.enabled).toBe(false);
    expect(elements.find((el) => el.id === 'stars')?.enabled).toBe(true); // others untouched
  });

  it('ignores an unknown element id', () => {
    const id = addStarMap();
    const before = findStarMap('layout-1', id).starMap.elements;
    store().updateLayer('layout-1', id, (layer: ArtworkStarMapLayer) =>
      setStarMapElementEnabled(layer, 'nope', false),
    );
    expect(findStarMap('layout-1', id).starMap.elements).toEqual(before);
  });
});

describe('star map layer isolation', () => {
  it('updates only the matching layer id', () => {
    const a = addStarMap();
    const b = addStarMap();
    store().updateLayer('layout-1', a, (layer: ArtworkStarMapLayer) =>
      patchStarMapConfig(layer, { skyBackgroundOpacity: 10 }),
    );
    expect(findStarMap('layout-1', a).starMap.skyBackgroundOpacity).toBe(10);
    expect(findStarMap('layout-1', b).starMap.skyBackgroundOpacity).toBe(100);
  });
});

describe('star map undo/redo', () => {
  it('undo reverts an element toggle to the committed baseline', () => {
    const id = addStarMap();
    store().commitCanvas(); // baseline: all elements enabled

    store().updateLayer('layout-1', id, (layer: ArtworkStarMapLayer) =>
      setStarMapElementEnabled(layer, 'stars', false),
    );
    store().commitCanvas();
    expect(
      findStarMap('layout-1', id).starMap.elements.find((el) => el.id === 'stars')?.enabled,
    ).toBe(false);

    store().undo();
    expect(
      findStarMap('layout-1', id).starMap.elements.find((el) => el.id === 'stars')?.enabled,
    ).toBe(true);

    store().redo();
    expect(
      findStarMap('layout-1', id).starMap.elements.find((el) => el.id === 'stars')?.enabled,
    ).toBe(false);
  });
});

describe('isArtworkStarMapLayer', () => {
  it('accepts a star map layer and rejects other layer kinds', () => {
    const id = addStarMap();
    expect(isArtworkStarMapLayer(findStarMap('layout-1', id))).toBe(true);
    expect(isArtworkStarMapLayer({ type: 'CROSSWORD', crossword: {} } as never)).toBe(false);
    expect(isArtworkStarMapLayer({ type: 'TEXT' } as never)).toBe(false);
  });
});

describe('normalizeArtworkStarMapLayer', () => {
  it('falls back to defaults when config is empty', () => {
    const layer = normalizeArtworkStarMapLayer({ id: 's1', config: {} });
    expect(layer.type).toBe('STARMAP');
    expect(layer.starMap.selectedStyle).toBe('midnight');
    expect(layer.starMap.elements).toHaveLength(5);
    expect(layer.opacity).toBe(100);
  });

  it('clamps opacity and falls back to midnight for an invalid style', () => {
    const layer = normalizeArtworkStarMapLayer({
      id: 's1',
      opacity: -10,
      config: { starMap: { selectedStyle: 'bogus' } },
    });
    expect(layer.opacity).toBe(0);
    expect(layer.starMap.selectedStyle).toBe('midnight');
  });

  it('clamps star complexity into 0–100', () => {
    const layer = normalizeArtworkStarMapLayer({
      id: 's1',
      config: { starMap: { elementStyles: { stars: { complexity: 999 } } } },
    });
    expect(layer.starMap.elementStyles.stars.complexity).toBe(100);
  });

  it('merges persisted element-enabled flags onto the known element set', () => {
    const layer = normalizeArtworkStarMapLayer({
      id: 's1',
      config: { starMap: { elements: [{ id: 'stars', enabled: false }] } },
    });
    const elements = layer.starMap.elements;
    expect(elements).toHaveLength(5);
    expect(elements.find((el) => el.id === 'stars')?.enabled).toBe(false);
    expect(elements.find((el) => el.id === 'milky-way')?.enabled).toBe(true);
  });

  it('keeps the server id and parses the transform flags', () => {
    const layer = normalizeArtworkStarMapLayer({
      id: 7,
      config: { transform: { flipX: true } },
    });
    expect(layer.serverId).toBe(7);
    expect(layer.transform).toEqual({ flipX: true, flipY: false });
  });
});
