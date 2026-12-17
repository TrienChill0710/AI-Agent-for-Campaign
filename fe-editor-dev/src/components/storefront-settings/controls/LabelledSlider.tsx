'use client';

import Slider from '@/components/system/Slider/Slider';
import styles from '@/styles/storefront-settings/labelled-slider.module.css';

export interface LabelledSliderProps {
  /** Accessible name for the slider, e.g. `Border width`. */
  label: string;
  /**
   * Visible caption beside the numeric field, e.g. `Custom size`. Omit to
   * render the field alone, right-aligned above the rail.
   */
  caption?: string;
  /** Sub-text under `caption`, e.g. the permitted range. Needs `caption`. */
  helper?: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Suffix on the numeric field and rail labels, e.g. `px`. */
  unit?: string;
  isDisabled?: boolean;
}

/**
 * `system/Slider` plus the spec's numeric read-out and min/max rail labels
 * (design spec §4 Slider).
 *
 * The numeric field is display-only. Typed entry is deliberately not offered
 * until a consumer needs it — the stepper and the rail already cover input.
 */
export default function LabelledSlider({
  label,
  caption,
  helper,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  isDisabled = false,
}: LabelledSliderProps) {
  const suffix = unit ? ` ${unit}` : '';

  return (
    <div className={[styles.root, isDisabled && styles.disabled].filter(Boolean).join(' ')}>
      {/* Caption group left, numeric field right — the `Option styles` custom
          size layout (Figma `336:66781`). Without a caption the field keeps
          its original right-aligned position. */}
      <div className={styles.header}>
        {caption && (
          <div className={styles.captionGroup}>
            <span className={styles.caption}>{caption}</span>
            {helper && <span className={styles.helper}>{helper}</span>}
          </div>
        )}
        <output className={styles.field}>
          {value}
          {unit && <span className={styles.unit}>{unit}</span>}
        </output>
      </div>

      <Slider
        aria-label={label}
        className={styles.slider}
        value={value}
        onChange={(next) => onChange(next as number)}
        minValue={min}
        maxValue={max}
        step={step}
        showOutput={false}
        isDisabled={isDisabled}
      />

      <div className={styles.rail}>
        <span>{`${min}${suffix}`}</span>
        <span>{`${max}${suffix}`}</span>
      </div>
    </div>
  );
}
