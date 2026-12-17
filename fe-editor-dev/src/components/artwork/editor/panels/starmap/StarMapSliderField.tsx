'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import FontSizeStepper from '@/components/artwork/editor/panels/text/FontSizeStepper';
import Slider from '@/components/system/Slider/Slider';

/** The design's slider: #f4f4f5 track running to the field, white thumb. */
const SLIDER_STYLE = {
  '--slider-track-bg': 'var(--background-neutral-light)',
  '--slider-thumb-bg': 'var(--background-common-surface)',
  '--slider-track-inset': '0px',
} as React.CSSProperties;

function PercentField({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}): React.ReactElement {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    const next =
      draft === '' || Number.isNaN(parsed)
        ? value
        : Math.min(max, Math.max(min, Math.round(parsed)));
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <label className='t12-regular flex h-9 shrink-0 cursor-text items-center rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) px-2.75 text-(--content-neutral-medium)'>
      <span className='relative inline-grid'>
        <span aria-hidden='true' className='invisible whitespace-pre'>
          {draft || '0'}
        </span>
        <input
          aria-label={`${label} value`}
          inputMode='numeric'
          value={draft}
          onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, ''))}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className='absolute inset-0 w-full bg-transparent p-0 text-inherit outline-none'
        />
      </span>
      <span>{unit}</span>
    </label>
  );
}

export default function StarMapSliderField({
  label,
  value,
  min = 0,
  max = 100,
  unit = '%',
  stepper = false,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  /** A − n + stepper instead of the typed value (line widths). */
  stepper?: boolean;
  onChange: (value: number) => void;
}): React.ReactElement {
  // Every change re-bakes the whole star map (~150 ms), so a drag only moves the thumb and
  // the number; the layer takes the value once, on release.
  const [dragValue, setDragValue] = useState<number | null>(null);
  const shown = dragValue ?? value;
  const sliderValue = (next: number | number[]) => (Array.isArray(next) ? next[0] : next);

  return (
    <div className='flex flex-col gap-1' style={SLIDER_STYLE}>
      <span className='t12-medium text-(--content-neutral-medium)'>{label}</span>
      <div className='flex items-center gap-2.5'>
        <Slider
          aria-label={label}
          minValue={min}
          maxValue={max}
          step={1}
          value={shown}
          onChange={(next) => setDragValue(sliderValue(next))}
          onChangeEnd={(next) => {
            setDragValue(null);
            const committed = sliderValue(next);
            if (committed !== value) onChange(committed);
          }}
          showOutput={false}
          className='min-w-0 flex-1'
        />
        {stepper ? (
          <FontSizeStepper
            label={label}
            value={shown}
            auto={false}
            min={min}
            max={max}
            compact
            onChange={onChange}
          />
        ) : (
          <PercentField
            label={label}
            value={shown}
            min={min}
            max={max}
            unit={unit}
            onChange={onChange}
          />
        )}
      </div>
    </div>
  );
}
