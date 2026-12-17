'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import Slider from '@/components/system/Slider/Slider';
import {
  isMixed,
  type Mixed,
  mixedNumberProps,
} from '@/components/artwork/editor/panels/shared/mixed';
import styles from './SliderInputField.module.css';

const MIXED_PLACEHOLDER = '--';

interface SliderInputFieldProps {
  label: string;
  value: number | Mixed;
  onChange: (value: number) => void;
  onChangeEnd?: () => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  allowNegative?: boolean;
  revertWhenEmpty?: boolean;
  variant?: 'field' | 'section';
  compact?: boolean;
  tight?: boolean;
  className?: string;
}

export function SliderInputField({
  label,
  value,
  onChange,
  onChangeEnd,
  min = 0,
  max = 100,
  step = 1,
  unit,
  allowNegative = false,
  revertWhenEmpty = false,
  variant = 'field',
  compact = false,
  tight = false,
  className,
}: SliderInputFieldProps): React.ReactElement {
  const isSection = variant === 'section';
  const isDragging = useRef(false);
  const mixed = isMixed(value);
  const shownValue = mixed ? (min + max) / 2 : value;
  const [localValue, setLocalValue] = useState(shownValue);

  if (!isDragging.current && localValue !== shownValue) {
    setLocalValue(shownValue);
  }

  const handleSliderChange = useCallback(
    (next: number | number[]) => {
      isDragging.current = true;
      const val = Array.isArray(next) ? next[0] : next;
      setLocalValue(val);
      onChange(val);
    },
    [onChange],
  );

  const handleSliderEnd = useCallback(
    (final: number | number[]) => {
      if (mixed && !isDragging.current) onChange(Array.isArray(final) ? final[0] : final);
      isDragging.current = false;
      onChangeEnd?.();
    },
    [mixed, onChange, onChangeEnd],
  );

  const handleInputChange = useCallback(
    (next: number) => {
      setLocalValue(next);
      onChange(next);
      onChangeEnd?.();
    },
    [onChange, onChangeEnd],
  );

  return (
    <div
      className={['flex flex-col', isSection ? 'gap-2' : 'gap-1', className]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        className={`${isSection ? 't12-semibold' : 't12-medium'} text-(--content-neutral-medium)`}
      >
        {label}
      </span>
      <div
        className={`${tight ? styles.tightRow : ''} flex items-center ${isSection ? 'gap-4' : 'gap-2.5'}`}
      >
        <Slider
          aria-label={label}
          minValue={min}
          maxValue={max}
          step={step}
          value={localValue}
          onChange={handleSliderChange}
          onChangeEnd={handleSliderEnd}
          showOutput={false}
          className={tight ? styles.slider : 'min-w-0 flex-1'}
        />
        <LabeledNumberInput
          aria-label={`${label} value`}
          {...mixedNumberProps(mixed ? value : localValue, MIXED_PLACEHOLDER)}
          onChange={handleInputChange}
          min={min}
          max={max}
          integerOnly={step >= 1}
          allowNegative={allowNegative}
          revertWhenEmpty={revertWhenEmpty}
          suffix={mixed ? undefined : unit}
          commitOnBlur
          suffixInline={tight}
          className={`${tight ? 'w-12.5! justify-center! gap-0! px-1!' : `${compact ? 'w-11.25!' : 'w-14!'} px-2!`} flex-none!`}
        />
      </div>
    </div>
  );
}
