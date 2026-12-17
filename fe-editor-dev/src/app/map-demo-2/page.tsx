'use client';

import dynamic from 'next/dynamic';

const MapDemoLoader = dynamic(
  () => import('@/components/editor/mapDemo2/MapDemo2').then((mod) => mod.MapDemo2),
  {
    ssr: false,
    loading: () => (
      <div className='fixed inset-0 flex items-center justify-center overflow-hidden bg-(--background-common-canvas)'>
        <div className='flex flex-col items-center gap-3'>
          <div className='h-9 w-9 animate-spin rounded-full border-4 border-(--background-neutral-medium) border-t-(--background-primary-default)' />
          <p className='text-sm text-(--content-neutral-medium)'>Loading map demo 2...</p>
        </div>
      </div>
    ),
  },
);

export default function MapDemo2Page() {
  return <MapDemoLoader />;
}
