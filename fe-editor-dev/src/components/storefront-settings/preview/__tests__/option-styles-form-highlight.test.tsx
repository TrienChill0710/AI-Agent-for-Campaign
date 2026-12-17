import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import OptionStylesScreen from '../../screens/OptionStylesScreen';
import { DEFAULT_STOREFRONT_SETTINGS } from '@/types/storefront-settings.types';
import InlinePersonalizeForm from '../InlinePersonalizeForm';

/**
 * Hovering the `Option styles` screen traces the preview's option form with the
 * rotating gradient border.
 *
 * The two halves are asserted separately — the screen raises the hover, the form
 * paints the ring — because the pane between them owns the popup-open state that
 * a single render could not exercise without also driving the CTA.
 */

const form = () => screen.getByTestId('inline-personalize-form');

describe('option form highlight', () => {
  describe('InlinePersonalizeForm', () => {
    it('paints no ring at rest', () => {
      render(<InlinePersonalizeForm />);

      expect(form()).not.toHaveAttribute('data-highlighted');
    });

    it('paints the ring when highlighted', () => {
      render(<InlinePersonalizeForm isHighlighted />);

      expect(form()).toHaveAttribute('data-highlighted', 'true');
    });
  });

  describe('OptionStylesScreen', () => {
    function renderScreen() {
      const calls: boolean[] = [];
      render(
        <OptionStylesScreen
          settings={DEFAULT_STOREFRONT_SETTINGS}
          onChange={() => {}}
          onOptionFormHoverChange={(isHovered) => calls.push(isHovered)}
        />,
      );
      /* The wrapper around the three rows. It is `display: contents` and
         carries no role, so it is reached by walking up from the first row's
         label — the row's own container's parent. */
      const rows = screen.getByText('Background color').parentElement?.parentElement as HTMLElement;
      return { calls, rows };
    }

    it('raises the hover on pointer enter and clears it on leave', () => {
      const { calls, rows } = renderScreen();

      fireEvent.pointerEnter(rows);
      expect(calls).toEqual([true]);

      fireEvent.pointerLeave(rows);
      expect(calls).toEqual([true, false]);
    });

    it('follows keyboard focus, so the highlight is not pointer-only', () => {
      const { calls, rows } = renderScreen();

      /* Focus reaches the wrapper by bubbling from whichever control inside it
         the merchant tabbed to. */
      fireEvent.focus(rows);
      expect(calls).toEqual([true]);

      fireEvent.blur(rows);
      expect(calls).toEqual([true, false]);
    });

    /* The properties that style what sits *inside* the form must not outline the
       panel itself — that is the whole point of scoping the hover to the three
       surface rows rather than the screen. */
    it('stays quiet when a swatch or tooltip row is hovered', () => {
      const { calls } = renderScreen();

      for (const label of ['Swatch option', 'Tooltip type']) {
        const section = screen.getByRole('heading', { name: label }).closest('div') as HTMLElement;
        fireEvent.pointerEnter(section);
      }

      expect(calls).toEqual([]);
    });

    it('clears the hover when the section is collapsed out from under it', () => {
      const { calls } = renderScreen();

      fireEvent.click(screen.getByRole('button', { name: 'Collapse Option form' }));

      /* No pointerleave fires for rows that unmount, so the section reports the
         clear itself — otherwise the outline would stay painted. */
      expect(calls).toEqual([false]);
    });
  });
});
