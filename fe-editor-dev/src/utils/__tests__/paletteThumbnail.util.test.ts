import { afterEach, describe, expect, it, vi } from 'vitest';
import { paletteThumbnailFile } from '@/utils/paletteThumbnail.util';

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}

const stubCanvas = () => {
  const rects: Rect[] = [];
  const fills: unknown[] = [];
  const context = {
    set fillStyle(value: unknown) {
      fills.push(value);
    },
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    roundRect: (left: number, top: number, width: number, height: number, radius: number) =>
      rects.push({ left, top, width, height, radius }),
    fill: vi.fn(),
    createLinearGradient: () => ({ addColorStop: vi.fn(), gradient: true }),
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toBlob: (done: (blob: Blob) => void) => done(new Blob(['png'], { type: 'image/png' })),
  };
  vi.spyOn(document, 'createElement').mockReturnValue(canvas as unknown as HTMLElement);
  return { rects, fills, canvas };
};

afterEach(() => vi.restoreAllMocks());

describe('paletteThumbnailFile', () => {
  it('draws one stripe per colour and names the file after the palette', async () => {
    const { rects, canvas } = stubCanvas();

    const file = await paletteThumbnailFile(
      [{ hex: '#FF0000' }, { hex: '#00FF00', opacity: 50 }],
      'Sunset',
    );

    expect(canvas.width).toBe(512);
    expect(rects).toHaveLength(2);
    expect(rects[1].left).toBeCloseTo(rects[0].left + rects[0].width + 4 * (512 / 202));
    expect(rects[0].width).toBeCloseTo(rects[1].width);
    expect(file.name).toBe('Sunset.png');
    expect(file.type).toBe('image/png');
  });

  it('stops at the five stripes the design shows', async () => {
    const { rects } = stubCanvas();

    await paletteThumbnailFile(
      ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666'].map((hex) => ({ hex })),
      'Long',
    );

    expect(rects).toHaveLength(5);
  });

  it('paints a gradient stripe with its own gradient fill', async () => {
    const { fills } = stubCanvas();

    await paletteThumbnailFile(
      [
        {
          hex: '#FF0000',
          gradient: {
            start: { color: '#FF0000', opacity: 100 },
            end: { color: '#0000FF', opacity: 100 },
          },
        },
      ],
      'Linear',
    );

    expect(fills.at(-1)).toMatchObject({ gradient: true });
  });

  it('refuses an empty palette', async () => {
    stubCanvas();

    await expect(paletteThumbnailFile([], 'Empty')).rejects.toThrow('at least one colour');
  });
});
