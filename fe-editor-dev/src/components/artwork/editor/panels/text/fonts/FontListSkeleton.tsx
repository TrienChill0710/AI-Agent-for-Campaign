import type React from 'react';

const SKELETON_ROW_WIDTHS = ['w-40', 'w-25', 'w-16', 'w-40', 'w-25', 'w-16', 'w-40', 'w-25'];

export default function FontListSkeleton(): React.ReactElement {
  return (
    <div role='status' aria-label='Uploading font'>
      {SKELETON_ROW_WIDTHS.map((width, index) => (
        <div key={index} className='flex h-8 items-center px-3'>
          <div
            className={`h-2 animate-pulse rounded-lg bg-(--background-common-disable) ${width}`}
          />
        </div>
      ))}
    </div>
  );
}
