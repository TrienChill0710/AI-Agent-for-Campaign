'use client';

import type React from 'react';
import { useState } from 'react';
import { MIN_GRID_SIZE } from '@makeit-pod/core/artwork/layers/wordsearch/engine/limits';
import { WsMatrixCellState } from './wordsearch-ui.enum';

interface Cell {
  c: number;
  r: number;
}

/** Fill per region of a preview, relative to the current size. */
const REGION_FILL = {
  [WsMatrixCellState.SELECTED]: 'bg-(--content-neutral-medium)',
  [WsMatrixCellState.ADDING]: 'bg-(--background-primary-subtle)',
  [WsMatrixCellState.REMOVING]: 'bg-(--background-danger-subtle)',
  [WsMatrixCellState.EMPTY]: 'bg-(--background-neutral-light)',
} as const satisfies Record<WsMatrixCellState, string>;

const clampPick = (cell: Cell): Cell => ({
  c: Math.max(MIN_GRID_SIZE, cell.c),
  r: Math.max(MIN_GRID_SIZE, cell.r),
});

/**
 * Quick-pick matrix (columns across, rows down), drawn as one box: up to 25×25 cells would be
 * 625 DOM nodes re-rendering on every pointer move. The cell lines are a background pattern;
 * three rectangles show what a preview does to the current size (kept = selected, grown =
 * adding, shrunk = removing). Hover or arrow keys preview, with a "C × R" tooltip following the
 * pointer; click, Enter or Space applies. Sizes under the engine minimum pick the minimum.
 */
export default function GridSizeMatrix({
  columns,
  rows,
  maxCols,
  maxRows,
  onPick,
}: {
  columns: number;
  rows: number;
  maxCols: number;
  maxRows: number;
  onPick: (c: number, r: number) => void;
}): React.ReactElement {
  const [active, setActive] = useState<Cell | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const current = { c: Math.min(columns, maxCols), r: Math.min(rows, maxRows) };
  const preview = active ? clampPick(active) : null;

  const cellAt = (event: React.PointerEvent | React.MouseEvent): Cell | null => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return null;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    return {
      c: Math.min(maxCols, Math.max(1, Math.ceil((x / box.width) * maxCols))),
      r: Math.min(maxRows, Math.max(1, Math.ceil((y / box.height) * maxRows))),
    };
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const from = active ?? current;
    const delta: Record<string, [number, number]> = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    };
    const step = delta[event.key];
    if (step) {
      event.preventDefault();
      // The editor nudges the selected layer on arrow keys from a window listener: keep these here.
      event.stopPropagation();
      setPointer(null);
      setActive({
        c: Math.min(maxCols, Math.max(1, from.c + step[0])),
        r: Math.min(maxRows, Math.max(1, from.r + step[1])),
      });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      const pick = clampPick(from);
      onPick(pick.c, pick.r);
    }
  };

  const region = (state: WsMatrixCellState, cell: Cell) => (
    <span
      data-region={state}
      className={`pointer-events-none absolute top-0 left-0 ${REGION_FILL[state]}`}
      style={{ width: `${(cell.c / maxCols) * 100}%`, height: `${(cell.r / maxRows) * 100}%` }}
    />
  );

  const kept = preview
    ? { c: Math.min(preview.c, current.c), r: Math.min(preview.r, current.r) }
    : current;

  return (
    <div
      role='toolbar'
      aria-label='Choose grid'
      // biome-ignore lint/a11y/noNoninteractiveTabindex: one tab stop; arrows move the preview inside
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setPointer({ x: event.clientX - box.left, y: event.clientY - box.top });
        const cell = cellAt(event);
        if (cell) setActive(cell);
      }}
      onPointerLeave={() => {
        setActive(null);
        setPointer(null);
      }}
      onClick={(event) => {
        const cell = cellAt(event) ?? active;
        if (!cell) return;
        const pick = clampPick(cell);
        onPick(pick.c, pick.r);
      }}
      onBlur={() => setActive(null)}
      className={`relative aspect-square w-full cursor-pointer overflow-hidden rounded-md outline-none focus-visible:ring-1 focus-visible:ring-(--border-primary-light-selected) ${REGION_FILL[WsMatrixCellState.EMPTY]}`}
    >
      {preview ? region(WsMatrixCellState.ADDING, preview) : null}
      {preview ? region(WsMatrixCellState.REMOVING, current) : null}
      {region(WsMatrixCellState.SELECTED, kept)}
      <span
        aria-hidden='true'
        className='pointer-events-none absolute inset-0'
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--background-common-inverse) 1px, transparent 1px), linear-gradient(to bottom, var(--background-common-inverse) 1px, transparent 1px)',
          backgroundSize: `${100 / maxCols}% ${100 / maxRows}%`,
        }}
      />
      {preview ? (
        <span
          role='tooltip'
          className='t10-regular pointer-events-none absolute z-10 -translate-x-1/2 translate-y-3 whitespace-nowrap rounded-full bg-(--content-neutral-strong) px-2 py-1 text-(--background-common-inverse)'
          style={
            pointer
              ? { left: pointer.x, top: pointer.y }
              : {
                  left: `${((preview.c - 0.5) / maxCols) * 100}%`,
                  top: `${(preview.r / maxRows) * 100}%`,
                }
          }
        >
          {preview.c} × {preview.r}
        </span>
      ) : null}
    </div>
  );
}
