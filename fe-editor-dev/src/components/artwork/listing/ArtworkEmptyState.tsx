'use client';

import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import NoResult from '@/assets/images/common/no-result.svg';

export type ArtworkEmptyStateVariant = 'search' | 'folder' | 'root';

interface ArtworkEmptyStateProps {
  variant: ArtworkEmptyStateVariant;
}

const EMPTY_STATE_CONTENT: Record<
  ArtworkEmptyStateVariant,
  { Icon: typeof FolderEmpty; label: string }
> = {
  search: { Icon: NoResult, label: 'No result found' },
  folder: { Icon: FolderEmpty, label: 'This folder is empty' },
  root: { Icon: FolderEmpty, label: 'Create your first artwork' },
};

export default function ArtworkEmptyState({ variant }: ArtworkEmptyStateProps) {
  const { Icon, label } = EMPTY_STATE_CONTENT[variant];

  return (
    <div className='flex items-center justify-center px-3 py-6'>
      <div className='flex flex-col items-center justify-center gap-2'>
        <Icon className='height-148 width-148 shrink-0' />
        <p className='m-0 text-center t16-medium text-(--content-neutral-strong)'>{label}</p>
      </div>
    </div>
  );
}
