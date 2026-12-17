'use client';

import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import Text from '@/components/system/Text';
import { useSidebarStore } from '@/stores/sidebarStore';
import SystemSidebar from './SystemSidebar';

type PreviewBackground = 'surface' | 'canvas';

const BACKGROUND_ITEMS: Array<{ id: PreviewBackground; label: string }> = [
  { id: 'surface', label: 'Surface' },
  { id: 'canvas', label: 'Canvas' },
];

const PREVIEW_BACKGROUND_TOKEN: Record<PreviewBackground, string> = {
  surface: 'var(--background-common-surface)',
  canvas: 'var(--background-common-canvas)',
};

export default function SystemShowcaseShell({ children }: { readonly children: ReactNode }) {
  const setSidebarVisible = useSidebarStore((s) => s.setSidebarVisible);
  const [background, setBackground] = useState<PreviewBackground>('surface');

  useEffect(() => {
    setSidebarVisible(false);
    return () => setSidebarVisible(true);
  }, [setSidebarVisible]);

  return (
    <div className='flex h-full border-t border-(--border-neutral-light) bg-(--background-common-surface)'>
      <SystemSidebar />
      <div className='flex min-w-0 grow flex-col'>
        <div className='shrink-0 border-b border-(--border-neutral-light)'>
          <div className='mx-auto flex w-full max-w-240 flex-wrap items-center justify-end gap-x-6 gap-y-2 px-8 py-3'>
            <div className='flex items-center gap-2'>
              <Text size='12' weight='medium' color='muted'>
                Preview background
              </Text>
              <SegmentedTab
                size='small'
                aria-label='Preview background'
                items={BACKGROUND_ITEMS}
                selectedKey={background}
                onSelectionChange={(key) => setBackground(key as PreviewBackground)}
              />
            </div>
          </div>
        </div>
        <main
          className='relative min-h-0 grow overflow-y-auto'
          style={
            {
              '--system-preview-background': PREVIEW_BACKGROUND_TOKEN[background],
            } as CSSProperties
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
