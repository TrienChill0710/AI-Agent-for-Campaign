'use client';

import { fontAsset } from '@/constants/folderTreeAssets.constant';
import AssetCollectionView from '@/views/assets/AssetCollectionView';

interface FontCollectionDetailViewProps {
  folderId: string;
  collectionId: string;
}

export default function FontCollectionDetailView({
  folderId,
  collectionId,
}: FontCollectionDetailViewProps) {
  return <AssetCollectionView asset={fontAsset} libraryId={folderId} collectionId={collectionId} />;
}
