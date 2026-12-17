import { Eye } from 'lucide-react';
import { PREVIEW_SKELETON_CARD_COUNT } from '@/constants/campaign.constants';
import styles from '../../Campaign.module.css';
import OptionSkeletonCard from './OptionSkeletonCard';

const SKELETON_CARDS = Array.from({ length: PREVIEW_SKELETON_CARD_COUNT }, (_, index) => index);

export default function PreviewEmptyState() {
  return (
    <div className='relative flex h-full min-w-0 flex-1 flex-col overflow-hidden'>
      <div className='flex w-full flex-col gap-6' aria-hidden='true'>
        {SKELETON_CARDS.map((index) => (
          <OptionSkeletonCard key={index} barClass='bg-(--background-neutral-medium)' />
        ))}
      </div>
      <div className={`absolute inset-0 ${styles.previewFade}`} aria-hidden='true' />
      <div className='absolute inset-0 flex flex-col items-center justify-center gap-3'>
        <Eye
          size={48}
          strokeWidth={1.5}
          className='text-(--content-neutral-strong)'
          aria-hidden='true'
        />
        <p className='text-center text-(--content-neutral-medium) t16-semibold'>
          Add your first option set to begin personalize the product
        </p>
      </div>
    </div>
  );
}
