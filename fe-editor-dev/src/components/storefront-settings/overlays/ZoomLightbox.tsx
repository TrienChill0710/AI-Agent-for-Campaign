'use client';

import { Minus, Plus, X, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import pillowPreview from '@/assets/images/storefront-settings/pillow-preview.png';
import { useZoomPan } from '@/hooks/useZoomPan';
import styles from '@/styles/storefront-settings/overlays.module.css';

/** Spec §7.2: fit 538 → zoomed 1120, i.e. 2.08×. */
const FIT_SCALE = 1;
const ZOOMED_SCALE = 2.2;

/**
 * The artwork's resting crop, previously the stylesheet's `transform:
 * scale(1.04)`. Moved here because the zoom now shares that transform and a
 * CSS one would be overwritten: the asset carries dark anti-aliased wedges in
 * its corners, and this trims them off (see `.lightboxArtworkImage`).
 */
const BASE_IMAGE_SCALE = 1.04;

export interface ZoomLightboxProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /**
   * The photo saved from the `Edit image` modal, if any.
   *
   * This is the enlarged view of the preview frame, so it has to show whatever
   * that frame shows — otherwise zooming would reveal a product the storefront
   * is not displaying. Falls back to the sample product shot, which is what the
   * zoom demonstrates before a buyer has saved anything.
   */
  photoSrc?: string | null;
}

/**
 * The enlarged product view, painted *inside* the live preview (spec §7.2,
 * Figma `159:65304`).
 *
 * Deliberately not the `Dialog` primitive, for the same reason as
 * `PersonalizeModalPreview`: this is a picture of a storefront zoom, not a
 * modal of the editor. A real dialog would trap focus, block the page and
 * render in a portal at viewport scale — all wrong here, where the design
 * keeps the sidebar visible and usable so a merchant can change a setting and
 * watch the zoomed result. So it is an ordinary absolutely-positioned layer
 * scoped to the preview frame, with no `role="dialog"` and no focus trap.
 *
 * Two states, fit and zoomed. Per spec the `+` control is absent at fit and the
 * `−` absent at full zoom, so the available action is always unambiguous.
 */
export default function ZoomLightbox({ isOpen, onOpenChange, photoSrc }: ZoomLightboxProps) {
  const [scale, setScale] = useState(FIT_SCALE);
  const isZoomed = scale > FIT_SCALE;
  /* Zooming pushes the image's edges outside the card that clips it, so the
     buyer drags it to reach them. Inert at fit scale, where nothing is hidden.

     Both arguments carry the base crop, because that is the scale the image is
     actually painted at — the overflow the pan is bounded by is measured from
     it, and passing the raw zoom would under-clamp the travel by 4%. */
  const pan = useZoomPan(scale * BASE_IMAGE_SCALE, FIT_SCALE * BASE_IMAGE_SCALE);

  if (!isOpen) return null;

  /* The buyer's saved photo when there is one, so the zoom enlarges what the
     preview frame is actually showing. */
  const artworkSrc =
    photoSrc ?? (typeof pillowPreview === 'string' ? pillowPreview : pillowPreview.src);

  /** Closing returns to fit, so re-opening never starts mid-zoom. */
  const close = () => {
    onOpenChange(false);
    setScale(FIT_SCALE);
  };

  return (
    /* The scrim is inert: clicking it does not close, matching the personalize
       popup — a merchant clicking the blurred storefront is inspecting it. */
    <div className={styles.lightboxOverlay}>
      {/* The blur lives on its own layer behind the content — a filter on the
          overlay would sample its own children and fringe their edges. */}
      <div className={styles.lightboxScrim} />

      <button
        type='button'
        className={styles.lightboxClose}
        onClick={close}
        aria-label='Close the enlarged view'
      >
        <X size={24} aria-hidden />
      </button>

      <div className={styles.lightboxViewport}>
        {/* The card keeps its laid-out size at every zoom — the magnification
            happens to the image *inside* it, which this box clips. Scaling the
            card instead would grow the whole enlarged view past the design's
            538px frame and out over the storefront behind it. */}
        <div
          className={[
            styles.lightboxArtwork,
            pan.canPan && styles.lightboxArtworkPannable,
            pan.isPanning && styles.lightboxArtworkPanning,
          ]
            .filter(Boolean)
            .join(' ')}
          data-testid='zoom-lightbox-artwork'
          data-pannable={pan.canPan ? 'true' : undefined}
          {...pan.handlers}
        >
          <img
            className={styles.lightboxArtworkImage}
            src={artworkSrc}
            alt=''
            draggable={false}
            /* `translate` before `scale` so a drag moves the artwork by the
               pointer's own distance: transforms apply right-to-left, so scaling
               first would multiply the offset by the zoom and outrun the cursor.
               The base 1.04 crop is folded in — see the stylesheet for why it
               exists — so zooming composes with it instead of dropping it. */
            style={{
              transform: `translate(${pan.offset.x}px, ${pan.offset.y}px) scale(${scale * BASE_IMAGE_SCALE})`,
            }}
          />
        </div>
      </div>

      {/* All three controls stay mounted at every scale (Figma `159:65304`):
          the unavailable action greys out rather than disappearing, so the pill
          keeps a constant width and the controls never shift under the cursor. */}
      <div className={styles.zoomControls}>
        <button
          type='button'
          className={styles.zoomButton}
          onClick={() => setScale(FIT_SCALE)}
          disabled={!isZoomed}
          aria-label='Zoom out'
        >
          <Minus size={24} aria-hidden />
        </button>

        {/* Decorative: the design's static magnifier, not a control. */}
        <span className={[styles.zoomButton, styles.zoomButtonMuted].join(' ')} aria-hidden>
          <ZoomOut size={24} />
        </span>

        <button
          type='button'
          className={styles.zoomButton}
          onClick={() => setScale(ZOOMED_SCALE)}
          disabled={isZoomed}
          aria-label='Zoom in'
        >
          <Plus size={24} aria-hidden />
        </button>
      </div>
    </div>
  );
}
