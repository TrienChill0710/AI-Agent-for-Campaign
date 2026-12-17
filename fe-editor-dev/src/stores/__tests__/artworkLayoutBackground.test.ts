import { describe, expect, it } from 'vitest';
import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import {
  resolveContrastStrokeColor,
  resolveLayoutBackgroundCss,
} from '@/stores/artworkEditorStore';

function bg(overrides: Partial<ArtworkLayoutBackgroundConfig>): ArtworkLayoutBackgroundConfig {
  return { ...DEFAULT_LAYOUT_BACKGROUND, ...overrides };
}

// US-03E — the toolbar swatch presets and custom picker resolve to CSS values.
describe('resolveLayoutBackgroundCss (US-03E)', () => {
  it('returns "transparent" for the transparent preset', () => {
    expect(resolveLayoutBackgroundCss(bg({ mode: 'transparent' }))).toBe('transparent');
  });

  it('returns the white preset hex', () => {
    expect(resolveLayoutBackgroundCss(bg({ mode: 'white' }))).toBe('#FFFFFF');
  });

  it('returns the black preset hex', () => {
    expect(resolveLayoutBackgroundCss(bg({ mode: 'black' }))).toBe('#18181B');
  });

  it('resolves a custom solid colour to rgba with opacity', () => {
    const css = resolveLayoutBackgroundCss(
      bg({ mode: 'custom', customMode: 'solid', customColorHex: '#FF0000', customOpacity: 50 }),
    );
    expect(css).toBe('rgba(255, 0, 0, 0.5)');
  });

  it('clamps opacity above 100 to full alpha', () => {
    const css = resolveLayoutBackgroundCss(
      bg({ mode: 'custom', customMode: 'solid', customColorHex: '#000000', customOpacity: 999 }),
    );
    expect(css).toBe('rgba(0, 0, 0, 1)');
  });

  it('resolves a custom gradient to a left-to-right linear-gradient', () => {
    const css = resolveLayoutBackgroundCss(
      bg({
        mode: 'custom',
        customMode: 'gradient',
        customGradient: {
          start: { color: '#FFFFFF', opacity: 100 },
          end: { color: '#000000', opacity: 100 },
        },
      }),
    );
    expect(css).toBe('linear-gradient(to right, rgba(255, 255, 255, 1), rgba(0, 0, 0, 1))');
  });

  it('falls back to transparent when the config is undefined', () => {
    expect(resolveLayoutBackgroundCss(undefined)).toBe('transparent');
  });

  it('treats malformed hex digits as zero channels', () => {
    const css = resolveLayoutBackgroundCss(
      bg({ mode: 'custom', customMode: 'solid', customColorHex: '#ZZZZZZ', customOpacity: 100 }),
    );
    expect(css).toBe('rgba(0, 0, 0, 1)');
  });
});

// US-03E — overlay handles/labels need a stroke colour that contrasts the board background.
describe('resolveContrastStrokeColor (US-03E)', () => {
  it('returns black for an undefined background (treated as light)', () => {
    expect(resolveContrastStrokeColor(undefined)).toBe('#000000');
  });

  it('returns black over a white background', () => {
    expect(resolveContrastStrokeColor(bg({ mode: 'white' }))).toBe('#000000');
  });

  it('returns white over a black background', () => {
    expect(resolveContrastStrokeColor(bg({ mode: 'black' }))).toBe('#FFFFFF');
  });

  it('returns black over a transparent background (rendered on white canvas)', () => {
    expect(resolveContrastStrokeColor(bg({ mode: 'transparent' }))).toBe('#000000');
  });

  it('returns white over a dark custom colour', () => {
    expect(
      resolveContrastStrokeColor(
        bg({ mode: 'custom', customMode: 'solid', customColorHex: '#102030' }),
      ),
    ).toBe('#FFFFFF');
  });
});
