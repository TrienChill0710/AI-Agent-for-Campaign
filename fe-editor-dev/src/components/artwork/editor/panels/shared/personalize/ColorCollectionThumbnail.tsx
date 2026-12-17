import type React from 'react';

export default function ColorCollectionThumbnail({
  colors,
}: {
  colors: string[];
}): React.ReactElement {
  return (
    <div className='flex size-10 shrink-0 overflow-hidden rounded-lg border border-(--color-black-alpha-100) bg-(--background-common-canvas)'>
      {colors.slice(0, 3).map((color, index) => (
        <span
          key={`${color}-${index}`}
          className='h-full flex-1'
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}
