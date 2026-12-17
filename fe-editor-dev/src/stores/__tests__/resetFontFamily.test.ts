import { beforeEach, describe, expect, it } from 'vitest';
import { getFontDefaultWeight } from '@/constants/artwork.constants';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  type ArtworkCrosswordLayer,
  isArtworkCrosswordLayer,
} from '@makeit-pod/core/artwork/layers/crossword/schema';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';

const FAMILY_A = 'Uploaded Alpha';
const FAMILY_B = 'Uploaded Beta';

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

function textLayer(
  id: string,
  family: string,
  weight = 700,
  config?: Record<string, unknown>,
): ArtworkTextLayer {
  const layer = createDefaultArtworkTextLayer({ x: 10, y: 10, zCoordinate: 1 });
  return { ...layer, id, config, font: { ...layer.font, family, weight } };
}

function crosswordLayer(id: string, family: string, weight = 700): ArtworkCrosswordLayer {
  const layer = createDefaultArtworkCrosswordLayer({ id, x: 10, y: 10, zCoordinate: 1 });
  return {
    ...layer,
    crossword: {
      ...layer.crossword,
      text: { ...layer.crossword.text, fontFamily: family, fontWeight: weight },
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
          textLayer('text-a', FAMILY_A, 300),
          textLayer('text-b', FAMILY_B),
          textLayer('text-inter', 'Inter', 700, {
            personalizeFontFamilies: ['Inter', FAMILY_A, FAMILY_B],
          }),
          crosswordLayer('cw-a', FAMILY_A, 300),
          groupLayer('group-1', [textLayer('nested-a', FAMILY_A)]),
        ],
      }),
      layout({ id: 'layout-2', layers: [textLayer('text-a2', FAMILY_A)] }),
    ],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
});

describe('resetFontFamily', () => {
  it('resets every text and crossword layer using the family across layouts and groups', () => {
    store().resetFontFamily(FAMILY_A);

    expect(findText('layout-1', 'text-a').font).toMatchObject({
      family: 'Inter',
      weight: getFontDefaultWeight('Inter'),
    });
    expect(findText('layout-1', 'nested-a', 'group-1').font).toMatchObject({
      family: 'Inter',
      weight: 700,
    });
    expect(findText('layout-2', 'text-a2').font.family).toBe('Inter');
    expect(findCrossword('layout-1', 'cw-a').crossword.text).toMatchObject({
      fontFamily: 'Inter',
      fontWeight: getFontDefaultWeight('Inter'),
    });
  });

  it('drops the family from the personalize font list', () => {
    store().resetFontFamily(FAMILY_A);

    expect(findText('layout-1', 'text-inter')).toMatchObject({
      font: { family: 'Inter', weight: 700 },
      config: { personalizeFontFamilies: ['Inter', FAMILY_B] },
    });
  });

  it('keeps layers using another family and untouched layouts by reference', () => {
    const before = store().layoutItems;
    store().resetFontFamily(FAMILY_B);

    expect(findText('layout-1', 'text-a').font.family).toBe(FAMILY_A);
    expect(store().layoutItems[1]).toBe(before[1]);
    expect(findLayer('layout-1', 'group-1')).toBe(before[0].layers?.[4]);
    expect(findLayer('layout-1', 'text-a')).toBe(before[0].layers?.[0]);
    expect(findLayer('layout-1', 'text-b')).not.toBe(before[0].layers?.[1]);
    expect(findLayer('layout-1', 'text-inter')).not.toBe(before[0].layers?.[2]);
  });

  it('purges the family from undo history so undo cannot restore it', () => {
    store().updateTextContent('layout-1', 'text-b', { text: 'edited' });
    store().commitCanvas();
    store().updateTextContent('layout-1', 'text-b', { text: 'edited twice' });
    store().commitCanvas();
    store().undo();

    store().resetFontFamily(FAMILY_A);
    store().commitCanvas();

    const snapshots = [store().baseline, store().present, ...store().past, ...store().future];
    for (const snapshot of snapshots) {
      expect(JSON.stringify(snapshot)).not.toContain(FAMILY_A);
      expect(JSON.stringify(snapshot)).toContain(FAMILY_B);
    }
    store().undo();
    expect(findText('layout-1', 'text-a').font.family).toBe('Inter');
    store().redo();
    store().redo();
    expect(findText('layout-1', 'text-a').font.family).toBe('Inter');
    expect(findText('layout-1', 'text-b').font.family).toBe(FAMILY_B);
  });

  it('does not touch state when nothing uses the family', () => {
    const before = store().layoutItems;
    const baselineBefore = store().baseline;
    store().resetFontFamily('Unused Family');

    expect(store().layoutItems).toBe(before);
    expect(store().baseline).toBe(baselineBefore);
  });
});
