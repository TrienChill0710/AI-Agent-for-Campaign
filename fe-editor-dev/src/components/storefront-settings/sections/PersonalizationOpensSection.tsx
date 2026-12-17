'use client';

import { useId, useState } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import DeviceScopeSelect from '@/components/storefront-settings/controls/DeviceScopeSelect';
import RadioCardOption from '@/components/storefront-settings/RadioCardOption';
import RadioGroup from '@/components/system/RadioGroup/RadioGroup';
import type { PreviewDevice } from '@/enums/storefront-settings.enum';
import { PreviewStyle } from '@/enums/storefront-settings.enum';
import styles from '@/styles/StorefrontSettings.module.css';

/**
 * Figma `190:234346` draws two cards, one per value the API accepts for
 * `personalizationOpen` — the set is exhaustive.
 */
const PREVIEW_STYLE_OPTIONS: ReadonlyArray<{
  value: PreviewStyle;
  title: string;
  description: string;
  /**
   * Shown instead of `description` while this card is *not* the chosen option.
   * Only the popup-modal card has one — see `describe`.
   */
  unselectedDescription?: string;
}> = [
  {
    value: PreviewStyle.MODAL,
    title: 'On Popup modal',
    description: 'Open personalized options on a popup',
    unselectedDescription: 'Keep shoppers on the product page',
  },
  {
    value: PreviewStyle.PRODUCT_PAGE,
    title: 'On Product page',
    description: 'Show personalization on product page',
  },
];

/**
 * The description a card shows for the current selection.
 *
 * The popup-modal card reads as an instruction once chosen ("Open personalized
 * options on a popup") but as an outcome when it is not ("Keep shoppers on the
 * product page"). Cards without an `unselectedDescription` keep one wording.
 */
function describe(option: (typeof PREVIEW_STYLE_OPTIONS)[number], selected: PreviewStyle): string {
  if (option.value === selected) return option.description;
  return option.unselectedDescription ?? option.description;
}

export interface PersonalizationOpensSectionProps {
  value: PreviewStyle;
  onChange: (value: PreviewStyle) => void;
  /** Device the radio group is currently editing. */
  scope: PreviewDevice;
  onScopeChange: (scope: PreviewDevice) => void;
}

/**
 * "Show personalized options" (Figma `190:234346`, section 1).
 *
 * The glyph beside the title is a *control*, not a label: it opens a
 * `Desktop` / `Mobile` menu (Figma `190:229919`) that switches which device's
 * value the two cards below are editing.
 */
export default function PersonalizationOpensSection({
  value,
  onChange,
  scope,
  onScopeChange,
}: PersonalizationOpensSectionProps) {
  const headingId = useId();
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Show personalized options'
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((prev) => !prev)}
        titleId={headingId}
        scopeControl={
          <DeviceScopeSelect
            value={scope}
            onChange={onScopeChange}
            sectionLabel='Show personalized options'
          />
        }
      />

      <CollapsibleSectionBody isExpanded={isExpanded}>
        <RadioGroup
          aria-labelledby={headingId}
          value={value}
          onChange={(next) => onChange(next as PreviewStyle)}
          className={styles.optionGroup}
        >
          {PREVIEW_STYLE_OPTIONS.map((option) => (
            <RadioCardOption
              key={option.value}
              value={option.value}
              title={option.title}
              description={describe(option, value)}
              isBlock
            />
          ))}
        </RadioGroup>
      </CollapsibleSectionBody>
    </div>
  );
}
