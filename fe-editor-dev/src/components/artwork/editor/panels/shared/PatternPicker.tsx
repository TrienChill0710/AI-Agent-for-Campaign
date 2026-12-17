'use client';

import { Trash2, Upload } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import UploadPatternModal from '@/components/artwork/editor/modals/UploadPatternModal';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import toast from '@/components/system/Toast/Toast';
import { PATTERN_OPTIONS } from '@/constants/artwork.constants';
import {
  type UploadedPattern,
  useArtworkPatternAssets,
} from '@/hooks/artwork/editor/useArtworkPatternAssets';
import { useDeleteModal } from '@/hooks/useModal.hook';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { showTitleWhenTruncated } from '@/utils/truncatedTitle.util';

export type PatternPickerStyle = (typeof PATTERN_OPTIONS)[number]['value'] | 'custom';

export type PatternPickerValue = {
  style: PatternPickerStyle;
  imageSrc: string | null;
  imageName: string | null;
  /** Artwork asset id of the uploaded image, so baking can reference the stored file. */
  imageAssetId: number | null;
};

export type PatternPickerChange = { style: PatternPickerStyle } | PatternPickerValue;

const UPLOADED_KEY_PREFIX = 'uploaded:';
const FALLBACK_CUSTOM_KEY = 'custom';

function stopPropagation(event: React.SyntheticEvent): void {
  event.stopPropagation();
}

function PatternName({ name }: { name: string }): React.ReactElement {
  return (
    <span className='block min-w-0 flex-1 truncate' onMouseEnter={showTitleWhenTruncated}>
      {name}
    </span>
  );
}

export default function PatternPicker({
  style,
  imageSrc,
  imageName,
  imageAssetId,
  onChange,
}: {
  style: PatternPickerStyle | 'none';
  imageSrc: string | null;
  imageName: string | null;
  imageAssetId: number | null;
  onChange: (value: PatternPickerChange) => void;
}): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { canUpload, patterns, uploadPattern, deletePattern } = useArtworkPatternAssets();
  const {
    handleOpen: openDeleteModal,
    handleClose: closeDeleteModal,
    setLoading: setDeleteModalLoading,
  } = useDeleteModal();

  const selectedUploaded =
    style === 'custom' ? (patterns.find((pattern) => pattern.url === imageSrc) ?? null) : null;
  const hasFallbackCustom =
    style === 'custom' && !selectedUploaded && Boolean(imageSrc && imageName);
  const selectedKey =
    style === 'custom'
      ? selectedUploaded
        ? `${UPLOADED_KEY_PREFIX}${selectedUploaded.id}`
        : hasFallbackCustom
          ? FALLBACK_CUSTOM_KEY
          : null
      : style;

  const requestDelete = (pattern: UploadedPattern) => {
    setIsOpen(false);
    openDeleteModal({
      title: 'Delete this pattern?',
      content:
        'Once deleted, this pattern will be permanently removed. This action cannot be undone.',
      handleDelete: async () => {
        setDeleteModalLoading(true);
        const deleted = await deletePattern(pattern.id).then(
          () => true,
          () => false,
        );
        setDeleteModalLoading(false);
        if (!deleted) return;
        closeDeleteModal();
        useArtworkEditorStore.getState().clearPatternImage(pattern.url);
      },
    });
  };

  return (
    <>
      <div className='flex items-center gap-1'>
        <Select
          aria-label='Pattern style'
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          selectedKey={selectedKey}
          onSelectionChange={(key) => {
            if (key === null) return;
            const nextKey = String(key);
            if (nextKey.startsWith(UPLOADED_KEY_PREFIX)) {
              const id = Number(nextKey.slice(UPLOADED_KEY_PREFIX.length));
              const pattern = patterns.find((item) => item.id === id);
              if (pattern)
                onChange({
                  style: 'custom',
                  imageSrc: pattern.url,
                  imageName: pattern.name,
                  imageAssetId: pattern.id,
                });
              return;
            }
            if (nextKey === FALLBACK_CUSTOM_KEY) {
              onChange({ style: 'custom', imageSrc, imageName, imageAssetId });
              return;
            }
            onChange({ style: nextKey as PatternPickerStyle });
          }}
          renderValue={({ selectedText }) => selectedText}
          placeholder='Pattern'
          className='min-w-0! flex-1'
          listboxClassName='max-height-180! max-w-[var(--trigger-width)]!' // design-allow-arbitrary
          triggerClassName='h-9!'
        >
          {patterns.length > 0 || hasFallbackCustom ? (
            <SelectSection>
              {hasFallbackCustom && imageName ? (
                <SelectItem id={FALLBACK_CUSTOM_KEY} textValue={imageName}>
                  <PatternName name={imageName} />
                </SelectItem>
              ) : null}
              {patterns.map((pattern) => (
                <SelectItem
                  key={pattern.id}
                  id={`${UPLOADED_KEY_PREFIX}${pattern.id}`}
                  textValue={pattern.name}
                  className='group'
                >
                  <span className='flex items-center gap-2'>
                    <PatternName name={pattern.name} />
                    <span
                      className='flex shrink-0'
                      onPointerDown={stopPropagation}
                      onPointerUp={stopPropagation}
                      onMouseDown={stopPropagation}
                      onMouseUp={stopPropagation}
                      onClick={stopPropagation}
                      onKeyDown={stopPropagation}
                    >
                      <IconButton
                        size='24'
                        icon={<Trash2 />}
                        aria-label={`Delete ${pattern.name}`}
                        className='rounded-lg! opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100'
                        onPress={() => requestDelete(pattern)}
                      />
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectSection>
          ) : null}
          <SelectSection>
            {PATTERN_OPTIONS.map((option) => (
              <SelectItem key={option.value} id={option.value} textValue={option.label}>
                {option.label}
              </SelectItem>
            ))}
          </SelectSection>
        </Select>
        <Button
          variant='outline'
          color='neutral'
          aria-label='Upload pattern'
          className='w-9! h-9! p-0! rounded-xl!'
          onPress={() => {
            if (!canUpload) {
              toast.danger('Save the artwork before uploading a pattern.');
              return;
            }
            setIsUploadOpen(true);
          }}
        >
          <Upload size={16} />
        </Button>
      </div>
      <UploadPatternModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={async (file) => {
          const pattern = await uploadPattern(file);
          onChange({
            style: 'custom',
            imageSrc: pattern.url,
            imageName: pattern.name,
            imageAssetId: pattern.id,
          });
        }}
      />
    </>
  );
}
