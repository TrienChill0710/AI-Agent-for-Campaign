import type React from 'react';
import NextImage from 'next/image';

const SLOTS = [
  { left: 30.34, top: 10.37, size: 29.63, rotate: 8 },
  { left: 0, top: 7.68, size: 29.63, rotate: -8 },
  { left: 14.65, top: 0, size: 31.92, rotate: 0 },
];

const MINI_CARD_SHADOW = '0 0 9.8px -1.6px rgba(0, 0, 0, 0.1), 0 0.4px 1.6px 0 rgba(0, 0, 0, 0.1)';

export default function CollectionStackThumbnail({
  previews,
}: {
  previews: string[];
}): React.ReactElement {
  return (
    <div className='relative h-10 w-15 shrink-0'>
      {SLOTS.map((slot, index) => {
        const src = previews[index];
        if (!src) return null;
        return (
          <div
            key={`${src}-${index}`}
            className='absolute overflow-hidden rounded-xs bg-(--background-common-surface)'
            style={{
              left: slot.left,
              top: slot.top,
              width: slot.size,
              height: slot.size,
              transform: `rotate(${slot.rotate}deg)`,
              boxShadow: MINI_CARD_SHADOW,
            }}
          >
            <NextImage
              src={src}
              alt=''
              fill
              sizes='32px'
              unoptimized
              className='object-contain p-1'
            />
          </div>
        );
      })}
    </div>
  );
}
