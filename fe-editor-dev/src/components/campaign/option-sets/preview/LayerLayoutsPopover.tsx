import Image from 'next/image';
import type { ArtworkLayout } from '@/types/campaign.types';
import styles from './LayerLayoutsPopover.module.css';

const layoutThumbnailClass = `${styles.thumbnail} size-16 rounded-lg border border-(--border-neutral-light) bg-(--background-common-inverse) object-cover`;

interface LayerLayoutsPopoverProps {
  layerName: string;
  layouts: ArtworkLayout[];
}

export default function LayerLayoutsPopover({ layerName, layouts }: LayerLayoutsPopoverProps) {
  return (
    <div className='flex w-72 flex-col items-center'>
      <div className='flex w-full flex-col gap-3 rounded-2xl bg-(--background-common-surface) p-3'>
        <div className='flex w-full items-start gap-2'>
          <span className='min-w-0 flex-1 text-(--content-neutral-medium) t12-regular'>
            From layer
          </span>
          <span className='min-w-0 flex-1 truncate text-right text-(--content-neutral-strong) t12-medium'>
            {layerName}
          </span>
        </div>
        <div className='flex w-full flex-col gap-2.5'>
          <span className='w-full text-(--content-neutral-medium) t12-regular'>
            Displayed on layout
          </span>
          <div className='flex w-full flex-wrap gap-3'>
            {layouts.map((layout) => (
              <div
                key={layout.id}
                className='flex w-20 shrink-0 flex-col items-center gap-2 overflow-hidden rounded-lg bg-(--background-neutral-light) p-2'
              >
                {layout.thumbnail ? (
                  <Image
                    src={layout.thumbnail}
                    width={64}
                    height={64}
                    unoptimized
                    alt=''
                    className={layoutThumbnailClass}
                  />
                ) : (
                  <span className={layoutThumbnailClass} />
                )}
                <span className='w-full truncate text-center text-(--content-neutral-medium) t10-medium'>
                  {layout.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
