'use client';

import Image from 'next/image';
import type { OptionValue } from '@makeit-pod/core/personalization/options/types';
import {
  getOptionValueLabel,
  getVisibleOptionValues,
} from '@makeit-pod/core/personalization/options/options';
import { swatchColorOf } from '@/lib/campaign/optionSwatches';
import SwatchButton from '../SwatchButton';
import { useValueThumbnail } from '../LayoutTileThumbnails';
import type { PreviewFieldProps } from '../types';

/** The item's picture; without one, the colour the option keeps for it. */
function SwatchThumbnail({ item, color }: { item: OptionValue; color: string | null }) {
  const thumbnail = useValueThumbnail(item);
  if (thumbnail) {
    return (
      <Image src={thumbnail} width={48} height={48} alt='' className='size-full object-contain' />
    );
  }
  return color ? (
    <span
      data-testid='swatch-color'
      aria-hidden='true'
      className='size-full rounded-md'
      style={{ backgroundColor: color }}
    />
  ) : null;
}

export default function SwatchPreviewField({ option, value, onChange }: PreviewFieldProps) {
  const values = getVisibleOptionValues(option);
  const isText = option.type === 'text_swatch';

  return (
    <div className='flex w-full flex-wrap gap-3'>
      {values.map((item, index) => {
        const label = getOptionValueLabel(item, index);
        return (
          <SwatchButton
            key={item.id}
            label={label}
            isSelected={item.id === value.valueId}
            onPress={() => onChange({ valueId: item.id })}
          >
            {isText ? (
              <span
                className='w-full truncate text-center text-(--content-neutral-medium) t24-semibold'
                style={{ fontFamily: option.settings.displayFont }}
              >
                {label}
              </span>
            ) : (
              <SwatchThumbnail item={item} color={swatchColorOf(option, item)} />
            )}
          </SwatchButton>
        );
      })}
    </div>
  );
}
