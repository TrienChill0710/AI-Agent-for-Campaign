'use client';

import type React from 'react';
import PersonalizeEmptyIllustration from '@/assets/images/artwork/personalize-empty.svg';
import Button from '@/components/system/Button/Button';

const TOP_PADDING = { loose: 'pt-8', tight: 'pt-3', none: '' };

export default function PersonalizeEmptyState({
  text,
  actionLabel,
  onPress,
  topPadding = 'loose',
}: {
  text: string;
  actionLabel: string;
  onPress: () => void;
  topPadding?: keyof typeof TOP_PADDING;
}): React.ReactElement {
  return (
    <div className={`flex flex-col items-center gap-6 px-6 pb-8 ${TOP_PADDING[topPadding]}`}>
      <div className='flex flex-col items-center gap-2'>
        <PersonalizeEmptyIllustration aria-hidden='true' className='size-22 shrink-0' />
        <p className='t12-medium text-center text-(--content-neutral-medium)'>{text}</p>
      </div>
      <Button color='neutral' size='small' onPress={onPress}>
        {actionLabel}
      </Button>
    </div>
  );
}
