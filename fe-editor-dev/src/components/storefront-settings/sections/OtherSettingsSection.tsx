'use client';

import { useState } from 'react';
import Rotate90Icon from '@/assets/icons/rotate-90.svg';
import SearchIcon from '@/assets/icons/search-20.svg';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import SettingRow from '@/components/storefront-settings/SettingRow';
import Text from '@/components/system/Text/Text';
import styles from '@/styles/StorefrontSettings.module.css';

export interface OtherSettingsSectionProps {
  collapseOptionGroups: boolean;
  onCollapseOptionGroupsChange: (value: boolean) => void;
  constrainOptionList: boolean;
  onConstrainOptionListChange: (value: boolean) => void;
  /**
   * False when neither device uses the modal preview — see
   * `isScrollbarSettingAvailable`. The storefront applies the scrollbar under
   * Modal Preview only, so the toggle would otherwise edit a setting that
   * changes nothing.
   */
  isConstrainOptionListAvailable: boolean;
}

/**
 * "Other settings" — the two option-list experience toggles
 * (Figma `184:129322`, section 4).
 *
 * The design reuses the `search` and `rotate-90` glyphs here even though
 * neither depicts its row's meaning. Reproduced as drawn rather than
 * substituted, so the UI matches the reference.
 */
export default function OtherSettingsSection({
  collapseOptionGroups,
  onCollapseOptionGroupsChange,
  constrainOptionList,
  onConstrainOptionListChange,
  isConstrainOptionListAvailable,
}: OtherSettingsSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Other settings'
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((prev) => !prev)}
      />

      <CollapsibleSectionBody isExpanded={isExpanded}>
        <Text size='14' weight='regular' color='muted'>
          Improve buyer experience when selecting options
        </Text>

        <SettingRow
          label='Allow collapse each option'
          variant='filled'
          leadingIcon={<SearchIcon width={20} height={20} aria-hidden />}
          isSelected={collapseOptionGroups}
          onChange={onCollapseOptionGroupsChange}
        />

        {/* Disabled rather than hidden, and it keeps its stored value: the
              merchant can see the setting exists and why it is unavailable, and
              switching back to Modal Preview restores their choice. */}
        <SettingRow
          label='Show scrollbar'
          variant='filled'
          leadingIcon={<Rotate90Icon width={20} height={20} aria-hidden />}
          isSelected={constrainOptionList}
          onChange={onConstrainOptionListChange}
          isDisabled={!isConstrainOptionListAvailable}
          helper={
            isConstrainOptionListAvailable ? undefined : 'Choose Modal Preview to edit this setting'
          }
        />
      </CollapsibleSectionBody>
    </div>
  );
}
