import { describe, expect, it } from 'vitest';
import { resolveLayoutBackgroundKonva } from '@/lib/artwork/resolveLayoutBackgroundKonva';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';

const W = 500;
const H = 500;

describe('resolveLayoutBackgroundKonva', () => {
  it('returns no fill for transparent mode', () => {
    const props = resolveLayoutBackgroundKonva(
      { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'transparent' },
      W,
      H,
    );
    expect(props.fill).toBeUndefined();
    expect(props.fillLinearGradientColorStops).toBeUndefined();
  });

  it('returns solid white for white mode', () => {
    const props = resolveLayoutBackgroundKonva(
      { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'white' },
      W,
      H,
    );
    expect(props.fill).toBe('#FFFFFF');
  });

  it('returns solid dark for black mode', () => {
    const props = resolveLayoutBackgroundKonva(
      { ...DEFAULT_LAYOUT_BACKGROUND, mode: 'black' },
      W,
      H,
    );
    expect(props.fill).toBe('#18181B');
  });

  it('returns rgba fill for custom solid', () => {
    const props = resolveLayoutBackgroundKonva(
      {
        ...DEFAULT_LAYOUT_BACKGROUND,
        mode: 'custom',
        customMode: 'solid',
        customColorHex: '#FF0000',
        customOpacity: 80,
      },
      W,
      H,
    );
    expect(props.fill).toBe('rgba(255, 0, 0, 0.8)');
  });

  it('returns linear gradient color stops for custom gradient', () => {
    const props = resolveLayoutBackgroundKonva(
      {
        ...DEFAULT_LAYOUT_BACKGROUND,
        mode: 'custom',
        customMode: 'gradient',
        customGradient: {
          start: { color: '#FF0000', opacity: 100 },
          end: { color: '#0000FF', opacity: 50 },
        },
      },
      W,
      H,
    );
    expect(props.fillLinearGradientColorStops).toEqual([
      0,
      'rgba(255, 0, 0, 1)',
      1,
      'rgba(0, 0, 255, 0.5)',
    ]);
    expect(props.fillLinearGradientStartPoint).toEqual({ x: 0, y: H / 2 });
    expect(props.fillLinearGradientEndPoint).toEqual({ x: W, y: H / 2 });
  });

  it('falls back to DEFAULT_LAYOUT_BACKGROUND when undefined', () => {
    const props = resolveLayoutBackgroundKonva(undefined, W, H);
    expect(props.fill).toBeUndefined();
  });
});
