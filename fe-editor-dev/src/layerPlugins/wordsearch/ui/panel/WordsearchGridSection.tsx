'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import TilePickerTrigger from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerTrigger';
import { wordsearchErrorMessage } from '@makeit-pod/core/artwork/layers/wordsearch/engine/fit-error-message';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import { MAX_GRID_SIZE } from '@makeit-pod/core/artwork/layers/wordsearch/engine/limits';
import { useWordsearchRegenerate } from '../useWordsearchRegenerate';
import GridSizePicker from './GridSizePicker';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { type RegenerateErrorState, shownRegenerateError } from './regenerateErrorKey';
import PanelInlineError from '@/components/artwork/editor/panels/shared/PanelInlineError';

/** "Grid" field showing "C × R"; changing it regenerates (words and look are kept). */
export default function WordsearchGridSection({
  columns,
  rows,
  errorKey,
}: {
  columns: number;
  rows: number;
  /** See `regenerateErrorKey`: a failure shows only while this stays the same. */
  errorKey: string;
}): React.ReactElement {
  const regenerate = useWordsearchRegenerate();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<RegenerateErrorState>();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const apply = (c: number, r: number) => {
    const outcome = regenerate({ columns: c, rows: r });
    setError(
      outcome.error
        ? { key: errorKey, message: wordsearchErrorMessage(outcome.error, outcome.words) }
        : undefined,
    );
  };

  return (
    <PanelSection title='Grid'>
      <div className='flex flex-col gap-2' onPointerDown={stopCanvasPointerDown}>
        <TilePickerTrigger
          ref={triggerRef}
          ariaLabel='Grid size'
          label={`${columns} × ${rows}`}
          isOpen={open}
          onToggle={() => setOpen((value) => !value)}
        />
        <PanelInlineError message={shownRegenerateError(error, errorKey)} />
        <PanelPopover isOpen={open} triggerRef={triggerRef} onClose={() => setOpen(false)}>
          <GridSizePicker
            columns={columns}
            rows={rows}
            maxCols={MAX_GRID_SIZE}
            maxRows={MAX_GRID_SIZE}
            onApply={apply}
          />
        </PanelPopover>
      </div>
    </PanelSection>
  );
}
