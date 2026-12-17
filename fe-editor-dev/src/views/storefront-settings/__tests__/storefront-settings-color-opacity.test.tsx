/**
 * Colour opacity — the editable alpha beside every hex.
 *
 * The row previously painted a hardcoded `100 %` next to every colour, so a
 * wire value of 40 was round-tripped correctly but *displayed* as 100. These
 * tests pin that the field shows the saved value, that edits reach the wire on
 * the right colour, and that the CTA alphas stay per-device.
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
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';

const OPACITY_FIELD = /Background color opacity, percent|opacity, percent/;

function pageDataWith(overrides: Partial<StorefrontSettings>) {
  return defaultPageData({
    settings: wireSettings({ ...DEFAULT_STOREFRONT_SETTINGS, ...overrides }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchStorefrontSettings.mockReset();
  updateStorefrontSettings.mockReset();
});

describe('Storefront Settings — colour opacity', () => {
  it('shows the saved alpha rather than a hardcoded 100', async () => {
    fetchStorefrontSettings.mockResolvedValue(
      pageDataWith({
        colorOpacity: {
          ...DEFAULT_STOREFRONT_SETTINGS.colorOpacity,
          optionFormBackground: 40,
        },
      }),
    );

    const { user } = await renderView();
    await openScreen(user, 'Option styles');

    expect(screen.getByLabelText('Background color opacity, percent')).toHaveValue(40);
  });

  it('sends an edited option-form alpha on the colour it belongs to', async () => {
    updateStorefrontSettings.mockResolvedValue(defaultPageData({ version: 1 }));
    const { user } = await renderScreen('Option styles');

    const field = screen.getByLabelText('Background color opacity, percent');
    await user.clear(field);
    await user.type(field, '25');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalled());
    const [, body] = updateStorefrontSettings.mock.calls[0];
    expect(body.optionStyles.optionForm.backgroundColor.opacity).toBe(25);
    /* The sibling colour must be untouched — one field, one alpha. */
    expect(body.optionStyles.optionForm.borderColor.opacity).toBe(100);
  });

  it('clamps a value above the wire range instead of sending it', async () => {
    /* Starts from a stored 40 so the clamped 100 is a real change and Save is
       reachable — clamping down to the default would leave nothing to commit. */
    fetchStorefrontSettings.mockResolvedValue(
      pageDataWith({
        colorOpacity: {
          ...DEFAULT_STOREFRONT_SETTINGS.colorOpacity,
          optionFormBackground: 40,
        },
      }),
    );
    updateStorefrontSettings.mockResolvedValue(defaultPageData({ version: 1 }));
    const { user } = await renderView();
    await openScreen(user, 'Option styles');

    const field = screen.getByLabelText('Background color opacity, percent');
    await user.clear(field);
    await user.type(field, '250');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalled());
    const [, body] = updateStorefrontSettings.mock.calls[0];
    expect(body.optionStyles.optionForm.backgroundColor.opacity).toBe(100);
  });

  it('never sends a negative alpha', async () => {
    updateStorefrontSettings.mockResolvedValue(defaultPageData({ version: 1 }));
    const { user } = await renderScreen('Option styles');

    const field = screen.getByLabelText('Background color opacity, percent');
    await user.clear(field);
    await user.type(field, '-5');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalled());
    const [, body] = updateStorefrontSettings.mock.calls[0];
    expect(body.optionStyles.optionForm.backgroundColor.opacity).toBe(0);
  });

  it('keeps a cleared field from dirtying the draft', async () => {
    const { user } = await renderScreen('Option styles');

    await user.clear(screen.getByLabelText('Background color opacity, percent'));

    /* Clearing writes nothing: `NaN` is not a value the wire should carry. */
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('keeps the two CTA devices’ alphas independent', async () => {
    fetchStorefrontSettings.mockResolvedValue(
      pageDataWith({
        personalizedButtonOpacity: {
          [PreviewDevice.DESKTOP]: { background: 40, border: 100, text: 100 },
          [PreviewDevice.MOBILE]: { background: 90, border: 100, text: 100 },
        },
      }),
    );

    const { user } = await renderView();
    await openScreen(user, 'CTA buttons');

    expect(
      screen.getByLabelText('Personalized button background color opacity, percent'),
    ).toHaveValue(40);

    /* Switch this section's scope to Mobile and the row must re-point at the
       other device's stored alpha, not carry the desktop one over. */
    await user.click(screen.getByRole('button', { name: /Personalized button —/ }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Mobile' }));

    expect(
      screen.getByLabelText('Personalized button background color opacity, percent'),
    ).toHaveValue(90);
  });
});
