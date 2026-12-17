'use client';

import type React from 'react';
import {
  StarMapDateField,
  StarMapLocationField,
} from '@/components/artwork/editor/panels/starmap/StarMapBuyerFields';
import {
  decodeStarMapSearchValue,
  encodeStarMapSearchValue,
  type StarMapSearchValue,
  starMapSearchDefaultsOf,
} from '@/lib/campaign/starMapSearchValue';
import type { PreviewFieldProps } from '../types';

const NO_LOCATION = { id: '', name: '', lat: 0, lng: 0 };

/**
 * A `STAR_MAP_SEARCH` option: the day and the place of the sky, the seller's until the buyer
 * picks one. Each pick sends both, as the storefront does.
 */
export default function StarMapSearchPreviewField({
  option,
  value,
  onChange,
}: PreviewFieldProps): React.ReactElement {
  const defaults = starMapSearchDefaultsOf(option);
  const picked = decodeStarMapSearchValue(value.text);
  const current: StarMapSearchValue = {
    date: picked?.date ?? defaults.date,
    location: picked?.location ?? defaults.location,
  };
  const send = (patch: Partial<StarMapSearchValue>) =>
    onChange({ text: encodeStarMapSearchValue({ ...current, ...patch }) });

  return (
    <div className='flex w-full flex-col gap-3'>
      <StarMapDateField
        value={current.date}
        onChange={(date) => send({ date })}
        placeholder='mm/dd/yyyy'
        focusDate={defaults.date ?? undefined}
      />
      <StarMapLocationField
        value={current.location ?? NO_LOCATION}
        onChange={(location) => send({ location })}
      />
    </div>
  );
}
