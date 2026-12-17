'use client';

import { Pipette } from 'lucide-react';
import { type CSSProperties, useCallback, useEffect, useState } from 'react';
import type { Color } from 'react-aria-components';
import {
  ColorArea,
  ColorSlider,
  ColorThumb,
  Dialog,
  DialogTrigger,
  Popover,
  parseColor,
  Button as RACButton,
  ColorPicker as RACColorPicker,
  SliderTrack,
} from 'react-aria-components';
import styles from '@/styles/system/ColorPicker.module.css';

// ── Types ──────────────────────────────────────────────────────────────

/** Minimal shape of the native EyeDropper API — not yet in TS's DOM lib. */
interface EyeDropperInstance {
  open: () => Promise<{ sRGBHex: string }>;
}

export interface ColorPickerProps {
  /**
   * Id of the element labelling this picker. Names the trigger through
   * `aria-labelledby`, so a picker whose swatch shows no text is still
   * announced by the field it belongs to.
   */
  labelId?: string;
  value: string;
  onChange: (color: string) => void;
  presetColors?: string[];
  showText?: boolean;
  disabled?: boolean;
  className?: string;
  /**
   * Heading above the preset grid, e.g. `Recently used`. Omitted by default so
   * existing call sites render unchanged.
   */
  swatchLabel?: string;
  /**
   * Lay the preset grid out in a fixed column count instead of the default
   * wrapping flow. Opt-in: callers that omit it keep the wrapping layout.
   */
  swatchColumns?: number;
  /**
   * Offer the native eyedropper. Rendered only when the browser supports the
   * `EyeDropper` API, so an unsupported browser shows no dead control.
   */
  showEyedropper?: boolean;
}

const DEFAULT_PRESET_COLORS = [
  '#FFFFFF',
  '#000000',
  '#F5222D',
  '#FA8C16',
  '#FADB14',
  '#52C41A',
  '#13C2C2',
  '#1890FF',
  '#722ED1',
  '#C4915E',
  '#EB2F96',
  '#FFE7BA',
  '#FFF1B8',
  '#D9F7BE',
  '#B5F5EC',
  '#BAE0FF',
];

// ── Component ──────────────────────────────────────────────────────────
export default function ColorPicker({
  labelId,
  value,
  onChange,
  presetColors = DEFAULT_PRESET_COLORS,
  showText = true,
  disabled = false,
  className,
  swatchLabel,
  swatchColumns,
  showEyedropper = false,
}: ColorPickerProps) {
  const [color, setColor] = useState<Color>(() => {
    try {
      return parseColor(value).toFormat('hsb');
    } catch {
      return parseColor('#000000').toFormat('hsb');
    }
  });

  const [hexInput, setHexInput] = useState(value.toUpperCase());

  // Sync external value changes
  useEffect(() => {
    try {
      const parsed = parseColor(value).toFormat('hsb');
      setColor(parsed);
      setHexInput(value.toUpperCase());
    } catch {
      // ignore invalid values
    }
  }, [value]);

  const handleColorChange = useCallback(
    (newColor: Color) => {
      setColor(newColor);
      const hex = newColor.toString('hex');
      setHexInput(hex.toUpperCase());
      onChange(hex);
    },
    [onChange],
  );

  const handleHexSubmit = useCallback(() => {
    const hex = hexInput.startsWith('#') ? hexInput : `#${hexInput}`;
    try {
      const parsed = parseColor(hex).toFormat('hsb');
      setColor(parsed);
      onChange(parsed.toString('hex'));
    } catch {
      // Reset to current color if invalid
      setHexInput(color.toString('hex').toUpperCase());
    }
  }, [hexInput, color, onChange]);

  const handlePresetClick = useCallback(
    (presetHex: string) => {
      try {
        const parsed = parseColor(presetHex).toFormat('hsb');
        setColor(parsed);
        setHexInput(presetHex.toUpperCase());
        onChange(presetHex);
      } catch {
        // ignore
      }
    },
    [onChange],
  );

  /**
   * Native eyedropper. Feature-detected at call time rather than on mount so
   * SSR and the first client render agree on the markup.
   */
  const handleEyedropper = useCallback(async () => {
    const EyeDropperCtor = (globalThis as { EyeDropper?: new () => EyeDropperInstance }).EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const { sRGBHex } = await new EyeDropperCtor().open();
      handlePresetClick(sRGBHex);
    } catch {
      // The user dismissed the picker — nothing to do.
    }
  }, [handlePresetClick]);

  const hasEyedropper = showEyedropper && typeof window !== 'undefined' && 'EyeDropper' in window;

  const currentHex = color.toString('hex').toUpperCase();

  return (
    <RACColorPicker value={color} onChange={handleColorChange}>
      <DialogTrigger>
        {/* Must be react-aria's Button, not a plain <button> — DialogTrigger
            wraps its child in a PressResponder and warns when the child is not
            pressable. */}
        <RACButton
          className={[styles.trigger, className].filter(Boolean).join(' ')}
          isDisabled={disabled}
          aria-labelledby={labelId}
        >
          <span className={styles.swatch} style={{ backgroundColor: currentHex }} />
          {showText && <span className={styles.hexText}>{currentHex}</span>}
        </RACButton>

        <Popover placement='bottom start' className={styles.popover}>
          <Dialog className='outline-none'>
            <ColorArea
              colorSpace='hsb'
              xChannel='saturation'
              yChannel='brightness'
              className={styles.colorArea}
            >
              <ColorThumb className={styles.colorAreaThumb} />
            </ColorArea>

            <ColorSlider channel='hue' colorSpace='hsb' className={styles.hueSlider}>
              <SliderTrack className={styles.hueTrack}>
                <ColorThumb className={styles.hueThumb} />
              </SliderTrack>
            </ColorSlider>

            <div className={styles.hexInput}>
              <span className={styles.hexLabel}>HEX</span>
              <input
                aria-label='HEX'
                className={styles.hexField}
                value={hexInput}
                onChange={(e) => setHexInput(e.target.value)}
                onBlur={handleHexSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleHexSubmit();
                }}
                maxLength={7}
              />
            </div>

            {hasEyedropper && (
              <button
                type='button'
                className={styles.eyedropper}
                onClick={handleEyedropper}
                aria-label='Pick a color from the screen'
              >
                <Pipette size={16} aria-hidden />
              </button>
            )}

            {swatchLabel && <span className={styles.swatchLabel}>{swatchLabel}</span>}

            {presetColors.length > 0 && (
              <div
                className={[styles.presets, swatchColumns ? styles.presetsGrid : '']
                  .filter(Boolean)
                  .join(' ')}
                style={
                  swatchColumns
                    ? ({ '--preset-columns': swatchColumns } as CSSProperties)
                    : undefined
                }
              >
                {/* Keyed by index as well as value: a caller's palette is plain
                    data and may repeat a colour, which would otherwise collide
                    on a value-only key and drop a swatch. */}
                {presetColors.map((preset, index) => (
                  <button
                    type='button'
                    key={`${preset}-${index}`}
                    className={[
                      styles.presetSwatch,
                      preset.toUpperCase() === currentHex ? styles.presetSwatchActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{ backgroundColor: preset }}
                    onClick={() => handlePresetClick(preset)}
                    aria-label={`Select color ${preset}`}
                  />
                ))}
              </div>
            )}
          </Dialog>
        </Popover>
      </DialogTrigger>
    </RACColorPicker>
  );
}
