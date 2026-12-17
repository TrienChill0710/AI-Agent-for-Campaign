/**
 * "Show scrollbar" is a Modal Preview setting (spec §5.2).
 *
 * `isScrollbarSettingAvailable` encoded that rule but had no caller, so the
 * toggle stayed editable while neither device used the modal — letting a
 * merchant set something the storefront would ignore. These tests pin the gate.
 */

import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defaultPageData,
  fetchStorefrontSettings,
  getToggle,
  openScreen,
  renderScreen,
  renderView,
  wireSettings,
} from './test-utils';
import { PreviewStyle } from '@/enums/storefront-settings.enum';
import { DEFAULT_STOREFRONT_SETTINGS } from '@/types/storefront-settings.types';

const SCROLLBAR = 'Show scrollbar';

beforeEach(() => {
  vi.clearAllMocks();
  fetchStorefrontSettings.mockReset();
});

describe('Storefront Settings — show scrollbar gate', () => {
  it('is editable while a device uses the modal preview', async () => {
    /* The defaults put both devices on Modal, which is the enabled case. */
    await renderScreen('Option styles');

    expect(getToggle(SCROLLBAR)).toBeEnabled();
  });

  it('is disabled once no device uses the modal preview', async () => {
    fetchStorefrontSettings.mockResolvedValue(
      defaultPageData({
        settings: wireSettings({
          ...DEFAULT_STOREFRONT_SETTINGS,
          desktopPreviewStyle: PreviewStyle.PRODUCT_PAGE,
          mobilePreviewStyle: PreviewStyle.PRODUCT_PAGE,
        }),
      }),
    );

    const { user } = await renderView();
    await openScreen(user, 'Option styles');

    expect(getToggle(SCROLLBAR)).toBeDisabled();
    /* The reason is stated rather than left as a dead control. */
    expect(screen.getByText(/Choose Modal Preview to edit this setting/)).toBeInTheDocument();
  });

  it('keeps the stored value while disabled, so re-enabling restores it', async () => {
    fetchStorefrontSettings.mockResolvedValue(
      defaultPageData({
        settings: wireSettings({
          ...DEFAULT_STOREFRONT_SETTINGS,
          desktopPreviewStyle: PreviewStyle.PRODUCT_PAGE,
          mobilePreviewStyle: PreviewStyle.PRODUCT_PAGE,
          constrainOptionList: true,
        }),
      }),
    );

    const { user } = await renderView();
    await openScreen(user, 'Option styles');

    /* Gated, not cleared — the merchant's choice survives the disable. */
    expect(getToggle(SCROLLBAR)).toBeDisabled();
    expect(getToggle(SCROLLBAR)).toBeChecked();
  });
});
