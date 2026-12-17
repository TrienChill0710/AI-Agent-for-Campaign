'use client';

import CollectionFolder from '@/components/assets/CollectionFolder';

/** The width the card's folder is drawn at; the Move row shows it scaled down, so it is the same folder. */
const DRAWN_WIDTH = 202;
const DRAWN_HEIGHT = 179;
const ROW_WIDTH = 72;

/** The flap is half clear here, so the back is cut off along the flap's top edge to keep its lower edge from showing through. */
const BACK_ABOVE_FLAP =
  "[&_svg[viewBox='0_0_181_102']]:[clip-path:polygon(0_0,100%_0,100%_64%,57%_64%,52.6%_60.5%,48.4%_53%,43.8%_49.5%,0_49.5%)]"; // design-allow-arbitrary: cuts the folder SVG's back along its flap; a one-off polygon no token carries

interface MoveTargetFolderProps {
  images: string[];
  thumbnail?: string;
  fit?: 'contain' | 'cover';
}

/** A collection's folder, as on its card, at the size of a Move row. */
export default function MoveTargetFolder({ images, thumbnail, fit }: MoveTargetFolderProps) {
  return (
    <span
      className={`pointer-events-none relative shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.12)] [&_svg_path]:fill-[#F8F8F9] [&_svg_path]:stroke-transparent [&_g>path]:[fill-opacity:0.8] ${BACK_ABOVE_FLAP}`} // design-allow-arbitrary: recolours the card's folder SVG for the Move row; no token carries these values
      style={{ width: ROW_WIDTH, aspectRatio: `${DRAWN_WIDTH} / ${DRAWN_HEIGHT}` }}
      aria-hidden
    >
      <span
        className='absolute top-0 left-0 origin-top-left'
        style={{
          width: DRAWN_WIDTH,
          height: DRAWN_HEIGHT,
          transform: `scale(${ROW_WIDTH / DRAWN_WIDTH})`,
        }}
      >
        <CollectionFolder
          images={images}
          thumbnail={thumbnail ?? images[0]}
          thumbnailIndex={thumbnail ? -1 : 0}
          fit={fit}
        />
      </span>
    </span>
  );
}
