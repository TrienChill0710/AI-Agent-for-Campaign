'use client';

import { useId } from 'react';
import styles from '@/styles/storefront-settings/inline-personalize-form.module.css';
import PersonalizeChipTooltip from './PersonalizeChipTooltip';

export interface PersonalizeChipOption {
  /** Identifies the choice; also the chip's text when no `image` is given. */
  value: string;
  /** Swatch artwork. With it the chip shows the image instead of the label. */
  image?: string;
  /** Accessible name, required for an image chip whose value is not readable. */
  label?: string;
}

export interface PersonalizeChipRowProps {
  heading: string;
  options: readonly PersonalizeChipOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  /**
   * Traces every chip in the row with the rotating gradient border while the
   * `Swatch option` section is hovered.
   */
  isHighlighted?: boolean;
  /**
   * Shape and footprint from `Swatch option > Type` / `Size`, via
   * `swatchStyleToCss`. Inline because it is merchant-authored: the chip's
   * resting stylesheet radius is the fallback when no settings are passed.
   */
  chipStyle?: React.CSSProperties;
  /**
   * Custom tooltip shown while a shopper hovers a chip, from `Tooltip type >
   * Placeholder` via `resolveSwatchTooltipText`. Omitted when the storefront
   * shows no tooltip — the chips then carry no trigger at all, rather than one
   * that opens an empty bubble.
   */
  tooltipText?: string | null;
}

/**
 * One exclusive-choice row in the buyer's form — the size chips and the pattern
 * swatches (Figma `184:131511` and `184:131449`).
 *
 * A `radiogroup` rather than a row of buttons: only one option applies at a
 * time, and the role is what carries that to assistive tech. The selection is
 * marked by border colour alone, at the resting 1.5px width, so choosing never
 * shifts the row's layout.
 */
export default function PersonalizeChipRow({
  heading,
  options,
  selected,
  onSelect,
  isHighlighted = false,
  chipStyle,
  tooltipText,
}: PersonalizeChipRowProps) {
  /* Shared by the row's inputs, which is what makes them one radio group and
     gives arrow-key navigation between them. */
  const groupName = useId();
  /* Swatch chips inset their artwork; text chips centre a label. */
  const isSwatchRow = options.some((option) => option.image);

  return (
    <>
      <span className={styles.inlineFieldLabel}>{heading}</span>
      {/* Real radio inputs inside labels rather than buttons carrying
          `role=radio`: the native control brings the exclusive semantics and
          the arrow-key roving focus with it, and the visible chip is the
          label's own styling. */}
      <fieldset className={isSwatchRow ? styles.swatchRow : styles.sizeRow}>
        <legend className='sr-only'>{heading}</legend>
        {options.map((option) => {
          const isSelected = selected === option.value;

          const chip = (
            <label
              key={option.value}
              /* The gradient replaces the selected border rather than stacking
                 on it: both paint the same 1.5px edge, and a selected chip under
                 the highlight would otherwise show the flat primary colour on
                 top of the gradient. Selection stays legible — the row is a
                 radiogroup, so the checked input still carries it. */
              className={[
                option.image ? styles.patternSwatch : styles.sizeChip,
                isSelected && !isHighlighted && styles.chipSelected,
                isHighlighted && styles.chipHighlighted,
              ]
                .filter(Boolean)
                .join(' ')}
              style={chipStyle}
              data-highlighted={isHighlighted ? 'true' : undefined}
            >
              <input
                type='radio'
                className='sr-only'
                name={groupName}
                value={option.value}
                checked={isSelected}
                onChange={() => onSelect(option.value)}
                aria-label={option.label}
              />
              {option.image ? (
                <img src={option.image} alt='' className={styles.patternSwatchImage} />
              ) : (
                option.value
              )}
            </label>
          );

          /* No tooltip configured — the chip stands alone rather than being
             wrapped in a trigger that could never open. */
          if (!tooltipText) return chip;

          return (
            <PersonalizeChipTooltip key={option.value} text={tooltipText}>
              {chip}
            </PersonalizeChipTooltip>
          );
        })}
      </fieldset>
    </>
  );
}
