import { describe, expect, it, vi } from 'vitest';
import { OutlineNotDetectedError } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/svgPathToKnots';

const SQUARE_D = 'M 0 0 L 100 0 L 100 100 L 0 100 Z';
const tracedSquareSvg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${SQUARE_D}"/></svg>`;

// Mock the potrace-js source entry (the published `lib` build is missing, so
// the production code imports `potrace-js/src/index.js` directly).
// The production code traces `traceImage` first (light shapes on transparent
// backgrounds appear as holes in the black transparent region), then retries
// on a white-flattened canvas via `traceCanvas` (dark shapes on transparent
// backgrounds), then falls back to a flood-fill bitmap via `traceBitmap`.
vi.mock('potrace-js/src/index.js', () => {
  class MockBitmap {
    data: number[] = [];
  }
  return {
    traceImage: vi.fn().mockResolvedValue([{ curve: { n: 1, tag: ['CORNER'], c: [] } }]),
    traceCanvas: vi.fn().mockResolvedValue([{ curve: { n: 1, tag: ['CORNER'], c: [] } }]),
    traceBitmap: vi.fn().mockReturnValue([{ curve: { n: 1, tag: ['CORNER'], c: [] } }]),
    getSVG: vi.fn().mockReturnValue(tracedSquareSvg),
    Bitmap: MockBitmap,
  };
});

vi.mock('potrace-js/src/Bitmap.js', () => {
  class MockBitmap {
    data: number[] = [];
  }
  return { default: MockBitmap };
});

// jsdom does not implement URL.createObjectURL/revokeObjectURL; stub both so
// loadImageFromFile can produce a data URL for the synthetic Image.
if (!('createObjectURL' in URL)) {
  Object.defineProperty(URL, 'createObjectURL', {
    value: () => 'blob:mock',
    writable: true,
    configurable: true,
  });
}
if (!('revokeObjectURL' in URL)) {
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: () => {},
    writable: true,
    configurable: true,
  });
}

// jsdom's Image does not fire `onload` for blob URLs. Stub it to resolve
// synchronously so loadImageFromFile completes in tests.
class StubImage {
  onload: (() => void) | null = null;
  width = 10;
  height = 10;
  set src(_v: string) {
    queueMicrotask(() => this.onload?.());
  }
}
Object.defineProperty(globalThis, 'Image', {
  value: StubImage,
  writable: true,
  configurable: true,
});

// jsdom does not implement canvas getContext('2d').getImageData. Stub
// document.createElement('canvas') to return a mock canvas with a 2d context
// that returns OPAQUE WHITE pixel data (alpha 255). Opaque pixels keep the
// luminance path active (transparent images now go through the alpha mask
// instead of the mocked potrace trace).
const mockCtx = {
  fillStyle: '',
  fillRect: () => {},
  drawImage: () => {},
  pixelData: new Uint8ClampedArray(10 * 10 * 4).fill(255),
  getImageData: () => ({
    data: mockCtx.pixelData,
    width: 10,
    height: 10,
  }),
};
const mockCanvas = {
  width: 10,
  height: 10,
  getContext: () => mockCtx,
};
const origCreateElement = document.createElement.bind(document);
document.createElement = (tagName: string) => {
  if (tagName === 'canvas') return mockCanvas as unknown as HTMLCanvasElement;
  return origCreateElement(tagName);
};

import { extractOutlineFromFile } from '../outlineExtraction';

const W = 200;
const FS = 40;

function svgFile(d: string): File {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d}"/></svg>`;
  return new File([svg], 'shape.svg', { type: 'image/svg+xml' });
}

describe('extractOutlineFromFile', () => {
  it('extracts 6 knots from an SVG file', async () => {
    const file = svgFile(SQUARE_D);
    const { knots } = await extractOutlineFromFile(file, W, FS);
    expect(knots.length).toBe(6);
    // Corners at the reference rectangle.
    expect(knots[0].point).toEqual({ x: 0, y: -FS / 2 });
    expect(knots[3].point).toEqual({ x: W, y: FS / 2 });
  });

  it('extracts a dense outline (true silhouette) from an SVG file (US-07D v1.4)', async () => {
    const file = svgFile(SQUARE_D);
    const { outline } = await extractOutlineFromFile(file, W, FS);
    expect(outline.closed).toBe(true);
    // A square has 4 corners; sampling produces ≥ 4 points (no collapse to 6).
    expect(outline.points.length).toBeGreaterThanOrEqual(4);
    // Mapped into the wrap reference frame: x ∈ [0, W], y ∈ [-FS/2, FS/2].
    for (const p of outline.points) {
      expect(p.x).toBeGreaterThanOrEqual(-1);
      expect(p.x).toBeLessThanOrEqual(W + 1);
      expect(p.y).toBeGreaterThanOrEqual(-FS / 2 - 1);
      expect(p.y).toBeLessThanOrEqual(FS / 2 + 1);
    }
  });

  it('throws OutlineNotDetectedError (EC-19) for an SVG with no <path>', async () => {
    const file = new File(['<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>'], 'x.svg', {
      type: 'image/svg+xml',
    });
    await expect(extractOutlineFromFile(file, W, FS)).rejects.toBeInstanceOf(
      OutlineNotDetectedError,
    );
  });

  it('extracts 6 knots from a PNG file via potrace (mocked)', async () => {
    const png = new File([new Uint8Array([1, 2, 3])], 'shape.png', { type: 'image/png' });
    const { knots } = await extractOutlineFromFile(png, W, FS);
    expect(knots.length).toBe(6);
  });

  it('extracts a dense outline from a PNG file via potrace (mocked)', async () => {
    const png = new File([new Uint8Array([1, 2, 3])], 'shape.png', { type: 'image/png' });
    const { outline } = await extractOutlineFromFile(png, W, FS);
    expect(outline.closed).toBe(true);
    expect(outline.points.length).toBeGreaterThanOrEqual(4);
  });

  it('throws OutlineNotDetectedError (EC-19) when potrace yields no path', async () => {
    const potrace = await import('potrace-js/src/index.js');
    // Step 1 (traceImage) returns [] so the flood-fill fallback is reached;
    // its all-white bitmap yields shapeRatio 0 and the luminance
    // fallback is empty too → EC-19.
    (potrace.traceImage as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([]);
    const png = new File([new Uint8Array([1])], 'blank.png', { type: 'image/png' });
    await expect(extractOutlineFromFile(png, W, FS)).rejects.toBeInstanceOf(
      OutlineNotDetectedError,
    );
  });

  it('uses the alpha mask (not luminance) when the PNG has transparency', async () => {
    const potrace = await import('potrace-js/src/index.js');
    const traceBitmapMock = potrace.traceBitmap as unknown as ReturnType<typeof vi.fn>;
    const traceImageMock = potrace.traceImage as unknown as ReturnType<typeof vi.fn>;
    let captured: number[] | null = null;
    traceBitmapMock.mockImplementation((bitmap: { data: number[] }) => {
      captured = bitmap.data;
      return [{ curve: { n: 1, tag: ['CORNER'], c: [] } }];
    });
    traceImageMock.mockClear();

    // 10x10 image: opaque dark block (2,2)..(7,7), transparent elsewhere.
    // potrace would read the transparent pixels as black (alpha is ignored)
    // and trace a full-image rect — the alpha mask must win instead.
    const data = new Uint8ClampedArray(10 * 10 * 4).fill(0);
    for (let y = 2; y <= 7; y++) {
      for (let x = 2; x <= 7; x++) {
        const i = (y * 10 + x) * 4;
        data[i] = 30;
        data[i + 1] = 60;
        data[i + 2] = 90;
        data[i + 3] = 255;
      }
    }
    mockCtx.pixelData = data;

    const png = new File([new Uint8Array([1, 2, 3])], 'shape.png', { type: 'image/png' });
    await extractOutlineFromFile(png, W, FS);

    // Luminance trace is skipped entirely for transparent images.
    expect(traceImageMock).not.toHaveBeenCalled();
    // The bitmap passed to potrace is the alpha mask: 1 = opaque, 0 = transparent.
    expect(captured).not.toBeNull();
    const mask = captured ?? [];
    expect(mask[2 * 10 + 2]).toBe(1);
    expect(mask[7 * 10 + 7]).toBe(1);
    expect(mask[0]).toBe(0);
    expect(mask[9 * 10 + 9]).toBe(0);
    mockCtx.pixelData = new Uint8ClampedArray(10 * 10 * 4).fill(255);
  });

  it('throws OutlineNotDetectedError for unsupported types (defensive)', async () => {
    const file = new File(['x'], 'x.jpg', { type: 'image/jpeg' });
    await expect(extractOutlineFromFile(file, W, FS)).rejects.toBeInstanceOf(
      OutlineNotDetectedError,
    );
  });
});
