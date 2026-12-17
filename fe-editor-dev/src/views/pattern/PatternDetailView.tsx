'use client';

import { patternAsset } from '@/constants/folderTreeAssets.constant';
import AssetLibraryView from '@/views/assets/AssetLibraryView';

interface PatternDetailViewProps {
  folderId: string;
}

export default function PatternDetailView({ folderId }: PatternDetailViewProps) {
  return <AssetLibraryView asset={patternAsset} libraryId={folderId} />;
}
