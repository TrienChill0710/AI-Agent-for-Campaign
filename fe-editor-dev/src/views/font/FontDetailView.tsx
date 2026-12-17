'use client';

import { fontAsset } from '@/constants/folderTreeAssets.constant';
import AssetLibraryView from '@/views/assets/AssetLibraryView';

interface FontDetailViewProps {
  folderId: string;
}

export default function FontDetailView({ folderId }: FontDetailViewProps) {
  return <AssetLibraryView asset={fontAsset} libraryId={folderId} />;
}
