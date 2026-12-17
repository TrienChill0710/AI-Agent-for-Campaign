'use client';

import { CUSTOM_OPTION_SECTIONS } from '@/constants/campaign.constants';
import type { OptionType } from '@makeit-pod/core/personalization/options/types';
import CustomOptionCard from './CustomOptionCard';

export default function CustomOptionGrid({ onAdd }: { onAdd: (type: OptionType) => void }) {
  return (
    <>
      {CUSTOM_OPTION_SECTIONS.map((section) => (
        <div
          key={section.title}
          className='flex flex-col gap-4 border-b border-(--border-neutral-light) p-4'
        >
          <h4 className='text-(--content-neutral-strong) t12-semibold'>{section.title}</h4>
          <div className='grid grid-cols-2 gap-5'>
            {section.types.map((type) => (
              <CustomOptionCard key={type} type={type} onAdd={onAdd} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
