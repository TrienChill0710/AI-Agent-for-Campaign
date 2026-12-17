import type React from 'react';
import NoResult from '@/assets/images/common/no-result.svg';
import { OBJECT_LIBRARY_TEXT } from '@/constants/artworkObject.constants';
import type {
  ArtworkLibraryEntry,
  ArtworkObjectFolder,
  ArtworkObjectItem,
} from '@/stores/artwork/objectStore';
import ObjectCard from './ObjectCard';
import ObjectFolderCard from './ObjectFolderCard';

interface ObjectPanelGridProps {
  entries: ArtworkLibraryEntry[];
  onOpenFolder: (folder: ArtworkObjectFolder) => void;
  onSelectObject?: (object: ArtworkObjectItem) => void;
  onObjectPointerDown?: (
    object: ArtworkObjectItem,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
}

/** Object panel grid: folder tiles (root only) and object cards, in server order. */
export default function ObjectPanelGrid({
  entries,
  onOpenFolder,
  onSelectObject,
  onObjectPointerDown,
}: ObjectPanelGridProps): React.ReactElement {
  return (
    <div className='grid grid-cols-2 gap-x-3 gap-y-5'>
      {entries.map((entry) =>
        entry.kind === 'folder' ? (
          <ObjectFolderCard key={entry.id} folder={entry} onOpen={onOpenFolder} />
        ) : (
          <ObjectCard
            key={entry.id}
            object={entry}
            onSelect={onSelectObject}
            onPointerDown={onObjectPointerDown}
          />
        ),
      )}
    </div>
  );
}

/** Shown when the library has no objects or folders at all. */
export function ObjectPanelEmptyState(): React.ReactElement {
  return (
    <div className='flex flex-1 flex-col items-center justify-center gap-2 py-10'>
      <NoResult className='height-148 width-148 shrink-0' />
      <p className='m-0 text-center t14-medium text-(--content-neutral-strong)'>
        {OBJECT_LIBRARY_TEXT.empty}
      </p>
      <p className='m-0 max-w-50 text-center t12-regular text-(--content-neutral-medium)'>
        Select elements on the canvas and create your first object to reuse it anytime.
      </p>
    </div>
  );
}
