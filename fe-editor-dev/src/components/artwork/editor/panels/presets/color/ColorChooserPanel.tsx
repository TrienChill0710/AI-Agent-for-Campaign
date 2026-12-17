'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import AssetChooserView from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserView';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import { isSameColor } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import SolidColorPicker from '@/components/artwork/editor/panels/presets/color/SolidColorPicker';
import { routesConstant } from '@/constants/router.constant';
import { chooserLocationFromColorConfig } from '@makeit-pod/core/personalization/library';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { useSelectedVectorLayer } from '@/hooks/artwork/editor/useSelectedVectorLayer';
import { assignChooserAsset, confirmSharedLibraryRemoval } from '@/lib/artwork/assignChooserAsset';
import { useAssetChooserStore } from '@/stores/artwork/assetChooserStore';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export const COLOR_PANEL_CONFIG: AssetPanelConfig = {
  kind: 'color',
  assetType: 'color',
  title: 'Color',
  chooseTitle: 'Choose color',
  itemTabLabel: 'Color',
  emptyCollectionText: 'No colors in this collection yet',
  thumbnailFit: 'cover',
  itemStyle: 'swatch',
  libraryListHref: routesConstant.color,
  libraryHref: routesConstant.colorDetail,
  collectionHref: routesConstant.paletteDetail,
};

const TABS = [
  { id: 'custom', label: 'Custom' },
  { id: 'libraries', label: 'Libraries' },
];

type ChooserTab = 'custom' | 'libraries';

export default function ColorChooserPanel({
  onClose,
}: {
  onClose: () => void;
}): React.ReactElement {
  const { selectedLayoutId, selectedLayer } = useSelectedVectorLayer();
  const [initialLocation] = useState(() =>
    chooserLocationFromColorConfig(selectedLayer?.config?.fillLibrary),
  );
  const [tab, setTab] = useState<ChooserTab>(initialLocation ? 'libraries' : 'custom');
  const target = useAssetChooserStore((state) => state.target);
  const fill = selectedLayer?.fill;

  const isConfirmingRef = useRef(false);

  const applyColor = async (color: ArtworkColor) => {
    if (!selectedLayoutId || !selectedLayer || isConfirmingRef.current) return;
    const store = useArtworkEditorStore.getState();
    if (!selectedLayer.config?.fillLibrary) {
      store.setVectorFill(selectedLayoutId, selectedLayer.id, color);
      return;
    }
    isConfirmingRef.current = true;
    const twins = await confirmSharedLibraryRemoval(
      'color',
      selectedLayoutId,
      selectedLayer.id,
    ).finally(() => {
      isConfirmingRef.current = false;
    });
    if (!twins) return;
    for (const { layoutId, layer } of [
      { layoutId: selectedLayoutId, layer: selectedLayer },
      ...twins,
    ]) {
      const { fillLibrary: _, colorCollections: __, ...config } = layer.config ?? {};
      store.setVectorFill(layoutId, layer.id, color);
      store.updateLayerBounds(layoutId, layer.id, { config });
    }
  };

  const handleChoose = (choice: LibraryAssetChoice) => {
    if (target) void assignChooserAsset(target, choice);
  };

  const isSelected = (color: ArtworkColor) => isSameColor(fill, color);

  const tabs = (
    <SegmentedTab
      aria-label='Color source'
      size='small'
      fullWidth
      items={TABS}
      selectedKey={tab}
      onSelectionChange={(key) => setTab(key as ChooserTab)}
    />
  );

  return (
    <section
      className='panel-width-260 editor-side-panel-height flex flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label='Choose color'
    >
      <AssetChooserView
        config={COLOR_PANEL_CONFIG}
        headerExtra={tabs}
        content={
          tab === 'custom' ? (
            <SolidColorPicker
              color={fill ?? { hex: '#000000', alpha: 100 }}
              selectedColor={fill}
              onChange={applyColor}
            />
          ) : undefined
        }
        initialLocation={initialLocation}
        isItemSelected={(item) => !!item.fill && isSelected(item.fill)}
        onClose={onClose}
        onChoose={handleChoose}
      />
    </section>
  );
}
