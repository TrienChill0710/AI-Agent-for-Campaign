'use client';

import { useState } from 'react';
import RadioGroup from '@/components/system/RadioGroup/RadioGroup';
import Text from '@/components/system/Text/Text';
import TextField from '@/components/system/TextField/TextField';
import { FieldPlacement } from '@/enums/storefront-settings.enum';
import styles from '@/styles/StorefrontSettings.module.css';
import CollapsibleSectionBody from '../CollapsibleSectionBody';
import CollapsibleSectionHeader from '../CollapsibleSectionHeader';
import RadioCardOption from '../RadioCardOption';

/**
 * Verbatim from Figma `184:161623`, including the `Afer form` misspelling —
 * shipped as drawn and logged for design to correct.
 */
const FIELD_PLACEMENT_OPTIONS: ReadonlyArray<{
  value: FieldPlacement;
  title: string;
}> = [
  { value: FieldPlacement.AUTO, title: 'Auto' },
  { value: FieldPlacement.INSIDE_FORM, title: 'Inside form' },
  { value: FieldPlacement.BEFORE_FORM, title: 'Before form' },
  { value: FieldPlacement.AFTER_FORM, title: 'Afer form' },
];

export interface FieldPlacementSectionProps {
  fieldPlacement: FieldPlacement;
  onFieldPlacementChange: (value: FieldPlacement) => void;
  /** CSS selector the storefront anchors the option form to, e.g. `.product-form`. */
  fieldPlacementSelector: string;
  onFieldPlacementSelectorChange: (value: string) => void;
  /** False under `AUTO` — see `isFieldPlacementSelectorAvailable`. */
  isSelectorAvailable: boolean;
  /**
   * False when a selector is required but blank — see `isFieldPlacementValid`.
   * Drives the inline error; Save is blocked on the same helper upstream.
   */
  isSelectorValid: boolean;
}

/**
 * "Where personalization fields appear" — four single-line radio cards, plus the
 * CSS selector the non-auto modes anchor to (design spec §5.2).
 *
 * The selector is only rendered for a non-auto mode: the wire contract ignores
 * it under `auto` and requires it otherwise, so showing it always would invite
 * a value that is silently discarded.
 */
export default function FieldPlacementSection({
  fieldPlacement,
  onFieldPlacementChange,
  fieldPlacementSelector,
  onFieldPlacementSelectorChange,
  isSelectorAvailable,
  isSelectorValid,
}: FieldPlacementSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Option form location (Developer)'
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((prev) => !prev)}
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        <Text size='14' weight='regular' color='muted'>
          Change where personalization options are placed on the product page
        </Text>
        <RadioGroup
          aria-label='Option form location'
          value={fieldPlacement}
          onChange={(next) => onFieldPlacementChange(next as FieldPlacement)}
          className={styles.optionGroup}
        >
          {FIELD_PLACEMENT_OPTIONS.map((option) => (
            <RadioCardOption key={option.value} value={option.value} title={option.title} isBlock />
          ))}
        </RadioGroup>

        <CollapsibleSectionBody isExpanded={isSelectorAvailable}>
          <TextField
            label='Target element selector'
            placeholder='.product-form'
            description='CSS selector for the element the option form attaches to.'
            value={fieldPlacementSelector}
            onChange={onFieldPlacementSelectorChange}
            isRequired
            /* `isInvalid` is driven by the derived validity rather than
                 react-aria's own validation: the rule depends on the selected
                 mode, which lives outside this field. */
            isInvalid={!isSelectorValid}
            errorMessage='Enter a selector, or choose Auto to let the app place the form.'
          />
        </CollapsibleSectionBody>
      </CollapsibleSectionBody>
    </div>
  );
}
