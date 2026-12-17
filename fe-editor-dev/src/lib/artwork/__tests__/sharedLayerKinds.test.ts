import { describe, expect, it } from 'vitest';
import {
  setLayersSharedInLayoutItems,
  syncSharedLayerFields,
} from '@makeit-pod/core/artwork/commands/sharedLayers';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { patchCalendarConfig } from '@/layerPlugins/calendar/data/commands';
import { createDefaultCalendarLayer } from '@/layerPlugins/calendar/data/defaults';
import type { ArtworkCalendarLayer } from '@/layerPlugins/calendar/data/schema';
import { artworkLayerSet, isShareableArtworkLayer } from '@/lib/artwork/layerSet';

const at = { x: 0, y: 0, zCoordinate: 0 };

const calendar = (id: string, sharedLayerId?: string, x = 0): ArtworkCalendarLayer => ({
  ...createDefaultCalendarLayer({ ...at, x, id }),
  ...(sharedLayerId ? { isSharedLayer: true, sharedLayerId } : {}),
});

const layout = (id: string, ...layers: unknown[]) => ({
  id,
  layers: layers as ArtworkPersistedLayer[],
});

describe('shared layers in the editor layer set', () => {
  it('treats the build-time plugin kinds as shareable', () => {
    expect(isShareableArtworkLayer(createDefaultArtworkQrcodeLayer({ ...at, id: 'q' }))).toBe(true);
    expect(isShareableArtworkLayer(createDefaultArtworkWordsearchLayer({ ...at, id: 'w' }))).toBe(
      true,
    );
    expect(isShareableArtworkLayer(createDefaultArtworkWordcloudLayer({ ...at, id: 'c' }))).toBe(
      true,
    );
    expect(isShareableArtworkLayer(calendar('k'))).toBe(true);
  });

  it('marks a calendar layer shared through core', () => {
    const items = [layout('L1', calendar('k'))];
    const next = setLayersSharedInLayoutItems(artworkLayerSet, items, 'L1', ['k'], true);
    expect(next[0].layers[0]).toMatchObject({
      isSharedLayer: true,
      sharedLayerId: expect.any(String),
    });
  });

  it('copies the calendar data and opacity onto twins, keeping their geometry', () => {
    const edited = {
      ...patchCalendarConfig(calendar('a', 'S1', 10), { text: { color: '#123456' } }),
      opacity: 40,
    };
    const twin = { ...calendar('b', 'S1', 99), width: 321 };
    const items = [layout('L1', edited), layout('L2', twin)];

    const next = syncSharedLayerFields(artworkLayerSet, items, 'L1', 'a');

    const synced = next[1].layers[0] as ArtworkCalendarLayer;
    expect(synced.calendar).toBe(edited.calendar);
    expect(synced.opacity).toBe(40);
    expect({ ...synced, calendar: null, opacity: null }).toEqual({
      ...twin,
      calendar: null,
      opacity: null,
    });
    expect(next[0]).toBe(items[0]);
  });
});
