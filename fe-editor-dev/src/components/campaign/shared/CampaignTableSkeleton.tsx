'use client';

import {
  variantIconButtonClass,
  variantMockupColClass,
  variantRowMainClass,
} from '../products/variantStyles';

export type CampaignTableSkeletonVariant = 'products' | 'variants';

interface CampaignTableSkeletonProps {
  rows?: number;
  label: string;
  variant?: CampaignTableSkeletonVariant;
}

const barClass = 'rounded-md bg-(--background-neutral-medium)';
const checkboxClass = 'h-4 w-4 shrink-0 rounded-sm bg-(--background-neutral-medium)';
const thumbClass = 'h-12 w-12 shrink-0 rounded-md bg-(--background-neutral-medium)';
const rowClass =
  'flex animate-pulse items-center gap-6 border-b border-(--border-neutral-light) px-6 py-4';

function ProductSkeletonRow() {
  return (
    <div className={rowClass} aria-hidden='true'>
      <div className='flex w-100 min-w-0 shrink-0 items-center gap-3'>
        <div className={checkboxClass} />
        <div className={thumbClass} />
        <div className={`${barClass} h-3.5 w-2/5`} />
      </div>
      <div className='min-w-0 flex-1'>
        <div className={`${barClass} h-3.5 w-3/5`} />
      </div>
      <div className='min-w-0 flex-1'>
        <div className={`${barClass} h-5 w-14 rounded-full`} />
      </div>
    </div>
  );
}

function VariantSkeletonRow() {
  return (
    <div className={rowClass} aria-hidden='true'>
      <div className={variantRowMainClass}>
        <div className={checkboxClass} />
        <div className='flex min-w-0 flex-1 flex-col gap-2'>
          <div className={`${barClass} h-3.5 w-2/5`} />
          <div className={`${barClass} h-3 w-1/5`} />
        </div>
      </div>
      <div className={variantMockupColClass}>
        <div className={thumbClass} />
        <div className={`${barClass} h-3.5 w-24`} />
      </div>
      <div className={`${variantIconButtonClass} pointer-events-none`}>
        <div className='h-5 w-5 rounded-full bg-(--background-neutral-medium)' />
      </div>
    </div>
  );
}

export default function CampaignTableSkeleton({
  rows = 6,
  label,
  variant = 'products',
}: CampaignTableSkeletonProps) {
  const Row = variant === 'variants' ? VariantSkeletonRow : ProductSkeletonRow;
  return (
    <div className='flex flex-col' role='status' aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <Row key={index} />
      ))}
    </div>
  );
}
