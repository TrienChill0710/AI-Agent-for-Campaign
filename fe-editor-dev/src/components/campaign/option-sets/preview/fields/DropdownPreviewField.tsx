'use client';

import classNames from 'classnames';
import Image from 'next/image';
import { type Key, ListBoxItem as RACListBoxItem } from 'react-aria-components';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { PREVIEW_PLACEHOLDER } from '@/constants/campaign.constants';
import {
  getOptionValueLabel,
  getVisibleOptionValues,
} from '@makeit-pod/core/personalization/options/options';
import type { OptionValue } from '@makeit-pod/core/personalization/options/types';
import styles from '../../../Campaign.module.css';
import { previewFieldBorderClass } from '../previewStyles';
import { useValueThumbnail } from '../LayoutTileThumbnails';
import type { PreviewFieldProps } from '../types';

const SWATCH_ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 outline-none transition-colors';

function SwatchThumb({ value, size }: { value: OptionValue; size: number }) {
  const thumbnail = useValueThumbnail(value);
  return (
    <span
      className='flex shrink-0 items-center justify-center rounded bg-(--background-common-surface) p-1'
      style={{ width: size, height: size }}
    >
      {thumbnail && (
        <Image
          src={thumbnail}
          width={size}
          height={size}
          alt=''
          className='size-full object-contain'
        />
      )}
    </span>
  );
}

export default function DropdownPreviewField({
  option,
  value,
  isActive,
  onChange,
}: PreviewFieldProps) {
  const values = getVisibleOptionValues(option);
  const isSwatch = option.type === 'dropdown_swatch';
  const selectedIndex = values.findIndex((item) => item.id === value.valueId);
  const selected = selectedIndex >= 0 ? values[selectedIndex] : null;

  return (
    <Select
      aria-label={option.label}
      className={classNames(styles.previewSelect, 'w-full! min-w-0!')}
      triggerClassName={classNames(
        styles.previewTrigger,
        'h-10! gap-3! rounded-lg! p-3!',
        previewFieldBorderClass(isActive),
      )}
      valueClassName='t12-regular!'
      placeholderClassName='t12-regular!'
      chevronClassName='text-(--content-neutral-strong)!'
      placeholder={option.settings.placeholder || PREVIEW_PLACEHOLDER}
      selectedKey={value.valueId}
      onSelectionChange={(key: Key | null) =>
        onChange({ valueId: key === null ? null : String(key) })
      }
      renderValue={
        isSwatch && selected
          ? () => (
              <span className='flex items-center gap-2'>
                <SwatchThumb value={selected} size={24} />
                <span className='truncate'>{getOptionValueLabel(selected, selectedIndex)}</span>
              </span>
            )
          : undefined
      }
    >
      {values.map((item, index) => {
        const label = getOptionValueLabel(item, index);
        if (!isSwatch) {
          return (
            <SelectItem key={item.id} id={item.id} textValue={label}>
              {label}
            </SelectItem>
          );
        }
        return (
          <RACListBoxItem
            key={item.id}
            id={item.id}
            textValue={label}
            className={({ isSelected, isHovered }) =>
              classNames(
                SWATCH_ITEM_CLASS,
                isSelected
                  ? 'bg-(--background-common-canvas) text-(--content-primary-strong) t14-semibold'
                  : 'text-(--content-neutral-medium) t14-medium',
                isHovered && !isSelected && 'bg-(--background-common-canvas)',
              )
            }
          >
            <SwatchThumb value={item} size={32} />
            <span className='min-w-0 flex-1 truncate'>{label}</span>
          </RACListBoxItem>
        );
      })}
    </Select>
  );
}
