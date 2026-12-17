import { fontAssetHooks } from '@/hooks/assets/fontAssetHooks';
import { patternAssetHooks } from '@/hooks/assets/patternAssetHooks';
import { vectorAssetHooks } from '@/hooks/assets/vectorAssetHooks';
import { routesConstant } from '@/constants/router.constant';
import type { FolderTreeAsset } from '@/interfaces/folderTreeAsset.interface';

export const vectorAsset: FolderTreeAsset = {
  type: 'vector',
  label: 'Vector',
  noun: 'vector',
  itemsTitle: 'Vectors',
  routes: {
    libraries: routesConstant.vector,
    library: routesConstant.vectorDetail,
    collection: routesConstant.vectorCollectionDetail,
  },
  ...vectorAssetHooks,
};

export const fontAsset: FolderTreeAsset = {
  type: 'font',
  label: 'Font',
  noun: 'font',
  itemsTitle: 'Fonts',
  routes: {
    libraries: routesConstant.font,
    library: routesConstant.fontDetail,
    collection: routesConstant.fontCollectionDetail,
  },
  ...fontAssetHooks,
};

export const patternAsset: FolderTreeAsset = {
  type: 'pattern',
  label: 'Pattern',
  noun: 'pattern',
  itemsTitle: 'Patterns',
  routes: {
    libraries: routesConstant.pattern,
    library: routesConstant.patternDetail,
    collection: routesConstant.patternCollectionDetail,
  },
  ...patternAssetHooks,
  libraryScrollClassName: 'px-2 pb-16',
};
