'use client';

import TextField from '@/components/system/TextField/TextField';
import { datePickerDefaultOf } from '@/lib/campaign/campaignOptionSets';
import FixedTypeOptionForm from './FixedTypeOptionForm';
import type { OptionFormProps } from './types';

const toDmy = (iso: string) => iso.split('-').reverse().join('/');

export default function DatePickerForm({
  option,
  onLabelChange,
  onSettingsChange,
}: OptionFormProps) {
  const defaultDate = datePickerDefaultOf(option);

  return (
    <FixedTypeOptionForm
      option={option}
      typeLabel='Date picker'
      onLabelChange={onLabelChange}
      onSettingsChange={onSettingsChange}
    >
      <TextField
        size='xs'
        label='Default date'
        value={defaultDate ? toDmy(defaultDate) : ''}
        placeholder='dd/mm/yyyy'
        description='Set by the calendar date in the artwork.'
        isReadOnly
      />
    </FixedTypeOptionForm>
  );
}
