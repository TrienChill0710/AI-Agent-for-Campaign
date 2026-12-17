import { describe, expect, it } from 'vitest';
import { BorderWidthMode, CornerRadiusMode } from '@/enums/storefront-settings.enum';
import { buttonStyleToCss, isValidHex } from '@/lib/storefront-settings/button-style-to-css';
import { DEFAULT_BUTTON_STYLE, type ButtonStyle } from '@/types/storefront-settings.types';

function style(overrides: Partial<ButtonStyle> = {}): ButtonStyle {
  return { ...DEFAULT_BUTTON_STYLE, ...overrides };
}

describe('isValidHex', () => {
  it('accepts a six-digit hex with a leading hash', () => {
    expect(isValidHex('#FFFFFF')).toBe(true);
    expect(isValidHex('#eb2f96')).toBe(true);
  });

  it('rejects shorthand, missing hash, named colours and junk', () => {
    for (const value of ['#FFF', 'FFFFFF', 'white', '', '#GGGGGG', '#FFFFFF ']) {
      expect(isValidHex(value)).toBe(false);
    }
  });
});

describe('buttonStyleToCss', () => {
  it('passes valid colours through unchanged', () => {
    const css = buttonStyleToCss(style({ backgroundColor: '#EB2F96' }));
    expect(css.backgroundColor).toBe('#EB2F96');
  });

  it('falls back to a token when a colour is invalid, never to undefined', () => {
    const css = buttonStyleToCss(
      style({ backgroundColor: 'red', borderColor: '#FFF', textColor: '' }),
    );
    expect(css.backgroundColor).toBe('var(--background-common-surface)');
    expect(css.borderColor).toBe('var(--border-neutral-light)');
    expect(css.color).toBe('var(--content-neutral-strong)');
  });

  it('maps each corner radius preset to its token', () => {
    expect(
      buttonStyleToCss(style({ cornerRadiusMode: CornerRadiusMode.SQUARE })).borderRadius,
    ).toBe('var(--radius-0)');
    expect(
      buttonStyleToCss(style({ cornerRadiusMode: CornerRadiusMode.ROUNDED })).borderRadius,
    ).toBe('var(--radius-8)');
    expect(buttonStyleToCss(style({ cornerRadiusMode: CornerRadiusMode.PILL })).borderRadius).toBe(
      'var(--radius-9999)',
    );
  });

  it('lets a preset win over a stale custom radius', () => {
    const css = buttonStyleToCss(
      style({ cornerRadiusMode: CornerRadiusMode.PILL, cornerRadius: 999 }),
    );
    expect(css.borderRadius).toBe('var(--radius-9999)');
  });

  it('zeroes the border when the mode is NONE, whatever the stored width', () => {
    const css = buttonStyleToCss(style({ borderWidthMode: BorderWidthMode.NONE, borderWidth: 8 }));
    expect(css.borderWidth).toBe('0px');
  });

  it('clamps out-of-range and non-finite numerics', () => {
    const huge = buttonStyleToCss(style({ borderWidth: 9999, cornerRadius: 1e9, fontSize: 5000 }));
    expect(huge.borderWidth).toBe('8px');
    expect(huge.borderRadius).toBe('9999px');
    expect(huge.fontSize).toBe('72px');

    const tiny = buttonStyleToCss(style({ borderWidth: -5, cornerRadius: -1, fontSize: 0 }));
    expect(tiny.borderWidth).toBe('0px');
    expect(tiny.borderRadius).toBe('0px');
    expect(tiny.fontSize).toBe('8px');

    const nan = buttonStyleToCss(style({ fontSize: Number.NaN }));
    expect(nan.fontSize).toBe('8px');
  });

  it('returns an object, never a CSS string — no injection vector', () => {
    const hostile = buttonStyleToCss(
      style({ backgroundColor: 'red; background-image: url(http://evil.test/x.png)' }),
    );
    expect(typeof hostile).toBe('object');
    expect(hostile.backgroundColor).toBe('var(--background-common-surface)');
    expect(JSON.stringify(hostile)).not.toContain('url(');
  });

  it('rejects a hex carrying a trailing CSS payload', () => {
    const css = buttonStyleToCss(style({ textColor: '#FFFFFF;} body { display: none }' }));
    expect(css.color).toBe('var(--content-neutral-strong)');
  });
});
