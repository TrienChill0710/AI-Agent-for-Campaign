'use client';

import Select, { SelectItem } from '@/components/system/Select/Select';
import { selectionActionTriggerClass } from '../campaignStyles';

interface SelectionActionsMenuProps {
  onSelectAll: () => void;
  onDeselectAll: () => void;
}

export default function SelectionActionsMenu({
  onSelectAll,
  onDeselectAll,
}: SelectionActionsMenuProps) {
  return (
    <Select
      aria-label='Selection options'
      className='min-w-0! w-auto!'
      triggerClassName={selectionActionTriggerClass}
      valueClassName='hidden!'
      chevronClassName='text-(--content-neutral-medium)'
      value={null}
      onChange={(key) => (key === 'select-all' ? onSelectAll() : onDeselectAll())}
    >
      <SelectItem id='select-all'>Select all</SelectItem>
      <SelectItem id='deselect-all'>Deselect all</SelectItem>
    </Select>
  );
}
