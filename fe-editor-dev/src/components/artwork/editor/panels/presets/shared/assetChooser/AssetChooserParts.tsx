'use client';

import type React from 'react';
import PresetLoadError from '@/components/artwork/editor/panels/presets/shared/PresetLoadError';
import SearchNoResult from '@/components/artwork/editor/panels/presets/shared/SearchNoResult';
import { LibraryCard } from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import { ChooserItem } from '@/components/artwork/editor/panels/presets/shared/assetChooser/ChooserItem';
import { ColorSwatchGrid } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import CollectionStrip from '@/components/artwork/editor/panels/presets/shared/assetChooser/CollectionStrip';
import type { NamedRef } from '@makeit-pod/core/personalization/library';
import {
  libraryPalettes,
  previewUrls,
  type ChooserLibrary,
  type CollectionSection,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/chooserChoices';
import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';

export type ChooserItemPointerDown = (
  choice: LibraryAssetChoice,
) => React.PointerEventHandler<HTMLButtonElement> | undefined;

export type ChooserActions = {
  config: AssetPanelConfig;
  isItemSelected?: (choice: LibraryAssetChoice) => boolean;
  chooseItem: (choice: LibraryAssetChoice) => void;
  itemPointerDown: ChooserItemPointerDown;
  openLibrary: (next: NamedRef) => void;
  openCollection: (libraryId: number, next: NamedRef) => void;
  hideStripEndButton?: boolean;
  refineFolderPalettes?: boolean;
};

export const isSwatchChooser = (config: AssetPanelConfig) => config.itemStyle === 'swatch';

export function ChooserNoResult(): React.ReactElement {
  return (
    <div className='px-4 py-5'>
      <SearchNoResult />
    </div>
  );
}

export function ChooserLoadError({ onRetry }: { onRetry: () => void }): React.ReactElement {
  return <PresetLoadError text="Couldn't load your library." onRetry={onRetry} />;
}

export function ChooserLibraryGrid({
  libraries,
  loadedLibraries,
  className,
  actions,
}: {
  libraries: ChooserLibrary[];
  loadedLibraries?: ChooserLibrary[];
  className: string;
  actions: ChooserActions;
}): React.ReactElement {
  const isSwatch = isSwatchChooser(actions.config);
  const palettesOf = (item: ChooserLibrary) =>
    libraryPalettes(loadedLibraries?.find((entry) => entry.id === item.id) ?? item);
  return (
    <div className={`grid grid-cols-2 gap-x-2 gap-y-4 ${className}`}>
      {libraries.map((item) => (
        <LibraryCard
          key={item.id}
          name={item.name}
          previews={isSwatch ? [] : previewUrls(item.previewItems)}
          palettes={isSwatch ? palettesOf(item) : undefined}
          refinedPalette={actions.refineFolderPalettes}
          onClick={() => actions.openLibrary({ id: item.id, name: item.name })}
        />
      ))}
    </div>
  );
}

export function ChooserItemGrid({
  items,
  actions,
}: {
  items: LibraryAssetChoice[];
  actions: ChooserActions;
}): React.ReactElement {
  const { config, isItemSelected, chooseItem, itemPointerDown } = actions;
  const children = items.map((item) => (
    <ChooserItem
      key={item.id}
      item={item}
      itemStyle={config.itemStyle}
      fit={config.thumbnailFit}
      selected={isItemSelected?.(item)}
      onChoose={chooseItem}
      onPointerDown={itemPointerDown(item)}
    />
  ));
  if (isSwatchChooser(config)) {
    return <ColorSwatchGrid className='px-4 py-2.5'>{children}</ColorSwatchGrid>;
  }
  return <div className='grid grid-cols-2 gap-x-3 gap-y-5 px-4 py-2.5'>{children}</div>;
}

export function ChooserCollectionStrip({
  section,
  libraryId,
  className,
  actions,
}: {
  section: CollectionSection;
  libraryId: number;
  className: string;
  actions: ChooserActions;
}): React.ReactElement {
  const {
    config,
    isItemSelected,
    chooseItem,
    itemPointerDown,
    openCollection,
    hideStripEndButton,
  } = actions;
  return (
    <CollectionStrip
      name={section.name}
      items={section.items.map((item) => ({
        ...item,
        libraryId,
        collectionId: section.id,
        collectionName: section.name,
      }))}
      isLoading={section.isLoading}
      emptyText={section.isError ? undefined : config.emptyCollectionText}
      fit={config.thumbnailFit}
      itemStyle={config.itemStyle}
      isItemSelected={isItemSelected}
      className={className}
      onViewAll={() => openCollection(libraryId, { id: section.id, name: section.name })}
      onChoose={chooseItem}
      itemPointerDown={itemPointerDown}
      hideEndButton={hideStripEndButton}
    />
  );
}
