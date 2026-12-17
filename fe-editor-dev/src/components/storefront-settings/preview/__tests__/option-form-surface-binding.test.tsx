import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CornerRadiusMode } from '@/enums/storefront-settings.enum';
import { optionFormStyleToCss } from '@/lib/storefront-settings/option-form-style-to-css';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';
import InlinePersonalizeForm from '../InlinePersonalizeForm';

/**
 * `Option form`'s background colour, border colour and corner radius repaint the
 * preview's personalization panel.
 */

function settingsWith(overrides: Partial<StorefrontSettings>): StorefrontSettings {
  return { ...DEFAULT_STOREFRONT_SETTINGS, ...overrides };
}

const panel = () => screen.getByTestId('inline-personalize-form');

describe('option form surface', () => {
  describe('colour binding', () => {
    it('applies a chosen background colour', () => {
      const style = optionFormStyleToCss(settingsWith({ optionFormBackgroundColor: '#FFF5E6' }));

      expect(style.backgroundColor).toBe('#FFF5E6');
    });

    it('applies a chosen border colour', () => {
      const style = optionFormStyleToCss(settingsWith({ optionFormBorderColor: '#1C8CFF' }));

      expect(style.borderColor).toBe('#1C8CFF');
    });

    /* Both colours default to `#FFFFFF`, which would paint a white border on a
       white card and erase the panel's visible edge — so an untouched channel
       must yield to the stylesheet token instead of being applied. */
    it('leaves an untouched colour to the stylesheet', () => {
      const style = optionFormStyleToCss(DEFAULT_STOREFRONT_SETTINGS);

      expect(style.backgroundColor).toBeUndefined();
      expect(style.borderColor).toBeUndefined();
    });

    it('still applies white once it is a deliberate choice elsewhere', () => {
      /* A merchant who sets a non-default background keeps it, even though the
         border beside it is still untouched — the channels resolve separately. */
      const style = optionFormStyleToCss(settingsWith({ optionFormBackgroundColor: '#FEFEFE' }));

      expect(style.backgroundColor).toBe('#FEFEFE');
      expect(style.borderColor).toBeUndefined();
    });

    it('falls back to a token on an invalid hex rather than dropping it', () => {
      const style = optionFormStyleToCss(
        settingsWith({ optionFormBackgroundColor: 'red; background: url(x)' }),
      );

      expect(style.backgroundColor).toBe('var(--background-common-surface)');
    });
  });

  describe('corner radius binding', () => {
    it.each([
      [CornerRadiusMode.SQUARE, 'var(--radius-0)'],
      [CornerRadiusMode.ROUNDED, 'var(--radius-8)'],
      [CornerRadiusMode.PILL, 'var(--radius-9999)'],
    ])('%s maps to %s', (mode, expected) => {
      const style = optionFormStyleToCss(settingsWith({ optionFormCornerRadiusMode: mode }));

      expect(style.borderRadius).toBe(expected);
    });

    it('uses the custom numeric in CUSTOM mode', () => {
      const style = optionFormStyleToCss(
        settingsWith({
          optionFormCornerRadiusMode: CornerRadiusMode.CUSTOM,
          optionFormCornerRadius: 28,
        }),
      );

      expect(style.borderRadius).toBe('28px');
    });

    it('clamps a pasted radius rather than breaking the layout', () => {
      const style = optionFormStyleToCss(
        settingsWith({
          optionFormCornerRadiusMode: CornerRadiusMode.CUSTOM,
          optionFormCornerRadius: 99999,
        }),
      );

      expect(style.borderRadius).toBe('9999px');
    });
  });

  describe('reaching the rendered panel', () => {
    it('paints the merchant fill and border on the panel', () => {
      const style = optionFormStyleToCss(
        settingsWith({
          optionFormBackgroundColor: '#FFF5E6',
          optionFormBorderColor: '#1C8CFF',
        }),
      );
      render(<InlinePersonalizeForm panelStyle={style} />);

      expect(panel().style.backgroundColor).toBe('rgb(255, 245, 230)');
      expect(panel().style.borderColor).toBe('rgb(28, 140, 255)');
    });

    /* The ring's conic gradient owns `background`, so a fill set there would
       replace it and erase the highlight. It must ride the inner layer. */
    it('routes the fill through the ring while highlighted', () => {
      const style = optionFormStyleToCss(settingsWith({ optionFormBackgroundColor: '#FFF5E6' }));
      render(<InlinePersonalizeForm panelStyle={style} isHighlighted />);

      expect(panel().style.getPropertyValue('--highlight-inner')).toBe('#FFF5E6');
      expect(panel().style.backgroundColor).toBe('');
    });

    it('keeps the radius while highlighted, so the ring traces the right shape', () => {
      const style = optionFormStyleToCss(
        settingsWith({
          optionFormCornerRadiusMode: CornerRadiusMode.CUSTOM,
          optionFormCornerRadius: 28,
        }),
      );
      render(<InlinePersonalizeForm panelStyle={style} isHighlighted />);

      expect(panel().style.borderRadius).toBe('28px');
    });
  });
});
