'use client';

import Button from '@/components/system/Button/Button';
import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useColumnFlip } from '@/hooks/useColumnFlip';
import type { ArtworkItem } from '@/types/artwork.types';
import { getArtworkItemKey } from '@/types/artwork.types';
import ArtworkCard, {
  type ArtworkCardCollectionProps,
  type ArtworkCardRenameProps,
  type ArtworkCardSelectionProps,
} from './ArtworkCard';

interface ArtworkGridProps {
  items: ArtworkItem[];
  collection: ArtworkCardCollectionProps;
  selection: ArtworkCardSelectionProps;
  rename: ArtworkCardRenameProps;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
}

export default function ArtworkGrid({
  items,
  collection,
  selection,
  rename,
  scrollContainerRef,
}: ArtworkGridProps) {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const triggerItemRef = useRef<HTMLDivElement | null>(null);
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  useColumnFlip(grid);

  useEffect(() => {
    const scrollContainer = scrollContainerRef?.current;

    if (items.length <= 40 || !scrollContainer || !triggerItemRef.current) {
      setShowBackToTop(false);
      return;
    }

    const handleScroll = () => {
      const triggerItem = triggerItemRef.current;

      if (!triggerItem) {
        setShowBackToTop(false);
        return;
      }

      const containerBottom = scrollContainer.getBoundingClientRect().bottom;
      const triggerTop = triggerItem.getBoundingClientRect().top;

      setShowBackToTop(triggerTop <= containerBottom);
    };

    handleScroll();
    scrollContainer.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      scrollContainer.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [items.length, scrollContainerRef]);

  return (
    <>
      <div ref={setGrid} className='artwork-grid'>
        {items.map((item, index) => (
          <div
            key={getArtworkItemKey(item)}
            data-item-key={getArtworkItemKey(item)}
            className='rounded-2xl'
            ref={index === 40 ? triggerItemRef : undefined}
          >
            <ArtworkCard
              item={item}
              collection={collection}
              selection={selection}
              rename={rename}
            />
          </div>
        ))}
      </div>

      {showBackToTop && (
        <Button
          variant='outline'
          color='neutral'
          size='small'
          icon='left'
          iconElement={<ArrowUp size={16} />}
          onClick={() => scrollContainerRef?.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          className='relative z-10 bg-(--background-common-surface)! shadow-(--effect-elevation-bottom-100)'
          wrapperClassName='fixed bottom-8 right-8 z-10 isolate flex'
        >
          Back to top
        </Button>
      )}
    </>
  );
}
