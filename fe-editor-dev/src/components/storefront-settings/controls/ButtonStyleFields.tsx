'use client';

import { BorderWidthMode, CornerRadiusMode } from '@/enums/storefront-settings.enum';
import {
  isButtonBorderWidthAvailable,
  isButtonCornerRadiusAvailable,
} from '@/types/storefront-settings-availability';
import type {
  ButtonColorOpacity,
  ButtonStyle,
  ButtonStyleField,
} from '@/types/storefront-settings.types';
import styles from '@/styles/storefront-settings/button-style-fields.module.css';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import ColorInputRow from './ColorInputRow';
import LabelledSlider from './LabelledSlider';
import Stepper from './Stepper';

// ── Copy (spec §5.3 / §5.4 — identical for both button instances) ──────
const BORDER_WIDTH_MIN = 1;
const BORDER_WIDTH_MAX = 8;
/**
 * States the rail bounds above. The Figma copy reads "between 0 and 8",
 * which contradicts the `1`–`8` rail it labels; the helper follows the rail
 * so the stated range matches what the control actually accepts.
 */
const BORDER_WIDTH_HELPER = `Enter a whole number between ${BORDER_WIDTH_MIN} and ${BORDER_WIDTH_MAX} pixels.`;
/** Caption above both custom-size controls (Figma `79:17890`). */
const CUSTOM_SIZE_LABEL = 'Custom size';
const CORNER_RADIUS_MIN = 0;
const CORNER_RADIUS_MAX = 9999;
/** No stepper bounds given in the spec for font size; chosen and documented here. */
const FONT_SIZE_MIN = 8;
const FONT_SIZE_MAX = 72;

const BORDER_WIDTH_MODE_OPTIONS = [
  { id: BorderWidthMode.NONE, label: 'None' },
  { id: BorderWidthMode.CUSTOM, label: 'Custom' },
];

const CORNER_RADIUS_MODE_OPTIONS = [
  { id: CornerRadiusMode.SQUARE, label: 'Square' },
  { id: CornerRadiusMode.ROUNDED, label: 'Rounded' },
  { id: CornerRadiusMode.PILL, label: 'Pill' },
  { id: CornerRadiusMode.CUSTOM, label: 'Custom' },
];

export interface ButtonStyleFieldsProps {
  value: ButtonStyle;
  /** One field write; see `ButtonStyleField` for why it is a union, not a generic. */
  onChange: (...args: ButtonStyleField) => void;
  /**
   * The three colour alphas for the device in scope, as stored on the wire.
   * Held separately from `value` because the editor keeps a bare hex per colour
   * while the API nests `{hex, opacity}`.
   */
  opacities: ButtonColorOpacity;
  onOpacityChange: (field: keyof ButtonColorOpacity, value: number) => void;
  /**
   * Owning button, e.g. `Share button` / `Personalized button`. Prefixes
   * every control's accessible name so two mounted instances (this tab's
   * Share button and the CTA screen's Personalized button, phase 08) stay
   * individually addressable to screen readers.
   */
  label: string;
}

/**
 * The six-control button style block shared by "Share button style"
 * (spec §5.3) and "Personalized button style" (spec §5.4).
 *
 * Agnostic of which button it styles: reads only `value`/`onChange`/`label`,
 * never `StorefrontSettings` or a target discriminator. Never mutates —
 * every field writes through `onChange`, which the caller wires to an
 * immutable, per-target updater.
 */
export default function ButtonStyleFields({
  value,
  onChange,
  opacities,
  onOpacityChange,
  label,
}: ButtonStyleFieldsProps) {
  const borderWidthAvailable = isButtonBorderWidthAvailable(value);
  const cornerRadiusAvailable = isButtonCornerRadiusAvailable(value);

  return (
    <div className={styles.root}>
      <ColorInputRow
        label='Background color'
        accessibleLabel={`${label} background color`}
        value={value.backgroundColor}
        onChange={(next) => onChange('backgroundColor', next)}
        opacity={opacities.background}
        onOpacityChange={(next) => onOpacityChange('background', next)}
      />

      <ColorInputRow
        label='Border color'
        accessibleLabel={`${label} border color`}
        value={value.borderColor}
        onChange={(next) => onChange('borderColor', next)}
        opacity={opacities.border}
        onOpacityChange={(next) => onOpacityChange('border', next)}
      />

      <div className={styles.modeBlock}>
        {/* Visible text is the design's; the hidden prefix names the owning
            button so the two mounted instances stay distinct to screen
            readers. `aria-label` cannot do this — a plain span has no role. */}
        <span className={styles.modeLabel}>
          <span className='sr-only'>{`${label} — `}</span>
          Border width
        </span>
        <SegmentedTab
          aria-label={`${label} border width mode`}
          items={BORDER_WIDTH_MODE_OPTIONS}
          selectedKey={value.borderWidthMode}
          onSelectionChange={(next) => onChange('borderWidthMode', next as BorderWidthMode)}
        />
        {borderWidthAvailable && (
          <LabelledSlider
            label={`${label} border width`}
            caption={CUSTOM_SIZE_LABEL}
            helper={BORDER_WIDTH_HELPER}
            value={value.borderWidth}
            onChange={(next) => onChange('borderWidth', next)}
            min={BORDER_WIDTH_MIN}
            max={BORDER_WIDTH_MAX}
            unit='px'
          />
        )}
      </div>

      <div className={styles.modeBlock}>
        <span className={styles.modeLabel}>
          <span className='sr-only'>{`${label} — `}</span>
          Corner radius
        </span>
        <SegmentedTab
          aria-label={`${label} corner radius mode`}
          items={CORNER_RADIUS_MODE_OPTIONS}
          selectedKey={value.cornerRadiusMode}
          onSelectionChange={(next) => onChange('cornerRadiusMode', next as CornerRadiusMode)}
        />
        {cornerRadiusAvailable && (
          <div className={styles.radiusCustom}>
            <span className={styles.customSizeLabel}>{CUSTOM_SIZE_LABEL}</span>
            <input
              type='number'
              aria-label={`${label} corner radius`}
              className={styles.radiusCustomField}
              value={value.cornerRadius}
              min={CORNER_RADIUS_MIN}
              max={CORNER_RADIUS_MAX}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (Number.isFinite(next)) {
                  onChange(
                    'cornerRadius',
                    Math.round(Math.min(CORNER_RADIUS_MAX, Math.max(CORNER_RADIUS_MIN, next))),
                  );
                }
              }}
            />
            <span className={styles.radiusCustomUnit}>px</span>
          </div>
        )}
      </div>

      {/* Text color sits above Font size, per the design (`277:121702`). */}
      <ColorInputRow
        label='Text color'
        accessibleLabel={`${label} text color`}
        value={value.textColor}
        onChange={(next) => onChange('textColor', next)}
        opacity={opacities.text}
        onOpacityChange={(next) => onOpacityChange('text', next)}
      />

      {/* Label stacked above a full-width bordered stepper, matching the color
          rows above it (Figma `190:187546`) — not a label/control side-by-side
          row. */}
      <div className={styles.fontSizeBlock}>
        <span className={styles.fontSizeLabel}>
          <span className='sr-only'>{`${label} — `}</span>
          Font size
        </span>
        <Stepper
          label={`${label} font size`}
          value={value.fontSize}
          onChange={(next) => onChange('fontSize', next)}
          min={FONT_SIZE_MIN}
          max={FONT_SIZE_MAX}
          variant='bordered'
        />
      </div>
    </div>
  );
}
