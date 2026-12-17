import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getToggle, renderScreen } from './test-utils';

/** Verbatim Figma copy, misspelling included (`190:234346`). */
const STICKY = 'Keep preview visible while scrooling';

describe('Storefront Settings dependent availability', () => {
  describe(`${STICKY} — gated on the popup modal`, () => {
    it('is enabled under On Popup modal and disabled otherwise', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      expect(getToggle(STICKY)).not.toBeDisabled();

      await user.click(screen.getByRole('radio', { name: /On Product page/ }));
      expect(getToggle(STICKY)).toBeDisabled();

      await user.click(screen.getByRole('radio', { name: /On Popup modal/ }));
      expect(getToggle(STICKY)).not.toBeDisabled();
    });

    it('preserves its value across a disable/re-enable cycle', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(getToggle(STICKY));
      expect(getToggle(STICKY)).toBeChecked();

      await user.click(screen.getByRole('radio', { name: /On Product page/ }));
      await user.click(screen.getByRole('radio', { name: /On Popup modal/ }));

      expect(getToggle(STICKY)).toBeChecked();
    });
  });

  describe('Enable zoom on mobile — gated on a zoom mode being chosen', () => {
    it('is disabled while No zoom is selected', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      expect(getToggle('Enable zoom on mobile')).toBeDisabled();

      await user.click(screen.getByRole('radio', { name: /Zoom on hover/ }));
      expect(getToggle('Enable zoom on mobile')).not.toBeDisabled();
    });

    it('preserves its value across a disable/re-enable cycle', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(screen.getByRole('radio', { name: /Zoom on hover/ }));
      await user.click(getToggle('Enable zoom on mobile'));
      expect(getToggle('Enable zoom on mobile')).toBeChecked();

      await user.click(screen.getByRole('radio', { name: /No zoom/ }));
      await user.click(screen.getByRole('radio', { name: /Zoom on hover/ }));

      expect(getToggle('Enable zoom on mobile')).toBeChecked();
    });
  });

  describe('Swatch custom size — gated on the Custom size preset', () => {
    it('is shown under Custom and hidden under a named preset', async () => {
      const { user } = await renderScreen('Option styles');

      expect(screen.getByRole('slider', { name: /Custom size/ })).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Small' }));
      expect(screen.queryByRole('slider', { name: /Custom size/ })).not.toBeInTheDocument();
    });

    it('accepts a typed size and clamps it to the 16–64 range on commit', async () => {
      const { user } = await renderScreen('Option styles');
      const field = screen.getByRole('spinbutton', { name: 'Custom size' });

      await user.clear(field);
      await user.type(field, '40');
      await user.tab();
      expect(field).toHaveValue(40);

      await user.clear(field);
      await user.type(field, '200');
      await user.tab();
      expect(field).toHaveValue(64);

      await user.clear(field);
      await user.type(field, '2');
      await user.tab();
      expect(field).toHaveValue(16);
    });

    it('restores the committed value when the field is left empty', async () => {
      const { user } = await renderScreen('Option styles');
      const field = screen.getByRole('spinbutton', { name: 'Custom size' });

      await user.clear(field);
      await user.type(field, '32');
      await user.tab();

      await user.clear(field);
      await user.tab();
      expect(field).toHaveValue(32);
    });

    it('keeps the typed field in sync when the slider moves', async () => {
      const { user } = await renderScreen('Option styles');
      const slider = screen.getByRole('slider', { name: /Custom size/ });
      const field = screen.getByRole('spinbutton', { name: 'Custom size' });

      const before = Number((field as HTMLInputElement).value);

      // The RAC thumb is a range input; arrow keys step it by 1.
      await user.click(slider);
      await user.keyboard('{ArrowRight}');

      expect(field).toHaveValue(before + 1);
      expect(slider).toHaveValue(String(before + 1));
    });
  });

  describe('Swatch type cards — icon + caption only', () => {
    /* Figma `336:66781` draws no radio dot. React Aria renders the hidden
       input wrapper FIRST and the visible indicator SECOND, so a rule hiding
       only `:first-child` hides the input wrapper and leaves the dot on
       screen. jsdom does not apply CSS-module stylesheets, so the guard is on
       the DOM shape the selector depends on. */
    it('renders the indicator before the caption wrapper on every type card', async () => {
      await renderScreen('Option styles');

      for (const name of ['Square', 'Circle', 'Round']) {
        const card = screen.getByRole('radio', { name }).closest('label');
        const spans = Array.from(card?.children ?? []);

        // input wrapper, indicator dot, caption wrapper — the dot is never last.
        expect(spans).toHaveLength(3);
        expect(spans.at(-1)?.textContent).toBe(name);
      }
    });
  });

  describe('Tooltip placeholder — gated on the Custom text type', () => {
    it('is shown under Custom text and hidden otherwise', async () => {
      const { user } = await renderScreen('Option styles');

      expect(screen.getByRole('textbox', { name: 'Placeholder' })).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'No tooltip' }));
      expect(screen.queryByRole('textbox', { name: 'Placeholder' })).not.toBeInTheDocument();
    });
  });
});
