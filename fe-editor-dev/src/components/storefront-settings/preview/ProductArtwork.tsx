'use client';

import { ZoomIn } from 'lucide-react';
import pillowPreview from '@/assets/images/storefront-settings/pillow-preview.png';
import ArtworkZoomLens from '@/components/storefront-settings/preview/ArtworkZoomLens';
import SavedPhotoLayer from '@/components/storefront-settings/preview/SavedPhotoLayer';
import { ZoomMode } from '@/enums/storefront-settings.enum';
import { useHoverZoom } from '@/hooks/useHoverZoom';
import type { ImageEditTransform } from '@/hooks/useImageEditTransform';
import styles from '@/styles/storefront-settings/preview-product.module.css';

/**
 * The artwork asset, exported from Figma (`159:65199`).
 *
 * Resolved through this guard because the import gives a static object under
 * Next but a bare path in tests. Shared with the zoom lens, which magnifies
 * the same file.
 */
const artworkSrc = typeof pillowPreview === 'string' ? pillowPreview : pillowPreview.src;

/**
 * What the preview frame holds: the product, plus the buyer's photo once saved.
 *
 * The product shot is always drawn — it is the item being previewed, and the
 * frame would otherwise read as a broken image rather than as a product page.
 * The saved photo is layered *over* it, which is the whole point of the preview:
 * the buyer's image placed on the product.
 *
 * Composed in one helper rather than in each branch below, so the click-to-zoom
 * button and the hover-zoom frame cannot drift apart on what they contain.
 *
 * A plain `<img>` rather than `next/image`: the import resolves to a static
 * object under Next but to a bare path in tests, and `next/image` throws without
 * intrinsic dimensions. The asset is a fixed local file, so the optimiser buys
 * nothing here.
 */
function ArtworkImage({
  savedPhoto,
  savedBackgroundUrl,
}: Pick<ProductArtworkProps, 'savedPhoto' | 'savedBackgroundUrl'>) {
  return (
    <>
      <img className={styles.artworkImage} src={savedBackgroundUrl || artworkSrc} alt='' />
      {savedPhoto && <SavedPhotoLayer src={savedPhoto.url} transform={savedPhoto.transform} />}
    </>
  );
}

export interface ProductArtworkProps {
  zoomMode: ZoomMode;
  /** Pins the artwork column while the options scroll. */
  isSticky: boolean;
  /** Invoked only under `ZoomMode.CLICK`. */
  onZoomClick?: () => void;
  /**
   * The photo the buyer saved from the `Edit image` modal, placed on the product.
   *
   * `null` until the first `Save`, which is when the preview stops showing a
   * bare product — an upload alone, or an uncommitted drag, must leave the
   * artwork exactly as it was.
   */
  savedPhoto?: { url: string; transform: ImageEditTransform } | null;
  /**
   * The product shot the personalize popup's `Replace` chose, once its `Save`
   * published it.
   *
   * `null` — before any such save, or where the frame renders without that
   * state — keeps the bundled sample shot. Published alongside `savedPhoto` by
   * the same `Save`, since the panel showed the two together.
   */
  savedBackgroundUrl?: string | null;
  /**
   * Outlines the image frame while the settings section that governs it is
   * hovered, so the merchant can see which part of the preview it affects.
   */
  isHighlighted?: boolean;
}

/**
 * The product image inside the preview (design spec §6).
 *
 * Renders the artwork exported from Figma at a 1:1 aspect ratio. The image is
 * decorative — the product is already named by the heading beside it — so its
 * `alt` is empty rather than repeating that text.
 */
export default function ProductArtwork({
  zoomMode,
  isSticky,
  onZoomClick,
  isHighlighted = false,
  savedPhoto = null,
  savedBackgroundUrl = null,
}: ProductArtworkProps) {
  const canZoom = zoomMode !== ZoomMode.NONE;
  const isClickToZoom = zoomMode === ZoomMode.CLICK;
  const hoverZoom = useHoverZoom(zoomMode === ZoomMode.HOVER);
  /* Shared by both branches so the outline looks identical whether the frame
     renders as a zoom button or an inert div. */
  const highlightClass = isHighlighted ? styles.artworkHighlighted : false;
  /* The frame is decorative in both branches — presentational div, or a button
     named for zooming — so `data-highlighted` is what tests can assert on
     without reaching into hashed CSS-module class names. */
  const frameProps = {
    'data-testid': 'preview-artwork-frame',
    'data-highlighted': isHighlighted ? 'true' : undefined,
  };

  return (
    <div
      className={[styles.artworkColumn, isSticky && styles.artworkSticky].filter(Boolean).join(' ')}
    >
      {isClickToZoom ? (
        <button
          type='button'
          className={[styles.artwork, styles.artworkInteractive, highlightClass]
            .filter(Boolean)
            .join(' ')}
          onClick={onZoomClick}
          aria-label='Open the enlarged product view'
          {...frameProps}
        >
          <ArtworkImage savedPhoto={savedPhoto} savedBackgroundUrl={savedBackgroundUrl} />
          <span className={styles.zoomBadge} aria-hidden>
            <ZoomIn size={16} />
          </span>
        </button>
      ) : (
        <div
          className={[styles.artwork, canZoom && styles.artworkHoverZoom, highlightClass]
            .filter(Boolean)
            .join(' ')}
          role='presentation'
          /* The class hides the cursor, so it is mirrored as an attribute for
             the same reason as `data-highlighted` — the hashed module name is
             not something a test can assert on. */
          data-hover-zoom={canZoom ? 'true' : undefined}
          {...frameProps}
          {...hoverZoom.handlers}
        >
          <ArtworkImage savedPhoto={savedPhoto} savedBackgroundUrl={savedBackgroundUrl} />
          {/* Stacked over the artwork, per the design — the image below is left
              untouched and the lens carries its own magnified copy.

              Magnifies the saved photo when there is one, since that is what the
              frame is showing; otherwise the product shot the frame is on —
              which is the replaced backdrop once one has been published. */}
          {hoverZoom.isZooming && hoverZoom.lens && (
            <ArtworkZoomLens
              lens={hoverZoom.lens}
              src={savedPhoto?.url ?? savedBackgroundUrl ?? artworkSrc}
            />
          )}
          {/* The badge advertises the zoom, so it retires once the merchant is
              using it — left up, the lens would slide over and obscure it. */}
          {canZoom && !hoverZoom.isZooming && (
            <span className={styles.zoomBadge} aria-hidden>
              <ZoomIn size={16} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
