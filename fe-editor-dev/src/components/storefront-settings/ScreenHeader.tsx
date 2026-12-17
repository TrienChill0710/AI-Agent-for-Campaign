'use client';

import ChevronLeftIcon from '@/assets/icons/chevron-left.svg';
import styles from '@/styles/storefront-settings/settings-shell.module.css';

export interface ScreenHeaderProps {
  /** Screen name, e.g. `Option styles`. Doubles as the back control's name. */
  title: string;
  onBack: () => void;
}

/**
 * Drill-in screen header: back chevron + title (Figma `106:34717`).
 *
 * The chevron and the title are one control — the whole header is the back
 * affordance in the design, so a single button carries both rather than
 * placing an icon-only button next to inert text.
 */
export default function ScreenHeader({ title, onBack }: ScreenHeaderProps) {
  return (
    <div className={styles.screenHeader}>
      <button type='button' className={styles.screenBack} onClick={onBack}>
        <ChevronLeftIcon width={24} height={24} className={styles.screenBackIcon} aria-hidden />
        <h2 className={styles.screenTitle}>{title}</h2>
      </button>
    </div>
  );
}
