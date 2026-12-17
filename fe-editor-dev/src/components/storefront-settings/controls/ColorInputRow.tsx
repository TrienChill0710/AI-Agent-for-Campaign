'use client';

import { useEffect, useId, useState } from 'react';
import ColorPicker from '@/components/system/ColorPicker/ColorPicker';
import styles from '@/styles/storefront-settings/color-input-row.module.css';

/**
 * Recent-colour palette from the design's picker popover (spec §7.1).
 *
 * Entries must stay distinct: the picker keys each swatch by its hex value, so
 * a repeated colour both duplicates a React key and offers the same swatch
 * twice. `#556B2F` was previously listed at both index 1 and index 14.
 */
const RECENT_COLORS = [
  '#8FA31E',
  '#556B2F',
  '#C3B1E1',
  '#EB2F96',
  '#FA8C16',
  '#800020',
  '#8B5A2B',
  '#4A3728',
  '#FF00FF',
  '#C08081',
  '#915F6D',
  '#6E6A7C',
  '#6A7BA2',
  '#FFDAB9',
  '#2F4F4F',
  '#FFFDD0',
];

/** Uppercase 6-digit form; falls back to the raw value when unparseable. */
function normalizeHex(value: string): string {
  const hex = value.startsWith('#') ? value.slice(1) : value;
  return /^[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : hex;
}

/** Wire range for a colour alpha, in percent. */
const OPACITY_MIN = 0;
const OPACITY_MAX = 100;

/**
 * Clamps a typed alpha into `0`–`100`.
 *
 * Returns `null` for anything that is not a number the merchant actually
 * entered, so the caller leaves the committed value alone rather than writing a
 * bogus one — clearing the field to retype must not dirty the draft or wipe the
 * stored alpha.
 *
 * The blank check is explicit because `Number('')` is `0`, not `NaN`: relying on
 * `Number.isFinite` alone would commit an empty field as a fully transparent
 * colour.
 */
function parseOpacity(raw: string): number | null {
  if (raw.trim() === '') return null;
  const next = Number(raw);
  if (!Number.isFinite(next)) return null;
  return Math.round(Math.min(OPACITY_MAX, Math.max(OPACITY_MIN, next)));
}

export interface ColorInputRowProps {
  /** Visible field label, e.g. `Background color`. */
  label: string;
  /**
   * Accessible name, when it must differ from the visible `label`. Two
   * instances of this row can be mounted at once (the Personalized and the
   * Share button), and the design gives both the same visible text — so the
   * owning button is disambiguated for screen readers here instead.
   */
  accessibleLabel?: string;
  /** Hex colour, `#RRGGBB`. */
  value: string;
  onChange: (value: string) => void;
  /**
   * Colour alpha in percent (`0`–`100`), as stored on the wire.
   *
   * Every storefront colour carries one, so this is the real saved value — not
   * a placeholder. Pass `onOpacityChange` alongside it to make it editable;
   * omitting the handler renders the value read-only, which is still correct
   * because it is the merchant's actual alpha.
   */
  opacity?: number;
  onOpacityChange?: (value: number) => void;
  isDisabled?: boolean;
}

/**
 * Labelled colour field: swatch trigger + hex read-out + opacity percentage
 * (design spec §4 Color input row).
 *
 * The swatch is `system/ColorPicker` with its text suppressed — the picker owns
 * its own popover, so this row composes rather than re-wraps it. The hex string
 * is only ever rendered as text and handed to the picker; it never becomes CSS
 * outside the validated boundary in `lib/storefront-settings/`.
 */
export default function ColorInputRow({
  label,
  accessibleLabel,
  value,
  onChange,
  opacity = OPACITY_MAX,
  onOpacityChange,
  isDisabled = false,
}: ColorInputRowProps) {
  const hex = normalizeHex(value);
  const isOpacityEditable = onOpacityChange !== undefined;

  /* The field is buffered so the merchant can clear it and retype: binding the
     input straight to `opacity` would force an empty field back to a number
     mid-edit. Committed on each valid keystroke, so the preview still tracks. */
  const [opacityDraft, setOpacityDraft] = useState(String(opacity));

  /* Re-syncs when the committed value changes underneath a mounted row — a save
     re-seeds the draft from the server, which can return a different alpha.
     (Switching device scope remounts the row, so that case needs no sync.) */
  useEffect(() => {
    setOpacityDraft(String(opacity));
  }, [opacity]);
  /*
    Generated, not derived from the label: `aria-labelledby` is a
    space-separated list of ids, so a label-derived id like
    `Personalized button background color-label` is parsed as four ids that
    resolve to nothing, leaving the picker with no accessible name. `useId`
    also keeps the two mounted rows distinct without relying on their text.
  */
  const labelId = useId();

  return (
    <div className={styles.root}>
      {/* The hidden prefix, not `aria-label`, carries the owning button: a
          plain span has no role, so `aria-label` on it is ignored. Referenced
          by the picker through `labelId`, so it reads the qualified name. */}
      <span className={styles.label} id={labelId}>
        {accessibleLabel && <span className='sr-only'>{`${accessibleLabel} — `}</span>}
        {label}
      </span>

      <div className={[styles.field, isDisabled && styles.disabled].filter(Boolean).join(' ')}>
        <ColorPicker
          labelId={labelId}
          value={value}
          onChange={onChange}
          showText={false}
          disabled={isDisabled}
          className={styles.swatchTrigger}
          presetColors={RECENT_COLORS}
          swatchLabel='Recently used'
          swatchColumns={8}
          showEyedropper
        />

        <span className={styles.hex}>
          <span className={styles.hash}>#</span>
          {hex}
        </span>

        <span className={styles.divider} aria-hidden />

        {/* The merchant's real saved alpha — an input where a handler makes it
            editable, plain text otherwise. Never a hardcoded number: showing
            `100` beside a colour stored at 40 misreports saved data. */}
        <span className={styles.opacity}>
          {isOpacityEditable ? (
            <input
              type='number'
              inputMode='numeric'
              aria-label={`${accessibleLabel ?? label} opacity, percent`}
              className={styles.opacityField}
              value={opacityDraft}
              min={OPACITY_MIN}
              max={OPACITY_MAX}
              disabled={isDisabled}
              onChange={(event) => {
                setOpacityDraft(event.target.value);
                const next = parseOpacity(event.target.value);
                if (next !== null) onOpacityChange(next);
              }}
              /* Restores the committed value so a field left empty does not
                 read as `0` once focus moves on. */
              onBlur={() => setOpacityDraft(String(opacity))}
            />
          ) : (
            <span className={styles.opacityValue}>{opacity}</span>
          )}
          <span className={styles.percent}>%</span>
        </span>
      </div>
    </div>
  );
}
