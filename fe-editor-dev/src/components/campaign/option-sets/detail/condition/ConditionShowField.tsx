'use client';

import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { OPTION_TYPE_ICONS } from './conditionIcons';

export default function ConditionShowField({ option }: { option: CampaignOption }) {
  const Icon = OPTION_TYPE_ICONS[option.type];

  return (
    <div className='flex h-9 w-full items-center gap-2 rounded-xl border border-(--border-neutral-light) bg-(--background-neutral-light) px-3'>
      <Icon size={16} className='shrink-0 text-(--content-neutral-strong)' aria-hidden='true' />
      <span className='min-w-0 flex-1 truncate text-(--content-neutral-strong) t12-regular'>
        {option.label}
      </span>
    </div>
  );
}
