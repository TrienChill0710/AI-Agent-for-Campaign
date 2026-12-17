const timezoneCache = new Map<string, Promise<number | null>>();

/**
 * The editor's `timezoneOffset` bake service: the UTC offset in minutes at a location around
 * a moment, from `/api/timezone` (`geo-tz`, the lookup the render server calls directly).
 * Null when the lookup fails, so baking falls back to longitude / 15 hours.
 */
export function fetchTimezoneOffset(lat: number, lng: number, at: Date): Promise<number | null> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)},${at.toISOString()}`;
  const cached = timezoneCache.get(key);
  if (cached) return cached;
  const request = requestTimezoneOffset(lat, lng, at);
  timezoneCache.set(key, request);
  // A failure is not kept, so the next bake asks again.
  void request.then((offset) => {
    if (offset === null) timezoneCache.delete(key);
  });
  return request;
}

async function requestTimezoneOffset(lat: number, lng: number, at: Date) {
  try {
    const url = new URL('/api/timezone', window.location.origin);
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lng', String(lng));
    url.searchParams.set('time', String(Math.floor(at.getTime() / 1000)));
    const response = await fetch(url.toString());
    if (!response.ok) return null;
    const { offsetMinutes } = (await response.json()) as { offsetMinutes?: number };
    return Number.isFinite(offsetMinutes) ? Number(offsetMinutes) : null;
  } catch {
    return null;
  }
}
