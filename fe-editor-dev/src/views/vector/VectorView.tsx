'use client';

import { vectorAsset } from '@/constants/folderTreeAssets.constant';
import AssetLibrariesView from '@/views/assets/AssetLibrariesView';

export default function VectorView() {
  return <AssetLibrariesView asset={vectorAsset} />;
}
