'use client';

import { type ReactNode, useId } from 'react';
import Toggle from '@/components/system/Toggle/Toggle';
import styles from '@/styles/StorefrontSettings.module.css';

export type SettingRowVariant = 'plain' | 'filled';

export interface SettingRowProps {
  label: string;
  /** Supporting copy rendered under the row. */
  helper?: string;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  variant?: SettingRowVariant;
  isDisabled?: boolean;
  /**
   * Decorative 20px glyph before the label. Purely visual — the row's
   * accessible name stays the label, so pass an `aria-hidden` icon.
   */
  leadingIcon?: ReactNode;
  /**
   * Raised while the pointer is over this row, so the preview can outline the
   * element the row governs. Omitted by rows with no preview counterpart,
   * which then keep their plain hover behaviour.
   */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * A labelled toggle row.
 *
 * The visible label is a sibling of the switch rather than a wrapping <label>,
 * so the Toggle carries `aria-label` to keep an accessible name.
 */
export default function SettingRow({
  label,
  helper,
  isSelected,
  onChange,
  variant = 'plain',
  isDisabled = false,
  leadingIcon,
  onHoverChange,
}: SettingRowProps) {
  const helperId = useId();
  const className = [
    styles.row,
    variant === 'filled' && styles.rowFilled,
    isDisabled && styles.rowDisabled,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={className}
      /* Pointer *enter/leave* rather than over/out: they do not fire again as
         the pointer crosses the icon, label and toggle inside, so the preview
         outline stays steady instead of flickering. Focus mirrors it so the
         cue also reaches keyboard users tabbing through the rows. */
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <div className={styles.rowMain}>
        <span className={styles.rowLabelGroup}>
          {leadingIcon && (
            <span className={styles.rowLeadingIcon} aria-hidden>
              {leadingIcon}
            </span>
          )}
          <span className={styles.rowLabel}>{label}</span>
        </span>
        <Toggle
          aria-label={label}
          aria-describedby={helper ? helperId : undefined}
          isSelected={isSelected}
          onChange={onChange}
          isDisabled={isDisabled}
        />
      </div>
      {helper && (
        <span className={styles.rowHelper} id={helperId}>
          {helper}
        </span>
      )}
    </div>
  );
}
