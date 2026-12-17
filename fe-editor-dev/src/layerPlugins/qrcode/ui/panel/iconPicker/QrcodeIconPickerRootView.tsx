'use client';

import type React from 'react';
import { History, Shapes, Upload } from 'lucide-react';
import Button from '@/components/system/Button/Button';
import type { QrcodeIconChoice } from './qrcodeIconChoice';
import {
  TilePickerHeader,
  TilePickerSectionHeader,
} from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerParts';
import QrcodeIconTileGrid from './QrcodeIconTileGrid';

/** Tiles each main-view section shows before "View all" (two rows of three). */
const SECTION_PREVIEW = 6;
const LIBRARY_PREVIEW = 4;

export type QrcodeIconDrillIn = 'uploaded' | 'recent' | 'all';

/** Main view of "Choose icon": uploaded, recently used and library icons, plus Upload. */
export default function QrcodeIconPickerRootView({
  uploaded,
  recent,
  library,
  isLibraryLoading,
  selectedKey,
  onChoose,
  onOpen,
  onUpload,
  onClose,
}: {
  uploaded: QrcodeIconChoice[];
  recent: QrcodeIconChoice[];
  library: QrcodeIconChoice[];
  isLibraryLoading: boolean;
  selectedKey: string | null;
  onChoose: (choice: QrcodeIconChoice) => void;
  onOpen: (view: QrcodeIconDrillIn) => void;
  onUpload: () => void;
  onClose: () => void;
}): React.ReactElement {
  return (
    <>
      <TilePickerHeader title='Choose icon' onClose={onClose} />
      <div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-4'>
        <section className='flex flex-col gap-3'>
          <TilePickerSectionHeader
            icon={<Upload size={16} />}
            title='Uploaded icon'
            onViewAll={() => onOpen('uploaded')}
          />
          <QrcodeIconTileGrid
            choices={uploaded.slice(0, SECTION_PREVIEW)}
            selectedKey={selectedKey}
            emptyText='No uploaded icons yet.'
            onChoose={onChoose}
          />
        </section>
        <section className='flex flex-col gap-3'>
          <TilePickerSectionHeader
            icon={<History size={16} />}
            title='Recently used'
            onViewAll={() => onOpen('recent')}
          />
          <QrcodeIconTileGrid
            choices={recent.slice(0, SECTION_PREVIEW)}
            selectedKey={selectedKey}
            emptyText='Icons you choose appear here.'
            onChoose={onChoose}
          />
        </section>
        <section className='flex flex-col gap-3'>
          <TilePickerSectionHeader
            icon={<Shapes size={16} />}
            title='All icons'
            onViewAll={() => onOpen('all')}
          />
          <QrcodeIconTileGrid
            choices={library.slice(0, LIBRARY_PREVIEW)}
            selectedKey={selectedKey}
            large
            emptyText={isLibraryLoading ? 'Loading icons…' : 'No vector libraries yet.'}
            onChoose={onChoose}
          />
        </section>
      </div>
      <div className='shrink-0 border-t border-(--border-neutral-light) px-4 py-4'>
        <Button
          variant='outline'
          color='neutral'
          size='medium'
          className='w-full justify-center'
          wrapperClassName='flex w-full'
          onPress={onUpload}
        >
          Upload icon
        </Button>
      </div>
    </>
  );
}
