'use client';

import dynamic from 'next/dynamic';

const MoonPhaseDemoLoader = dynamic(
  () => import('@/components/editor/moonPhaseDemo/MoonPhaseDemo').then((mod) => mod.MoonPhaseDemo),
  {
    ssr: false,
    loading: () => (
      <div className='fixed inset-0 flex items-center justify-center overflow-hidden bg-(--background-common-canvas)'>
        <div className='flex flex-col items-center gap-3'>
          <div className='h-9 w-9 animate-spin rounded-full border-4 border-(--background-neutral-medium) border-t-(--background-primary-default)' />
          <p className='text-sm text-(--content-neutral-medium)'>Loading moon phase demo...</p>
        </div>
      </div>
    ),
  },
);

export default function MoonPhaseDemoPage() {
  return <MoonPhaseDemoLoader />;
}
