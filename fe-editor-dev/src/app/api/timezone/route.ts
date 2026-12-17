import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { CookieNames } from '@/enums/global.enum';
import { lookupTimeZone } from '@/lib/server/timezone';

export const runtime = 'nodejs';

function parseNumberInRange(value: string | null, minimum: number, maximum: number): number | null {
  if (value === null || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
}

export function GET(request: NextRequest) {
  if (!request.cookies.get(CookieNames.SESSION)?.value) {
    return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 });
  }

  const latitude = parseNumberInRange(request.nextUrl.searchParams.get('lat'), -90, 90);
  const longitude = parseNumberInRange(request.nextUrl.searchParams.get('lng'), -180, 180);
  const timeSeconds = parseNumberInRange(
    request.nextUrl.searchParams.get('time'),
    -8_640_000_000_000,
    8_640_000_000_000,
  );

  if (latitude === null || longitude === null || timeSeconds === null) {
    return NextResponse.json(
      { message: 'lat, lng, and time must be valid numbers.' },
      { status: 400 },
    );
  }

  const date = new Date(timeSeconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return NextResponse.json({ message: 'time must be a valid Unix timestamp.' }, { status: 400 });
  }

  try {
    const result = lookupTimeZone(latitude, longitude, date);
    return NextResponse.json(result, {
      headers: {
        'cache-control': 'private, max-age=86400',
      },
    });
  } catch {
    return NextResponse.json({ message: 'Timezone lookup failed.' }, { status: 500 });
  }
}
