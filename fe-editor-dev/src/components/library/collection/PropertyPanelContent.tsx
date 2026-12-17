'use client';

import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';
import { useRef, useState } from 'react';
import AssetInfoPanel, { type AssetDetailRow } from '@/components/assets/AssetInfoPanel';
import type { ThumbnailPicker } from '@/components/library/ChangeThumbnailModal';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';
import type { ClipartRecord, CollectionRecord } from '@/types/library.types';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import { useUpdateClipart } from '@/hooks/clipart/useUpdateClipart';
import { useRenameCollection } from '@/hooks/collection/useRenameCollection';
import { formatDate } from '@/utils/assetDate.util';
import { clipartImageUrl, clipartThumbnailUrl } from '@/utils/libraryAsset.util';

export interface PropertyPanelContentProps {
  type: 'collection' | 'clipart';
  collectionData?: CollectionRecord;
  clipartData?: ClipartRecord;
  libraryId: number;
  thumbnailPicker?: ThumbnailPicker;
  onAddTag: (tagName: string) => void;
  onRemoveTag: (index: number) => void;
  onDeleteTag: (tagId: number) => void;
  onSelectTag: (tagId: number) => void;
  onDelete: () => void;
  onClose?: () => void;
}

export default function PropertyPanelContent({
  type,
  collectionData,
  clipartData,
  libraryId,
  thumbnailPicker,
  onAddTag,
  onRemoveTag,
  onDeleteTag,
  onSelectTag,
  onDelete,
  onClose,
}: PropertyPanelContentProps) {
  const isCollection = type === 'collection';
  const data = isCollection ? collectionData : clipartData;

  const [name, setName] = useState(data?.name || '');
  const initialName = useRef(data?.name || '');

  const collectionMutation = useRenameCollection({ libraryId });
  const clipartMutation = useUpdateClipart({ libraryId });
  const thumbnailMutation = useChangeClipartThumbnail({ libraryId });
  const collectionThumbnail =
    collectionData?.thumbnailMedia?.fileUrl ?? collectionData?.previewItems?.[0]?.fileUrl;
  const collectionThumbnailSave = useChangeCollectionThumbnail({ libraryId });

  const handleNameSave = () => {
    if (!name.trim() || name === initialName.current) return;

    if (isCollection && collectionData) {
      collectionMutation.mutate({ id: collectionData.id, name: name.trim() });
    } else if (clipartData) {
      clipartMutation.mutate({
        collectionId: clipartData.collectionId,
        id: clipartData.id,
        name: name.trim(),
      });
    }
    initialName.current = name.trim();
  };

  const details: AssetDetailRow[] = isCollection
    ? [
        { label: 'Items', value: collectionData?.itemsCount },
        { label: 'Date created', value: formatDate(collectionData?.createdAt) },
        { label: 'Date modified', value: formatDate(collectionData?.updatedAt) },
      ]
    : [
        { label: 'Date created', value: formatDate(clipartData?.createdAt) },
        { label: 'Date modified', value: formatDate(clipartData?.updatedAt) },
      ];

  if (!data) return null;

  return (
    <AssetInfoPanel
      thumbnail={{
        // A clipart with no thumbnail of its own shows its picture, never the blank backdrop.
        src: isCollection ? collectionThumbnail : clipartData && clipartThumbnailUrl(clipartData),
        source: clipartData && clipartImageUrl(clipartData),
        onSave: !clipartData
          ? (value) =>
              collectionData && collectionThumbnailSave.changeThumbnail(collectionData.id, value)
          : async (value) => {
              await thumbnailMutation.mutateAsync({
                collectionId: clipartData.collectionId,
                id: clipartData.id,
                value,
              });
            },
        crop: cropFromRecord(data),
        isSaving: thumbnailMutation.isPending || collectionThumbnailSave.isSavingThumbnail,
        picker:
          clipartData || !collectionData
            ? thumbnailPicker
            : {
                noun: 'clipart',
                collectionName: collectionData.name,
                source: { type: 'clipart', libraryId, collectionId: collectionData.id },
              },
      }}
      name={name}
      onNameChange={setName}
      onNameCommit={handleNameSave}
      onNameCancel={() => setName(initialName.current)}
      nameErrorLabel={
        isCollection ? 'Please type your collection name' : 'Please type your clipart name'
      }
      tags={
        isCollection
          ? {
              tags: collectionData?.tags?.map((tag) => tag.name) ?? [],
              onAddTag,
              onRemoveTag,
              onDeleteTag,
              onSelectTag,
            }
          : undefined
      }
      details={details}
      deleteLabel={isCollection ? undefined : 'Delete clipart'}
      onDelete={onDelete}
      onClose={onClose}
    />
  );
}
