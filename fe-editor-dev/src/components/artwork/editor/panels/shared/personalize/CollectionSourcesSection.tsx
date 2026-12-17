'use client';

import type React from 'react';
import { useEffect } from 'react';
import toast from '@/components/system/Toast/Toast';
import { previewUrls } from '@/components/artwork/editor/panels/presets/shared/assetChooser/chooserChoices';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';
import type { ChooserAssetType } from '@/hooks/artwork/editor/useLibraryAssetItems';
import type { CollectionRecord } from '@/types/library.types';
import CollectionStackThumbnail from './CollectionStackThumbnail';
import ColorCollectionThumbnail from './ColorCollectionThumbnail';
import PersonalizeCollectionCard from './PersonalizeCollectionCard';

const LOAD_ERROR_TOAST: Record<ChooserAssetType, string> = {
  clipart: "Couldn't load your image collections. Please try again.",
  vector: "Couldn't load your vector collections. Please try again.",
  color: "Couldn't load your color collections. Please try again.",
  pattern: "Couldn't load your pattern collections. Please try again.",
};

export default function CollectionSourcesSection({
  label,
  assetType,
  libraryId,
  collections,
  isLoading,
  isError,
  selectedIds,
  onToggle,
}: {
  label: string;
  assetType: ChooserAssetType;
  libraryId: number;
  collections: CollectionRecord[];
  isLoading: boolean;
  isError: boolean;
  selectedIds: Set<number>;
  onToggle: (collectionId: number) => void;
}): React.ReactElement {
  useEffect(() => {
    if (isError) toast.danger(LOAD_ERROR_TOAST[assetType]);
  }, [isError, assetType]);

  return (
    <div className='flex flex-col gap-3'>
      <span className='t12-semibold text-(--content-neutral-strong)'>{label}</span>
      {isLoading ? (
        <div className='flex flex-col gap-3'>
          {[0, 1].map((row) => (
            <SkeletonBlock key={row} className='h-16 rounded-xl' />
          ))}
        </div>
      ) : isError ? null : collections.length === 0 ? (
        <p className='t12-medium text-(--content-neutral-light)'>
          No collections in this library yet
        </p>
      ) : (
        <div className='flex flex-col gap-3'>
          {collections.map((collection) => (
            <PersonalizeCollectionCard
              key={collection.id}
              name={collection.name}
              thumbnail={
                assetType === 'color' ? (
                  <ColorCollectionThumbnail colors={collection.colorCodes ?? []} />
                ) : (
                  <CollectionStackThumbnail
                    previews={previewUrls(collection.previewItems).slice(0, 3)}
                  />
                )
              }
              isSelected={selectedIds.has(collection.id)}
              onToggle={() => onToggle(collection.id)}
              assetType={assetType}
              libraryId={libraryId}
              collectionId={collection.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
