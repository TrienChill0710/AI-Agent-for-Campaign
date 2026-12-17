'use client';

import RefreshCwIcon from '@/assets/icons/refresh-cw.svg';
import pillowPreview from '@/assets/images/storefront-settings/pillow-preview.png';
import { EditGesture, GripCorner } from '@/enums/storefront-settings.enum';
import { useImageEditPointerGestures } from '@/hooks/useImageEditPointerGestures';
import { type ImageEditTransform, toCssTransform } from '@/hooks/useImageEditTransform';
import styles from '@/styles/storefront-settings/image-edit-canvas.module.css';
import type { EditImageTools } from './EditImageToolbar';

/** The four corner grips, ordered as painted in Figma `336:70120`–`336:70123`. */
const HANDLE_CORNERS: readonly GripCorner[] = [
  GripCorner.TOP_LEFT,
  GripCorner.TOP_RIGHT,
  GripCorner.BOTTOM_LEFT,
  GripCorner.BOTTOM_RIGHT,
];

/**
 * The product shot the editor is painted over, when none has been chosen.
 *
 * The same asset `ProductArtwork` renders, resolved through the same guard: the
 * import gives a static object under Next but a bare path in tests. Shared on
 * purpose — the editor's backdrop *is* the preview image the merchant was just
 * looking at, so a second asset would let the two drift apart.
 */
const defaultBackgroundSrc = typeof pillowPreview === 'string' ? pillowPreview : pillowPreview.src;

export interface ImageEditCanvasProps {
  /** The buyer's uploaded photo, placed inside the selection frame. */
  src: string;
  /** The current pan / zoom / rotation, as driven by the toolbar or a drag. */
  transform: ImageEditTransform;
  /** Writes a whole transform — the pointer gestures compute rather than step. */
  updateTransform: (update: (current: ImageEditTransform) => ImageEditTransform) => void;
  /** Gates the gestures, and hides the grips a disabled tool would not honour. */
  tools: EditImageTools;
  /**
   * The product shot to paint behind the frame, as chosen by the popup panel's
   * `Replace`.
   *
   * Omitted or `null` keeps the bundled sample shot — the backdrop is only ever
   * an override, since the frame must always have a product under it for the
   * placement to read against.
   */
  backgroundSrc?: string | null;
  /**
   * Traces the image frame with the shared rotating gradient while the
   * `Preview with upload image` rows are hovered.
   */
  isHighlighted?: boolean;
}

/**
 * The artwork under edit inside the `Edit image` modal (Figma `179:97087`).
 *
 * Two layers, and the split is the whole point of this component. Behind: the
 * product shot from the preview pane at its true colour, standing in for the
 * storefront the buyer is placing their photo onto. In front: the uploaded
 * photo, fitted inside the black bounding box with its four round grips and the
 * rotate badge above.
 *
 * Photo and box live in one transformed wrapper, so every action moves them
 * together — the frame is the photo's own edge, not a fixed window the image
 * slides behind. Drag the box to pan, a corner to scale, the badge to rotate;
 * the toolbar beneath steps through the same three transforms, so either route
 * reaches the same state and both clamp to one shared range.
 */
export default function ImageEditCanvas({
  src,
  transform,
  updateTransform,
  tools,
  isHighlighted = false,
  backgroundSrc,
}: ImageEditCanvasProps) {
  /* The three settings, named as the gestures they permit. */
  const allows = {
    move: tools.canMove,
    resize: tools.canZoom,
    rotate: tools.canRotate,
  };

  const { activeGesture, beginGesture, handlePointerMove, endGesture } =
    useImageEditPointerGestures({ transform, updateTransform, allows });

  /* One transform on the wrapper moves the photo and its frame as one, so the
     box always hugs the image and the grips always sit on the image's corners.

     Built by the shared helper, which also owns the translate-first ordering and
     the pixels-to-percentage conversion — the storefront's saved-photo layer
     replays the very same placement in a smaller frame, and only one conversion
     for both can keep the two agreeing. */
  const selectionStyle = { transform: toCssTransform(transform) };

  /* Every gesture shares one move/end pair on the selection, which holds the
     pointer capture — a grip that ended its own gesture would drop the capture
     the drag still needs. */
  const gestureProps = (gesture: EditGesture) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => beginGesture(event, gesture),
  });

  return (
    <div
      className={isHighlighted ? styles.canvasHighlighted : styles.canvas}
      data-testid='image-edit-canvas'
      data-highlighted={isHighlighted ? 'true' : undefined}
      /* The origin for scale and rotation: both measure from the frame's
         centre, which the gesture hook finds by this attribute. */
      data-edit-frame=''
    >
      {/* The backdrop, not the subject — but painted at full strength, since the
          merchant is judging the product's real colours. The framed photo above
          is what marks the subject. Decorative: the modal's title and the
          toolbar already name what is happening here. */}
      <img
        className={styles.background}
        src={backgroundSrc || defaultBackgroundSrc}
        alt=''
        draggable={false}
        data-testid='image-edit-background'
      />

      <div
        className={[
          styles.selection,
          /* The grab cursor is the promise that the box can be dragged, so it
             is withheld when `Allow move` is off. */
          allows.move && styles.selectionMovable,
          activeGesture && styles.selectionDragging,
        ]
          .filter(Boolean)
          .join(' ')}
        style={selectionStyle}
        data-testid='image-edit-selection'
        data-gesture={activeGesture ?? undefined}
        aria-hidden
        {...gestureProps(EditGesture.MOVE)}
        onPointerMove={handlePointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
      >
        {/* Fills the frame flush on every side, cropping the overflowing axis
            rather than letterboxing — the buyer's zoom and pan are what reach
            whatever the crop pushed out of view.

            Omitted entirely when no photo is chosen — an `<img>` with an empty
            `src` resolves against the page URL and renders as a broken image,
            so the frame is left empty instead. */}
        {src && (
          <img
            className={styles.photo}
            src={src}
            alt=''
            draggable={false}
            data-testid='image-edit-photo'
          />
        )}

        {/* Drawn on the wrapper's own edge, so the black frame *is* the photo's
            boundary and tracks every action applied to it. */}
        <div className={styles.selectionBox} />

        {/* Grips and badge are drawn only where the gesture they start is
            allowed — an affordance that refuses to work is worse than none. */}
        {allows.resize &&
          HANDLE_CORNERS.map((corner) => (
            <button
              key={corner}
              type='button'
              className={styles[corner]}
              /* Pointer-only affordances, inside an `aria-hidden` layer: the
                 toolbar beneath is the keyboard route to the same transforms,
                 so five more tab stops would add no reach and plenty of noise. */
              tabIndex={-1}
              data-testid={`image-edit-grip-${corner}`}
              {...gestureProps(EditGesture.RESIZE)}
            />
          ))}

        {allows.rotate && (
          <button
            type='button'
            className={styles.rotateBadge}
            tabIndex={-1}
            data-testid='image-edit-rotate'
            {...gestureProps(EditGesture.ROTATE)}
          >
            <RefreshCwIcon width={16} height={16} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
