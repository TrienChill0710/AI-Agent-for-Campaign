import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  type ArtworkCrosswordLayer,
  isArtworkCrosswordLayer,
} from '@makeit-pod/core/artwork/layers/crossword/schema';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { normalizeArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/normalize';
import {
  DEFAULT_CROSSWORD_STROKE_STYLE,
  DEFAULT_CROSSWORD_TEXT_STYLE,
  DEFAULT_CROSSWORD_TILE_GAP,
  DEFAULT_CROSSWORD_WORDS,
} from '@makeit-pod/core/artwork/layers/crossword/defaults';
import {
  generateCrosswordFromWords,
  patchCrosswordBackground,
  patchCrosswordConfig,
  patchCrosswordStroke,
  patchCrosswordText,
  regenerateCrossword,
  setCrosswordWords,
} from '@makeit-pod/core/artwork/layers/crossword/commands';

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

function findCrossword(layoutId: string, layerId: string): ArtworkCrosswordLayer {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layer = item?.layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer || !isArtworkCrosswordLayer(layer as never)) {
    throw new Error('crossword layer not found');
  }
  return layer as unknown as ArtworkCrosswordLayer;
}

const PLACEMENT = { x: 120, y: 80, width: 240, height: 240 };

/** Adds a crossword the way the insert menu does: the kind's UI creates it, the store adds it. */
function addCrossword(layoutId = 'layout-1'): string {
  const board = store().layoutItems.find((item) => item.id === layoutId);
  const layer = board && layerUI.crossword.insert?.create(board, PLACEMENT);
  const id = layer ? store().addLayer(layoutId, layer) : null;
  if (!id) throw new Error('failed to create crossword layer');
  return id;
}

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1' })]);
});

describe('adding a crossword', () => {
  it('appends a square CROSSWORD layer at the placement and selects it as the primary layer', () => {
    const id = addCrossword();
    const layer = findCrossword('layout-1', id);

    const size = layer.width;
    expect(layer.type).toBe('CROSSWORD');
    expect(size).toBe(PLACEMENT.width);
    expect(layer.height).toBe(size);
    expect(layer.xCoordinate).toBe(PLACEMENT.x);
    expect(layer.yCoordinate).toBe(PLACEMENT.y);
    expect(layer.zCoordinate).toBe(1); // first layer

    expect(store().primarySelectedLayerId).toBe(id);
    expect(store().selectedLayers).toEqual([{ id, mode: 'crossword' }]);
    expect(store().selectedLayoutIds).toEqual(['layout-1']);
  });

  it('seeds the default words and a generated layout', () => {
    const id = addCrossword();
    const layer = findCrossword('layout-1', id);
    expect(layer.crossword.words).toEqual(DEFAULT_CROSSWORD_WORDS);
    expect(layer.crossword.layout).toBeDefined();
    expect(layer.crossword.tileGap).toBe(DEFAULT_CROSSWORD_TILE_GAP);
  });

  it('stacks zCoordinate above existing layers', () => {
    addCrossword();
    const second = addCrossword();
    expect(findCrossword('layout-1', second).zCoordinate).toBe(2);
  });

  it('returns null for an unknown layout', () => {
    const board = store().layoutItems[0];
    const layer = layerUI.crossword.insert?.create(board, PLACEMENT);
    expect(layer && store().addLayer('missing', layer)).toBeNull();
  });
});

describe('updateLayerBounds (crossword)', () => {
  it('merges position/size/rotation/opacity onto the target layer', () => {
    const id = addCrossword();
    store().updateLayerBounds('layout-1', id, {
      xCoordinate: 10,
      yCoordinate: 20,
      width: 200,
      height: 200,
      rotation: 45,
      opacity: 60,
    });
    const layer = findCrossword('layout-1', id);
    expect(layer).toMatchObject({
      xCoordinate: 10,
      yCoordinate: 20,
      width: 200,
      height: 200,
      rotation: 45,
      opacity: 60,
    });
  });
});

describe('updateLayer + patchCrosswordConfig', () => {
  it('merges crossword config without dropping siblings', () => {
    const id = addCrossword();
    const before = findCrossword('layout-1', id).crossword.words;
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      patchCrosswordConfig(layer, { tileGap: 30, showScore: false }),
    );
    const layer = findCrossword('layout-1', id);
    expect(layer.crossword.tileGap).toBe(30);
    expect(layer.crossword.showScore).toBe(false);
    expect(layer.crossword.words).toEqual(before); // untouched
  });
});

describe('updateLayerTransform (crossword)', () => {
  it('toggles flipX/flipY independently', () => {
    const id = addCrossword();
    store().updateLayerTransform('layout-1', id, { flipX: true });
    expect(findCrossword('layout-1', id).transform).toEqual({ flipX: true, flipY: false });
    store().updateLayerTransform('layout-1', id, { flipY: true });
    expect(findCrossword('layout-1', id).transform).toEqual({ flipX: true, flipY: true });
  });
});

describe('updateLayer + patchCrosswordText / Background / Stroke', () => {
  it('patchCrosswordText merges a text-style subset', () => {
    const id = addCrossword();
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      patchCrosswordText(layer, { color: '#FF0000', colorMode: 'gradient' }),
    );
    const text = findCrossword('layout-1', id).crossword.text;
    expect(text.color).toBe('#FF0000');
    expect(text.colorMode).toBe('gradient');
    expect(text.fontFamily).toBe(DEFAULT_CROSSWORD_TEXT_STYLE.fontFamily); // untouched
  });

  it('patchCrosswordBackground merges a background subset', () => {
    const id = addCrossword();
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      patchCrosswordBackground(layer, { mode: 'pattern', pattern: 'dots' }),
    );
    const bg = findCrossword('layout-1', id).crossword.background;
    expect(bg.mode).toBe('pattern');
    expect(bg.pattern).toBe('dots');
  });

  it('patchCrosswordStroke merges a stroke subset', () => {
    const id = addCrossword();
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      patchCrosswordStroke(layer, { enabled: true, width: 4 }),
    );
    const stroke = findCrossword('layout-1', id).crossword.stroke;
    expect(stroke.enabled).toBe(true);
    expect(stroke.width).toBe(4);
    expect(stroke.position).toBe(DEFAULT_CROSSWORD_STROKE_STYLE.position); // untouched
  });
});

describe('updateLayer + setCrosswordWords', () => {
  it('replaces the words without regenerating the layout or seed', () => {
    const id = addCrossword();
    const before = findCrossword('layout-1', id);
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      setCrosswordWords(layer, ['CAT', 'DOG']),
    );
    const after = findCrossword('layout-1', id);
    expect(after.crossword.words).toEqual(['CAT', 'DOG']);
    expect(after.crossword.generationSeed).toBe(before.crossword.generationSeed);
    expect(after.crossword.layout).toBe(before.crossword.layout); // same reference
  });
});

describe('updateLayer + regenerateCrossword', () => {
  it('bumps the seed and rebuilds the layout for the same words', () => {
    const id = addCrossword();
    const before = findCrossword('layout-1', id);
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      regenerateCrossword(layer),
    );
    const after = findCrossword('layout-1', id);
    expect(after.crossword.generationSeed).toBe(before.crossword.generationSeed + 1);
    expect(after.crossword.words).toEqual(before.crossword.words);
    expect(after.crossword.layout).not.toBe(before.crossword.layout); // rebuilt
  });
});

describe('updateLayer + generateCrosswordFromWords', () => {
  it('sets new words, bumps the seed, and rebuilds the layout', () => {
    const id = addCrossword();
    const before = findCrossword('layout-1', id);
    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      generateCrosswordFromWords(layer, ['ALPHA', 'BETA']),
    );
    const after = findCrossword('layout-1', id);
    expect(after.crossword.words).toEqual(['ALPHA', 'BETA']);
    expect(after.crossword.generationSeed).toBe(before.crossword.generationSeed + 1);
    expect(after.crossword.layout).not.toBe(before.crossword.layout);
  });
});

describe('crossword layer isolation', () => {
  it('updates only the matching layer id', () => {
    const a = addCrossword();
    const b = addCrossword();
    store().updateLayer('layout-1', a, (layer: ArtworkCrosswordLayer) =>
      patchCrosswordConfig(layer, { tileGap: 30 }),
    );
    expect(findCrossword('layout-1', a).crossword.tileGap).toBe(30);
    expect(findCrossword('layout-1', b).crossword.tileGap).toBe(DEFAULT_CROSSWORD_TILE_GAP);
  });
});

describe('crossword undo/redo', () => {
  it('undo reverts a config change to the committed baseline', () => {
    const id = addCrossword();
    store().commitCanvas();

    store().updateLayer('layout-1', id, (layer: ArtworkCrosswordLayer) =>
      patchCrosswordConfig(layer, { tileGap: 30 }),
    );
    store().commitCanvas();
    expect(findCrossword('layout-1', id).crossword.tileGap).toBe(30);

    store().undo();
    expect(findCrossword('layout-1', id).crossword.tileGap).toBe(DEFAULT_CROSSWORD_TILE_GAP);

    store().redo();
    expect(findCrossword('layout-1', id).crossword.tileGap).toBe(30);
  });
});

describe('isArtworkCrosswordLayer', () => {
  it('accepts a crossword layer and rejects other layer kinds', () => {
    const id = addCrossword();
    const layer = findCrossword('layout-1', id);
    expect(isArtworkCrosswordLayer(layer)).toBe(true);
    expect(isArtworkCrosswordLayer({ type: 'STARMAP', starMap: {} } as never)).toBe(false);
    expect(isArtworkCrosswordLayer({ type: 'TEXT' } as never)).toBe(false);
  });
});

describe('normalizeArtworkCrosswordLayer', () => {
  it('falls back to defaults when config is empty', () => {
    const layer = normalizeArtworkCrosswordLayer({ id: 'c1', config: {} });
    expect(layer.type).toBe('CROSSWORD');
    expect(layer.crossword.words).toEqual(DEFAULT_CROSSWORD_WORDS);
    expect(layer.opacity).toBe(100);
  });

  it('clamps opacity into 0–100 and tileGap into 0–40', () => {
    const layer = normalizeArtworkCrosswordLayer({
      id: 'c1',
      opacity: 250,
      config: { crossword: { tileGap: 999, tileCornerRadius: -5 } },
    });
    expect(layer.opacity).toBe(100);
    expect(layer.crossword.tileGap).toBe(40);
    expect(layer.crossword.tileCornerRadius).toBe(0);
  });

  it('keeps the server id and parses the transform flags', () => {
    const layer = normalizeArtworkCrosswordLayer({
      id: 42,
      config: { transform: { flipX: true, flipY: true } },
    });
    expect(layer.serverId).toBe(42);
    expect(layer.transform).toEqual({ flipX: true, flipY: true });
  });

  it('discards empty/non-string words and falls back to defaults', () => {
    const layer = normalizeArtworkCrosswordLayer({
      id: 'c1',
      config: { crossword: { words: ['', 0, null] } },
    });
    expect(layer.crossword.words).toEqual(DEFAULT_CROSSWORD_WORDS);
  });
});
