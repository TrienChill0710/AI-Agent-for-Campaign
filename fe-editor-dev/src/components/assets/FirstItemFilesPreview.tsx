'use client';

import { CollectionThumbnail, FolderThumbnail } from '@/components/assets/AssetSearch';
import {
  type FirstItemThumbnailType,
  useFirstItemFiles,
  useLibraryFirstFiles,
} from '@/hooks/assets/useFirstItemThumbnail';

const STACKED = 3;

interface FirstItemFilesPreviewProps {
  type: FirstItemThumbnailType;
  libraryId: number | string;
  collectionId: number;
  fit?: 'contain' | 'cover';
}

export function CollectionFilesSearchThumbnail({
  type,
  libraryId,
  collectionId,
  fit,
}: FirstItemFilesPreviewProps) {
  const { files } = useFirstItemFiles(type, libraryId, collectionId, STACKED);
  return <CollectionThumbnail previews={files ?? []} fit={fit} />;
}

export function LibraryFilesSearchThumbnail({
  type,
  libraryId,
  fit,
}: Omit<FirstItemFilesPreviewProps, 'collectionId'>) {
  const { files } = useLibraryFirstFiles(type, libraryId, STACKED);
  return <FolderThumbnail previews={files ?? []} fit={fit} />;
}
