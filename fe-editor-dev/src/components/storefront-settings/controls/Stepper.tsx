'use client';

import { Minus, Plus } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import styles from '@/styles/storefront-settings/stepper.module.css';

export type StepperVariant = 'plain' | 'bordered';

export interface StepperProps {
  /** Accessible group name, e.g. `Font size`. Not rendered — the owning row shows the label. */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** `bordered` is the modal chrome: full-width field with the buttons at the edges. */
  variant?: StepperVariant;
  isDisabled?: boolean;
}

/**
 * Numeric `− value +` control (design spec §4 Stepper).
 *
 * Fully controlled and bounds-aware: the button at a reached bound is disabled
 * rather than silently clamping, so the limit is discoverable. `role="group"`
 * carries the label so screen readers announce the value in context.
 */
export default function Stepper({
  label,
  value,
  onChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  variant = 'plain',
  isDisabled = false,
}: StepperProps) {
  const atMin = value <= min;
  const atMax = value >= max;

  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  return (
    <fieldset
      aria-label={label}
      className={[
        styles.root,
        variant === 'bordered' && styles.bordered,
        isDisabled && styles.disabled,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <IconButton
        size='24'
        icon={<Minus />}
        aria-label={`Decrease ${label}`}
        isDisabled={isDisabled || atMin}
        onPress={() => onChange(clamp(value - step))}
      />
      <span className={styles.value}>{value}</span>
      <IconButton
        size='24'
        icon={<Plus />}
        aria-label={`Increase ${label}`}
        isDisabled={isDisabled || atMax}
        onPress={() => onChange(clamp(value + step))}
      />
    </fieldset>
  );
}
