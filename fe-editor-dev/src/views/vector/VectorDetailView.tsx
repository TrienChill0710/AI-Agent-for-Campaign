'use client';

import { vectorAsset } from '@/constants/folderTreeAssets.constant';
import AssetLibraryView from '@/views/assets/AssetLibraryView';

interface VectorDetailViewProps {
  folderId: string;
}

export default function VectorDetailView({ folderId }: VectorDetailViewProps) {
  return <AssetLibraryView asset={vectorAsset} libraryId={folderId} />;
}
