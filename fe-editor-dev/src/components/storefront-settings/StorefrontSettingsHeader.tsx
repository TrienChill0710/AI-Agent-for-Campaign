'use client';

import ArrowLeftIcon from '@/assets/icons/arrow-left.svg';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import styles from '@/styles/storefront-settings/settings-shell.module.css';
import {
  STOREFRONT_SETTINGS_ENABLED_TABS,
  type StorefrontSettingsTab,
} from '@/types/storefront-settings-api.types';

const PAGE_TITLE = 'Storefront Settings';

/**
 * Storefront pages the settings target (Figma `0:415`).
 *
 * `product` is wired to the API; `cart` renders its settings as a local draft
 * (no endpoint yet, so Save stays disabled there). The frame's `Checkout Page`
 * tab is dropped: it has no screen to show.
 *
 * `id` stays `string`: it is only a tab key. Which ids render a screen is
 * decided by `isEnabledTab` below.
 */
const PAGE_TABS: { id: string; label: string }[] = [
  { id: 'product', label: 'Product Page' },
  { id: 'cart', label: 'Cart Page' },
];

/** Narrows a tab id to a tab that renders a settings screen. */
const isEnabledTab = (id: string): id is StorefrontSettingsTab =>
  STOREFRONT_SETTINGS_ENABLED_TABS.includes(id as StorefrontSettingsTab);

export interface StorefrontSettingsHeaderProps {
  /** Tab whose settings are being edited; drives the segmented tab. */
  page: StorefrontSettingsTab;
  onPageChange: (page: StorefrontSettingsTab) => void;
  onBack?: () => void;
  onSave?: () => void;
  /** A save is in flight — the button reports it and blocks a second submit. */
  isSaving?: boolean;
  /** Nothing has changed since the last load or save, so there is nothing to send. */
  isDirty?: boolean;
  /**
   * The draft is a config the API accepts. `false` blocks Save — currently a
   * non-auto form location whose selector is blank (`isFieldPlacementValid`).
   */
  isValid?: boolean;
  /**
   * Set when the current tab cannot be saved at all (Cart: no endpoint yet).
   * Disables Save and becomes its tooltip.
   */
  saveDisabledReason?: string;
}

/**
 * Top bar: Back · page selector · Save (Figma `0:408`, 1392 × 40).
 *
 * The design shows no page heading, so the `<h1>` is visually hidden rather
 * than dropped — a settings page with no heading at all is worse for assistive
 * tech than one whose heading is not painted.
 */
export default function StorefrontSettingsHeader({
  page,
  onPageChange,
  onBack,
  onSave,
  isSaving = false,
  isDirty = false,
  isValid = true,
  saveDisabledReason,
}: StorefrontSettingsHeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className='sr-only'>{PAGE_TITLE}</h1>

      <button type='button' className={styles.backButton} onClick={onBack}>
        <ArrowLeftIcon width={20} height={20} aria-hidden />
        Back
      </button>

      <SegmentedTab
        items={PAGE_TABS}
        aria-label='Storefront page to configure'
        size='small'
        selectedKey={page}
        onSelectionChange={(key) => {
          if (isEnabledTab(key)) {
            onPageChange(key);
          }
        }}
      />

      {/* `title` carries the reason: a disabled button with no explanation
          reads as a broken control rather than a blocked one. */}
      <button
        type='button'
        className={styles.saveButton}
        onClick={onSave}
        disabled={isSaving || !isDirty || !isValid || saveDisabledReason !== undefined}
        title={
          saveDisabledReason ??
          (isValid ? undefined : 'Fix the highlighted settings before saving.')
        }
      >
        {isSaving ? 'Saving…' : 'Save'}
      </button>
    </header>
  );
}
