'use client';

import type React from 'react';
import Image from 'next/image';
import { SquareArrowOutUpRight } from 'lucide-react';
import Button from '@/components/system/Button/Button';

const EMPTY_FOLDER_SRC = '/images/image-layer/folder-icon.png';

export default function AssetChooserEmptyState({
  text,
  actionLabel,
  href,
  className,
}: {
  text: string;
  actionLabel: string;
  href: string;
  className: string;
}): React.ReactElement {
  return (
    <div className={`flex flex-col items-center gap-6 px-2 ${className}`}>
      <div className='flex flex-col items-center gap-2'>
        <Image src={EMPTY_FOLDER_SRC} alt='' width={88} height={88} />
        <p className='t12-medium m-0 text-center text-(--content-neutral-medium)'>{text}</p>
      </div>
      <Button
        color='neutral'
        size='small'
        icon='right'
        iconElement={<SquareArrowOutUpRight size={16} />}
        onPress={() => window.open(href, '_blank', 'noopener,noreferrer')}
      >
        {actionLabel}
      </Button>
    </div>
  );
}
