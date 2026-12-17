'use client';

import type React from 'react';
import classNames from 'classnames';
import { Plus, X } from 'lucide-react';
import FolderMiniArtwork from '@/assets/images/artwork/folder-mini.svg';
import NoFolderArtwork from '@/assets/images/artwork/no-folder.svg';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';
import TooltipText from '@/components/system/TooltipText/TooltipText';
import styles from '@/components/artwork/artwork.module.css';

export type MoveFolderRow = {
  key: string;
  name: string;
  count: number;
};

interface MoveToFolderPanelBaseProps {
  moveFolderId: string | null;
  folders: MoveFolderRow[];
  countNoun: string;
  onClose: () => void;
  onCreateFolder: () => void;
  onMoveFolderChange: (folderId: string) => void;
  onSubmit: () => void | Promise<void>;
  withinPopover?: boolean;
}

export default function MoveToFolderPanelBase({
  moveFolderId,
  folders,
  countNoun,
  onClose,
  onCreateFolder,
  onMoveFolderChange,
  onSubmit,
  withinPopover = false,
}: MoveToFolderPanelBaseProps): React.ReactElement {
  const hasFolders = folders.length > 0;

  return (
    <div
      className={classNames(
        'flex w-83.25 flex-col overflow-hidden',
        !withinPopover &&
          'rounded-2xl bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)',
      )}
    >
      <div className='flex flex-col gap-4 px-4 pb-2 pt-4'>
        <div className='flex min-h-6 items-center justify-between'>
          <h3 className='m-0 t16-semibold text-(--content-neutral-strong)'>Move to Folder</h3>
          <IconButton
            size='24'
            icon={<X size={16} />}
            aria-label='Close move to folder'
            className={styles.moveFloatingClose}
            onPress={onClose}
          />
        </div>
        <Button
          variant='outline'
          color='neutral'
          size='small'
          icon='left'
          iconElement={<Plus size={16} />}
          className='w-full'
          onPress={onCreateFolder}
        >
          Add new folder
        </Button>
      </div>
      <div
        className={classNames(
          'flex max-h-80 flex-col px-4',
          hasFolders ? 'gap-2.5 overflow-y-auto py-2' : 'items-center justify-center gap-2 py-6',
        )}
      >
        {hasFolders ? (
          folders.map((folder) => {
            const isActive = moveFolderId === folder.key;
            return (
              <div
                key={folder.key}
                className={classNames(
                  'flex h-20.5 min-h-20.5 w-full cursor-pointer items-center gap-3 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) px-4 shadow-[inset_0_0_0_0_var(--border-primary-default)] transition-[border-color,box-shadow] duration-200 ease-out', // design-allow-arbitrary: 82px row + inset ring transition for selected folder
                  isActive &&
                    'border-(--border-primary-default) shadow-[inset_0_0_0_1px_var(--border-primary-default)]', // design-allow-arbitrary: 1px inset ring on active
                )}
                onClick={() => onMoveFolderChange(folder.key)}
              >
                <FolderMiniArtwork className='block h-(--height-folder-thumb) w-14' />
                <div className='min-w-0 flex-1'>
                  <TooltipText
                    text={folder.name}
                    className='cursor-pointer t14-semibold text-(--content-neutral-strong)'
                    onPress={() => onMoveFolderChange(folder.key)}
                  />
                  <p className='mt-0.5 t12-regular text-(--content-neutral-medium)'>
                    {folder.count} {countNoun}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <>
            <div className='flex h-18 w-18 items-center justify-center'>
              <NoFolderArtwork className='h-auto w-18 shrink-0' />
            </div>
            <p className='m-0 text-center t14-medium text-(--content-neutral-strong)'>
              No folder found
            </p>
          </>
        )}
      </div>
      <div className='px-4 pb-4 pt-2'>
        <Button
          variant='fill'
          color='primary'
          size='medium'
          className='w-full'
          wrapperClassName='w-full'
          isDisabled={!moveFolderId}
          onPress={onSubmit}
        >
          Move to Folder
        </Button>
      </div>
    </div>
  );
}
