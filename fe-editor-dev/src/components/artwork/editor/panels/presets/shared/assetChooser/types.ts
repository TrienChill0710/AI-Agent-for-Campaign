import type { ChooserAssetType } from '@/hooks/artwork/editor/useLibraryAssetItems';
import type { AssetChooserKind } from '@makeit-pod/core/personalization/assetChooser';

export interface AssetPanelConfig {
  kind?: AssetChooserKind;
  assetType: ChooserAssetType;
  itemStyle: 'card' | 'swatch';
  title: string;
  chooseTitle: string;
  itemTabLabel: string;
  emptyCollectionText: string;
  thumbnailFit: 'cover' | 'contain';
  libraryListHref: string;
  libraryHref: (libraryId: number) => string;
  collectionHref: (libraryId: number, collectionId: number) => string;
}
