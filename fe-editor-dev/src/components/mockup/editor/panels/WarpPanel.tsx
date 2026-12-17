'use client';

import type React from 'react';
import { SliderField } from '@/components/common/SliderField';
import { WARP_SLIDERS } from '@/constants/editor.constants';

interface WarpValues {
  strength: number;
  horizontal: number;
  vertical: number;
}

interface WarpPanelProps {
  isOpen: boolean;
  values: WarpValues;
  canReset: boolean;
  onChange: (values: WarpValues) => void;
  onReset: () => void;
  onCommitSession: () => void;
}

export const WarpPanel: React.FC<WarpPanelProps> = ({
  isOpen,
  values,
  canReset,
  onChange,
  onReset,
  onCommitSession,
}) => {
  if (!isOpen) return null;

  const handleChange = (key: keyof WarpValues, value: number) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-center justify-between'>
        <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>Warp</p>
        <button
          type='button'
          disabled={!canReset}
          onClick={() => {
            if (!canReset) return;
            onReset();
            onCommitSession();
          }}
          className='text-xs font-medium text-(--content-primary-default) hover:opacity-80 transition-opacity cursor-pointer disabled:text-(--content-neutral-medium) disabled:opacity-60 disabled:cursor-not-allowed'
        >
          Reset
        </button>
      </div>

      {WARP_SLIDERS.map(({ key, label, min, max, unit }) => (
        <SliderField
          key={key}
          label={label}
          value={values[key]}
          onChange={(value) => handleChange(key, value)}
          onChangeEnd={onCommitSession}
          min={min}
          max={max}
          unit={unit}
          stepper
        />
      ))}
    </div>
  );
};
