'use client';

import { Minus, Plus } from 'lucide-react';
import type React from 'react';
import { useCallback, useRef } from 'react';
import Button from '@/components/system/Button/Button';
import Slider, { type SliderTone } from '@/components/system/Slider/Slider';
import { toast } from '@/components/system/Toast/Toast';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import { SKEW_MAX, SKEW_MIN } from '@makeit-pod/core/mockup/model/defaults';
import { SKEW_PRESET_OPTIONS } from '@/constants/editor.constants';
interface SkewValues {
  horizontalSkew: number;
  verticalSkew: number;
}

interface SkewPanelProps {
  isOpen: boolean;
  values: SkewValues;
  selectedPresetIndex: number | null;
  onChange: (values: SkewValues) => void;
  onSelectPreset: (presetIndex: number) => void;
  onClearPreset: () => void;
  onReset: () => void;
  onCommitSession: () => void;
}

const combinedAngle = (h: number, v: number) => Math.abs(h) + Math.abs(v);

const combinedTone = (h: number, v: number): SliderTone => {
  const c = combinedAngle(h, v);
  if (c >= 60) return 'danger';
  if (c >= 50) return 'amber';
  return 'primary';
};

interface SkewSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onChangeEnd: () => void;
  min: number;
  max: number;
  tone: SliderTone;
  hint?: string;
}

const SkewSlider: React.FC<SkewSliderProps> = ({
  label,
  value,
  onChange,
  onChangeEnd,
  min,
  max,
  tone,
  hint,
}) => {
  const handleSliderChange = (v: number | number[]) => {
    onChange(Array.isArray(v) ? v[0] : v);
  };

  // Resize ghi lại skew dưới dạng số thực, nút +/- và ô số vẫn chạy theo độ nguyên.
  const rounded = Math.round(value);

  const decrement = () => {
    onChange(Math.max(min, rounded - 1));
    onChangeEnd();
  };
  const increment = () => {
    onChange(Math.min(max, rounded + 1));
    onChangeEnd();
  };

  return (
    <div className='flex flex-col gap-1'>
      <span className='t12-medium text-(--content-neutral-medium)'>{label}</span>
      <div className='flex items-center gap-2.5'>
        <Slider
          aria-label={label}
          value={value}
          onChange={handleSliderChange}
          onChangeEnd={onChangeEnd}
          minValue={min}
          maxValue={max}
          showOutput={false}
          className='min-w-0 flex-1'
          tone={tone}
        />
        <div className='flex h-9 w-22.5 shrink-0 items-center justify-between rounded-xl border border-(--border-neutral-light) p-1.75'>
          <button
            type='button'
            onClick={decrement}
            disabled={value <= min}
            aria-label={`Decrease ${label}`}
            className='flex size-5 cursor-pointer items-center justify-center transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40'
          >
            <Minus size={16} className='text-(--content-neutral-strong)' />
          </button>
          <span className='t12-regular flex-1 text-center text-(--content-neutral-strong)'>
            {rounded}
          </span>
          <button
            type='button'
            onClick={increment}
            disabled={value >= max}
            aria-label={`Increase ${label}`}
            className='flex size-5 cursor-pointer items-center justify-center transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40'
          >
            <Plus size={16} className='text-(--content-neutral-strong)' />
          </button>
        </div>
      </div>
      {hint ? (
        <p className='t-legacy-11 text-(--content-neutral-medium) leading-3.5'>{hint}</p>
      ) : null}
    </div>
  );
};

export const SkewPanel: React.FC<SkewPanelProps> = ({
  isOpen,
  values,
  selectedPresetIndex,
  onChange,
  onSelectPreset,
  onClearPreset,
  onReset,
  onCommitSession,
}) => {
  const highWarnShownRef = useRef(false);

  const checkCombinedWarn = useCallback((h: number, v: number) => {
    const c = combinedAngle(h, v);
    if (c >= 60 && !highWarnShownRef.current) {
      highWarnShownRef.current = true;
      toast.warn('Skew angle is very high — print area may appear distorted.');
    }
    if (c < 60) {
      highWarnShownRef.current = false;
    }
  }, []);

  const handleHorizontalChange = (value: number) => {
    onClearPreset();
    onChange({ ...values, horizontalSkew: value });
    checkCombinedWarn(value, values.verticalSkew);
  };

  const handleVerticalChange = (value: number) => {
    onClearPreset();
    onChange({ ...values, verticalSkew: value });
    checkCombinedWarn(values.horizontalSkew, value);
  };

  const handlePresetClick = (presetIndex: number) => {
    const p = SKEW_PRESET_OPTIONS[presetIndex];
    if (!p) return;
    onSelectPreset(presetIndex);
    onChange({ horizontalSkew: p.horizontal, verticalSkew: p.vertical });
    checkCombinedWarn(p.horizontal, p.vertical);
    onCommitSession();
  };

  const hTone = combinedTone(values.horizontalSkew, values.verticalSkew);
  const vTone = combinedTone(values.horizontalSkew, values.verticalSkew);
  const isResetDisabled = values.horizontalSkew === 0 && values.verticalSkew === 0;
  const hHint =
    combinedAngle(values.horizontalSkew, values.verticalSkew) >= 50 &&
    combinedAngle(values.horizontalSkew, values.verticalSkew) < 60
      ? 'Approaching max skew angle'
      : undefined;

  if (!isOpen) return null;

  return (
    <div className='flex flex-col gap-6'>
      <SkewSlider
        label='Horizontal'
        value={values.horizontalSkew}
        onChange={handleHorizontalChange}
        onChangeEnd={onCommitSession}
        min={SKEW_MIN}
        max={SKEW_MAX}
        tone={hTone}
        hint={hHint}
      />

      <SkewSlider
        label='Vertical'
        value={values.verticalSkew}
        onChange={handleVerticalChange}
        onChangeEnd={onCommitSession}
        min={SKEW_MIN}
        max={SKEW_MAX}
        tone={vTone}
      />

      <div className='flex flex-col gap-3'>
        <span className='t12-medium text-(--content-neutral-medium)'>Preset</span>
        <div className='grid grid-cols-3 gap-3'>
          {SKEW_PRESET_OPTIONS.map((preset) => {
            const IconComponent = preset.icon;
            const isActive = selectedPresetIndex === preset.id;
            return (
              <Tooltip key={preset.id} content={preset.name} placement='top'>
                <Button
                  variant='outline'
                  color='neutral'
                  size='small'
                  onPress={() => handlePresetClick(preset.id)}
                  className={`h-12! w-full rounded-xl! p-0! ${
                    isActive
                      ? 'border-(--content-primary-default)! bg-(--background-primary-subtle)!'
                      : ''
                  }`}
                >
                  <IconComponent />
                </Button>
              </Tooltip>
            );
          })}
        </div>
      </div>

      <div className='flex justify-center'>
        <button
          type='button'
          disabled={isResetDisabled}
          onClick={() => {
            onReset();
            onCommitSession();
          }}
          className='t12-medium cursor-pointer rounded-xl p-0.5 text-(--content-neutral-medium) transition-opacity hover:opacity-70 disabled:cursor-default disabled:opacity-40 disabled:hover:opacity-40'
        >
          Reset
        </button>
      </div>
    </div>
  );
};
