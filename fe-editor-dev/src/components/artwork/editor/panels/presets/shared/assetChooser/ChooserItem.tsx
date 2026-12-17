'use client';

import type React from 'react';
import {
  ItemCard,
  ItemTile,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import { ColorSwatch } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';

export type ChooserItemStyle = 'card' | 'swatch';

export function ChooserItem({
  item,
  itemStyle,
  tile = false,
  fit,
  selected,
  onChoose,
  onPointerDown,
}: {
  item: LibraryAssetChoice;
  itemStyle: ChooserItemStyle;
  tile?: boolean;
  fit: 'cover' | 'contain';
  selected?: boolean;
  onChoose: (item: LibraryAssetChoice) => void;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
}): React.ReactElement | null {
  if (itemStyle === 'swatch') {
    return item.fill ? (
      <ColorSwatch
        color={item.fill}
        label={item.name}
        selected={selected}
        onClick={() => onChoose(item)}
      />
    ) : null;
  }
  const Card = tile ? ItemTile : ItemCard;
  return (
    <Card
      src={item.src}
      name={item.name}
      fit={fit}
      onClick={() => onChoose(item)}
      onPointerDown={onPointerDown}
    />
  );
}
