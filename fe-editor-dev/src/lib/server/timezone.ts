import { find } from 'geo-tz';

const TIME_ZONE_CACHE_LIMIT = 500;
const timeZoneCache = new Map<string, string>();

export interface TimeZoneLookup {
  timeZone: string;
  offsetMinutes: number;
}

function cacheTimeZone(key: string, timeZone: string): void {
  timeZoneCache.delete(key);
  timeZoneCache.set(key, timeZone);

  if (timeZoneCache.size > TIME_ZONE_CACHE_LIMIT) {
    const oldestKey = timeZoneCache.keys().next().value;
    if (oldestKey !== undefined) timeZoneCache.delete(oldestKey);
  }
}

export function resolveTimeZone(latitude: number, longitude: number): string {
  const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  const cached = timeZoneCache.get(cacheKey);
  if (cached) return cached;

  const [timeZone] = find(latitude, longitude);
  if (!timeZone) throw new Error('No timezone found for these coordinates.');

  cacheTimeZone(cacheKey, timeZone);
  return timeZone;
}

export function getTimeZoneOffsetMinutes(timeZone: string, date: Date): number {
  if (Number.isNaN(date.getTime())) throw new Error('Invalid date.');

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const values = new Map(parts.map((part) => [part.type, part.value]));
  const year = Number(values.get('year'));
  const month = Number(values.get('month'));
  const day = Number(values.get('day'));
  const hour = Number(values.get('hour'));
  const minute = Number(values.get('minute'));
  const second = Number(values.get('second'));

  if (![year, month, day, hour, minute, second].every(Number.isFinite)) {
    throw new Error(`Could not calculate timezone offset for ${timeZone}.`);
  }

  const localizedAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  const instantAtSecondPrecision = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((localizedAsUtc - instantAtSecondPrecision) / 60_000);
}

export function lookupTimeZone(latitude: number, longitude: number, date: Date): TimeZoneLookup {
  const timeZone = resolveTimeZone(latitude, longitude);
  return {
    timeZone,
    offsetMinutes: getTimeZoneOffsetMinutes(timeZone, date),
  };
}
