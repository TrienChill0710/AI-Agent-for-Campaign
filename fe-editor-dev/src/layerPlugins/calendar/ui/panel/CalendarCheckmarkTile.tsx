'use client';

import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import type React from 'react';
import { useMemo } from 'react';
import type { CalCheckmarkShape } from '../../data/engine/calendar.enum';
import { checkmarkUnitPath } from '../../data/paint/calendar-checkmark';

export default function CalendarCheckmarkTile({
  shape,
}: {
  shape: CalCheckmarkShape;
}): React.ReactElement {
  const d = useMemo(() => toSvgPathData(checkmarkUnitPath(shape)), [shape]);
  return (
    <svg viewBox='-0.1 -0.1 1.2 1.2' className='size-full' aria-hidden='true'>
      <path d={d} fill='currentColor' />
    </svg>
  );
}
