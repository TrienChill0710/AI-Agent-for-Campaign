'use client';

import { type ImageEditTransform, toCssTransform } from '@/hooks/useImageEditTransform';
import styles from '@/styles/storefront-settings/preview-product.module.css';

export interface SavedPhotoLayerProps {
  /** The photo `Save` committed, as an object URL. */
  src: string;
  /** The placement committed with it — the editor's own transform, verbatim. */
  transform: ImageEditTransform;
}

/**
 * The buyer's saved photo, painted over the product shot.
 *
 * What `Save` in the `Edit image` modal publishes: the storefront preview stops
 * showing a bare product and shows the buyer's image placed on it. Rendered as
 * its own layer above the artwork rather than replacing it, because the product
 * shot is still the thing being previewed — the photo sits on the product.
 *
 * The transform is applied through the same `toCssTransform` the editor uses,
 * and the geometry matches `ImageEditCanvas`'s selection box (71.7% × 75.4%,
 * slightly above centre) so what the merchant committed in the modal is what
 * lands here. Shared conversion rather than raw pixels because this frame is
 * smaller than the editor's: replaying the pan verbatim would push the photo
 * proportionally further off-centre than the buyer placed it.
 *
 * The frame, grips and rotate badge are deliberately absent: those are editing
 * affordances, and this is the finished result.
 *
 * Decorative and inert — the artwork's own zoom behaviour owns the pointer.
 */
export default function SavedPhotoLayer({ src, transform }: SavedPhotoLayerProps) {
  return (
    <span
      className={styles.savedPhoto}
      style={{ transform: toCssTransform(transform) }}
      data-testid='preview-saved-photo'
      aria-hidden
    >
      <img className={styles.savedPhotoImage} src={src} alt='' draggable={false} />
    </span>
  );
}
