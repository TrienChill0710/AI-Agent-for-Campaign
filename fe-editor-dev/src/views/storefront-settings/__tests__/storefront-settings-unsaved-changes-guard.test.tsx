/**
 * Unsaved-changes guard on the exits that destroy the draft.
 *
 * Save is the only commit point, and Back previously called `router.back()`
 * unconditionally — a merchant's edits vanished with no prompt. These tests pin
 * that a dirty draft is challenged and a clean one is not.
 *
 * The guard is the shared `useUnsavedChangesGuard`, which renders its dialog
 * through the general modal store, so the store is asserted directly rather
 * than through a DOM the view does not mount.
 */

import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchStorefrontSettings, getToggle, renderScreen, renderView } from './test-utils';
import { useModalStore } from '@/stores/modalStore';

/** The confirm dialog is open when the modal store holds it. */
function isConfirmOpen(): boolean {
  const { generalModal } = useModalStore.getState();
  return Boolean(generalModal?.isOpen) && generalModal?.title === 'Leave without saving?';
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchStorefrontSettings.mockReset();
  useModalStore.setState((state) => ({
    generalModal: { ...state.generalModal, isOpen: false, title: '' },
  }));
});

describe('Storefront Settings — unsaved changes guard', () => {
  it('leaves immediately when nothing has been edited', async () => {
    const { user } = await renderView();

    await user.click(screen.getByRole('button', { name: /Back/ }));

    expect(isConfirmOpen()).toBe(false);
  });

  it('asks before discarding a dirty draft on Back', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    /* Any edit will do — this is about the guard, not the setting. */
    await user.click(getToggle('Keep preview visible while scrooling'));
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /Back/ }));

    expect(isConfirmOpen()).toBe(true);
  });

  it('keeps the edit on screen while the dialog is open', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(getToggle('Keep preview visible while scrooling'));
    await user.click(screen.getByRole('button', { name: /Back/ }));

    /* Nothing is discarded until the merchant chooses Leave, so the draft — and
       therefore the enabled Save — must survive the prompt. */
    expect(getToggle('Keep preview visible while scrooling')).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
});
