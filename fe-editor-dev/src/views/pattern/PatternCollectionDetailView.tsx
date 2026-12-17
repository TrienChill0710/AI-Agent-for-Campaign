'use client';

import { patternAsset } from '@/constants/folderTreeAssets.constant';
import AssetCollectionView from '@/views/assets/AssetCollectionView';

interface PatternCollectionDetailViewProps {
  folderId: string;
  collectionId: string;
}

export default function PatternCollectionDetailView({
  folderId,
  collectionId,
}: PatternCollectionDetailViewProps) {
  return (
    <AssetCollectionView asset={patternAsset} libraryId={folderId} collectionId={collectionId} />
  );
}
