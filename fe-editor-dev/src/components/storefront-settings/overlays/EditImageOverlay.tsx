'use client';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import EditImageToolbar, {
  type EditImageTools,
} from '@/components/storefront-settings/preview/EditImageToolbar';
import ImageEditCanvas from '@/components/storefront-settings/preview/ImageEditCanvas';
import type { EditImageAction, PreviewDevice } from '@/enums/storefront-settings.enum';
import type { ImageEditTransform } from '@/hooks/useImageEditTransform';
import { ACCEPTED_IMAGE_STRING } from '@/lib/artwork/imageUploadValidation';
import styles from '@/styles/storefront-settings/edit-image-overlay.module.css';

/** Figma `337:75582` — the card's own heading. */
const OVERLAY_TITLE = 'Edit image';
const CLOSE_LABEL = 'Close the image editor';

export interface EditImageOverlayProps {
  isOpen: boolean;
  /** Drives the full-width mobile card; the pane owns the device choice. */
  device: PreviewDevice;
  /** The buyer's photo. Empty while none is chosen, which closes the overlay. */
  src: string;
  transform: ImageEditTransform;
  updateTransform: (update: (current: ImageEditTransform) => ImageEditTransform) => void;
  /** `stepFactor` is 1 for a tap, and a fraction of that for each held repeat. */
  onAction: (action: EditImageAction, stepFactor: number) => void;
  /** A file picked by `Replace`; the caller validates before accepting it. */
  onReplaceFile: (file: File) => void;
  /** Commits the current transform as the photo's saved state, and closes. */
  onSave: () => void;
  /** Discards the uncommitted transform and closes. */
  onCancel: () => void;
  /** Gates the toolbar buttons and the canvas grips to the merchant's tools. */
  tools: EditImageTools;
  error?: string | null;
}

/**
 * The buyer's image editor, painted *inside* the live preview (Figma
 * `337:75582`, component `337:83910`).
 *
 * Reached from the `Edit` button on a filled photo row, and it covers the whole
 * preview frame — including the personalize popup, which is where that row
 * usually lives. That is why the design draws it as a separate overlay rather
 * than a panel inside the popup.
 *
 * Deliberately not the `Dialog` primitive, for the same reason as
 * `ZoomLightbox` and `PersonalizeModalPreview`: this is a picture of a
 * storefront modal, not a modal of the editor. A real dialog would trap focus
 * and render in a portal at viewport scale, locking the merchant out of the
 * sidebar they need to keep changing settings while watching this update.
 *
 * `Save` and `Replace` are real, unlike the popup's former inline editor:
 * `Save` commits the transform to the selected photo, `Replace` swaps the photo
 * the preview is built from.
 */
export default function EditImageOverlay({
  isOpen,
  device,
  src,
  transform,
  updateTransform,
  onAction,
  onReplaceFile,
  onSave,
  onCancel,
  tools,
  error,
}: EditImageOverlayProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  /* Focused on open so the card, not the document, receives Escape — a
     document listener here would swallow the sidebar's own Escape handling. A
     convenience escape hatch, not a focus trap: focus is set once and never
     re-asserted, so the merchant can tab straight back out to the sidebar. */
  useEffect(() => {
    if (isOpen) cardRef.current?.focus();
  }, [isOpen]);

  /* Guards the empty `src` too: with no photo chosen there is nothing to edit,
     and the canvas must never be handed a blank image. */
  if (!isOpen || !src) return null;

  const handleReplaceChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    /* Cleared first so picking the same file twice still fires a change. */
    event.target.value = '';
    if (file) onReplaceFile(file);
  };

  return (
    /* The scrim is inert: clicking it does not close, matching both sibling
       overlays — a merchant clicking the blurred storefront is inspecting it,
       and an accidental dismissal would discard their edit. */
    <div className={styles.overlay} data-device={device} data-testid='edit-image-overlay'>
      {/* The blur lives on its own layer behind the card — a filter on the
          overlay would sample its own children and fringe their edges. */}
      <div className={styles.scrim} />

      <input
        ref={inputRef}
        type='file'
        accept={ACCEPTED_IMAGE_STRING}
        className='sr-only'
        onChange={handleReplaceChange}
        data-testid='edit-image-replace-input'
      />

      {/* The key handler is an Escape shortcut on a focusable container, not a
          control — the labelled close button beside it is the accessible route
          out, and focus is never trapped here. */}
      <div
        ref={cardRef}
        className={styles.card}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel();
        }}
      >
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>{OVERLAY_TITLE}</span>
        </div>

        <button
          type='button'
          className={styles.closeButton}
          onClick={onCancel}
          aria-label={CLOSE_LABEL}
        >
          <X size={24} aria-hidden />
        </button>

        <div className={styles.body}>
          {/* The canvas paints the blue frame, the selection box, the corner
              grips and the rotate badge — everything Figma's image area shows.
              This wrapper only sizes it. */}
          <div className={styles.imageFrame}>
            <ImageEditCanvas
              src={src}
              transform={transform}
              updateTransform={updateTransform}
              tools={tools}
            />
          </div>

          <EditImageToolbar
            onAction={onAction}
            onReplace={() => inputRef.current?.click()}
            onSave={onSave}
            tools={tools}
          />
          {/* `role=alert` so a rejected file is announced, not only shown. */}
          {error && (
            <span className={styles.error} role='alert'>
              {error}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
