'use client';

import Image from 'next/image';
import Checkbox from '@/components/system/Checkbox/Checkbox';

interface ImageItemProps {
  preview: string;
  name: string;
  selected: boolean;
  uploading?: boolean;
  onClick: () => void;
}

export default function ImageItem({ preview, name, selected, uploading, onClick }: ImageItemProps) {
  if (uploading) {
    return (
      <div className='flex flex-col gap-2 animate-pulse'>
        <div className='aspect-square rounded-xl bg-(--border-neutral-default)' />
        <div className='h-5 w-(--width-skeleton-70) rounded-xl bg-(--border-neutral-default)' />
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-2 cursor-pointer group' onClick={onClick}>
      <div className='relative aspect-square rounded-xl overflow-hidden border border-(--border-neutral-light)'>
        <Image src={preview} alt={name} fill sizes='20vw' className='object-cover' />
        <div
          className={`absolute inset-0 flex items-start justify-end p-2 transition-opacity ${selected ? 'opacity-100 bg-black/40' : 'opacity-0 group-hover:opacity-100 bg-black/40'}`}
        >
          <Checkbox isSelected={selected} onChange={onClick} />
        </div>
      </div>
      <span className='text-sm font-medium text-(--content-neutral-strong) truncate'>{name}</span>
    </div>
  );
}
