import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TooltipType } from '@/enums/storefront-settings.enum';
import { resolveSwatchTooltipText } from '@/types/storefront-settings-availability';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';
import OptionStylesScreen from '../../screens/OptionStylesScreen';
import PersonalizeChipRow from '../PersonalizeChipRow';

/**
 * The `Tooltip type` section governs the buyer's `Select type` swatches two
 * ways: hovering it outlines them, and a non-empty `Custom text` gives them a
 * tooltip on hover.
 */

const TYPE_OPTIONS = [
  { value: '0', image: '/pattern.png', label: 'Pattern 1' },
  { value: '1', image: '/pattern.png', label: 'Pattern 2' },
];

function settingsWith(overrides: Partial<StorefrontSettings>): StorefrontSettings {
  return { ...DEFAULT_STOREFRONT_SETTINGS, ...overrides };
}

describe('Tooltip type', () => {
  describe('resolveSwatchTooltipText', () => {
    it('returns the trimmed custom text', () => {
      const text = resolveSwatchTooltipText(
        settingsWith({
          tooltipType: TooltipType.CUSTOM_TEXT,
          tooltipPlaceholder: '  Choose a pattern  ',
        }),
      );

      expect(text).toBe('Choose a pattern');
    });

    /* "No tooltip" must stay silent no matter what text a merchant typed
       before switching away from Custom text. */
    it('shows nothing for No tooltip, even with text left over', () => {
      const text = resolveSwatchTooltipText(
        settingsWith({
          tooltipType: TooltipType.NONE,
          tooltipPlaceholder: 'Choose a pattern',
        }),
      );

      expect(text).toBeNull();
    });

    it('shows nothing for Option value, which has no per-option text yet', () => {
      const text = resolveSwatchTooltipText(
        settingsWith({
          tooltipType: TooltipType.OPTION_VALUE,
          tooltipPlaceholder: 'Choose a pattern',
        }),
      );

      expect(text).toBeNull();
    });

    it.each([
      ['', 'empty'],
      ['   ', 'whitespace-only'],
    ])('shows nothing for a %s placeholder (%s)', (placeholder) => {
      const text = resolveSwatchTooltipText(
        settingsWith({
          tooltipType: TooltipType.CUSTOM_TEXT,
          tooltipPlaceholder: placeholder,
        }),
      );

      expect(text).toBeNull();
    });
  });

  describe('swatch tooltip on hover', () => {
    function renderRow(tooltipText: string | null) {
      render(
        <PersonalizeChipRow
          heading='Select type'
          options={TYPE_OPTIONS}
          selected={null}
          onSelect={() => {}}
          tooltipText={tooltipText}
        />,
      );
      return within(screen.getByRole('group', { name: 'Select type' }));
    }

    /** The wrapper the tooltip hover lives on, reached from the chip itself. */
    function chipWrapper(row: ReturnType<typeof within>, name: string): HTMLElement {
      const chip = row.getByRole('radio', { name }).closest('label') as HTMLElement;
      return chip.parentElement?.parentElement as HTMLElement;
    }

    it('opens the custom tooltip after the hover delay', () => {
      vi.useFakeTimers();
      try {
        const row = renderRow('Choose a pattern');

        fireEvent.pointerEnter(chipWrapper(row, 'Pattern 1'));
        /* Nothing yet — the bubble waits out the open delay, so a pointer
           merely crossing the row never flashes one. */
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(screen.getByRole('tooltip')).toHaveTextContent('Choose a pattern');
      } finally {
        vi.useRealTimers();
      }
    });

    it('closes the tooltip on leave', () => {
      vi.useFakeTimers();
      try {
        const row = renderRow('Choose a pattern');
        const wrapper = chipWrapper(row, 'Pattern 1');

        fireEvent.pointerEnter(wrapper);
        act(() => {
          vi.advanceTimersByTime(300);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        fireEvent.pointerLeave(wrapper);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    /* With no tooltip configured the chips carry no trigger at all, rather
       than one that opens an empty bubble. */
    it('opens nothing when the storefront shows no tooltip', () => {
      vi.useFakeTimers();
      try {
        const row = renderRow(null);
        const chip = row.getByRole('radio', { name: 'Pattern 1' }).closest('label') as HTMLElement;

        fireEvent.pointerEnter(chip.parentElement as HTMLElement);
        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('OptionStylesScreen wiring', () => {
    function renderScreen() {
      const calls: boolean[] = [];
      render(
        <OptionStylesScreen
          settings={DEFAULT_STOREFRONT_SETTINGS}
          onChange={() => {}}
          onTooltipHoverChange={(isHovered) => calls.push(isHovered)}
        />,
      );
      /* The wrapper is `display: contents` and carries no role, so it is
         reached by walking up from the section's segmented control — the
         tablist sits inside RAC's own `Tabs` root, hence two levels. */
      const rows = screen.getByRole('tablist', { name: 'Tooltip type' }).parentElement
        ?.parentElement as HTMLElement;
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

      fireEvent.click(screen.getByRole('button', { name: 'Collapse Tooltip type' }));

      expect(calls).toEqual([false]);
    });
  });
});
