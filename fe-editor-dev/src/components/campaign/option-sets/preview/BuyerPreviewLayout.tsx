'use client';

import type { ReactNode } from 'react';
import type {
  OptionPreviewValue,
  OptionPreviewValues,
} from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import ArtworkPreview from './ArtworkPreview';
import BuyerOptionsForm from './BuyerOptionsForm';

interface BuyerPreviewLayoutProps {
  artworkImage: string;
  title: string;
  options: CampaignOption[];
  values: OptionPreviewValues;
  onValueChange: (id: string, patch: Partial<OptionPreviewValue>) => void;
  onEdit: (id: string) => void;
  isInPage?: (option: CampaignOption) => boolean;
  pageTabs?: ReactNode;
}

export default function BuyerPreviewLayout({
  artworkImage,
  title,
  options,
  values,
  onValueChange,
  onEdit,
  isInPage,
  pageTabs,
}: BuyerPreviewLayoutProps) {
  const content = (
    <>
      <ArtworkPreview
        image={artworkImage}
        className='size-125 shrink-0'
        frameClassName='radius-10'
      />
      <BuyerOptionsForm
        className='h-full w-117.5 shrink-0 overflow-y-auto'
        header={
          <p className='shrink-0 px-3 text-(--content-neutral-strong) t14-semibold'>{title}</p>
        }
        options={options}
        values={values}
        onValueChange={onValueChange}
        buyer={{ onEdit }}
        isInPage={isInPage}
      />
    </>
  );

  return (
    <div className='flex min-h-0 flex-1 items-center justify-center px-4 pb-4'>
      {pageTabs ? (
        <div className='flex h-full max-w-full shrink-0 flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-neutral-light)'>
          {pageTabs}
          <div className='flex min-h-0 flex-1 items-start gap-6 overflow-hidden bg-(--background-common-surface) p-4'>
            {content}
          </div>
        </div>
      ) : (
        <div className='flex h-full max-w-full shrink-0 items-start gap-6 overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-inverse) p-4'>
          {content}
        </div>
      )}
    </div>
  );
}
