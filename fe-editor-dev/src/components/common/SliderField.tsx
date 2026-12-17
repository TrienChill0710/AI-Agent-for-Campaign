'use client';

import { Minus, Plus } from 'lucide-react';
import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import Slider from '@/components/system/Slider/Slider';

interface SliderFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onChangeEnd?: () => void;
  min?: number;
  max?: number;
  unit?: string;
  stepper?: boolean;
  step?: number;
}

export const SliderField: React.FC<SliderFieldProps> = ({
  label,
  value,
  onChange,
  onChangeEnd,
  min = 0,
  max = 100,
  unit = '',
  stepper = false,
  step = 1,
}) => {
  const isDragging = useRef(false);
  const [localValue, setLocalValue] = useState(value);

  if (!isDragging.current && localValue !== value) {
    setLocalValue(value);
  }

  const handleChange = useCallback(
    (newValue: number | number[]) => {
      isDragging.current = true;
      const val = Array.isArray(newValue) ? newValue[0] : newValue;
      setLocalValue(val);
      onChange(val);
    },
    [onChange],
  );

  const handleChangeEnd = useCallback(() => {
    isDragging.current = false;
    onChangeEnd?.();
  }, [onChangeEnd]);

  const handleDecrement = useCallback(() => {
    const newVal = Math.max(min, localValue - step);
    setLocalValue(newVal);
    onChange(newVal);
    onChangeEnd?.();
  }, [localValue, min, step, onChange, onChangeEnd]);

  const handleIncrement = useCallback(() => {
    const newVal = Math.min(max, localValue + step);
    setLocalValue(newVal);
    onChange(newVal);
    onChangeEnd?.();
  }, [localValue, max, step, onChange, onChangeEnd]);

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center justify-between t12-medium text-(--content-neutral-medium)'>
        <span>{label}</span>
        {stepper ? (
          <div className='flex items-center rounded-lg overflow-hidden'>
            <button
              type='button'
              onClick={handleDecrement}
              disabled={localValue <= min}
              className='w-6 h-6 flex items-center justify-center text-(--content-neutral-medium) hover:bg-(--background-neutral-light) transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
            >
              <Minus size={12} />
            </button>
            <div className='w-8 h-6 flex items-center justify-center rounded text-xs font-medium text-(--content-neutral-medium)'>
              {localValue}
              {unit}
            </div>
            <button
              type='button'
              onClick={handleIncrement}
              disabled={localValue >= max}
              className='w-6 h-6 flex items-center justify-center text-(--content-neutral-medium) hover:bg-(--background-neutral-light) transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
            >
              <Plus size={12} />
            </button>
          </div>
        ) : (
          <span>
            {localValue}
            {unit}
          </span>
        )}
      </div>
      <Slider
        aria-label={label}
        minValue={min}
        maxValue={max}
        value={localValue}
        onChange={handleChange}
        onChangeEnd={handleChangeEnd}
        showOutput={false}
        className='w-full!'
      />
    </div>
  );
};
