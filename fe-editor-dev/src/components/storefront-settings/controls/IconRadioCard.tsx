'use client';

import type { ReactNode } from 'react';
import { Radio } from '@/components/system/RadioGroup/RadioGroup';
import styles from '@/styles/storefront-settings/icon-radio-card.module.css';

export interface IconRadioCardProps {
  value: string;
  /** Visible caption under the icon, also the accessible name. */
  label: string;
  /** Rendered at 24 × 24 — pass a lucide icon or an inline SVG glyph. */
  icon: ReactNode;
  isDisabled?: boolean;
}

/**
 * Icon-above-caption radio card (design spec §4 Radio card — icon grid).
 *
 * One grid cell only: the 3-up layout and its gap belong to the consumer's CSS,
 * so the same card works in any column count. Selection styling comes from
 * react-aria's `data-selected` attribute, never from JS.
 */
export default function IconRadioCard({
  value,
  label,
  icon,
  isDisabled = false,
}: IconRadioCardProps) {
  return (
    <Radio value={value} className={styles.card} isDisabled={isDisabled}>
      <span className={styles.icon} aria-hidden>
        {icon}
      </span>
      <span className={styles.caption}>{label}</span>
    </Radio>
  );
}
