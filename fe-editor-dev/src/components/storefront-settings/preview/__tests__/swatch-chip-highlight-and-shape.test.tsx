import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SwatchSize, SwatchType } from '@/enums/storefront-settings.enum';
import {
  resolveSwatchSizePx,
  swatchStyleToCss,
} from '@/lib/storefront-settings/swatch-style-to-css';
import { DEFAULT_STOREFRONT_SETTINGS } from '@/types/storefront-settings.types';
import OptionStylesScreen from '../../screens/OptionStylesScreen';
import PersonalizeChipRow from '../PersonalizeChipRow';

/**
 * The `Swatch option` section governs the buyer's chips two ways: hovering it
 * outlines them, and its Type/Size choices reshape them.
 */

const SIZE_OPTIONS = [{ value: 'S' }, { value: 'M' }, { value: 'L' }];

describe('swatch chips', () => {
  describe('hover highlight', () => {
    function renderRow(isHighlighted: boolean, selected: string | null = null) {
      render(
        <PersonalizeChipRow
          heading='Select size'
          options={SIZE_OPTIONS}
          selected={selected}
          onSelect={() => {}}
          isHighlighted={isHighlighted}
        />,
      );
      return within(screen.getByRole('group', { name: 'Select size' }));
    }

    it('rings every chip in the row, not just one', () => {
      const row = renderRow(true);

      const chips = row.getAllByRole('radio');
      expect(chips).toHaveLength(3);
      for (const chip of chips) {
        expect(chip.closest('label')).toHaveAttribute('data-highlighted', 'true');
      }
    });

    it('rings no chip at rest', () => {
      const row = renderRow(false);

      for (const chip of row.getAllByRole('radio')) {
        expect(chip.closest('label')).not.toHaveAttribute('data-highlighted');
      }
    });

    /* The gradient replaces the selected border, so a selected chip under the
       highlight must still report its selection through the radio itself. */
    it('keeps the selection readable while highlighted', () => {
      const row = renderRow(true, 'M');

      expect(row.getByRole('radio', { name: 'M' })).toBeChecked();
    });
  });

  describe('Type drives the chip shape', () => {
    it.each([
      [SwatchType.SQUARE, '0px'],
      [SwatchType.CIRCLE, '100px'],
      [SwatchType.ROUND, '6px'],
    ])('%s chips take radius %s', (type, radius) => {
      const style = swatchStyleToCss(type, SwatchSize.MEDIUM, 40);

      expect(style.borderRadius).toBe(radius);
      /* Also exposed as a custom property, so the hover ring — which paints
         through `border-box` — traces the same shape. */
      expect(style['--chip-radius' as keyof typeof style]).toBe(radius);
    });

    it('reaches the rendered chip as an inline radius', () => {
      render(
        <PersonalizeChipRow
          heading='Select size'
          options={SIZE_OPTIONS}
          selected={null}
          onSelect={() => {}}
          chipStyle={swatchStyleToCss(SwatchType.CIRCLE, SwatchSize.MEDIUM, 40)}
        />,
      );

      const chip = screen.getByRole('radio', { name: 'S' }).closest('label') as HTMLElement;
      expect(chip.style.borderRadius).toBe('100px');
    });

    it('falls back to the design default on an unknown type', () => {
      /* A value from a stale persisted payload must not drop the declaration
         and leave the chip on whatever the stylesheet last said. */
      const style = swatchStyleToCss('bogus' as SwatchType, SwatchSize.MEDIUM, 40);

      expect(style.borderRadius).toBe('6px');
    });
  });

  describe('Size drives the chip footprint', () => {
    it('uses the presets, keeping Medium on the 40px chip the design draws', () => {
      expect(resolveSwatchSizePx(SwatchSize.SMALL, 40)).toBe(28);
      expect(resolveSwatchSizePx(SwatchSize.MEDIUM, 40)).toBe(40);
      expect(resolveSwatchSizePx(SwatchSize.LARGE, 40)).toBe(52);
    });

    it('honours a custom size within the spec range', () => {
      expect(resolveSwatchSizePx(SwatchSize.CUSTOM, 33)).toBe(33);
    });

    it('clamps a custom size outside 16-64 rather than breaking the layout', () => {
      expect(resolveSwatchSizePx(SwatchSize.CUSTOM, 9999)).toBe(64);
      expect(resolveSwatchSizePx(SwatchSize.CUSTOM, 0)).toBe(16);
    });

    it('falls back to the minimum on a non-finite custom size', () => {
      expect(resolveSwatchSizePx(SwatchSize.CUSTOM, Number.NaN)).toBe(16);
    });
  });

  describe('OptionStylesScreen wiring', () => {
    function renderScreen() {
      const calls: boolean[] = [];
      render(
        <OptionStylesScreen
          settings={DEFAULT_STOREFRONT_SETTINGS}
          onChange={() => {}}
          onSwatchesHoverChange={(isHovered) => calls.push(isHovered)}
        />,
      );
      /* The wrapper is `display: contents` and carries no role, so it is reached
         by walking up from the section's first property heading. */
      const rows = screen.getByRole('heading', { name: 'Type' }).parentElement as HTMLElement;
      return { calls, rows };
    }

    it('raises the hover on enter and clears it on leave', () => {
      const { calls, rows } = renderScreen();

      fireEvent.pointerEnter(rows);
      expect(calls).toEqual([true]);

      fireEvent.pointerLeave(rows);
      expect(calls).toEqual([true, false]);
    });

    it('clears the hover when the section is collapsed out from under it', () => {
      const { calls } = renderScreen();

      fireEvent.click(screen.getByRole('button', { name: 'Collapse Swatch option' }));

      expect(calls).toEqual([false]);
    });
  });
});
