'use client';

import SettingRow from '@/components/storefront-settings/SettingRow';
import Text from '@/components/system/Text/Text';
import styles from '@/styles/StorefrontSettings.module.css';

export interface SharingToggleSectionProps {
  showShareButton: boolean;
  onShowShareButtonChange: (value: boolean) => void;
}

/**
 * "Allow personalization sharing" (Figma `190:191054`, section 2).
 *
 * The only section on this screen with a subtitle and no scope chip or caret,
 * so it renders its own header rather than reusing the collapsible one.
 */
export default function SharingToggleSection({
  showShareButton,
  onShowShareButtonChange,
}: SharingToggleSectionProps) {
  return (
    <div className={styles.optionGroup}>
      <Text as='h3' size='16' weight='semibold'>
        Allow personalization sharing
      </Text>
      <Text size='14' weight='regular' color='muted'>
        Allow buyers to share their personalization with others.
      </Text>
      <SettingRow
        label='Show Share button'
        variant='filled'
        isSelected={showShareButton}
        onChange={onShowShareButtonChange}
      />
    </div>
  );
}
