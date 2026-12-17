'use client';

interface CampaignGridSkeletonProps {
  count?: number;
  label: string;
}

export function CampaignSkeletonCards({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className='flex w-full animate-pulse flex-col gap-4' aria-hidden='true'>
      <div className='aspect-square w-full rounded-2xl bg-(--background-neutral-medium)' />
      <div className='h-6 w-3/5 rounded-md bg-(--background-neutral-medium)' />
    </div>
  ));
}

export default function CampaignGridSkeleton({ count = 10, label }: CampaignGridSkeletonProps) {
  return (
    <div
      className='grid w-full grid-cols-2 gap-4 md:grid-cols-3 md:gap-12 lg:grid-cols-4 xl:grid-cols-5'
      role='status'
      aria-label={label}
    >
      <CampaignSkeletonCards count={count} />
    </div>
  );
}
