import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getToggle, goBack, openScreen, renderScreen, renderView } from './test-utils';

/** The page selector's options (Figma `0:415`, minus the dropped Checkout tab). */
const PAGE_TABS = ['Product Page', 'Cart Page'];

/** The sidebar menu's three behaviors (Figma `190:233693`). */
const MENU_ROWS = ['Preview image & interaction', 'Option styles', 'CTA buttons'] as const;

/** Tabs from an earlier design that must not reappear. */
const REMOVED_TABS = ['Printfile Output', 'Integrations', 'Developer Settings', 'Checkout Page'];

describe('Storefront Settings shell', () => {
  it('shows the top bar: Back, the page selector, and Save', async () => {
    await renderView();

    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();

    for (const tab of PAGE_TABS) {
      expect(screen.getByRole('tab', { name: tab })).toBeInTheDocument();
    }
  });

  it('names the page for assistive tech even though the design paints no title', async () => {
    await renderView();
    expect(
      screen.getByRole('heading', { name: 'Storefront Settings', level: 1 }),
    ).toBeInTheDocument();
  });

  it('opens on the menu, listing the three behaviors', async () => {
    await renderView();

    for (const row of MENU_ROWS) {
      expect(
        screen.getByRole('button', { name: new RegExp(row.replace('&', '\\&')) }),
      ).toBeInTheDocument();
    }
  });

  it('keeps every setting behind its menu row until that row is opened', async () => {
    await renderView();

    // A control from each screen — none reachable from the menu.
    expect(screen.queryByRole('switch', { name: 'Allow zoom' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Show scrollbar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Show Share button' })).not.toBeInTheDocument();
  });

  it('no longer renders the retired placeholder tabs', async () => {
    await renderView();

    for (const tab of REMOVED_TABS) {
      expect(screen.queryByText(tab)).not.toBeInTheDocument();
    }
  });

  it('defaults the preview style to On Popup modal', async () => {
    await renderScreen('Preview image & interaction');

    expect(screen.getByRole('radio', { name: /On Popup modal/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /On Product page/ })).not.toBeChecked();
  });

  it('swaps the popup-modal description with its selected state', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    // Chosen: the description reads as the instruction it carries out.
    expect(screen.getByText('Open personalized options on a popup')).toBeInTheDocument();
    expect(screen.queryByText('Keep shoppers on the product page')).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /On Product page/ }));

    // Not chosen: it reads as the outcome of picking it instead.
    expect(screen.getByText('Keep shoppers on the product page')).toBeInTheDocument();
    expect(screen.queryByText('Open personalized options on a popup')).not.toBeInTheDocument();

    // The other card's wording is fixed either way.
    expect(screen.getByText('Show personalization on product page')).toBeInTheDocument();
  });

  it('applies the remaining spec defaults', async () => {
    await renderScreen('Preview image & interaction');

    expect(screen.getByRole('radio', { name: /No zoom/ })).toBeChecked();
    for (const label of ['Allow zoom', 'Allow rotate', 'Allow move']) {
      expect(getToggle(label)).not.toBeChecked();
    }
  });

  /*
    The Figma frames render these misspellings, and the decision was to ship the
    design verbatim rather than silently diverge from it. They are logged as
    open items for design — see the plan's phase 06 notes.
  */
  it('ships the Figma copy verbatim, misspellings included', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    expect(screen.getByText('Keep preview visible while scrooling')).toBeInTheDocument();

    await goBack(user, 'Preview image & interaction');
    await openScreen(user, 'Option styles');

    expect(screen.getByRole('radio', { name: /Afer form/ })).toBeInTheDocument();
  });

  it('ships the Figma zoom labels', async () => {
    await renderScreen('Preview image & interaction');

    expect(screen.getByRole('radio', { name: /Zoom on hover/ })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Zoom on click/ })).toBeInTheDocument();
  });

  describe('device scope select', () => {
    it('opens a Desktop / Mobile menu from the section header glyph', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(screen.getByRole('button', { name: /Show personalized options —/ }));

      expect(screen.getByRole('menuitemradio', { name: 'Desktop' })).toBeInTheDocument();
      expect(screen.getByRole('menuitemradio', { name: 'Mobile' })).toBeInTheDocument();
    });

    it('scopes the radio group to the chosen device, keeping each value separate', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      // Desktop starts on the popup modal; move it to the product page.
      await user.click(screen.getByRole('radio', { name: /On Product page/ }));
      expect(screen.getByRole('radio', { name: /On Product page/ })).toBeChecked();

      await user.click(screen.getByRole('button', { name: /Show personalized options —/ }));
      await user.click(screen.getByRole('menuitemradio', { name: 'Mobile' }));

      // Mobile still holds its own default — the two do not share a value.
      expect(screen.getByRole('radio', { name: /On Popup modal/ })).toBeChecked();

      await user.click(screen.getByRole('button', { name: /Show personalized options —/ }));
      await user.click(screen.getByRole('menuitemradio', { name: 'Desktop' }));

      expect(screen.getByRole('radio', { name: /On Product page/ })).toBeChecked();
    });

    it('leaves Save disabled — switching scope changes no setting', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      /* The scope used to live in the saved settings while the mapper reset it
         on load, so merely switching it made the draft differ from the server
         record forever and lit up Save with nothing to send. */
      await user.click(screen.getByRole('button', { name: /Show personalized options —/ }));
      await user.click(screen.getByRole('menuitemradio', { name: 'Mobile' }));

      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });

    it('keeps the chosen scope while the merchant visits another screen', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(screen.getByRole('button', { name: /Show personalized options —/ }));
      await user.click(screen.getByRole('menuitemradio', { name: 'Mobile' }));

      /* The detail pane stays mounted behind the menu (it only slides out of
         view), so the scope survives the round trip even though it is not a
         saved setting. */
      await goBack(user, 'Preview image & interaction');
      await openScreen(user, 'Preview image & interaction');

      expect(
        screen.getByRole('button', { name: 'Show personalized options — applies to Mobile' }),
      ).toBeInTheDocument();
    });
  });
});
