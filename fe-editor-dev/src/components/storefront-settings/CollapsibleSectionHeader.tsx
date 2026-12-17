'use client';

import ChevronDownIcon from '@/assets/icons/chevron-down-20.svg';
import type { ReactNode } from 'react';
import Toggle from '@/components/system/Toggle/Toggle';
import styles from '@/styles/StorefrontSettings.module.css';

export interface CollapsibleSectionHeaderProps {
  /** Row label, e.g. `How personalization opens`. */
  title: string;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  /**
   * Section-level enable switch shown at the right. Omit both to render the
   * caret and label only — some sections in the design have no switch.
   */
  isEnabled?: boolean;
  onEnabledChange?: (isEnabled: boolean) => void;
  /**
   * Interactive control shown between the title and the caret — the device
   * scope select. It sits *outside* the disclosure button: nesting a button
   * inside a button is invalid, and clicking it must not collapse the section.
   */
  scopeControl?: ReactNode;
  /** Id placed on the title, so a sibling group can be `aria-labelledby` it. */
  titleId?: string;
}

/**
 * A collapsible settings row: caret, label, and an optional section switch
 * (Figma header container 79:11174).
 *
 * Distinct from `SectionHeader`, which is the larger card title. The caret and
 * the switch are separate controls — clicking the label must not flip the
 * switch, so the switch sits outside the disclosure button.
 */
export default function CollapsibleSectionHeader({
  title,
  isExpanded,
  onToggleExpanded,
  isEnabled,
  onEnabledChange,
  scopeControl,
  titleId,
}: CollapsibleSectionHeaderProps) {
  const hasSwitch = isEnabled !== undefined && onEnabledChange !== undefined;

  return (
    <div className={styles.collapsibleHeader}>
      <button
        type='button'
        className={styles.collapsibleTitleButton}
        aria-expanded={isExpanded}
        onClick={onToggleExpanded}
      >
        <h3 className={styles.collapsibleTitle} id={titleId}>
          {title}
        </h3>
      </button>

      {scopeControl}

      <button
        type='button'
        className={styles.collapsibleCaretButton}
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${title}`}
        onClick={onToggleExpanded}
      >
        <ChevronDownIcon
          width={20}
          height={20}
          className={[styles.collapsibleCaret, !isExpanded && styles.collapsibleCaretClosed]
            .filter(Boolean)
            .join(' ')}
          aria-hidden
        />
      </button>

      {hasSwitch && (
        <Toggle aria-label={`Enable ${title}`} isSelected={isEnabled} onChange={onEnabledChange} />
      )}
    </div>
  );
}
