import { beforeEach, describe, expect, it } from 'vitest';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  type ArtworkCrosswordLayer,
  isArtworkCrosswordLayer,
} from '@makeit-pod/core/artwork/layers/crossword/schema';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const URL_A = 'https://cdn.test/a.png';
const URL_B = 'https://cdn.test/b.png';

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

function textLayer(id: string, imageSrc: string | null): ArtworkTextLayer {
  const layer = createDefaultArtworkTextLayer({ x: 10, y: 10, zCoordinate: 1 });
  return {
    ...layer,
    id,
    pattern: {
      ...layer.pattern,
      enabled: true,
      style: imageSrc ? 'custom' : 'dots',
      imageSrc,
      imageName: imageSrc ? 'a.png' : null,
    },
  };
}

function crosswordLayer(id: string, imageSrc: string | null): ArtworkCrosswordLayer {
  const layer = createDefaultArtworkCrosswordLayer({ id, x: 10, y: 10, zCoordinate: 1 });
  return {
    ...layer,
    crossword: {
      ...layer.crossword,
      background: {
        ...layer.crossword.background,
        mode: 'pattern',
        pattern: imageSrc ? 'custom' : 'dots',
        patternImageDataUrl: imageSrc,
        patternImageName: imageSrc ? 'a.png' : null,
      },
    },
  };
}

function groupLayer(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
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
    layers,
  };
}

const store = () => useArtworkEditorStore.getState();

function findLayer(layoutId: string, layerId: string, groupId?: string) {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layers = groupId
    ? (item?.layers?.find((l) => (l as { id?: string }).id === groupId) as ArtworkObjectLayer)
        .layers
    : item?.layers;
  const layer = layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer) throw new Error(`layer ${layerId} not found`);
  return layer as { type?: string };
}

function findText(layoutId: string, layerId: string, groupId?: string): ArtworkTextLayer {
  const layer = findLayer(layoutId, layerId, groupId);
  if (!isArtworkTextLayer(layer)) throw new Error('not a text layer');
  return layer;
}

function findCrossword(layoutId: string, layerId: string): ArtworkCrosswordLayer {
  const layer = findLayer(layoutId, layerId);
  if (!isArtworkCrosswordLayer(layer)) throw new Error('not a crossword layer');
  return layer;
}

beforeEach(() => {
  store().hydrate({
    layoutItems: [
      layout({
        id: 'layout-1',
        layers: [
          textLayer('text-a', URL_A),
          textLayer('text-b', URL_B),
          textLayer('text-plain', null),
          crosswordLayer('cw-a', URL_A),
          groupLayer('group-1', [textLayer('nested-a', URL_A)]),
        ],
      }),
      layout({ id: 'layout-2', layers: [textLayer('text-a2', URL_A)] }),
    ],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
});

describe('clearPatternImage', () => {
  it('resets every text and crossword layer using the image across layouts and groups', () => {
    store().clearPatternImage(URL_A);

    for (const [layoutId, layerId, groupId] of [
      ['layout-1', 'text-a'],
      ['layout-1', 'nested-a', 'group-1'],
      ['layout-2', 'text-a2'],
    ] as const) {
      const { pattern } = findText(layoutId, layerId, groupId);
      expect(pattern).toMatchObject({
        enabled: true,
        style: 'none',
        imageSrc: null,
        imageName: null,
      });
    }
    expect(findCrossword('layout-1', 'cw-a').crossword.background).toMatchObject({
      mode: 'pattern',
      pattern: 'stripes',
      patternImageDataUrl: null,
      patternImageName: null,
    });
  });

  it('leaves layers that use another image or no image untouched', () => {
    const before = store().layoutItems;
    store().clearPatternImage(URL_A);

    expect(findText('layout-1', 'text-b').pattern).toMatchObject({
      style: 'custom',
      imageSrc: URL_B,
    });
    expect(findText('layout-1', 'text-plain').pattern).toMatchObject({
      style: 'dots',
      imageSrc: null,
    });
    expect(store().layoutItems).not.toBe(before);
  });

  it('only nulls the image on layers that switched away from the custom style', () => {
    store().updateTextPattern('layout-1', 'text-a', { style: 'dots' });
    store().clearPatternImage(URL_A);

    expect(findText('layout-1', 'text-a').pattern).toMatchObject({
      style: 'dots',
      imageSrc: null,
      imageName: null,
    });
    expect(findText('layout-2', 'text-a2').pattern.style).toBe('none');
  });

  it('keeps untouched layouts, groups and layers by reference', () => {
    const before = store().layoutItems;
    store().clearPatternImage(URL_B);

    expect(store().layoutItems[1]).toBe(before[1]);
    expect(findLayer('layout-1', 'group-1')).toBe(before[0].layers?.[4]);
    expect(findLayer('layout-1', 'text-plain')).toBe(before[0].layers?.[2]);
    expect(findLayer('layout-1', 'text-b')).not.toBe(before[0].layers?.[1]);
  });

  it('purges the image from undo history so undo cannot restore it', () => {
    store().updateTextContent('layout-1', 'text-plain', { text: 'edited' });
    store().commitCanvas();
    store().updateTextContent('layout-1', 'text-plain', { text: 'edited twice' });
    store().commitCanvas();
    store().undo();
    expect(store().past).toHaveLength(1);
    expect(store().future).toHaveLength(1);

    store().clearPatternImage(URL_A);
    store().commitCanvas();

    const snapshots = [store().baseline, store().present, ...store().past, ...store().future];
    for (const snapshot of snapshots) {
      expect(JSON.stringify(snapshot)).not.toContain(URL_A);
      expect(JSON.stringify(snapshot)).toContain(URL_B);
    }
    store().undo();
    expect(findText('layout-1', 'text-a').pattern.imageSrc).toBeNull();
    store().redo();
    store().redo();
    expect(findText('layout-1', 'text-a').pattern.imageSrc).toBeNull();
    expect(findText('layout-1', 'text-b').pattern.imageSrc).toBe(URL_B);
  });

  it('does not touch state when nothing uses the image', () => {
    const before = store().layoutItems;
    const baselineBefore = store().baseline;
    store().clearPatternImage('https://cdn.test/unused.png');

    expect(store().layoutItems).toBe(before);
    expect(store().baseline).toBe(baselineBefore);
    expect(isArtworkObjectLayer(findLayer('layout-1', 'group-1'))).toBe(true);
  });
});
