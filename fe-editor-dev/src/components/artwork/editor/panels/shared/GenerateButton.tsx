'use client';

import { Loader2 } from 'lucide-react';
import type React from 'react';
import Button from '@/components/system/Button/Button';

/**
 * Full-width Generate under a word field. It never takes focus on press: the blur would turn
 * the typed word into a tag, the taller tag row would push this button down before the click
 * lands, and the click would be lost. The handler collects the typed word itself.
 */
export default function GenerateButton({
  onPress,
  isDisabled,
  isPending = false,
}: {
  onPress: () => void;
  isDisabled?: boolean;
  /** Shows a spinner (and disables) while a Generate is running. */
  isPending?: boolean;
}): React.ReactElement {
  return (
    <Button
      variant='fill'
      color='primary'
      size='medium'
      preventFocusOnPress
      isDisabled={isPending || isDisabled}
      icon={isPending ? 'left' : 'none'}
      iconElement={<Loader2 size={16} className='animate-spin' />}
      onPress={onPress}
      wrapperClassName='w-full'
      className='w-full!'
    >
      Generate
    </Button>
  );
}
