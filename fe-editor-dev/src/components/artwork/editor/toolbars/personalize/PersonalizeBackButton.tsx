'use client';

import type React from 'react';
import Button from '@/components/system/Button/Button';
import { exitPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';

export default function PersonalizeBackButton(): React.ReactElement {
  return (
    <div className='absolute bottom-17 left-1/2 z-30 -translate-x-1/2' data-panel>
      <Button
        variant='outline'
        color='neutral'
        size='small'
        className='bg-(--background-common-surface)! shadow-(--shadow-option-preview)'
        onPress={exitPersonalizeMode}
      >
        Back to design
      </Button>
    </div>
  );
}
