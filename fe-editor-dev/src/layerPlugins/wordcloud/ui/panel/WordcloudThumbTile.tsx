import Image from 'next/image';
import type React from 'react';
import type { WcThumbFolder } from '../wordcloud-ui.enum';

const THUMB_SIZE = 52;

/** A preset's tile in a picker: its Figma thumbnail, `<folder>/<value>.svg`. */
export default function WordcloudThumbTile({
  folder,
  value,
}: {
  folder: WcThumbFolder;
  value: string;
}): React.ReactElement {
  return (
    <Image
      src={`${folder}/${value}.svg`}
      alt=''
      width={THUMB_SIZE}
      height={THUMB_SIZE}
      draggable={false}
      unoptimized
      className='size-full object-contain'
    />
  );
}
