'use client';

import type React from 'react';
import { TEXT_FONT_SIZE_MAX, TEXT_SCALE_SIZE_MIN } from '@/constants/artworkEditor.constants';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { LabeledTextInput } from '@/components/common/LabeledTextInput';
import Toggle from '@/components/system/Toggle/Toggle';
import {
  isMixed,
  type Mixed,
  mixedNumberProps,
  mixedTextProps,
} from '@/components/artwork/editor/panels/shared/mixed';

const labelClass = 't12-medium text-(--content-neutral-medium)';

function optionalSizeProps(value: number | undefined | Mixed) {
  if (isMixed(value)) return mixedNumberProps(value);
  return value === undefined ? { value: null, placeholder: 'Auto' } : { value };
}

export interface TextBoxOptionsProps {
  scaleText: boolean;
  minSize: number | undefined | Mixed;
  maxSize: number | undefined | Mixed;
  onScaleTextChange: (enabled: boolean) => void;
  onMinSizeChange: (value: number | undefined) => void;
  onMaxSizeChange: (value: number | undefined) => void;
  showPrefixSurfix?: boolean;
  prefixSurfixEnabled?: boolean | Mixed;
  prefixValue?: string | Mixed;
  surfixValue?: string | Mixed;
  onPrefixSurfixEnabledChange?: (enabled: boolean) => void;
  onPrefixChange?: (value: string) => void;
  onSurfixChange?: (value: string) => void;
  className?: string;
}

export default function TextBoxOptions({
  scaleText,
  minSize,
  maxSize,
  onScaleTextChange,
  onMinSizeChange,
  onMaxSizeChange,
  showPrefixSurfix = false,
  prefixSurfixEnabled = false,
  prefixValue = '',
  surfixValue = '',
  onPrefixSurfixEnabledChange,
  onPrefixChange,
  onSurfixChange,
  className,
}: TextBoxOptionsProps): React.ReactElement {
  return (
    <div
      className={`flex flex-col gap-4 rounded-xl bg-(--background-neutral-light) px-4 py-2 ${className ?? ''}`}
    >
      {showPrefixSurfix && (
        <div className='flex flex-col gap-2'>
          <div className='flex items-center justify-between'>
            <span
              className={
                prefixSurfixEnabled === true
                  ? 't12-medium text-(--content-primary-default)'
                  : labelClass
              }
            >
              Add prefix, surfix
            </span>
            <Toggle
              aria-label='Add prefix, surfix'
              isSelected={prefixSurfixEnabled === true}
              onChange={onPrefixSurfixEnabledChange}
            />
          </div>

          {prefixSurfixEnabled === true && (
            <>
              <div className='flex items-center gap-2'>
                <span className={`${labelClass} w-14 shrink-0`}>Prefix</span>
                <LabeledTextInput
                  aria-label='Prefix'
                  className='bg-(--background-common-inverse)'
                  placeholder='Enter prefix'
                  {...mixedTextProps(prefixValue)}
                  onChange={(value) => onPrefixChange?.(value)}
                />
              </div>
              <div className='flex items-center gap-2'>
                <span className={`${labelClass} w-14 shrink-0`}>Surfix</span>
                <LabeledTextInput
                  aria-label='Surfix'
                  className='bg-(--background-common-inverse)'
                  placeholder='Enter surfix'
                  {...mixedTextProps(surfixValue)}
                  onChange={(value) => onSurfixChange?.(value)}
                />
              </div>
            </>
          )}
        </div>
      )}

      <div className='flex flex-col gap-2'>
        <div className='flex items-center justify-between'>
          <span className={scaleText ? 't12-medium text-(--content-primary-default)' : labelClass}>
            Scale text to fit the box
          </span>
          <Toggle
            aria-label='Scale text to fit the box'
            isSelected={scaleText}
            onChange={onScaleTextChange}
          />
        </div>

        {scaleText && (
          <>
            <div className='flex items-center gap-2'>
              <span className={`${labelClass} w-14 shrink-0`}>Min size</span>
              <LabeledNumberInput
                aria-label='Min size'
                suffix='px'
                integerOnly
                className='bg-(--background-common-inverse)'
                {...optionalSizeProps(minSize)}
                allowEmpty
                onChange={onMinSizeChange}
                onClear={minSize === undefined ? undefined : () => onMinSizeChange(undefined)}
                min={TEXT_SCALE_SIZE_MIN}
                max={TEXT_FONT_SIZE_MAX}
              />
            </div>
            <div className='flex items-center gap-2'>
              <span className={`${labelClass} w-14 shrink-0`}>Max size</span>
              <LabeledNumberInput
                aria-label='Max size'
                suffix='px'
                integerOnly
                className='bg-(--background-common-inverse)'
                {...optionalSizeProps(maxSize)}
                allowEmpty
                onChange={onMaxSizeChange}
                onClear={maxSize === undefined ? undefined : () => onMaxSizeChange(undefined)}
                min={TEXT_SCALE_SIZE_MIN}
                max={TEXT_FONT_SIZE_MAX}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
