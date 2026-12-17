import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ColorPicker from '@/components/system/ColorPicker/ColorPicker';
import { renderScreen } from './test-utils';

/**
 * Regression cover for the picker's preset palette.
 *
 * `ColorPicker` renders one button per preset. Keying those buttons by colour
 * alone meant a repeated value collided on React's key: the console logged
 * "Encountered two children with the same key" and one swatch was dropped.
 * Two independent guards, since either alone would let the bug back in:
 *   1. the shipped palette holds no duplicates, and
 *   2. the picker survives a duplicate a caller passes anyway.
 */

/**
 * The picker's trigger renders with `showText={false}` and carries no text, so
 * it has no accessible name to query by — address it by its class instead.
 */
function firstSwatchTrigger(): HTMLElement {
  const trigger = document.querySelector<HTMLElement>('[class*="swatchTrigger"]');
  if (!trigger) throw new Error('colour swatch trigger not found');
  return trigger;
}

/** Preset buttons are labelled `Select color #RRGGBB`. */
function presetColors(): string[] {
  return screen
    .getAllByRole('button', { name: /^Select color #/i })
    .map((button) =>
      (button.getAttribute('aria-label') ?? '').replace(/^Select color /i, '').toUpperCase(),
    );
}

describe('Storefront Settings colour picker', () => {
  it('offers every preset colour exactly once', async () => {
    const { user } = await renderScreen('Option styles');

    await user.click(firstSwatchTrigger());

    const colors = presetColors();
    expect(colors.length).toBeGreaterThan(0);
    expect(new Set(colors).size).toBe(colors.length);
  });
});

describe('ColorPicker preset keying', () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('renders a repeated preset without dropping it or warning on keys', async () => {
    const user = userEvent.setup();
    // Deliberately duplicated — the palette is caller-supplied data.
    const withDuplicate = ['#556B2F', '#FFFFFF', '#556B2F'];

    render(
      <ColorPicker
        value='#000000'
        onChange={() => {}}
        showText={false}
        className='swatchTrigger'
        presetColors={withDuplicate}
      />,
    );

    await user.click(firstSwatchTrigger());

    // All three buttons survive; a value-only key would have collapsed them to two.
    expect(presetColors()).toHaveLength(withDuplicate.length);

    const keyWarnings = consoleError.mock.calls
      .map((args) => args.map(String).join(' '))
      .filter((message) => /same key|unique/i.test(message));
    expect(keyWarnings).toEqual([]);
  });
});
