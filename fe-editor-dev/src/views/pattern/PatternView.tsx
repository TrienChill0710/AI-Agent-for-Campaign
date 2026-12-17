'use client';

import { patternAsset } from '@/constants/folderTreeAssets.constant';
import AssetLibrariesView from '@/views/assets/AssetLibrariesView';

export default function PatternView() {
  return <AssetLibrariesView asset={patternAsset} />;
}
