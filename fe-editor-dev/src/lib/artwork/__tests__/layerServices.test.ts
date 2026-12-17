import { describe, expect, it } from 'vitest';
import { artworkLayerServices } from '@/lib/artwork/layerSet';
import { loadStarMapCatalog } from '@/lib/artwork/starMap/catalog';
import { editorStarMapServices } from '@/lib/artwork/starMap/render';
import { fetchTimezoneOffset } from '@/lib/artwork/starMap/timezone';

describe('artworkLayerServices', () => {
  it('gives star maps the editor catalog and time zone lookups', () => {
    expect(artworkLayerServices.starmap.catalog).toBe(loadStarMapCatalog);
    expect(artworkLayerServices.starmap.timezoneOffset).toBe(fetchTimezoneOffset);
  });

  it('is what the editor bakes star maps with', () => {
    expect(editorStarMapServices.layerServices).toBe(artworkLayerServices);
  });
});
