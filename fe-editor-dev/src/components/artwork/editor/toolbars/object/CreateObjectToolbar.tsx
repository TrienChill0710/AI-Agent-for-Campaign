'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Copy, Group, Loader2, SmilePlus, X } from 'lucide-react';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import Button from '@/components/system/Button/Button';
import { OBJECT_NAME_MAX_LENGTH } from '@/constants/artworkObject.constants';
import { useSingleFlight } from '@/hooks/useSingleFlight';
import ObjectMoreMenu, {
  type ObjectMoreMenuActions,
} from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';
import SharedLayerActionButton from '@/components/artwork/editor/toolbars/shared/SharedLayerActionButton';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';

interface CreateObjectToolbarProps {
  showCreate?: boolean;
  canGroup?: boolean;
  groupLabel?: string;
  /** Resolves `true` once the object is saved; naming stays open on failure. */
  onCreate: (name: string) => Promise<boolean>;
  onGroup?: () => void;
  onDuplicate?: () => void;
  moreActions?: ObjectMoreMenuActions;
  sharedLayerAction?: 'create' | 'detach' | null;
  onShareLayers?: () => void;
  onDetachLayers?: () => void;
}

export default function CreateObjectToolbar({
  showCreate = true,
  canGroup = true,
  groupLabel = 'Group',
  onCreate,
  onGroup,
  onDuplicate,
  moreActions,
  sharedLayerAction = null,
  onShareLayers,
  onDetachLayers,
}: CreateObjectToolbarProps): React.ReactElement {
  const [isNaming, setIsNaming] = useState(false);
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isNaming) inputRef.current?.focus();
  }, [isNaming]);

  const startNaming = () => {
    setName('');
    setIsNaming(true);
  };

  const cancelNaming = () => {
    setIsNaming(false);
    setName('');
  };

  // Single-flight so Enter + click in the same tick save once; `isCreating`
  // only drives the pending UI (state is stale within that tick).
  const commit = useSingleFlight(async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setIsCreating(true);
    try {
      // `onCreate` captures the thumbnail synchronously (blocks the main
      // thread), so let the pending state paint first.
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      if (await onCreate(trimmed)) cancelNaming();
    } finally {
      setIsCreating(false);
    }
  }, undefined);

  return (
    <ToolbarSurface
      className='pointer-events-auto px-2 py-1.5'
      onPointerDown={(event) => event.stopPropagation()}
    >
      {isNaming ? (
        <div className='flex h-9 items-center gap-2'>
          <button
            type='button'
            aria-label='Cancel create object'
            onClick={cancelNaming}
            className='flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)'
          >
            <X size={16} />
          </button>
          <input
            ref={inputRef}
            value={name}
            disabled={isCreating}
            maxLength={OBJECT_NAME_MAX_LENGTH}
            placeholder='Your object name'
            aria-label='Object name'
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Enter') {
                event.preventDefault();
                commit();
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                cancelNaming();
              }
            }}
            className='h-8 w-68 rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface) px-3 t14-regular text-(--content-neutral-strong) outline-none placeholder:text-(--content-neutral-medium) focus:border-(--border-primary-default)' // design-allow-arbitrary: 272px name field width, matches Figma
          />
          <Button
            variant='fill'
            color='primary'
            size='small'
            isDisabled={name.trim().length === 0}
            isPending={isCreating}
            icon={isCreating ? 'left' : 'none'}
            iconElement={<Loader2 size={16} className='animate-spin' />}
            onPress={commit}
          >
            Create
          </Button>
        </div>
      ) : (
        <div className='flex h-9 items-center gap-1'>
          {sharedLayerAction ? (
            <SharedLayerActionButton
              isSharedLayer={sharedLayerAction === 'detach'}
              onCreate={onShareLayers}
              onDetach={onDetachLayers}
              createLabel='Create multiple shared layers'
              detachLabel='Detach multiple shared layers'
            />
          ) : null}
          {showCreate && (
            <ToolbarButton icon={SmilePlus} label='Create object' onClick={startNaming} />
          )}
          <ToolbarButton
            icon={Group}
            label={groupLabel}
            onClick={onGroup}
            disabled={!canGroup || !onGroup}
          />
          <div className='mx-1 h-6 w-px bg-(--border-neutral-light)' />
          <ToolbarButton icon={Copy} ariaLabel='Duplicate' onClick={onDuplicate} />
          <ObjectMoreMenu {...moreActions} />
        </div>
      )}
    </ToolbarSurface>
  );
}
