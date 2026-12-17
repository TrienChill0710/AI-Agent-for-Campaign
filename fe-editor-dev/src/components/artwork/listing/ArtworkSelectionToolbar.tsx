'use client';

import { CopyPlus, Folder, Trash, X } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import styles from '@/components/artwork/artwork.module.css';

interface ArtworkSelectionToolbarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onMoveToFolder: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export default function ArtworkSelectionToolbar({
  selectedCount,
  onClearSelection,
  onMoveToFolder,
  onDuplicate,
  onDelete,
}: ArtworkSelectionToolbarProps) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <div className='flex justify-center'>
      <div className='inline-flex items-center gap-12 rounded-2xl bg-(--background-common-surface) px-4 py-1 shadow-(--effect-elevation-bottom-100)'>
        <div className='inline-flex items-center gap-2'>
          <IconButton
            size='24'
            icon={<X size={16} />}
            aria-label='Clear selection'
            className={styles.toolbarDismiss}
            onPress={onClearSelection}
          />
          <span className='t14-semibold text-(--content-neutral-medium)'>
            {selectedCount} selected
          </span>
        </div>
        <div className='inline-flex items-center gap-4'>
          <Tooltip content='Move to folder'>
            <IconButton
              size='40'
              icon={<Folder size={24} />}
              aria-label='Move to folder'
              className={styles.toolbarAction}
              onPress={onMoveToFolder}
            />
          </Tooltip>
          <Tooltip content='Duplicate'>
            <IconButton
              size='40'
              icon={<CopyPlus size={24} />}
              aria-label='Duplicate selected artwork'
              className={styles.toolbarAction}
              onPress={onDuplicate}
            />
          </Tooltip>
          <Tooltip content='Delete'>
            <IconButton
              size='40'
              icon={<Trash size={24} />}
              aria-label='Delete selected artwork'
              className={styles.toolbarAction}
              onPress={onDelete}
            />
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
