import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';

/** A place a buyer picks in a `STAR_MAP_SEARCH` option. */
export interface StarMapSearchLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

/** What a buyer enters in a `STAR_MAP_SEARCH` option: a day and a place. */
export interface StarMapSearchValue {
  date: string | null;
  location: StarMapSearchLocation | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const dateOf = (value: unknown): string | null =>
  typeof value === 'string' && DAY.test(value) ? value : null;

function locationOf(value: unknown): StarMapSearchLocation | null {
  if (!isRecord(value)) return null;
  const { id, name, lat, lng } = value;
  if (typeof name !== 'string' || name.trim() === '') return null;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { id: typeof id === 'string' && id !== '' ? id : `${lat},${lng}`, name, lat, lng };
}

/**
 * Whether `option` is a `STAR_MAP_SEARCH` option. The campaign editor has no option type of
 * its own for it, so it keeps be-editor's type aside (`unmappedApiType`) and saves it back.
 */
export const isStarMapSearchOption = (option: Pick<CampaignOption, 'unmappedApiType'>): boolean =>
  option.unmappedApiType === 'STAR_MAP_SEARCH';

/** The seller's day and place, which be-editor gives in the option's settings. */
export function starMapSearchDefaultsOf(
  option: Pick<CampaignOption, 'settings'>,
): StarMapSearchValue {
  const external = option.settings.externalSettings ?? {};
  return { date: dateOf(external.date), location: locationOf(external.location) };
}

/**
 * The buyer's value, kept as the option's text in the format a storefront writes it to the
 * cart (be-editor `StarMapSearchDefaults`):
 * `{"date":"2026-12-10","location":{"id":"ny","name":"New York","lat":40.7,"lng":-74}}`.
 */
export const encodeStarMapSearchValue = (value: StarMapSearchValue): string =>
  JSON.stringify({ date: value.date, location: value.location });

/** `encodeStarMapSearchValue` read back; `null` for an empty or broken text. */
export function decodeStarMapSearchValue(text: string): StarMapSearchValue | null {
  if (!text.trim()) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  const value = { date: dateOf(parsed.date), location: locationOf(parsed.location) };
  return value.date || value.location ? value : null;
}
