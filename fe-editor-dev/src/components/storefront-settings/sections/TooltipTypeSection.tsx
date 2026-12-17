'use client';

import { useState } from 'react';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import TextField from '@/components/system/TextField/TextField';
import { TooltipType } from '@/enums/storefront-settings.enum';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import shellStyles from '@/styles/storefront-settings/settings-shell.module.css';
import styles from '@/styles/StorefrontSettings.module.css';

const TOOLTIP_TYPE_ITEMS = [
  { id: TooltipType.NONE, label: 'No tooltip' },
  { id: TooltipType.OPTION_VALUE, label: 'Option value' },
  { id: TooltipType.CUSTOM_TEXT, label: 'Custom text' },
];

export interface TooltipTypeSectionProps {
  tooltipType: TooltipType;
  onTooltipTypeChange: (value: TooltipType) => void;
  tooltipPlaceholder: string;
  onTooltipPlaceholderChange: (value: string) => void;
  /** True only when `tooltipType` is `CUSTOM_TEXT` (design spec §5.2). */
  isTooltipPlaceholderAvailable: boolean;
  /**
   * Raised while this section's controls are hovered or focused — the preview's
   * `Select type` swatches are outlined for as long as it is `true`.
   *
   * Scoped to the controls, not the header: the title and caret only collapse
   * the group, so hovering them says nothing about the preview.
   */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * "Tooltip type" — segmented control plus a dependent placeholder text field
 * (design spec §5.2).
 */
export default function TooltipTypeSection({
  tooltipType,
  onTooltipTypeChange,
  tooltipPlaceholder,
  onTooltipPlaceholderChange,
  isTooltipPlaceholderAvailable,
  onHoverChange,
}: TooltipTypeSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Tooltip type'
        isExpanded={isExpanded}
        /* Collapsing unmounts the hovered controls, which fires no pointerleave —
           so the outline would stay painted for rows that are gone. */
        onToggleExpanded={() => {
          onHoverChange?.(false);
          setIsExpanded((prev) => !prev);
        }}
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        {/* `display: contents`, so this catches the hover for both controls at
           once without altering the section's column layout. See
           `OptionFormSection` for why pointerEnter/Leave rather than
           mouseOver/Out. */}
        <div
          className={shellStyles.hoverGroup}
          onPointerEnter={() => onHoverChange?.(true)}
          onPointerLeave={() => onHoverChange?.(false)}
          onFocus={() => onHoverChange?.(true)}
          onBlur={() => onHoverChange?.(false)}
        >
          <SegmentedTab
            items={TOOLTIP_TYPE_ITEMS}
            aria-label='Tooltip type'
            fullWidth
            selectedKey={tooltipType}
            onSelectionChange={(key) => onTooltipTypeChange(key as TooltipType)}
          />

          <CollapsibleSectionBody isExpanded={isTooltipPlaceholderAvailable}>
            <TextField
              label='Placeholder'
              placeholder='Enter tooltip text'
              description='Custom tooltip text shown when hovering swatch options.'
              value={tooltipPlaceholder}
              onChange={onTooltipPlaceholderChange}
            />
          </CollapsibleSectionBody>
        </div>
      </CollapsibleSectionBody>
    </div>
  );
}
