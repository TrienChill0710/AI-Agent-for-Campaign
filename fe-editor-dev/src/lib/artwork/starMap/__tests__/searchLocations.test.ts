import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { searchStarMapLocations } from '../searchLocations';

const feature = (name: string, place: string, coordinates: [number, number]) => ({
  id: `id-${name}`,
  geometry: { coordinates },
  properties: { mapbox_id: `mb-${name}`, name, place_formatted: place },
});

describe('searchStarMapLocations', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN', 'pk.test');
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('asks Mapbox for at most 5 places and maps them to locations', async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        features: [
          feature('Việt Trì', 'Phú Thọ, Việt Nam', [105.4, 21.3]),
          { geometry: { coordinates: [1, 2] }, properties: {} },
        ],
      }),
    );

    const found = await searchStarMapLocations('  Việt  ');

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.searchParams.get('q')).toBe('Việt');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(url.searchParams.get('autocomplete')).toBe('true');
    expect(found).toEqual([
      {
        id: 'mb-Việt Trì',
        name: 'Việt Trì',
        description: 'Phú Thọ, Việt Nam',
        lat: 21.3,
        lng: 105.4,
      },
    ]);
  });

  it('returns nothing for a blank query, a missing token or a failed request', async () => {
    expect(await searchStarMapLocations('   ')).toEqual([]);
    fetchMock.mockResolvedValue(new Response('', { status: 500 }));
    expect(await searchStarMapLocations('Paris')).toEqual([]);
    vi.stubEnv('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN', '');
    expect(await searchStarMapLocations('Paris')).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
