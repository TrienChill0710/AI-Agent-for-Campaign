'use client';

import { useId, useState } from 'react';
import RadioGroup from '@/components/system/RadioGroup/RadioGroup';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import Slider from '@/components/system/Slider/Slider';
import Text from '@/components/system/Text/Text';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import ColorInputRow from '@/components/storefront-settings/controls/ColorInputRow';
import IconRadioCard from '@/components/storefront-settings/controls/IconRadioCard';
import { SwatchSize, SwatchType } from '@/enums/storefront-settings.enum';
import shellStyles from '@/styles/storefront-settings/settings-shell.module.css';
import sharedStyles from '@/styles/StorefrontSettings.module.css';
import styles from '@/styles/storefront-settings/swatch-styles.module.css';

/** Swatch footprint bounds (design spec §5.2 — 16–64 pixels). */
export const SWATCH_SIZE_MIN = 16;
export const SWATCH_SIZE_MAX = 64;

/** Clamp + round to the valid swatch-size range. Single source of truth for both controls. */
export function clampSwatchSize(value: number): number {
  return Math.min(SWATCH_SIZE_MAX, Math.max(SWATCH_SIZE_MIN, Math.round(value)));
}

/**
 * Figma draws these as plain bordered boxes differing only in corner radius
 * (`184:151569`), not as icon glyphs — so they are CSS shapes here rather than
 * an approximate lucide stand-in. Radii are verbatim: sharp / 100px / 6px.
 */
const SWATCH_TYPE_OPTIONS: ReadonlyArray<{
  value: SwatchType;
  label: string;
  shapeClass: string;
}> = [
  { value: SwatchType.SQUARE, label: 'Square', shapeClass: styles.shapeSquare },
  { value: SwatchType.CIRCLE, label: 'Circle', shapeClass: styles.shapeCircle },
  { value: SwatchType.ROUND, label: 'Round', shapeClass: styles.shapeRound },
];

const SWATCH_SIZE_ITEMS = [
  { id: SwatchSize.SMALL, label: 'Small' },
  { id: SwatchSize.MEDIUM, label: 'Medium' },
  { id: SwatchSize.LARGE, label: 'Large' },
  { id: SwatchSize.CUSTOM, label: 'Custom' },
];

export interface SwatchStylesSectionProps {
  swatchType: SwatchType;
  onSwatchTypeChange: (value: SwatchType) => void;
  swatchSize: SwatchSize;
  onSwatchSizeChange: (value: SwatchSize) => void;
  swatchCustomSize: number;
  onSwatchCustomSizeChange: (value: number) => void;
  /** True only when `swatchSize` is `CUSTOM` (design spec §5.2). */
  isSwatchCustomSizeAvailable: boolean;
  selectionColor: string;
  onSelectionColorChange: (value: string) => void;
  /** Selection-colour alpha in percent, as stored on the wire. */
  selectionOpacity: number;
  onSelectionOpacityChange: (value: number) => void;
  /**
   * Raised while one of this section's properties is hovered or focused — the
   * preview's swatch chips are outlined for as long as it is `true`.
   *
   * Scoped to the property rows, not the header: the title and caret only
   * collapse the group, so hovering them says nothing about the preview.
   */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * "Swatch option" — type grid, size segmented control with a dependent custom
 * size (typed numeric field + full-width slider sharing one clamped setter),
 * and check mark color (design spec §5.2, Figma `336:66781`).
 */
export default function SwatchStylesSection({
  swatchType,
  onSwatchTypeChange,
  swatchSize,
  onSwatchSizeChange,
  swatchCustomSize,
  onSwatchCustomSizeChange,
  isSwatchCustomSizeAvailable,
  selectionColor,
  onSelectionColorChange,
  selectionOpacity,
  onSelectionOpacityChange,
  onHoverChange,
}: SwatchStylesSectionProps) {
  const typeHeadingId = useId();
  const customSizeFieldId = useId();
  const [isExpanded, setIsExpanded] = useState(true);
  /* Uncommitted keystrokes live here so a partial entry ("1", "") stays
     editable; `swatchCustomSize` stays the clamped source of truth. */
  const [customSizeDraft, setCustomSizeDraft] = useState(String(swatchCustomSize));

  return (
    <div className={sharedStyles.optionGroup}>
      <CollapsibleSectionHeader
        title='Swatch option'
        isExpanded={isExpanded}
        /* Collapsing unmounts the hovered rows, which fires no pointerleave — so
           the outline would stay painted for rows that are gone. */
        onToggleExpanded={() => {
          onHoverChange?.(false);
          setIsExpanded((prev) => !prev);
        }}
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        {/* `display: contents`, so this catches the hover for every property row
           at once without altering the section's column layout. See
           `OptionFormSection` for why pointerEnter/Leave rather than
           mouseOver/Out. */}
        <div
          className={shellStyles.hoverGroup}
          onPointerEnter={() => onHoverChange?.(true)}
          onPointerLeave={() => onHoverChange?.(false)}
          onFocus={() => onHoverChange?.(true)}
          onBlur={() => onHoverChange?.(false)}
        >
          <Text as='h3' size='14' weight='semibold' id={typeHeadingId}>
            Type
          </Text>
          <RadioGroup
            aria-labelledby={typeHeadingId}
            value={swatchType}
            onChange={(next) => onSwatchTypeChange(next as SwatchType)}
            className={styles.typeGrid}
          >
            {SWATCH_TYPE_OPTIONS.map((option) => (
              <IconRadioCard
                key={option.value}
                value={option.value}
                label={option.label}
                icon={<span className={option.shapeClass} aria-hidden />}
              />
            ))}
          </RadioGroup>

          <div className={styles.sizeGroup}>
            <Text as='h3' size='14' weight='semibold'>
              Size
            </Text>
            <SegmentedTab
              items={SWATCH_SIZE_ITEMS}
              aria-label='Size'
              fullWidth
              selectedKey={swatchSize}
              onSelectionChange={(key) => onSwatchSizeChange(key as SwatchSize)}
            />

            <CollapsibleSectionBody isExpanded={isSwatchCustomSizeAvailable}>
              <div className={styles.customSize}>
                {/* Label + typed field share a row; helper sits under the label
                    and the slider spans full width (Figma `336:66781`). */}
                <div className={styles.customSizeRow}>
                  <div className={styles.customSizeLabelGroup}>
                    <label className={styles.customSizeLabel} htmlFor={customSizeFieldId}>
                      Custom size
                    </label>
                    <span className={styles.customSizeHelper}>
                      Enter a whole number between {SWATCH_SIZE_MIN} and {SWATCH_SIZE_MAX} pixels.
                    </span>
                  </div>
                  <div className={styles.customSizeField}>
                    <input
                      id={customSizeFieldId}
                      type='number'
                      className={styles.customSizeInput}
                      value={customSizeDraft}
                      min={SWATCH_SIZE_MIN}
                      max={SWATCH_SIZE_MAX}
                      step={1}
                      /* Commit on blur, not per-keystroke: clamping while typing
                         would rewrite "1" to "16" before the second digit lands. */
                      onChange={(event) => setCustomSizeDraft(event.target.value)}
                      onBlur={() => {
                        /* `Number('')` is 0, not NaN — an emptied field must fall
                           back to the committed value, not clamp up to the min. */
                        const trimmed = customSizeDraft.trim();
                        const parsed = trimmed === '' ? Number.NaN : Number(trimmed);
                        const next = Number.isFinite(parsed)
                          ? clampSwatchSize(parsed)
                          : swatchCustomSize;
                        setCustomSizeDraft(String(next));
                        if (next !== swatchCustomSize) onSwatchCustomSizeChange(next);
                      }}
                    />
                    <span className={styles.customSizeUnit}>px</span>
                  </div>
                </div>

                <Slider
                  aria-label='Custom size'
                  className={styles.customSizeSlider}
                  value={swatchCustomSize}
                  onChange={(next) => {
                    const clamped = clampSwatchSize(next as number);
                    setCustomSizeDraft(String(clamped));
                    onSwatchCustomSizeChange(clamped);
                  }}
                  minValue={SWATCH_SIZE_MIN}
                  maxValue={SWATCH_SIZE_MAX}
                  step={1}
                  showOutput={false}
                />

                <div className={styles.customSizeRail}>
                  <span>{`${SWATCH_SIZE_MIN} px`}</span>
                  <span>{`${SWATCH_SIZE_MAX} px`}</span>
                </div>
              </div>
            </CollapsibleSectionBody>
          </div>

          <ColorInputRow
            label='Check mark color'
            value={selectionColor}
            onChange={onSelectionColorChange}
            opacity={selectionOpacity}
            onOpacityChange={onSelectionOpacityChange}
          />
        </div>
      </CollapsibleSectionBody>
    </div>
  );
}
