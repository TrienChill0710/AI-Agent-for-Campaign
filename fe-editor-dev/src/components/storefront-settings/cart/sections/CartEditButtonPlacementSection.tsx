'use client';

import { Check, RotateCcw } from 'lucide-react';
import { useId } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import RadioCardOption from '@/components/storefront-settings/RadioCardOption';
import RadioGroup from '@/components/system/RadioGroup/RadioGroup';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import TextField from '@/components/system/TextField/TextField';
import { CART_ITEM_ANCHOR_SELECTOR } from '@/constants/storefront-cart-settings.constant';
import {
  CartAnchorValidationStatus,
  CartEditButtonPlacement,
  CartEditButtonPosition,
} from '@/enums/storefront-cart-settings.enum';
import styles from '@/styles/storefront-settings/cart-settings-sidebar.module.css';
import CartSettingsSection from './CartSettingsSection';

/** Copy from Figma `640:79007` (the later of the two drawn variants). */
const PLACEMENT_OPTIONS = [
  {
    value: CartEditButtonPlacement.AUTO,
    title: 'Auto detect',
    description: 'MakeIt finds a safe anchor for each eligible item.',
  },
  {
    value: CartEditButtonPlacement.MANUAL,
    title: 'Manual selector',
    description: 'Use a CSS selector when automatic placement is unavailable.',
  },
];

const POSITION_ITEMS = [
  { id: CartEditButtonPosition.ABOVE, label: 'Above' },
  { id: CartEditButtonPosition.BELOW, label: 'Below' },
  { id: CartEditButtonPosition.LEFT, label: 'Left' },
  { id: CartEditButtonPosition.RIGHT, label: 'Right' },
];

/** Validate button face per result (Figma `640:79007` / `644:82931` / `644:82940`). */
function ValidateButtonContent({ status }: { status: CartAnchorValidationStatus }) {
  if (status === CartAnchorValidationStatus.VALIDATED) {
    return (
      <>
        <Check size={20} aria-hidden />
        Selector validated
      </>
    );
  }
  if (status === CartAnchorValidationStatus.FAILED) {
    return (
      <>
        <RotateCcw size={20} aria-hidden />
        Selector not validated
      </>
    );
  }
  return <>Validate on published theme</>;
}

export interface CartEditButtonPlacementSectionProps {
  placement: CartEditButtonPlacement;
  onPlacementChange: (value: CartEditButtonPlacement) => void;
  anchorSelector: string;
  onAnchorSelectorChange: (value: string) => void;
  position: CartEditButtonPosition;
  onPositionChange: (value: CartEditButtonPosition) => void;
  validationStatus: CartAnchorValidationStatus;
  onValidate: () => void;
  /** Outlines the preview's edit button, which this section places. */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * "Edit button placement" (Figma `608:74953`). The manual fields render only
 * under `Manual selector` — an auto placement has no anchor to point at.
 */
export default function CartEditButtonPlacementSection({
  placement,
  onPlacementChange,
  anchorSelector,
  onAnchorSelectorChange,
  position,
  onPositionChange,
  validationStatus,
  onValidate,
  onHoverChange,
}: CartEditButtonPlacementSectionProps) {
  const anchorHeadingId = useId();
  const anchorHintId = useId();
  const isManual = placement === CartEditButtonPlacement.MANUAL;

  return (
    <CartSettingsSection
      title='Edit button placement'
      description='Choose where the edit button appears on cart'
      onHoverChange={onHoverChange}
    >
      {/* One body child: the 12px gap to the manual fields is padding inside
          the collapsible, so it disappears with them. */}
      <div>
        <RadioGroup
          aria-label='Edit button placement'
          value={placement}
          onChange={(next) => onPlacementChange(next as CartEditButtonPlacement)}
          className={styles.radioCards}
        >
          {PLACEMENT_OPTIONS.map((option) => (
            <RadioCardOption key={option.value} {...option} isBlock variant='light' />
          ))}
        </RadioGroup>

        <CollapsibleSectionBody isExpanded={isManual}>
          <div className={styles.manualFields}>
            <div className={styles.fieldStack}>
              <div className={styles.field}>
                <span className={styles.fieldHeading} id={anchorHeadingId}>
                  Cart-item anchor
                </span>
                <TextField
                  aria-labelledby={anchorHeadingId}
                  aria-describedby={anchorHintId}
                  placeholder={CART_ITEM_ANCHOR_SELECTOR}
                  value={anchorSelector}
                  onChange={onAnchorSelectorChange}
                  isInvalid={validationStatus === CartAnchorValidationStatus.FAILED}
                />
                <p className={styles.fieldHint} id={anchorHintId}>
                  CSS selector only. Custom JavaScript is never executed
                </p>
              </div>

              <div className={styles.field}>
                <span className={styles.fieldHeading}>CTA position</span>
                <SegmentedTab
                  items={POSITION_ITEMS}
                  aria-label='CTA position'
                  fullWidth
                  selectedKey={position}
                  onSelectionChange={(key) => onPositionChange(key as CartEditButtonPosition)}
                />
              </div>
            </div>

            <button type='button' className={styles.validateButton} onClick={onValidate}>
              <ValidateButtonContent status={validationStatus} />
            </button>
          </div>
        </CollapsibleSectionBody>
      </div>
    </CartSettingsSection>
  );
}
