'use client';

import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import SectionDivider from '@/components/storefront-settings/SectionDivider';
import SettingRow from '@/components/storefront-settings/SettingRow';
import {
  type CartAnchorValidationStatus,
  CartPreviewHighlight,
} from '@/enums/storefront-cart-settings.enum';
import shellStyles from '@/styles/storefront-settings/settings-shell.module.css';
import styles from '@/styles/storefront-settings/cart-settings-sidebar.module.css';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';
import CartEditButtonPlacementSection from './sections/CartEditButtonPlacementSection';
import CartEditorLayoutSection from './sections/CartEditorLayoutSection';
import CartTextLabelsSection from './sections/CartTextLabelsSection';

export interface CartSettingsSidebarProps {
  settings: CartPageSettings;
  onChange: <K extends keyof CartPageSettings>(key: K, value: CartPageSettings[K]) => void;
  validationStatus: CartAnchorValidationStatus;
  onValidate: () => void;
  /** Raised with the preview button the hovered control governs, `null` on leave. */
  onHighlightChange?: (target: CartPreviewHighlight | null) => void;
}

/**
 * Cart Page settings sidebar (Figma `640:79374`).
 *
 * Flat, unlike the Product page's drill-in menu: the design has a single
 * screen. With the edit button switched off the remaining sections have
 * nothing to configure, so they collapse away (Figma `608:77021`).
 */
export default function CartSettingsSidebar({
  settings,
  onChange,
  validationStatus,
  onValidate,
  onHighlightChange,
}: CartSettingsSidebarProps) {
  const highlightEditButton = (isHovered: boolean) =>
    onHighlightChange?.(isHovered ? CartPreviewHighlight.EDIT_BUTTON : null);

  return (
    <aside className={shellStyles.sidebar}>
      <div className={styles.pane}>
        <h2 className={styles.title}>Edit personalization</h2>

        <div className={styles.sections}>
          <SettingRow
            label='Show Edit Personalization Button'
            helper='Allow customers to edit personalized items directly from their cart.'
            isSelected={settings.showEditButton}
            onChange={(value) => onChange('showEditButton', value)}
            onHoverChange={highlightEditButton}
          />

          <CollapsibleSectionBody isExpanded={settings.showEditButton}>
            <div className={styles.dependentSections}>
              <SectionDivider />

              <CartEditorLayoutSection settings={settings} onChange={onChange} />

              <SectionDivider />

              <CartEditButtonPlacementSection
                placement={settings.editButtonPlacement}
                onPlacementChange={(value) => onChange('editButtonPlacement', value)}
                anchorSelector={settings.anchorSelector}
                onAnchorSelectorChange={(value) => onChange('anchorSelector', value)}
                position={settings.editButtonPosition}
                onPositionChange={(value) => onChange('editButtonPosition', value)}
                validationStatus={validationStatus}
                onValidate={onValidate}
                onHoverChange={highlightEditButton}
              />

              <SectionDivider />

              <CartTextLabelsSection
                settings={settings}
                onChange={onChange}
                onHighlightChange={onHighlightChange}
              />
            </div>
          </CollapsibleSectionBody>
        </div>
      </div>
    </aside>
  );
}
