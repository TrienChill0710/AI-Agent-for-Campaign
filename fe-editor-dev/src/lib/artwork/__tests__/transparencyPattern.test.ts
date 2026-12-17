import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { resolveBoardBackgroundFillProps } from '@/lib/artwork/transparencyPattern';

const W = 500;
const H = 500;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getTransparencyPattern', () => {
  it('creates the pattern canvas once and reuses the same instance', async () => {
    vi.resetModules();
    const fakeCtx = { fillStyle: '', fillRect: vi.fn() } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    const createSpy = vi.spyOn(document, 'createElement');
    const mod = await import('@/lib/artwork/transparencyPattern');

    const first = mod.getTransparencyPattern();
    const second = mod.getTransparencyPattern();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(fakeCtx.fillRect).toHaveBeenCalledTimes(4);
  });
});

describe('resolveBoardBackgroundFillProps', () => {
  const pattern = {} as HTMLCanvasElement;

  it('passes non-transparent modes through unchanged', () => {
    const props = resolveBoardBackgroundFillProps(
      { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'white' },
      W,
      H,
      1,
      () => pattern,
    );
    expect(props).toEqual({ fill: '#FFFFFF' });
  });

  it('adds checkerboard pattern props for transparent mode', () => {
    const props = resolveBoardBackgroundFillProps(
      { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'transparent' },
      W,
      H,
      2,
      () => pattern,
    );
    expect(props.fillPatternImage).toBe(pattern);
    expect(props.fillPatternRepeat).toBe('repeat');
    expect(props.fillPatternScaleX).toBeCloseTo(1 / 4);
    expect(props.fillPatternScaleY).toBeCloseTo(1 / 4);
  });

  it('keeps cells at ~10 screen px across zoom', () => {
    for (const zoom of [0.5, 1, 4]) {
      const props = resolveBoardBackgroundFillProps(
        { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'transparent' },
        W,
        H,
        zoom,
        () => pattern,
      );
      // cell screen px = 20 (canvas cell px) * scale * zoom = 20 * 1/(2*zoom) * zoom = 10
      expect(props.fillPatternScaleX).toBeCloseTo(1 / (2 * zoom));
    }
  });

  it('falls back to hit-only props when the pattern is unavailable', () => {
    const props = resolveBoardBackgroundFillProps(
      { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'transparent' },
      W,
      H,
      1,
      () => null,
    );
    expect(props).toEqual({});
  });

  it('applies the pattern for the default (undefined) background — default mode is transparent', () => {
    const props = resolveBoardBackgroundFillProps(undefined, W, H, 1, () => pattern);
    expect(props.fillPatternImage).toBe(pattern);
  });
});
