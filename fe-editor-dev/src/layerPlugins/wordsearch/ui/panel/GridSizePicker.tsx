'use client';

import { Columns2, Rows2 } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import Button from '@/components/system/Button/Button';
import {
  MAX_GRID_SIZE,
  MIN_GRID_SIZE,
} from '@makeit-pod/core/artwork/layers/wordsearch/engine/limits';
import GridSizeMatrix from './GridSizeMatrix';

/**
 * Content of the "Choose grid" popover: quick-pick matrix (applies on click) and manual
 * Column / Row fields, applied with "Add grid", which shows only once a field differs.
 */
export default function GridSizePicker({
  columns,
  rows,
  maxCols,
  maxRows,
  onApply,
}: {
  columns: number;
  rows: number;
  maxCols: number;
  maxRows: number;
  onApply: (columns: number, rows: number) => void;
}): React.ReactElement {
  const [cols, setCols] = useState(columns);
  const [rws, setRws] = useState(rows);
  useEffect(() => {
    setCols(columns);
    setRws(rows);
  }, [columns, rows]);
  const dirty = cols !== columns || rws !== rows;

  const field = (label: string, icon: React.ReactNode, value: number, set: (n: number) => void) => (
    <LabeledNumberInput
      aria-label={label}
      tooltip={label}
      icon={icon}
      value={value}
      min={MIN_GRID_SIZE}
      max={MAX_GRID_SIZE}
      defaultValue={value}
      integerOnly
      revertWhenEmpty
      onChange={set}
    />
  );

  return (
    <section
      aria-label='Choose grid'
      className='panel-width-260 flex flex-col gap-3 rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface) p-4'
    >
      <div className='flex items-center gap-2'>
        {field('Column', <Columns2 size={16} />, cols, setCols)}
        {field('Row', <Rows2 size={16} />, rws, setRws)}
      </div>
      {dirty ? (
        <Button
          variant='fill'
          color='primary'
          size='medium'
          onPress={() => onApply(cols, rws)}
          wrapperClassName='w-full'
          className='w-full!'
        >
          Add grid
        </Button>
      ) : null}
      <GridSizeMatrix
        columns={columns}
        rows={rows}
        maxCols={maxCols}
        maxRows={maxRows}
        onPick={(c, r) => onApply(c, r)}
      />
    </section>
  );
}
