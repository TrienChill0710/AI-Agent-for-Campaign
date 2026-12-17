'use client';

import { fontAsset } from '@/constants/folderTreeAssets.constant';
import AssetLibrariesView from '@/views/assets/AssetLibrariesView';

export default function FontView() {
  return <AssetLibrariesView asset={fontAsset} />;
}
