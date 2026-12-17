'use client';

import type { HoverZoomLens } from '@/hooks/useHoverZoom';
import styles from '@/styles/storefront-settings/preview-product.module.css';

export interface ArtworkZoomLensProps {
  /** Geometry from `useHoverZoom`, in pixels relative to the artwork frame. */
  lens: HoverZoomLens;
  /** Same asset as the artwork below — the lens is a magnified copy of it. */
  src: string;
}

/**
 * The hover magnifier over the product artwork (Figma `159:65201`, node
 * `175:82774`).
 *
 * A square panel stacked above the frame holding its own enlarged copy of the
 * artwork, offset so the hovered region shows through — the design's mechanism,
 * as opposed to scaling the artwork itself. The panel carries the design's
 * two-part drop shadow so it reads as lifted off the image.
 *
 * Every value here is cursor-derived, so all of it is inline: the stylesheet
 * owns the appearance (shadow, radius, clip) and this owns the position.
 *
 * Decorative and inert — `pointer-events: none` keeps it from stealing the
 * pointermove events that position it, which would make it flicker as it
 * chased itself across the frame.
 */
export default function ArtworkZoomLens({ lens, src }: ArtworkZoomLensProps) {
  return (
    <div
      className={styles.zoomLens}
      data-testid='preview-artwork-zoom-lens'
      aria-hidden
      style={{
        width: `${lens.size}px`,
        height: `${lens.size}px`,
        left: `${lens.left}px`,
        top: `${lens.top}px`,
      }}
    >
      <img
        className={styles.zoomLensImage}
        src={src}
        alt=''
        style={{
          width: `${lens.imageWidth}px`,
          height: `${lens.imageHeight}px`,
          left: `${lens.imageLeft}px`,
          top: `${lens.imageTop}px`,
        }}
      />
    </div>
  );
}
