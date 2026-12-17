import type React from 'react';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';
import ObjectThumbnail from './ObjectThumbnail';

export default function ObjectCard({
  object,
  onSelect,
  onPointerDown,
}: {
  object: ArtworkObjectItem;
  onSelect?: (object: ArtworkObjectItem) => void;
  onPointerDown?: (object: ArtworkObjectItem, event: React.PointerEvent<HTMLButtonElement>) => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      onPointerDown={(event) => onPointerDown?.(object, event)}
      onClick={(event) => {
        if (event.detail === 0) onSelect?.(object);
      }}
      className='group flex w-full cursor-pointer flex-col gap-2 text-left'
    >
      <div className='relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-(--background-neutral-light) p-3'>
        <ObjectThumbnail
          seed={object.thumbnailSeed}
          src={object.thumbnailUrl}
          className='h-full w-full'
        />
        <span className='pointer-events-none absolute inset-0 rounded-xl bg-(--base-overlay-black-alpha-300) opacity-0 transition-opacity group-hover:opacity-100' />
      </div>
      <span className='t10-medium w-full truncate text-(--content-neutral-medium)'>
        {object.name}
      </span>
    </button>
  );
}
