'use client';

import { useState } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import ColorInputRow from '@/components/storefront-settings/controls/ColorInputRow';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import { CornerRadiusMode } from '@/enums/storefront-settings.enum';
import fieldStyles from '@/styles/storefront-settings/button-style-fields.module.css';
import shellStyles from '@/styles/storefront-settings/settings-shell.module.css';
import styles from '@/styles/StorefrontSettings.module.css';

const CORNER_RADIUS_MIN = 0;
const CORNER_RADIUS_MAX = 9999;

const CORNER_RADIUS_MODE_OPTIONS = [
  { id: CornerRadiusMode.SQUARE, label: 'Square' },
  { id: CornerRadiusMode.ROUNDED, label: 'Rounded' },
  { id: CornerRadiusMode.PILL, label: 'Pill' },
  { id: CornerRadiusMode.CUSTOM, label: 'Custom' },
];

export interface OptionFormSectionProps {
  backgroundColor: string;
  onBackgroundColorChange: (value: string) => void;
  /** Background alpha in percent, as stored on the wire. */
  backgroundOpacity: number;
  onBackgroundOpacityChange: (value: number) => void;
  borderColor: string;
  onBorderColorChange: (value: string) => void;
  /** Border alpha in percent, as stored on the wire. */
  borderOpacity: number;
  onBorderOpacityChange: (value: number) => void;
  cornerRadiusMode: CornerRadiusMode;
  onCornerRadiusModeChange: (value: CornerRadiusMode) => void;
  cornerRadius: number;
  onCornerRadiusChange: (value: number) => void;
  /**
   * Raised while one of the three surface properties below is hovered or
   * focused — the preview's option form is outlined for as long as it is
   * `true`, so the merchant can see which element they are about to restyle.
   *
   * Scoped to the property rows, not the whole section: the header's title and
   * caret only collapse the group, so hovering them announces nothing about the
   * preview.
   */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * "Option form" — surface styling for the personalization form
 * (Figma `184:129322`, section 1).
 *
 * Unlike the button-style block this has no border-width or font controls, so
 * it composes the shared primitives rather than reusing `ButtonStyleFields`.
 */
export default function OptionFormSection({
  backgroundColor,
  onBackgroundColorChange,
  backgroundOpacity,
  onBackgroundOpacityChange,
  borderColor,
  onBorderColorChange,
  borderOpacity,
  onBorderOpacityChange,
  cornerRadiusMode,
  onCornerRadiusModeChange,
  cornerRadius,
  onCornerRadiusChange,
  onHoverChange,
}: OptionFormSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  /* Collapsing unmounts the hovered rows, which fires no pointerleave — so the
     preview outline would stay painted for rows that are gone. */
  const toggleExpanded = () => {
    onHoverChange?.(false);
    setIsExpanded((prev) => !prev);
  };

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Option form'
        isExpanded={isExpanded}
        onToggleExpanded={toggleExpanded}
      />

      <CollapsibleSectionBody isExpanded={isExpanded}>
        {/* `display: contents`, so this wrapper catches the hover for all three
           rows at once without altering the section's own column layout.

           `pointerEnter`/`Leave` rather than `mouseOver`/`Out`: the latter fire
           per descendant, so moving from the colour row to the radius block
           would flicker the outline off and on. Focus is included so the
           highlight follows keyboard navigation, matching the CTA rows. */}
        <div
          className={shellStyles.hoverGroup}
          onPointerEnter={() => onHoverChange?.(true)}
          onPointerLeave={() => onHoverChange?.(false)}
          onFocus={() => onHoverChange?.(true)}
          onBlur={() => onHoverChange?.(false)}
        >
          <ColorInputRow
            label='Background color'
            value={backgroundColor}
            onChange={onBackgroundColorChange}
            opacity={backgroundOpacity}
            onOpacityChange={onBackgroundOpacityChange}
          />

          <ColorInputRow
            label='Border color'
            value={borderColor}
            onChange={onBorderColorChange}
            opacity={borderOpacity}
            onOpacityChange={onBorderOpacityChange}
          />

          <div className={fieldStyles.modeBlock}>
            <span className={fieldStyles.modeLabel}>Corner radius</span>
            <SegmentedTab
              aria-label='Option form corner radius mode'
              items={CORNER_RADIUS_MODE_OPTIONS}
              selectedKey={cornerRadiusMode}
              onSelectionChange={(next) => onCornerRadiusModeChange(next as CornerRadiusMode)}
            />
            <CollapsibleSectionBody isExpanded={cornerRadiusMode === CornerRadiusMode.CUSTOM}>
              <div className={fieldStyles.radiusCustom}>
                {/* Trailing space is verbatim from Figma (`79:17890`). */}
                <span className={fieldStyles.modeLabel}>Custom size </span>
                <input
                  type='number'
                  aria-label='Option form corner radius'
                  className={fieldStyles.radiusCustomField}
                  value={cornerRadius}
                  min={CORNER_RADIUS_MIN}
                  max={CORNER_RADIUS_MAX}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isFinite(next)) {
                      onCornerRadiusChange(
                        Math.round(Math.min(CORNER_RADIUS_MAX, Math.max(CORNER_RADIUS_MIN, next))),
                      );
                    }
                  }}
                />
                <span className={fieldStyles.radiusCustomUnit}>px</span>
              </div>
            </CollapsibleSectionBody>
          </div>
        </div>
      </CollapsibleSectionBody>
    </div>
  );
}
