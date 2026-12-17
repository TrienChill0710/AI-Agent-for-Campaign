'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import IconButton from '@/components/system/IconButton/IconButton';
import TooltipText from '@/components/system/TooltipText/TooltipText';
import type { ChooserAssetType } from '@/hooks/artwork/editor/useLibraryAssetItems';
import CollectionItemsDropdown from './CollectionItemsDropdown';

export default function PersonalizeCollectionCard({
  name,
  thumbnail,
  isSelected,
  onToggle,
  assetType,
  libraryId,
  collectionId,
}: {
  name: string;
  thumbnail: React.ReactNode;
  isSelected: boolean;
  onToggle: () => void;
  assetType: ChooserAssetType;
  libraryId: number;
  collectionId: number;
}): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const eyeRef = useRef<HTMLSpanElement>(null);

  return (
    <div
      className='flex h-16 cursor-pointer items-center gap-3 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) py-3 pr-2 pl-3'
      onClick={(event) => {
        if (event.currentTarget.contains(event.target as Node)) onToggle();
      }}
    >
      <span className='flex' onClick={(event) => event.stopPropagation()}>
        <Checkbox isSelected={isSelected} onChange={onToggle} aria-label={name} />
      </span>
      {thumbnail}
      <span className='flex min-w-0 flex-1' onClick={(event) => event.stopPropagation()}>
        <TooltipText
          text={name}
          triggerClassName='cursor-pointer'
          className='t12-semibold text-(--content-neutral-strong)'
          onPress={onToggle}
        />
      </span>
      <span ref={eyeRef} className='flex' onClick={(event) => event.stopPropagation()}>
        <IconButton
          size='24'
          icon={<Eye size={16} className='text-(--content-neutral-medium)' />}
          aria-label={`Preview ${name}`}
          onPress={() => {
            setHasOpened(true);
            setIsOpen((open) => !open);
          }}
          className='rounded-lg!'
        />
      </span>
      <CollectionItemsDropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        triggerRef={eyeRef}
        title={name}
        assetType={assetType}
        libraryId={hasOpened ? libraryId : null}
        collectionId={collectionId}
      />
    </div>
  );
}
