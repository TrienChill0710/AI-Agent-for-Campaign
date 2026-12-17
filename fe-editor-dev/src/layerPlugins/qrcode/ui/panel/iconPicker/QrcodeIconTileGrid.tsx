'use client';

import type React from 'react';
import NextImage from 'next/image';
import { TilePickerTileGrid } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerParts';
import type { QrcodeIconChoice } from './qrcodeIconChoice';

const renderIconTile = (choice: QrcodeIconChoice, large: boolean) => (
  <NextImage
    src={choice.src}
    alt=''
    width={large ? 76 : 44}
    height={large ? 76 : 44}
    unoptimized
    className='size-full object-contain'
  />
);

/** Icon tiles (uploaded, recent, library) drawn from their image URL. */
export default function QrcodeIconTileGrid({
  choices,
  selectedKey,
  large,
  emptyText,
  onChoose,
}: {
  choices: QrcodeIconChoice[];
  selectedKey: string | null;
  large?: boolean;
  emptyText: string;
  onChoose: (choice: QrcodeIconChoice) => void;
}): React.ReactElement {
  return (
    <TilePickerTileGrid
      items={choices}
      selectedKey={selectedKey}
      large={large}
      emptyText={emptyText}
      onChoose={onChoose}
      renderTile={renderIconTile}
    />
  );
}
