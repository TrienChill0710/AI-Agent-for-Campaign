'use client';

import Select, { SelectItem } from '@/components/system/Select/Select';
import { OPTION_TYPE_LABELS } from '@/constants/campaign.constants';
import type { OptionType } from '@makeit-pod/core/personalization/options/types';
import { detailSelectProps } from './detailStyles';

interface TypeSelectProps {
  value: OptionType;
  onChange: (type: OptionType) => void;
  isDisabled?: boolean;
  types?: readonly OptionType[];
}

export default function TypeSelect({ value, onChange, isDisabled, types }: TypeSelectProps) {
  const items = Object.entries(OPTION_TYPE_LABELS).filter(
    ([key]) => !types || types.includes(key as OptionType),
  );
  return (
    <Select
      label='Type'
      selectedKey={value}
      isDisabled={isDisabled}
      onSelectionChange={(key) => onChange(key as OptionType)}
      {...detailSelectProps}
    >
      {items.map(([key, label]) => (
        <SelectItem key={key} id={key}>
          {label}
        </SelectItem>
      ))}
    </Select>
  );
}
