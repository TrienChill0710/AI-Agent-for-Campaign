import { describe, expect, it } from 'vitest';
import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import {
  colorToLayoutBackground,
  layoutBackgroundToColor,
} from '@/lib/artwork/layoutBackgroundColor';

function bg(overrides: Partial<ArtworkLayoutBackgroundConfig>): ArtworkLayoutBackgroundConfig {
  return { ...DEFAULT_LAYOUT_BACKGROUND, ...overrides };
}

describe('layoutBackgroundToColor', () => {
  it('maps the transparent background to its stored hex at 0% opacity', () => {
    expect(layoutBackgroundToColor(bg({ mode: 'transparent', customColorHex: '#FF0000' }))).toEqual(
      { hex: '#FF0000', alpha: 0 },
    );
  });

  it('maps the white and black presets to opaque colours', () => {
    expect(layoutBackgroundToColor(bg({ mode: 'white' }))).toEqual({ hex: '#FFFFFF', alpha: 100 });
    expect(layoutBackgroundToColor(bg({ mode: 'black' }))).toEqual({ hex: '#18181B', alpha: 100 });
  });

  it('maps a custom solid colour to its hex and opacity', () => {
    expect(
      layoutBackgroundToColor(
        bg({ mode: 'custom', customMode: 'solid', customColorHex: '#00FF00', customOpacity: 40 }),
      ),
    ).toEqual({ hex: '#00FF00', alpha: 40 });
  });

  it('maps a custom gradient to its start stop', () => {
    expect(
      layoutBackgroundToColor(
        bg({
          mode: 'custom',
          customMode: 'gradient',
          customColorHex: '#00FF00',
          customGradient: {
            start: { color: '#112233', opacity: 70 },
            end: { color: '#445566', opacity: 100 },
          },
        }),
      ),
    ).toEqual({ hex: '#112233', alpha: 70 });
  });
});

describe('colorToLayoutBackground', () => {
  it('stores a visible colour as a custom solid background', () => {
    expect(colorToLayoutBackground({ hex: '#FF0000', alpha: 50 })).toEqual({
      mode: 'custom',
      customMode: 'solid',
      customColorHex: '#FF0000',
      customOpacity: 50,
    });
  });

  it('treats a missing alpha as fully opaque', () => {
    expect(colorToLayoutBackground({ hex: '#FF0000' })).toMatchObject({
      mode: 'custom',
      customOpacity: 100,
    });
  });

  it('stores 0% opacity as the transparent background and keeps the hex', () => {
    expect(colorToLayoutBackground({ hex: '#FF0000', alpha: 0 })).toEqual({
      mode: 'transparent',
      customMode: 'solid',
      customColorHex: '#FF0000',
      customOpacity: 0,
    });
  });

  it('round-trips a transparent background', () => {
    const transparent = bg({ mode: 'transparent', customColorHex: '#ABCDEF' });
    const next = bg({
      ...transparent,
      ...colorToLayoutBackground(layoutBackgroundToColor(transparent)),
    });

    expect(next.mode).toBe('transparent');
    expect(layoutBackgroundToColor(next)).toEqual({ hex: '#ABCDEF', alpha: 0 });
  });

  it('turns a gradient into a solid colour once it is edited', () => {
    const gradient = bg({ mode: 'custom', customMode: 'gradient' });
    const next = bg({ ...gradient, ...colorToLayoutBackground({ hex: '#123456', alpha: 100 }) });

    expect(next.customMode).toBe('solid');
    expect(layoutBackgroundToColor(next)).toEqual({ hex: '#123456', alpha: 100 });
  });
});
