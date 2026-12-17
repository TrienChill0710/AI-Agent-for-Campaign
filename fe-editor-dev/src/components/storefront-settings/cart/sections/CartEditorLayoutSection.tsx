'use client';

import LaptopIcon from '@/assets/icons/laptop.svg';
import SmartphoneIcon from '@/assets/icons/smartphone.svg';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import {
  CartDesktopEditorLayout,
  CartMobileEditorLayout,
} from '@/enums/storefront-cart-settings.enum';
import sharedStyles from '@/styles/StorefrontSettings.module.css';
import styles from '@/styles/storefront-settings/cart-settings-sidebar.module.css';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';
import CartSettingsSection from './CartSettingsSection';

type LayoutKey = 'desktopEditorLayout' | 'mobileEditorLayout';

/** One segmented choice per device (Figma `608:74940` / `608:74946`). */
const DEVICE_LAYOUTS: ReadonlyArray<{
  key: LayoutKey;
  label: string;
  Icon: typeof LaptopIcon;
  items: { id: string; label: string }[];
}> = [
  {
    key: 'desktopEditorLayout',
    label: 'Desktop',
    Icon: LaptopIcon,
    items: [
      { id: CartDesktopEditorLayout.MODAL, label: 'Modal' },
      { id: CartDesktopEditorLayout.SIDE_DRAWER, label: 'Side drawer' },
    ],
  },
  {
    key: 'mobileEditorLayout',
    label: 'Mobile',
    Icon: SmartphoneIcon,
    items: [
      { id: CartMobileEditorLayout.MODAL, label: 'Modal' },
      { id: CartMobileEditorLayout.BOTTOM_SHEET, label: 'Bottom sheet' },
    ],
  },
];

export interface CartEditorLayoutSectionProps {
  settings: Pick<CartPageSettings, LayoutKey>;
  onChange: <K extends LayoutKey>(key: K, value: CartPageSettings[K]) => void;
}

/** "Editor layout" (Figma `608:74937`). */
export default function CartEditorLayoutSection({
  settings,
  onChange,
}: CartEditorLayoutSectionProps) {
  return (
    <CartSettingsSection
      title='Editor layout'
      description='Choose how the personalization editor opens on desktop and mobile.'
    >
      <div className={styles.deviceGroups}>
        {DEVICE_LAYOUTS.map(({ key, label, Icon, items }) => (
          <div key={key} className={styles.deviceGroup}>
            <span className={`${sharedStyles.deviceLabel} ${styles.deviceLabel}`}>
              {label}
              <span className={styles.deviceLabelIcon} aria-hidden>
                <Icon width={20} height={20} />
              </span>
            </span>
            <SegmentedTab
              items={items}
              aria-label={`${label} editor layout`}
              fullWidth
              selectedKey={settings[key]}
              /* `items` ids are exactly this key's enum values. */
              onSelectionChange={(value) => onChange(key, value as CartPageSettings[typeof key])}
            />
          </div>
        ))}
      </div>
    </CartSettingsSection>
  );
}
