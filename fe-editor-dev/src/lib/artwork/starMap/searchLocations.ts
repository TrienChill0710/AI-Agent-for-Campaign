import type { StarMapLocation } from '@makeit-pod/core/artwork/layers/starmap/engine/types';

export interface StarMapLocationSuggestion extends StarMapLocation {
  description: string;
}

interface MapboxFeature {
  id?: string;
  geometry?: { coordinates?: [number, number] };
  properties?: { mapbox_id?: string; name?: string; place_formatted?: string };
}

const SEARCH_LIMIT = 5;
const PLACE_TYPES = 'country,region,district,place,locality,neighborhood';

export async function searchStarMapLocations(
  query: string,
  signal?: AbortSignal,
): Promise<StarMapLocationSuggestion[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
  const q = query.trim();
  if (!token || !q) return [];

  const url = new URL('https://api.mapbox.com/search/geocode/v6/forward');
  url.searchParams.set('q', q);
  url.searchParams.set('access_token', token);
  url.searchParams.set('autocomplete', 'true');
  url.searchParams.set('limit', String(SEARCH_LIMIT));
  url.searchParams.set('types', PLACE_TYPES);
  const language = typeof navigator === 'undefined' ? '' : navigator.language.split('-')[0];
  if (language) url.searchParams.set('language', language);

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) return [];
  const { features = [] } = (await response.json()) as { features?: MapboxFeature[] };

  return features.flatMap((feature) => {
    const [lng, lat] = feature.geometry?.coordinates ?? [];
    const name = feature.properties?.name;
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    return [
      {
        id: feature.properties?.mapbox_id ?? feature.id ?? `${lat},${lng}`,
        name,
        description: feature.properties?.place_formatted ?? '',
        lat: Number(lat),
        lng: Number(lng),
      },
    ];
  });
}
