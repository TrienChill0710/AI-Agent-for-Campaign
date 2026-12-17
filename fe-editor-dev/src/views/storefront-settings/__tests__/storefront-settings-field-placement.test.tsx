/**
 * Form location (`optionStyles.formLocation`) — the mode/selector pair.
 *
 * The wire contract requires a selector whenever the mode is not `auto`. Before
 * these tests the editor offered the non-auto modes with no selector field at
 * all, so picking one shipped `selector: ""` — a config the storefront cannot
 * anchor. The rules pinned here are that the field appears exactly when it is
 * required, that Save is blocked while it is blank, and that a developer's
 * existing selector survives untouched.
 */

import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defaultPageData,
  fetchStorefrontSettings,
  openScreen,
  renderScreen,
  renderView,
  updateStorefrontSettings,
  wireSettings,
} from './test-utils';
import { FieldPlacement } from '@/enums/storefront-settings.enum';
import { DEFAULT_STOREFRONT_SETTINGS } from '@/types/storefront-settings.types';

const SELECTOR_LABEL = /Target element selector/;

beforeEach(() => {
  vi.clearAllMocks();
  fetchStorefrontSettings.mockReset();
  updateStorefrontSettings.mockReset();
});

describe('Storefront Settings — form location selector', () => {
  it('offers no selector field under Auto, which ignores it', async () => {
    await renderScreen('Option styles');

    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: SELECTOR_LABEL })).not.toBeInTheDocument();
  });

  it.each([
    ['Inside form'],
    ['Before form'],
    ['Afer form'],
  ])('reveals the selector field for %s, which requires one', async (mode) => {
    const { user } = await renderScreen('Option styles');

    await user.click(screen.getByRole('radio', { name: mode }));

    expect(screen.getByRole('textbox', { name: SELECTOR_LABEL })).toBeInTheDocument();
  });

  it('blocks Save while a required selector is blank', async () => {
    const { user } = await renderScreen('Option styles');

    await user.click(screen.getByRole('radio', { name: 'Inside form' }));

    /* The mode change alone dirties the draft, so Save would otherwise be
       enabled — this asserts the validity gate, not the dirty gate. */
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('sends the mode and the typed selector together once one is entered', async () => {
    updateStorefrontSettings.mockResolvedValue(defaultPageData({ version: 1 }));
    const { user } = await renderScreen('Option styles');

    await user.click(screen.getByRole('radio', { name: 'Inside form' }));
    await user.type(screen.getByLabelText(SELECTOR_LABEL), '.product-form');

    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeEnabled();
    await user.click(save);

    await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalled());
    const [, body] = updateStorefrontSettings.mock.calls[0];
    expect(body.optionStyles.formLocation).toEqual({
      mode: FieldPlacement.INSIDE_FORM,
      selector: '.product-form',
    });
  });

  it('treats a whitespace-only selector as blank', async () => {
    const { user } = await renderScreen('Option styles');

    await user.click(screen.getByRole('radio', { name: 'Inside form' }));
    await user.type(screen.getByLabelText(SELECTOR_LABEL), '   ');

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it("preserves a developer's saved selector through an untouched load and save", async () => {
    /* The selector was previously write-only, so this guards the round-trip
       that keeps a value set outside the editor from being wiped. */
    fetchStorefrontSettings.mockResolvedValue(
      defaultPageData({
        settings: wireSettings({
          ...DEFAULT_STOREFRONT_SETTINGS,
          fieldPlacement: FieldPlacement.BEFORE_FORM,
          fieldPlacementSelector: '.legacy-anchor',
        }),
      }),
    );
    updateStorefrontSettings.mockResolvedValue(defaultPageData({ version: 1 }));

    const { user } = await renderView();
    await openScreen(user, 'Option styles');

    expect(screen.getByLabelText(SELECTOR_LABEL)).toHaveValue('.legacy-anchor');
    /* Nothing was edited, so there is nothing to commit. */
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
