'use client';

import { useState } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import SettingRow from '@/components/storefront-settings/SettingRow';
import styles from '@/styles/StorefrontSettings.module.css';

/**
 * Verbatim from Figma `190:234346`, including the "scrooling" misspelling —
 * the design is shipped as drawn and the typo is logged for design to correct.
 */
const STICKY_LABEL = 'Keep preview visible while scrooling';

export interface StickyPreviewSectionProps {
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  /** False unless the modal preview is selected — see `isKeepArtworkVisibleAvailable`. */
  isAvailable: boolean;
  /**
   * Raised while the pointer is over this section, so the preview can outline
   * the artwork this section governs.
   */
  onHoverChange?: (isHovered: boolean) => void;
}

/** "Sticky preview" (design spec §5.1). */
export default function StickyPreviewSection({
  isSelected,
  onChange,
  isAvailable,
  onHoverChange,
}: StickyPreviewSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div
      className={styles.optionGroup}
      /* Pointer *enter/leave* rather than over/out: they do not fire again as
         the pointer crosses the toggle and label inside, so the preview
         outline stays steady instead of flickering. Focus mirrors it so the
         cue also reaches keyboard users. */
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <CollapsibleSectionHeader
        title='Sticky preview'
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((prev) => !prev)}
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        <SettingRow
          label={STICKY_LABEL}
          variant='filled'
          isSelected={isSelected}
          onChange={onChange}
          isDisabled={!isAvailable}
        />
      </CollapsibleSectionBody>
    </div>
  );
}
