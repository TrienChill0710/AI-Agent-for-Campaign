import type React from 'react';

interface CardGridSkeletonProps {
  /** Number of placeholder cards. */
  count: number;
  /** Grid layout of the real list it stands in for (columns, gaps). */
  className: string;
}

/** Loading placeholder for a grid of square thumbnail cards with a name line. */
export default function CardGridSkeleton({
  count,
  className,
}: CardGridSkeletonProps): React.ReactElement {
  return (
    <div className={className} aria-busy='true'>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className='flex flex-col gap-2'>
          <div className='aspect-square w-full animate-pulse rounded-xl bg-(--background-neutral-light)' />
          <div className='h-3 w-2/3 animate-pulse rounded bg-(--background-neutral-light)' />
        </div>
      ))}
    </div>
  );
}
