'use client';

import { useCallback, useState } from 'react';
import CartSettingsContent from '@/components/storefront-settings/cart/CartSettingsContent';
import { CART_SAVE_DISABLED_REASON } from '@/constants/storefront-cart-settings.constant';
import StorefrontPreviewPane from '@/components/storefront-settings/StorefrontPreviewPane';
import StorefrontSettingsSidebar from '@/components/storefront-settings/StorefrontSettingsSidebar';
import StorefrontSettingsHeader from '@/components/storefront-settings/StorefrontSettingsHeader';
import useCartSettingsDraft from '@/hooks/useCartSettingsDraft';
import useStorefrontSettings from '@/hooks/useStorefrontSettings';
import useStorefrontSettingsActions from '@/hooks/useStorefrontSettingsActions';
import useStorefrontSettingsDraft from '@/hooks/useStorefrontSettingsDraft';
import useStorefrontSettingsLeaveGuard from '@/hooks/useStorefrontSettingsLeaveGuard';
import styles from '@/styles/storefront-settings/settings-shell.module.css';
import type {
  StorefrontSettingsPage,
  StorefrontSettingsTab,
} from '@/types/storefront-settings-api.types';
import { isFieldPlacementValid } from '@/types/storefront-settings-availability';
import type { PreviewHighlightTarget } from '@/types/storefront-settings-preview-highlight';

/**
 * Storefront Settings — the theme editor shell (design spec §1, §3).
 *
 * A layout shell: the editable draft and its writers live in
 * `useStorefrontSettingsDraft`, above the screen boundary, so drilling into a
 * screen never resets a setting. The preview pane is a sibling of the sidebar
 * so it is not remounted on a screen change.
 *
 * Each storefront page is its own settings record. Only `product` has an
 * endpoint; the Cart tab edits a local draft (`useCartSettingsDraft`) that
 * cannot be saved yet. Both drafts live here, above the tab boundary, so
 * switching tabs never loses an edit — only Back and closing the browser tab
 * do, and `useStorefrontSettingsLeaveGuard` asks before either.
 */
export default function StorefrontSettingsView() {
  const [tab, setTab] = useState<StorefrontSettingsTab>('product');
  /* The only page the API serves; the product record stays loaded while the
     Cart tab is open, so returning to it neither refetches nor drops edits. */
  const page: StorefrontSettingsPage = 'product';

  const {
    settings: serverSettings,
    version,
    isLoading,
    isError,
    refetch,
  } = useStorefrontSettings(page);
  const { save, isSaving } = useStorefrontSettingsActions(page);

  const { draft, isDirty, updateSetting, updateButtonStyle, updateButtonOpacity } =
    useStorefrontSettingsDraft({ serverSettings, page, version });
  const cart = useCartSettingsDraft();
  const isCartTab = tab === 'cart';

  /* Hovering a settings section outlines the preview element it governs. Owned
     here because the cue crosses the sidebar/preview boundary, and it is
     ephemeral pointer state — never part of the saved settings. */
  const [highlightTarget, setHighlightTarget] = useState<PreviewHighlightTarget>(null);

  /* A non-auto form location with a blank selector is rejected by the wire
     contract, so Save is blocked rather than letting the merchant publish a
     config whose storefront has no element to anchor the option form to. */
  const isValid = draft === null || isFieldPlacementValid(draft);

  /* Covers the browser-level exits (Back, history pop, tab close) and supplies
     the in-app confirm for Back. Page-scoped, so the shared editor guard stays
     untouched; it reuses only that guard's dialog. */
  const { clearGuard, confirmLeave, goBack } = useStorefrontSettingsLeaveGuard(
    isDirty || cart.isDirty,
  );

  const handleSave = useCallback(() => {
    if (draft && isValid) {
      /* The draft is about to become the server record, so the pending-exit
         guard must not challenge a navigation that no longer loses anything —
         unless unsaved cart edits remain, which this save does not cover. */
      if (!cart.isDirty) clearGuard();
      save(draft);
    }
  }, [draft, isValid, cart.isDirty, clearGuard, save]);

  /* Back destroys both drafts, so it asks first — and only when there is
     something to lose. `goBack`, not `router.back()`: the guard pushes its own
     history entry for this page (and a save leaves it there), so a plain back
     would only pop that entry and keep the merchant here. */
  const handleBack = useCallback(() => {
    if (!isDirty && !cart.isDirty) {
      goBack();
      return;
    }
    confirmLeave({ onConfirm: goBack });
  }, [isDirty, cart.isDirty, confirmLeave, goBack]);

  const header = (
    <StorefrontSettingsHeader
      page={tab}
      onPageChange={setTab}
      onBack={handleBack}
      onSave={handleSave}
      isSaving={isSaving}
      isDirty={isCartTab ? cart.isDirty : isDirty}
      isValid={isCartTab || isValid}
      saveDisabledReason={isCartTab ? CART_SAVE_DISABLED_REASON : undefined}
    />
  );

  /* The Cart tab needs no server record, so it renders regardless of the
     product record's load state. */
  if (isCartTab) {
    return (
      <div className={styles.page}>
        {header}
        <CartSettingsContent settings={cart.draft} onChange={cart.updateSetting} />
      </div>
    );
  }

  /* The header stays mounted in every state so the page always carries its
     heading and the merchant can navigate away from a failed load. */
  if (isError) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.status} role='alert'>
          <p>Could not load your storefront settings.</p>
          <button type='button' className={styles.statusRetry} onClick={() => refetch()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !draft) {
    return (
      <div className={styles.page}>
        {header}
        <div className={styles.status} role='status'>
          <p>Loading storefront settings…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {header}

      <div className={styles.content}>
        <StorefrontSettingsSidebar
          settings={draft}
          onChange={updateSetting}
          onButtonStyleChange={updateButtonStyle}
          onButtonOpacityChange={updateButtonOpacity}
          onHighlightChange={setHighlightTarget}
        />

        <div className={styles.preview}>
          <StorefrontPreviewPane settings={draft} highlightTarget={highlightTarget} />
        </div>
      </div>
    </div>
  );
}
