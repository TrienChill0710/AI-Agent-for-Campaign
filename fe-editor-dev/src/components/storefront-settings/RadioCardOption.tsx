'use client';

import { Radio } from '@/components/system/RadioGroup/RadioGroup';
import styles from '@/styles/StorefrontSettings.module.css';

export interface RadioCardOptionProps {
  value: string;
  title: string;
  /** Supporting copy. Omit for the compact, label-only chip form. */
  description?: string;
  /** Stretch to the container width (preview-style cards) vs hug (zoom chips). */
  isBlock?: boolean;
  isDisabled?: boolean;
  /**
   * Raised while the pointer is over this option, so the preview can outline
   * the element the option governs. Omitted by sections with no preview
   * counterpart, which then keep their plain hover behaviour.
   */
  onHoverChange?: (isHovered: boolean) => void;
  /**
   * `light` — T16/Regular title over a T12 description (Cart page, Figma
   * `608:74956`). Defaults to the Product page's semibold card.
   */
  variant?: 'default' | 'light';
}

/**
 * Card-styled radio option: bordered box wrapping the system Radio indicator
 * plus a title and optional description. Selection styling is driven by
 * react-aria's `data-selected` attribute rather than JS.
 */
export default function RadioCardOption({
  value,
  title,
  description,
  isBlock = false,
  isDisabled = false,
  onHoverChange,
  variant = 'default',
}: RadioCardOptionProps) {
  const className = [
    styles.radioCard,
    isBlock && styles.radioCardBlock,
    !description && styles.radioCardCompact,
    variant === 'light' && styles.radioCardLight,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Radio
      value={value}
      className={className}
      isDisabled={isDisabled}
      /* Pointer *enter/leave* rather than over/out: they do not fire again as
         the pointer crosses the radio indicator and label inside, so the
         preview outline stays steady instead of flickering. Focus mirrors it
         so the cue also reaches keyboard users arrowing through the group. */
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <span className={styles.radioCardText}>
        <span className={styles.radioCardTitle}>{title}</span>
        {description && <span className={styles.radioCardDescription}>{description}</span>}
      </span>
    </Radio>
  );
}
