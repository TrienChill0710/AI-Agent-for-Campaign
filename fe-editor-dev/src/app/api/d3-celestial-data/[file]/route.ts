import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const ALLOWED_DATA_FILE = /^[a-z0-9._-]+\.(json|topojson)$/i;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;

  if (!ALLOWED_DATA_FILE.test(file)) {
    return new NextResponse('Invalid d3-celestial data file.', { status: 400 });
  }

  try {
    const filePath = path.join(process.cwd(), 'node_modules', 'd3-celestial', 'data', file);
    const body = await readFile(filePath, 'utf8');

    return new NextResponse(body, {
      headers: {
        'cache-control': 'public, max-age=31536000, immutable',
        'content-type': 'application/json; charset=utf-8',
      },
    });
  } catch {
    return new NextResponse('d3-celestial data file not found.', { status: 404 });
  }
}
