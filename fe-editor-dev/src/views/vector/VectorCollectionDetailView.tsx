'use client';

import { vectorAsset } from '@/constants/folderTreeAssets.constant';
import AssetCollectionView from '@/views/assets/AssetCollectionView';

interface VectorCollectionDetailViewProps {
  folderId: string;
  collectionId: string;
}

export default function VectorCollectionDetailView({
  folderId,
  collectionId,
}: VectorCollectionDetailViewProps) {
  return (
    <AssetCollectionView asset={vectorAsset} libraryId={folderId} collectionId={collectionId} />
  );
}
