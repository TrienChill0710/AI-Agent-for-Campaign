'use client';

import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button as RACButton } from 'react-aria-components';

interface CampaignModalHeaderProps {
  title: string;
  onClose: () => void;
  actions?: ReactNode;
}

export default function CampaignModalHeader({ title, onClose, actions }: CampaignModalHeaderProps) {
  return (
    <div className='flex items-center justify-between gap-3 px-4 pt-4 pb-6'>
      <div className='flex min-w-0 flex-1 items-center gap-2'>
        <RACButton
          className='flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-(--content-neutral-strong) hover:bg-black/4'
          aria-label='Close'
          onPress={onClose}
        >
          <X size={24} aria-hidden='true' />
        </RACButton>
        <h2 className='whitespace-nowrap text-(--content-foreground) t24-semibold'>{title}</h2>
      </div>
      <div className='flex items-center gap-3'>{actions}</div>
    </div>
  );
}
