'use client';

import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import UploadIllustration from '@/assets/images/artwork/import-psd.svg';
import Button from '@/components/system/Button/Button';
import { CAMPAIGN_MOCKUP_ACCEPTED_INPUT } from '@/constants/campaign.constants';
import styles from './DashedCardButton.module.css';
import CampaignDashedCard from './CampaignDashedCard';

interface UploadMockupCardProps {
  onUpload: (files: File[]) => void;
  isDisabled?: boolean;
}

export default function UploadMockupCard({ onUpload, isDisabled = false }: UploadMockupCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (list: FileList | null | undefined) => {
    if (isDisabled) return;
    const files = Array.from(list ?? []);
    if (files.length > 0) onUpload(files);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  return (
    <CampaignDashedCard
      aria-disabled={isDisabled}
      isHighlighted={isDragging}
      isDisabled={isDisabled}
      illustration={
        <UploadIllustration className='h-10.5 w-12 shrink-0' aria-hidden='true' focusable='false' />
      }
      label='Drag and drop an image'
      onDragOver={(event) => {
        event.preventDefault();
        if (!isDisabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      action={
        <>
          <Button
            variant='fill'
            color='neutral'
            size='small'
            isDisabled={isDisabled}
            wrapperClassName='flex min-w-0 max-w-full'
            className={styles.button}
            onPress={() => inputRef.current?.click()}
          >
            Add files
          </Button>
          <input
            ref={inputRef}
            type='file'
            accept={CAMPAIGN_MOCKUP_ACCEPTED_INPUT}
            multiple
            className='hidden'
            onChange={handleChange}
          />
        </>
      }
    />
  );
}
