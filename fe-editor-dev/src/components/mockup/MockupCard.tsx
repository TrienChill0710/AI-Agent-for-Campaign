'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Trash, Pencil, Check } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import { useDeleteModal } from '@/hooks/useModal.hook';
import { useDeleteMockup } from '@/hooks/mockup/useDeleteMockup';
import { useInlineRename } from '@/hooks/mockup/useInlineRename';
import { useMockupCardActions } from '@/hooks/mockup/useMockupCardActions';
import { formatRelativeDate } from '@/utils/assetDate.util';

export interface MockupCardProps {
  id: string;
  name: string;
  thumbnails: string[];
  updatedAt?: string;
  priority?: boolean;
}

export default function MockupCard({
  id,
  name,
  thumbnails,
  updatedAt,
  priority = false,
}: MockupCardProps) {
  const mainImage = thumbnails[0];
  const { handleOpen: openDeleteModal } = useDeleteModal();
  const deleteMutation = useDeleteMockup();
  const { openEditor } = useMockupCardActions();
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    isEditing,
    editValue,
    setEditValue,
    hasError,
    setHasError,
    inputRef,
    startEditing,
    save,
    handleKeyDown,
    handleBlur,
  } = useInlineRename(id, name);

  const handleDelete = () => {
    setIsDeleting(true);
    deleteMutation.mutate(parseInt(id, 10), {
      onError: () => setIsDeleting(false),
    });
  };

  return (
    <div
      className={`group relative isolate flex flex-col gap-4 cursor-pointer transition-opacity duration-300 before:absolute before:-inset-4 before:-z-10 before:rounded-3xl before:transition-colors before:duration-300 hover:before:bg-(--background-neutral-light) ${
        isEditing ? 'before:bg-(--background-neutral-light)' : ''
      } ${isDeleting ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      onClick={() => !isEditing && openEditor(id)}
    >
      <div className='relative aspect-143/111 rounded-2xl overflow-hidden border border-(--border-neutral-light) bg-(--background-common-canvas) flex items-center justify-center'>
        {mainImage ? (
          <Image
            src={mainImage}
            alt={name}
            fill
            priority={priority}
            sizes='(max-width: 768px) 50vw, 280px'
            className='object-cover'
            unoptimized={/^(blob:|data:)/.test(mainImage)}
          />
        ) : (
          <span className='text-(--content-neutral-disable) text-sm'>No preview</span>
        )}
      </div>

      {isEditing ? (
        <div className='flex flex-col gap-1 w-full'>
          <div className='flex items-center'>
            <input
              ref={inputRef}
              type='text'
              value={editValue}
              maxLength={100}
              onChange={(e) => {
                setEditValue(e.target.value);
                if (hasError && e.target.value.trim()) setHasError(false);
              }}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              onClick={(e) => e.stopPropagation()}
              className={`flex-1 px-3 h-9 min-w-7.5 rounded-xl rounded-r-none border-r-0 t12-regular text-(--content-neutral-strong) bg-(--background-common-surface) border outline-none transition-colors ${
                hasError ? 'border-red-500 focus:border-red-500' : 'border-(--border-neutral-light)'
              }`}
              placeholder='Enter name...'
            />
            <button
              type='button'
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                save();
              }}
              className='flex size-9 shrink-0 items-center justify-center rounded-r-xl bg-(--content-primary-default) cursor-pointer hover:bg-(--background-primary-hover) transition-colors'
            >
              <Check size={28} className='text-white' />
            </button>
          </div>
          {hasError && (
            <span className='text-xs text-red-500 px-1'>Mockup name cannot be empty</span>
          )}
        </div>
      ) : (
        <div className='relative'>
          <div className='flex min-w-0 flex-col gap-1 group-hover:pr-26'>
            <h3 className='t16-semibold truncate text-(--content-neutral-strong)'>{name}</h3>
            {updatedAt && (
              <span className='t14-regular truncate text-(--content-neutral-medium)'>
                Edited {formatRelativeDate(updatedAt)}
              </span>
            )}
          </div>
          <div className='absolute inset-y-0 right-0 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity'>
            <IconButton
              size='48'
              icon={<Pencil size={24} />}
              onPress={() => startEditing()}
              aria-label='Edit'
            />
            <IconButton
              size='48'
              icon={<Trash size={24} />}
              onPress={() =>
                openDeleteModal({
                  title: 'Delete this mockup?',
                  content:
                    'Once deleted, this Mockup will be permanently removed. This action cannot be undone.',
                  handleDelete,
                })
              }
              aria-label='Delete'
            />
          </div>
        </div>
      )}
    </div>
  );
}
