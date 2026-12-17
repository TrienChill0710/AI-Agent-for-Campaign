import { describe, expect, it } from 'vitest';
import { chooserLocationFromConfig } from '@makeit-pod/core/personalization/library';
import { toSearchChoice } from '@/components/artwork/editor/panels/presets/shared/assetChooser/chooserChoices';

describe('chooserLocationFromConfig', () => {
  it('maps a stored library config to a chooser location', () => {
    expect(
      chooserLocationFromConfig({
        id: 3,
        name: 'Shapes',
        collectionId: 7,
        collection: 'Basics',
        clipart: 'Star',
      }),
    ).toEqual({ library: { id: 3, name: 'Shapes' }, collection: { id: 7, name: 'Basics' } });
  });

  it('falls back to empty names when they are missing', () => {
    expect(chooserLocationFromConfig({ id: 3, collectionId: 7 })).toEqual({
      library: { id: 3, name: '' },
      collection: { id: 7, name: '' },
    });
  });

  it('returns undefined for legacy configs without ids', () => {
    expect(chooserLocationFromConfig(undefined)).toBeUndefined();
    expect(chooserLocationFromConfig(null)).toBeUndefined();
    expect(chooserLocationFromConfig({ name: 'Shapes', collection: 'Basics' })).toBeUndefined();
    expect(chooserLocationFromConfig({ id: '3', collectionId: 7 })).toBeUndefined();
    expect(chooserLocationFromConfig({ id: 3 })).toBeUndefined();
  });
});

describe('toSearchChoice', () => {
  it('keeps library and collection ids on the choice', () => {
    const choice = toSearchChoice(
      {
        id: 11,
        name: 'Star',
        libraryId: 3,
        libraryName: 'Shapes',
        collectionId: 7,
        collectionName: 'Basics',
        media: { fileUrl: 'https://cdn/star.svg' },
      },
      'vector',
    );
    expect(choice).toMatchObject({
      id: 11,
      name: 'Star',
      src: 'https://cdn/star.svg',
      libraryId: 3,
      libraryName: 'Shapes',
      collectionId: 7,
      collectionName: 'Basics',
    });
  });
});
