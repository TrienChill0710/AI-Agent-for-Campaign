import classNames from 'classnames';
import Image from 'next/image';
import { PREVIEW_LAYER_POPOVER_GAP } from '@/constants/campaign.constants';
import type { ArtworkLayout, LayerBounds } from '@/types/campaign.types';
import PopoverArrow from '@/assets/icons/campaign/popover-arrow.svg';
import LayerLayoutsPopover from './LayerLayoutsPopover';
import styles from './LayerLayoutsPopover.module.css';

export interface PreviewLayer {
  name: string;
  bounds: LayerBounds;
  layouts: ArtworkLayout[];
}

interface ArtworkPreviewProps {
  image: string;
  highlightImage?: string;
  layer?: PreviewLayer | null;
  className?: string;
  frameClassName?: string;
}

const POPOVER_HALF_WIDTH = 144;
const ARROW_INSET = 24;
const ARROW_HEIGHT = 8;

const artworkImage = (image: string) =>
  image ? (
    <Image
      src={image}
      alt='Artwork preview'
      fill
      unoptimized
      decoding='sync'
      sizes='500px'
      className='object-contain'
    />
  ) : null;

export default function ArtworkPreview({
  image,
  highlightImage = '',
  layer = null,
  className = 'min-w-0 flex-1 max-w-89.5',
  frameClassName = 'rounded-lg',
}: ArtworkPreviewProps) {
  const centerX = layer ? layer.bounds.x + layer.bounds.width / 2 : 0;

  return (
    <div className={classNames('relative', className)}>
      <div
        className={classNames(
          'relative aspect-square w-full overflow-hidden border border-(--border-neutral-light) bg-(--background-common-inverse)',
          frameClassName,
        )}
      >
        {artworkImage(image)}
        {layer && highlightImage && (
          <>
            <div className='absolute inset-0 bg-white/50 backdrop-blur-xs' aria-hidden='true' />
            {artworkImage(highlightImage)}
          </>
        )}
      </div>
      {layer && layer.layouts.length > 1 && (
        <div
          className={classNames('pointer-events-none absolute inset-x-0 z-10', styles.popover)}
          style={{
            top: `calc(${layer.bounds.y + layer.bounds.height}% + ${PREVIEW_LAYER_POPOVER_GAP - ARROW_HEIGHT}px)`,
          }}
        >
          <PopoverArrow
            className='-translate-x-1/2 relative block rotate-180 text-(--background-common-surface)'
            style={{
              left: `clamp(${ARROW_INSET}px, ${centerX}%, calc(100% - ${ARROW_INSET}px))`,
            }}
            viewBox='0 0 16 8'
            width={16}
            height={ARROW_HEIGHT}
            aria-hidden='true'
          />
          <div
            className='-translate-x-1/2 relative w-72'
            style={{
              left: `clamp(min(${POPOVER_HALF_WIDTH}px, 50%), ${centerX}%, max(calc(100% - ${POPOVER_HALF_WIDTH}px), 50%))`,
            }}
          >
            <LayerLayoutsPopover layerName={layer.name} layouts={layer.layouts} />
          </div>
        </div>
      )}
    </div>
  );
}
