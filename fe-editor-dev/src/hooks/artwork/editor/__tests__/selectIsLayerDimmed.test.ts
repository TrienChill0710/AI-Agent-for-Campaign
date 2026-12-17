import { beforeEach, describe, expect, it } from 'vitest';
import { selectIsLayerDimmed } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const store = () => useArtworkEditorStore.getState();

const image = (id: string, config?: Record<string, unknown>) => ({
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
  id,
  config,
});

const group = (id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer => ({
  id,
  type: 'OBJECT',
  mode: 'object',
  objectRole: 'group',
  name: 'Group',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 100,
  height: 100,
  naturalWidth: 100,
  naturalHeight: 100,
  zCoordinate: 1,
  rotation: 0,
  opacity: 100,
  transform: { flipX: false, flipY: false },
  layers,
});

const board = (id: string, layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem => ({
  id,
  name: id,
  xCoordinate: 0,
  yCoordinate: 0,
  width: 500,
  height: 500,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers,
});

const isDimmed = (layoutId: string, layerId: string) =>
  selectIsLayerDimmed(store(), layoutId, layerId);

describe('selectIsLayerDimmed', () => {
  beforeEach(() => {
    store().hydrate({
      layoutItems: [
        board('board-1', [
          image('photo', { dynamic: true }),
          image('plain'),
          group('outer', [group('inner', [image('nested', { dynamic: true }), image('sibling')])]),
        ]),
        board('board-2', [image('other')]),
      ],
      activeLayoutId: 'board-1',
      selectedLayoutIds: ['board-1'],
    });
  });

  it('dims nothing outside Personalize mode', () => {
    store().selectLayer('board-1', 'photo', 'image');

    expect(isDimmed('board-1', 'plain')).toBe(false);
    expect(isDimmed('board-2', 'other')).toBe(false);
  });

  it('dims every layer but the one being personalized, on every board', () => {
    store().selectLayer('board-1', 'photo', 'image');
    store().setPropertyPanelActiveTab('personalize');

    expect(isDimmed('board-1', 'photo')).toBe(false);
    expect(isDimmed('board-1', 'plain')).toBe(true);
    expect(isDimmed('board-1', 'outer')).toBe(true);
    expect(isDimmed('board-2', 'other')).toBe(true);
  });

  it('keeps the groups around a personalized group child at full opacity', () => {
    store().selectLayer('board-1', 'nested', 'image');
    store().setPropertyPanelActiveTab('personalize');

    expect(isDimmed('board-1', 'nested')).toBe(false);
    expect(isDimmed('board-1', 'outer')).toBe(false);
    expect(isDimmed('board-1', 'inner')).toBe(false);
    expect(isDimmed('board-1', 'sibling')).toBe(true);
    expect(isDimmed('board-1', 'plain')).toBe(true);
    expect(isDimmed('board-2', 'outer')).toBe(true);
  });

  it('stops dimming when the mode ends', () => {
    store().selectLayer('board-1', 'photo', 'image');
    store().setPropertyPanelActiveTab('personalize');
    expect(isDimmed('board-1', 'plain')).toBe(true);

    store().setPropertyPanelActiveTab('design');

    expect(isDimmed('board-1', 'plain')).toBe(false);
  });
});
