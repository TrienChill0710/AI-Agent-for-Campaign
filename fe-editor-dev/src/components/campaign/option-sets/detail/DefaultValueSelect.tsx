'use client';

import Select, { SelectItem } from '@/components/system/Select/Select';
import type { OptionValue } from '@makeit-pod/core/personalization/options/types';
import { detailSelectProps } from './detailStyles';

const NONE_KEY = '__none__';

interface DefaultValueSelectProps {
  values: OptionValue[];
  selectedId: string | null;
  onChange: (id: string | null) => void;
}

export default function DefaultValueSelect({
  values,
  selectedId,
  onChange,
}: DefaultValueSelectProps) {
  const visibleValues = values
    .map((value, index) => ({ ...value, fallbackLabel: `Value ${index + 1}` }))
    .filter((value) => !value.hidden);
  const selectedKey = visibleValues.some((value) => value.id === selectedId)
    ? selectedId
    : NONE_KEY;

  return (
    <Select
      label='Default value'
      selectedKey={selectedKey}
      onSelectionChange={(key) => onChange(key === NONE_KEY ? null : String(key))}
      fitTriggerWidth
      {...detailSelectProps}
    >
      <SelectItem id={NONE_KEY}>None</SelectItem>
      {visibleValues.map((value) => (
        <SelectItem key={value.id} id={value.id}>
          {value.label || value.fallbackLabel}
        </SelectItem>
      ))}
    </Select>
  );
}
