'use client';

import type { ReactNode } from 'react';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text';

function AssetPageStateShell({ children }: { children: ReactNode }) {
  return (
    <div className='flex h-full items-center justify-center bg-(--background-common-canvas)'>
      {children}
    </div>
  );
}

interface AssetPageNotFoundProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

export function AssetPageNotFound({ message, actionLabel, onAction }: AssetPageNotFoundProps) {
  return (
    <AssetPageStateShell>
      <div className='flex flex-col items-center gap-4 text-center'>
        <Text as='p' size='16' color='muted'>
          {message}
        </Text>
        <Button variant='ghost' color='primary' size='large' onPress={onAction}>
          {actionLabel}
        </Button>
      </div>
    </AssetPageStateShell>
  );
}
