'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import Slider from '@/components/system/Slider/Slider';
import FontSizeStepper from './FontSizeStepper';

interface SliderStepperFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  auto?: boolean;
  onLiveChange: (value: number) => void;
  onLiveChangeEnd: () => void;
  onChange: (value: number) => void;
}

export default function SliderStepperField({
  label,
  value,
  min,
  max,
  auto = false,
  onLiveChange,
  onLiveChangeEnd,
  onChange,
}: SliderStepperFieldProps): React.ReactElement {
  const isDragging = useRef(false);
  const [localValue, setLocalValue] = useState(value);

  if (!isDragging.current && localValue !== value) {
    setLocalValue(value);
  }

  return (
    <div className='flex flex-col gap-1'>
      <span className='t12-medium text-(--content-neutral-medium)'>{label}</span>
      <div className='flex items-center gap-2.5'>
        <Slider
          aria-label={label}
          minValue={min}
          maxValue={max}
          value={auto ? max : localValue}
          isDisabled={auto}
          onChange={(next) => {
            const nextValue = Array.isArray(next) ? next[0] : next;
            isDragging.current = true;
            setLocalValue(nextValue);
            onLiveChange(nextValue);
          }}
          onChangeEnd={() => {
            isDragging.current = false;
            onLiveChangeEnd();
          }}
          showOutput={false}
          className='min-w-0 flex-1'
        />
        <FontSizeStepper
          label={label}
          value={localValue}
          auto={auto}
          min={min}
          max={max}
          onChange={onChange}
        />
      </div>
    </div>
  );
}
