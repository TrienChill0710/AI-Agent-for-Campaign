'use client';

import { Upload } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import UploadPatternModal from '@/components/artwork/editor/modals/UploadPatternModal';
import type { TilePickerExtraSection } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerParts';
import Button from '@/components/system/Button/Button';
import toast from '@/components/system/Toast/Toast';
import {
  type UploadedPattern,
  useArtworkPatternAssets,
} from '@/hooks/artwork/editor/useArtworkPatternAssets';
import { loadImageSize } from '@/lib/artwork/imageCache';
import type { CalendarCheckmark, CalendarCheckmarkUpload } from '../../data/schema';

const keyOf = (id: number) => String(id);

function UploadTile({ src }: { src: string }): React.ReactElement {
  return (
    // biome-ignore lint/performance/noImgElement: an uploaded pattern of any size
    <img src={src} alt='' draggable={false} className='size-full object-contain' />
  );
}

export function useCalendarCheckmarkUploads(
  checkmark: CalendarCheckmark,
  onChange: (checkmark: CalendarCheckmark) => void,
): {
  extraSection: TilePickerExtraSection;
  uploadButton: React.ReactElement;
  modal: React.ReactElement;
} {
  const [isUploadOpen, setUploadOpen] = useState(false);
  const { canUpload, patterns, uploadPattern } = useArtworkPatternAssets();
  const byKey = new Map(patterns.map((pattern) => [keyOf(pattern.id), pattern]));

  const choose = async (pattern: UploadedPattern) => {
    const size = await loadImageSize(pattern.url).catch(() => null);
    if (!size?.width || !size.height) {
      toast.danger('Could not load this checkmark', 'Check the image and try again.');
      return;
    }
    const upload: CalendarCheckmarkUpload = {
      artworkAssetId: pattern.id,
      name: pattern.name,
      src: pattern.url,
      naturalWidth: size.width,
      naturalHeight: size.height,
    };
    onChange({ ...checkmark, upload });
  };

  const openUpload = () => {
    if (!canUpload) {
      toast.warn('Save the artwork before uploading a checkmark.');
      return;
    }
    setUploadOpen(true);
  };

  return {
    extraSection: {
      title: 'Uploaded patterns',
      viewAllTitle: 'Uploaded checkmark',
      icon: <Upload size={16} />,
      tiles: patterns.map((pattern) => ({ key: keyOf(pattern.id), name: pattern.name })),
      selectedKey: checkmark.upload ? keyOf(checkmark.upload.artworkAssetId) : null,
      emptyText: 'No uploaded checkmarks yet',
      onChoose: (key) => {
        const pattern = byKey.get(key);
        if (pattern) void choose(pattern);
      },
      renderTile: (key) => {
        const pattern = byKey.get(key);
        return pattern ? <UploadTile src={pattern.url} /> : null;
      },
    },
    uploadButton: (
      <Button
        variant='outline'
        color='neutral'
        size='small'
        onPress={openUpload}
        className='w-full justify-center'
        wrapperClassName='flex w-full'
      >
        Upload checkmark
      </Button>
    ),
    modal: (
      <UploadPatternModal
        isOpen={isUploadOpen}
        title='Upload checkmark'
        withWebp
        showExamples={false}
        onClose={() => setUploadOpen(false)}
        onUpload={async (file) => {
          await choose(await uploadPattern(file));
        }}
      />
    ),
  };
}
