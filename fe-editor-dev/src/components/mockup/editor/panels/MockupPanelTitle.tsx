'use client';

import type React from 'react';
import Text from '@/components/system/Text/Text';

export function MockupPanelTitle({ title }: { title: string }): React.ReactElement {
  return (
    <div className='flex shrink-0 flex-col justify-center border-b border-(--border-neutral-light) bg-(--background-common-surface) px-3.75 py-4.75'>
      <div className='flex h-6 items-center'>
        <Text size='12' weight='semibold' color='muted' className='truncate'>
          {title}
        </Text>
      </div>
    </div>
  );
}
