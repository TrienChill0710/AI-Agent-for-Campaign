'use client';

import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import NoResult from '@/assets/images/common/no-result.svg';
import IconButton from '@/components/system/IconButton/IconButton';
import { assetPanelClass } from '@/constants/assets.constant';

/** The panel before anything is picked: one line, then the 80 illustration. */
export default function AssetInfoPanelMessage({
  children,
  onClose,
  /** Loading says the same way but without the "nothing found" drawing. */
  hasIllustration = true,
}: {
  children: ReactNode;
  onClose?: () => void;
  hasIllustration?: boolean;
}) {
  return (
    <aside className={`${assetPanelClass} flex h-full flex-col px-4 pt-4`}>
      {onClose && (
        <IconButton
          size='24'
          icon={<X size={16} />}
          aria-label='Close details'
          onPress={onClose}
          className='shrink-0 self-end'
        />
      )}

      <div className='flex flex-1 flex-col items-center justify-center gap-4 px-2 py-4'>
        <p className='text-center t12-medium text-(--content-neutral-medium)'>{children}</p>
        {hasIllustration && (
          // The loader drops the viewBox, so it is restored before scaling to 80.
          <NoResult viewBox='0 0 148 148' className='size-20 shrink-0' />
        )}
      </div>
    </aside>
  );
}
