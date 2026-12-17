'use client';

import { ShoppingCart, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import pillowPreview from '@/assets/images/storefront-settings/pillow-preview.png';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import type { BuyerPhotoEdit } from '@/hooks/useBuyerPhotoEdit';
import { useImageEditTransform } from '@/hooks/useImageEditTransform';
import { ACCEPTED_IMAGE_STRING, validateImageFile } from '@/lib/artwork/imageUploadValidation';
import styles from '@/styles/storefront-settings/personalize-modal-preview.module.css';
import EditImageToolbar, { type EditImageTools } from './EditImageToolbar';
import ImageEditCanvas from './ImageEditCanvas';
import InlinePersonalizeForm from './InlinePersonalizeForm';
import SavedPhotoLayer from './SavedPhotoLayer';

/** Figma `0:632` — the modal's own heading. */
const MODAL_TITLE = 'Personalize your item';
const CLOSE_LABEL = 'Close the personalize preview';
/* Mobile only, per the phone frame. The narrow layout hides the storefront's
   own CTA stack behind the popup, so the popup carries the buy action itself;
   the desktop popup leaves it to the storefront beneath. */
const DISCLAIMER = 'Personalization demonstration opened. No storefront action is performed.';
/** `card` (not `cart`) is verbatim from the design. */
const ADD_TO_CART = 'Add to card';

export interface PersonalizeModalPreviewProps {
  onClose: () => void;
  /** Drives the stacked mobile layout; the pane owns the device choice. */
  device: PreviewDevice;
  /**
   * Which image tools the storefront offers — the sidebar's `Preview with
   * upload image` group. With all three off there is nothing to edit, so the
   * popup falls back to the plain product shot.
   *
   * Passed per tool rather than as one flag so the toolbar can drop the
   * buttons for a tool the merchant turned off, instead of offering controls
   * the storefront would not honour.
   */
  tools: EditImageTools;
  /**
   * Outlines the popup's artwork while the `Preview with upload image` rows
   * are hovered, so the merchant can see which preview element they govern.
   */
  isArtworkHighlighted?: boolean;
  /**
   * The shared buyer-photo state, forwarded to the option form's upload row so
   * its `Edit` button can open the `Edit image` overlay. That overlay is a
   * sibling of this popup, not a child — it covers the whole preview frame.
   */
  photoEdit?: BuyerPhotoEdit;
  /**
   * Outlines the upload row while the `Preview with upload image` rows are
   * hovered — the row is the control that reaches the image editor.
   */
  isPhotoRowHighlighted?: boolean;
  /**
   * Outlines the option form while the `Option styles` screen is hovered, for
   * the same reason as `isArtworkHighlighted` — the two never coincide, since
   * each is raised by a different screen.
   */
  isOptionFormHighlighted?: boolean;
  /**
   * Outlines each swatch chip while the `Swatch option` section is hovered, for
   * the same reason as the two above.
   */
  areSwatchesHighlighted?: boolean;
  /**
   * Outlines the `Select type` swatches while the `Tooltip type` section is
   * hovered — that section governs those chips alone.
   */
  areTypeSwatchesHighlighted?: boolean;
  /** Custom swatch tooltip, via `resolveSwatchTooltipText`. */
  swatchTooltipText?: string | null;
  /** Chip shape and footprint from `Swatch option`, via `swatchStyleToCss`. */
  chipStyle?: React.CSSProperties;
  /** Panel fill, border and radius from `Option form`, via `optionFormStyleToCss`. */
  panelStyle?: React.CSSProperties;
}

/**
 * The personalize popup as it appears *inside* the live preview (Figma
 * `175:71938` "Modal open", node `0:626`).
 *
 * Deliberately not the `Dialog` primitive: this is a picture of a storefront
 * modal, not a modal of the editor. A real dialog would trap focus, block the
 * page and render in a portal at viewport scale — all wrong here, where the
 * merchant must keep reaching the sidebar to change settings while watching
 * this update. So it is an ordinary absolutely-positioned layer scoped to the
 * preview frame, with no `role="dialog"` and no focus trap.
 *
 * Opened by the preview's personalize CTA and dismissed by the close button,
 * mirroring what a shopper would do on the storefront.
 */
export default function PersonalizeModalPreview({
  onClose,
  device,
  tools,
  photoEdit,
  isPhotoRowHighlighted = false,
  isArtworkHighlighted = false,
  isOptionFormHighlighted = false,
  areSwatchesHighlighted = false,
  areTypeSwatchesHighlighted = false,
  swatchTooltipText,
  chipStyle,
  panelStyle,
}: PersonalizeModalPreviewProps) {
  const artworkSrc = typeof pillowPreview === 'string' ? pillowPreview : pillowPreview.src;
  const isMobile = device === PreviewDevice.MOBILE;

  /* This panel is the middle stage of the settings chain, so its placement lives
     in the shared photo state rather than locally: the `Edit image` modal opens
     from this value and commits back to it, and the panel's own `Save` is what
     publishes it onward to the storefront preview frame. Local state here would
     break both ends of that chain — the modal would have nothing to read, and
     the preview nothing to receive.

     The fallback covers the standalone mounts in tests, where the popup renders
     without the shared state and the panel is simply an inert demonstration. */
  const localTransform = useImageEditTransform();
  const panelTransform = photoEdit?.popupTransform ?? localTransform.transform;
  const applyPanelAction = photoEdit?.applyPopupAction ?? localTransform.applyAction;
  const updatePanelTransform = photoEdit?.updatePopupTransform ?? localTransform.updateTransform;

  /* `Replace` picks the frame's backdrop, so the input is this panel's own — the
     upload row's picker takes the buyer's subject photo and the two must not be
     confused. */
  const backgroundInputRef = useRef<HTMLInputElement | null>(null);

  /* The background draft, on the same fallback pattern as the transform above:
     shared state when the panel is inside the preview, local when it is mounted
     standalone in tests. Local state alone would leave the modal's `Save` with
     nothing to publish; shared state alone would break the standalone mounts. */
  const [localBackgroundUrl, setLocalBackgroundUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const panelBackgroundUrl = photoEdit ? photoEdit.backgroundUrl : localBackgroundUrl;
  /* The backdrop picker's own rejection, from whichever source owns it. Distinct
     from the photo row's `error`, which that row renders itself — a rejected
     backdrop belongs beside the control that refused it. */
  const backgroundError = photoEdit ? photoEdit.backgroundError : localError;

  /* Only the local fallback is released here — when `photoEdit` owns the URL it
     revokes on its own unmount, which outlives this panel. Keyed on the URL so
     each replaced draft is freed, since nothing outside this panel reads it. */
  useEffect(() => {
    return () => {
      if (localBackgroundUrl) URL.revokeObjectURL(localBackgroundUrl);
    };
  }, [localBackgroundUrl]);

  const handleBackgroundChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    /* Cleared so picking the same file twice still fires a change event. */
    event.target.value = '';
    if (!file) return;

    if (photoEdit) {
      photoEdit.acceptBackgroundFile(file);
      return;
    }

    /* The standalone fallback runs the same gate the hook would, so the panel
       rejects exactly what the preview does. */
    const result = validateImageFile(file);
    if (!result.ok) {
      setLocalError(result.message);
      return;
    }

    setLocalError(null);
    setLocalBackgroundUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });
  };

  /* Publish, then dismiss — the buyer is done with the popup once they save.
     Order matters: closing first would unmount this panel with its placement
     still unpublished, so the preview would never receive it. */
  const handlePanelSave = () => {
    photoEdit?.savePopup();
    onClose();
  };

  /* Figma `179:96584` / `123:50666`: with any image tool on, this panel opens
     under edit with its own toolbar beneath. The plain product shot is what the
     merchant sees only when the storefront offers no image tools at all. */
  const showsImageEditor = tools.canMove || tools.canZoom || tools.canRotate;

  return (
    /* The scrim is inert: clicking it does not close, because a merchant
       clicking the dimmed storefront is inspecting it, not dismissing. */
    <div
      className={styles.scrim}
      data-device={device}
      /* Lets the popup claim the frame's full height in the edit state, where
         the toolbar sits under a full-size artwork. */
      data-editing={showsImageEditor ? 'true' : undefined}
    >
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <span className={styles.modalTitle}>{MODAL_TITLE}</span>
          <button
            type='button'
            className={styles.closeButton}
            onClick={onClose}
            aria-label={CLOSE_LABEL}
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        {isMobile && <p className={styles.disclaimer}>{DISCLAIMER}</p>}

        <div className={styles.modalColumns}>
          {/* Two surfaces, not one: this panel carries the popup's own edit
              controls, while the full-frame `Edit image` overlay (Figma
              `337:75582`) is a separate step reached from the upload row's
              `Edit` button. Both reuse the same canvas and toolbar. */}
          {showsImageEditor ? (
            <div className={styles.editColumn}>
              {/* The subject is the buyer's own photo. The canvas paints the
                  product shot behind it on its own, so handing it that same shot
                  here would draw the pillow twice — the second copy framed and
                  grip-handled as if the buyer had uploaded it. Before any photo
                  is picked the frame simply has no subject yet, which is what
                  the buyer would see at this point too. */}
              <ImageEditCanvas
                src={photoEdit?.photoUrl ?? ''}
                transform={panelTransform}
                updateTransform={updatePanelTransform}
                tools={tools}
                isHighlighted={isArtworkHighlighted}
                /* The backdrop `Replace` chose, if any — otherwise the canvas
                   falls back to the bundled product shot on its own. */
                backgroundSrc={panelBackgroundUrl}
              />

              <input
                ref={backgroundInputRef}
                type='file'
                accept={ACCEPTED_IMAGE_STRING}
                className='sr-only'
                onChange={handleBackgroundChange}
                data-testid='personalize-background-input'
              />

              {/* `Replace` swaps the frame's backdrop — the product shot the
                  arrangement sits on — leaving the buyer's photo and its
                  placement untouched: they are changing what their arrangement
                  is on, not the arrangement.

                  `Save` publishes both to the storefront preview frame — the
                  last step of the chain — and dismisses the popup, the buyer
                  having finished with it. Both, in that order: closing first
                  would unmount this panel while its draft was still just that. */}
              <EditImageToolbar
                onAction={applyPanelAction}
                onReplace={() => backgroundInputRef.current?.click()}
                onSave={handlePanelSave}
                tools={tools}
              />

              {/* The backdrop picker's own rejection only — the photo row
                  renders its own, so the two messages stay next to the controls
                  that raised them rather than doubling up.

                  `role=alert` so it is announced, not only shown. */}
              {backgroundError && (
                <span className={styles.panelError} role='alert'>
                  {backgroundError}
                </span>
              )}
            </div>
          ) : (
            <div
              className={isArtworkHighlighted ? styles.artworkHighlighted : styles.artwork}
              /* Mirrors `ImageEditCanvas`, so a test can assert the outline on
                 whichever branch the current settings render. */
              data-testid='personalize-modal-artwork'
              data-highlighted={isArtworkHighlighted ? 'true' : undefined}
            >
              {/* Reads the *published* backdrop, like the placement beneath it:
                  with no image tools there is no edit panel here, so this frame
                  has no draft of its own to show. */}
              <img
                className={styles.artworkImage}
                src={photoEdit?.savedBackgroundUrl || artworkSrc}
                alt=''
              />
              {/* Reached only when the storefront offers no image tools at all,
                  so there is no edit panel here and no middle stage to show —
                  this frame reads the published placement, exactly like the
                  product page behind it. */}
              {photoEdit?.savedPhoto && (
                <SavedPhotoLayer
                  src={photoEdit.savedPhoto.url}
                  transform={photoEdit.savedPhoto.transform}
                />
              )}
            </div>
          )}

          {/* Desktop clips the form itself; mobile scrolls the whole body, so
              the form must render at full height inside it. */}
          <div className={styles.formColumn}>
            <InlinePersonalizeForm
              isScrollClipped={!isMobile}
              isHighlighted={isOptionFormHighlighted}
              areSwatchesHighlighted={areSwatchesHighlighted}
              areTypeSwatchesHighlighted={areTypeSwatchesHighlighted}
              swatchTooltipText={swatchTooltipText}
              chipStyle={chipStyle}
              panelStyle={panelStyle}
              photoEdit={photoEdit}
              isPhotoRowHighlighted={isPhotoRowHighlighted}
            />
          </div>
        </div>

        {/* Pinned below the scrolling body, so it stays reachable while the
            options scroll — the phone frame has no room for the storefront's
            own CTA stack beside it. */}
        {isMobile && (
          <div className={styles.modalFooter}>
            <button type='button' className={styles.addToCart}>
              <ShoppingCart size={16} aria-hidden />
              {ADD_TO_CART}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
