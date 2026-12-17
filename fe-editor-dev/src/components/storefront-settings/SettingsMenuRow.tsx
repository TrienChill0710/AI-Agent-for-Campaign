'use client';

import ChevronRightIcon from '@/assets/icons/chevron-right.svg';
import styles from '@/styles/storefront-settings/settings-shell.module.css';

export interface SettingsMenuRowProps {
  title: string;
  description: string;
  onOpen: () => void;
}

/**
 * One behavior row on the sidebar menu (Figma `190:233693`).
 *
 * Title 18/28 semibold, description 14/20 muted, trailing 24px chevron.
 */
export default function SettingsMenuRow({ title, description, onOpen }: SettingsMenuRowProps) {
  return (
    <button type='button' className={styles.menuRow} onClick={onOpen}>
      <span className={styles.menuRowMain}>
        <span className={styles.menuRowTitle}>{title}</span>
        <ChevronRightIcon width={24} height={24} className={styles.menuRowIcon} aria-hidden />
      </span>
      <span className={styles.menuRowDescription}>{description}</span>
    </button>
  );
}
