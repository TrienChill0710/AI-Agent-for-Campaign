export const MIN_YEAR = 1000;
export const MAX_YEAR = 9999;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function validDate(year: number, month: number, day: number): string | null {
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseIsoDate(value: unknown): string | null {
  const match = typeof value === 'string' ? ISO_DATE.exec(value.trim()) : null;
  return match ? validDate(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

export function parseDmyDate(value: unknown): string | null {
  const match = typeof value === 'string' ? DMY_DATE.exec(value.trim()) : null;
  return match ? validDate(Number(match[3]), Number(match[2]), Number(match[1])) : null;
}

const DAY_MS = 86_400_000;
const RAD = Math.PI / 180;
const PHASE_SPAN = 45;

// Meeus, Astronomical Algorithms ch. 47: [D, M, M', F, coefficient × 1e-6°]
const MOON_LONGITUDE_TERMS: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 1, 0, 6288774],
  [2, 0, -1, 0, 1274027],
  [2, 0, 0, 0, 658314],
  [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116],
  [0, 0, 0, 2, -114332],
  [2, 0, -2, 0, 58793],
  [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322],
  [2, -1, 0, 0, 45758],
  [0, 1, -1, 0, -40923],
  [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383],
  [2, 0, 0, -2, 15327],
  [0, 0, 1, 2, -12528],
  [0, 0, 1, -2, 10980],
  [4, 0, -1, 0, 10675],
  [0, 0, 3, 0, 10034],
  [4, 0, -2, 0, 8548],
  [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766],
  [1, 0, -1, 0, -5163],
  [1, 1, 0, 0, 4987],
  [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994],
];

const normalizeDegrees = (value: number) => ((value % 360) + 360) % 360;

function elongationAt(time: number): number {
  const t = (time / DAY_MS + 2440587.5 - 2451545) / 36525;
  const meanMoon = 218.3164477 + 481267.88123421 * t - 0.0015786 * t * t;
  const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
  const m = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t;
  const mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;
  const f = 93.272095 + 483202.0175233 * t - 0.0036539 * t * t;
  const e = 1 - 0.002516 * t - 0.0000074 * t * t;
  let sum =
    3958 * Math.sin((119.75 + 131.849 * t) * RAD) +
    1962 * Math.sin((meanMoon - f) * RAD) +
    318 * Math.sin((53.09 + 479264.29 * t) * RAD);
  for (const [cd, cm, cmp, cf, coefficient] of MOON_LONGITUDE_TERMS) {
    const eccentricity = cm === 0 ? 1 : Math.abs(cm) === 1 ? e : e * e;
    sum += coefficient * eccentricity * Math.sin((cd * d + cm * m + cmp * mp + cf * f) * RAD);
  }
  const moonLongitude = meanMoon + sum / 1e6;
  const sunCenter =
    (1.914602 - 0.004817 * t) * Math.sin(m * RAD) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m * RAD) +
    0.000289 * Math.sin(3 * m * RAD);
  const sunLongitude = 280.46646 + 36000.76983 * t + 0.0003032 * t * t + sunCenter;
  return normalizeDegrees(moonLongitude - sunLongitude);
}

export const MOON_PHASE_COUNT = 8;
export const FULL_MOON_INDEX = 4;

export const MOON_PHASE_NAMES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
] as const;

export function moonAngleOf(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return elongationAt(Date.UTC(year, month - 1, day, 12));
}

export function moonPhaseIndexOf(isoDate: string): number {
  const angle = normalizeDegrees(moonAngleOf(isoDate) + PHASE_SPAN / 2);
  return Math.floor(angle / PHASE_SPAN) % MOON_PHASE_COUNT;
}
