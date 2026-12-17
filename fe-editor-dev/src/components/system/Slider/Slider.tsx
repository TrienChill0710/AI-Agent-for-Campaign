import type { SliderProps as RACSliderProps } from 'react-aria-components';
import {
  Label,
  Slider as RACSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
} from 'react-aria-components';
import styles from '@/styles/system/Slider.module.css';

export type SliderTone = 'primary' | 'amber' | 'danger';

export interface SliderProps extends Omit<RACSliderProps, 'className'> {
  label?: string;
  showOutput?: boolean;
  unit?: string;
  className?: string;
  tone?: SliderTone;
  /**
   * Renders the slider as a non-interactive display of its value, keeping the
   * full-strength fill rather than the dimmed disabled look. React Aria's
   * Slider has no read-only state, so this is `isDisabled` plus styling that
   * undoes the dimming — use it when the value is shown, not chosen.
   */
  isReadOnly?: boolean;
}

const TONE_STYLES: Record<SliderTone, { fill: string; thumbBorder: string }> = {
  primary: { fill: '', thumbBorder: '' },
  amber: { fill: '#f59e0b', thumbBorder: '#f59e0b' },
  danger: { fill: '#ef4444', thumbBorder: '#ef4444' },
};

export default function Slider({
  label,
  showOutput = true,
  unit,
  className,
  tone = 'primary',
  isReadOnly = false,
  ...props
}: SliderProps) {
  const t = TONE_STYLES[tone];
  const fillStyle = tone === 'primary' ? undefined : { background: t.fill };
  const thumbStyle =
    tone === 'primary' ? undefined : { borderColor: t.thumbBorder, borderWidth: 2 };
  const ariaLabel = props['aria-label'];
  const ariaLabelledBy = props['aria-labelledby'];
  const fallbackAriaLabel = !label && !ariaLabel && !ariaLabelledBy ? unit || 'Slider' : undefined;

  return (
    <RACSlider
      {...props}
      // After the spread so a read-only slider can never be left interactive
      // by a caller that also passed `isDisabled={false}`.
      isDisabled={isReadOnly || props.isDisabled}
      aria-label={ariaLabel ?? fallbackAriaLabel}
      className={[styles.root, isReadOnly && styles.readonly, className].filter(Boolean).join(' ')}
    >
      {(label || showOutput) && (
        <div className={styles.header}>
          {label && <Label className={styles.label}>{label}</Label>}
          {showOutput && (
            <SliderOutput className={styles.output}>
              {({ state }) => `${Math.round(state.getThumbValue(0))}${unit || ''}`}
            </SliderOutput>
          )}
        </div>
      )}
      <SliderTrack className={styles.track}>
        {({ state }) => (
          <>
            <div
              className={styles.fill}
              style={{ width: `${state.getThumbPercent(0) * 100}%`, ...fillStyle }}
            />
            <SliderThumb className={styles.thumb} style={thumbStyle} />
          </>
        )}
      </SliderTrack>
    </RACSlider>
  );
}
