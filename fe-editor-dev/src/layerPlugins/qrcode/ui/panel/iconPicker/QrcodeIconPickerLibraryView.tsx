'use client';

import type React from 'react';
import AssetChooserView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserView';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import { routesConstant } from '@/constants/router.constant';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { TilePickerTitle } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerParts';

const QR_ICON_LIBRARY_CONFIG: AssetPanelConfig = {
  kind: 'vector',
  assetType: 'vector',
  itemStyle: 'card',
  title: 'All icons',
  chooseTitle: 'All icons',
  itemTabLabel: 'Icon',
  emptyCollectionText: 'No icons in this collection yet',
  thumbnailFit: 'contain',
  libraryListHref: routesConstant.vector,
  libraryHref: routesConstant.vectorDetail,
  collectionHref: routesConstant.vectorCollectionDetail,
};

/**
 * "All icons" drill-in: the shop's vector libraries through the editor's asset chooser
 * (library → collection → icons, with search), titled "← All icons".
 */
export default function QrcodeIconPickerLibraryView({
  selectedAssetId,
  onBack,
  onChoose,
  onClose,
}: {
  selectedAssetId: number | null;
  onBack: () => void;
  onChoose: (choice: LibraryAssetChoice) => void;
  onClose: () => void;
}): React.ReactElement {
  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <AssetChooserView
        config={QR_ICON_LIBRARY_CONFIG}
        titleNode={<TilePickerTitle title='All icons' onBack={onBack} />}
        isItemSelected={(choice) => choice.id === selectedAssetId}
        onChoose={onChoose}
        onClose={onClose}
      />
    </div>
  );
}
