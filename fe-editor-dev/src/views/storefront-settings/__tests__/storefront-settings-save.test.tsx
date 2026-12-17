import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchStorefrontSettings,
  getToggle,
  goBack,
  openScreen,
  renderView,
  updateStorefrontSettings,
} from './test-utils';

/**
 * The load / edit / save cycle against the storefront settings API.
 *
 * Save is the only commit point — it publishes straight to the storefront, with
 * no draft step.
 */
describe('Storefront Settings save', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchStorefrontSettings.mockReset();
    updateStorefrontSettings.mockReset();
  });

  it('disables Save until something actually changes', async () => {
    const { user } = await renderView();

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await openScreen(user, 'Preview image & interaction');
    await user.click(getToggle('Allow zoom'));
    await goBack(user, 'Preview image & interaction');

    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('sends the edited settings as a full nested payload', async () => {
    updateStorefrontSettings.mockResolvedValue(undefined);
    const { user } = await renderView();

    await openScreen(user, 'Preview image & interaction');
    await user.click(getToggle('Allow rotate'));
    await goBack(user, 'Preview image & interaction');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalledTimes(1));

    const [page, body] = updateStorefrontSettings.mock.calls[0];
    expect(page).toBe('product');
    // The edit reaches the wire in its nested position, not the editor's flat one.
    expect(body.previewExperience.imageManipulation.allowRotate).toBe(true);
    // A full-object overwrite: the untouched groups are still sent.
    expect(body.optionStyles).toBeDefined();
    expect(body.ctaButtons).toBeDefined();
  });

  it('re-enables Save after a failure so the merchant can retry', async () => {
    updateStorefrontSettings.mockRejectedValue(new Error('network'));
    const { user } = await renderView();

    await openScreen(user, 'Preview image & interaction');
    await user.click(getToggle('Allow move'));
    await goBack(user, 'Preview image & interaction');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalled());
    // The draft is still dirty, so the button must not be left disabled.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
  });

  it('offers a retry instead of an empty shell when the load fails', async () => {
    fetchStorefrontSettings.mockRejectedValue(new Error('network'));
    await renderView({ waitForLoaded: false });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Could not load your storefront settings/,
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
