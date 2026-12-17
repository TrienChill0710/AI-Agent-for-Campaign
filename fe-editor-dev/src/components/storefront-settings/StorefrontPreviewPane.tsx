'use client';

import { useId, useState } from 'react';
import {
  type ButtonStyleTarget,
  PreviewDevice,
  PreviewStyle,
  ZoomMode,
} from '@/enums/storefront-settings.enum';
import EditImageOverlay from '@/components/storefront-settings/overlays/EditImageOverlay';
import ZoomLightbox from '@/components/storefront-settings/overlays/ZoomLightbox';
import { useBuyerPhotoEdit } from '@/hooks/useBuyerPhotoEdit';
import styles from '@/styles/storefront-settings/preview-pane.module.css';
import {
  resolveSwatchTooltipText,
  resolveZoomModeForDevice,
} from '@/types/storefront-settings-availability';
import {
  PREVIEW_HIGHLIGHT_ARTWORK,
  PREVIEW_HIGHLIGHT_OPTION_FORM,
  PREVIEW_HIGHLIGHT_SWATCHES,
  PREVIEW_HIGHLIGHT_TOOLTIP,
  PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK,
  type PreviewHighlightTarget,
} from '@/types/storefront-settings-preview-highlight';
import { optionFormStyleToCss } from '@/lib/storefront-settings/option-form-style-to-css';
import { swatchStyleToCss } from '@/lib/storefront-settings/swatch-style-to-css';
import type { StorefrontSettings } from '@/types/storefront-settings.types';
import InlinePersonalizeForm from './preview/InlinePersonalizeForm';
import PersonalizeModalPreview from './preview/PersonalizeModalPreview';
import { PREVIEW_HINTS, PreviewHint } from './preview/preview-hints';
import ProductArtwork from './preview/ProductArtwork';
import ProductCtaStack from './preview/ProductCtaStack';
import ProductDetails from './preview/ProductDetails';
import PreviewPaneHeader from './preview/PreviewPaneHeader';
import StorefrontHeaderMock from './preview/StorefrontHeaderMock';

const DEMO_ONLY_NOTE = 'Demonstration only. No storefront action is performed.';

/**
 * Personalize CTA label in the product-page layout (`On Product page`).
 * The options are already on screen there, so the button renders the result
 * instead of opening the editor — `personalizedButtonText` is the modal-layout
 * label and does not apply.
 */
const SHOW_PREVIEW_LABEL = 'Show Preview';

export interface StorefrontPreviewPaneProps {
  settings: StorefrontSettings;
  /**
   * Which preview element the hovered settings section governs — that element
   * is traced with a rotating gradient border. `null` when nothing is hovered.
   */
  highlightTarget?: PreviewHighlightTarget;
}

/** The preview style that applies to the device currently being previewed. */
function previewStyleFor(settings: StorefrontSettings, device: PreviewDevice): PreviewStyle {
  return device === PreviewDevice.MOBILE
    ? settings.mobilePreviewStyle
    : settings.desktopPreviewStyle;
}

/** Which contextual hint the current settings call for (spec §6). */
function resolveHint(settings: StorefrontSettings, device: PreviewDevice): PreviewHint | null {
  /* The mobile design paints no pill even with sticky preview on: at 343px a
     pill would cover the CTA stack it is meant to point at. Desktop keeps it
     (Figma `336:66781`). */
  if (device === PreviewDevice.MOBILE) return null;

  if (resolveZoomModeForDevice(settings, device) === ZoomMode.CLICK) {
    return PreviewHint.CLICK_TO_ZOOM;
  }
  if (settings.keepArtworkVisible) return PreviewHint.STICKY_ON;
  if (previewStyleFor(settings, device) === PreviewStyle.MODAL) {
    return PreviewHint.CLICK_PERSONALIZE;
  }
  return null;
}

/**
 * The live storefront preview (design spec §6).
 *
 * A pure view: it reads `settings` and never writes them. Device is local state
 * because it is a preview control, not a stored setting — so switching it
 * cannot alter what gets saved.
 *
 * Containment: every settings-derived style stays inside this subtree. Nothing
 * here writes to `document`, a theme provider, or a custom property above the
 * pane root.
 */
export default function StorefrontPreviewPane({
  settings,
  highlightTarget = null,
}: StorefrontPreviewPaneProps) {
  const [device, setDevice] = useState<PreviewDevice>(PreviewDevice.DESKTOP);
  /* The in-frame personalize popup (Figma `175:71938`). Local to the preview:
     it demonstrates a storefront interaction and must not be saved. */
  const [isPersonalizeOpen, setIsPersonalizeOpen] = useState(false);
  /* The zoom view, likewise painted inside the frame (Figma `159:65304`) rather
     than over the editor viewport, so it is owned here for the same reason. */
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const noteId = useId();

  /* On a phone the chosen zoom behavior only applies while `Enable zoom on
     mobile` is on; desktop ignores that toggle. */
  const zoomMode = resolveZoomModeForDevice(settings, device);

  /* Switching to a device that cannot zoom closes an open zoom view, which
     would otherwise keep showing a behavior the storefront no longer offers.
     Reset during render, not in an effect: it is derived from the device, so
     there is nothing to sync after paint. */
  if (zoomMode === ZoomMode.NONE && isZoomOpen) {
    setIsZoomOpen(false);
  }

  /* The API offers two personalization-open styles; anything that is not the
     product-page style renders the modal trigger. */
  const showsInlineForm = previewStyleFor(settings, device) === PreviewStyle.PRODUCT_PAGE;

  /* Leaving the modal layout closes the popup, so returning to it starts from
     the storefront again rather than re-opening a popup the merchant never
     asked for a second time. Reset during render, not in an effect: the state
     is derived from the layout, so there is nothing to sync after paint. */
  if (showsInlineForm && isPersonalizeOpen) {
    setIsPersonalizeOpen(false);
  }

  const showsPersonalizeModal = !showsInlineForm && isPersonalizeOpen;

  /* The buyer's photo and its edit state. Owned here rather than in the upload
     row because the `Edit image` overlay covers the whole frame — it is a
     sibling of the popup, so it cannot read state held inside it — and because
     the row renders in both layouts, from two different parents. */
  const photoEdit = useBuyerPhotoEdit();

  /* The `Preview with upload image` group (spec §6). Passed per tool to the
     image editor, which drops the buttons and drag handles for the tools the
     merchant has not enabled. */
  const tools = {
    canMove: settings.allowMove,
    canZoom: settings.allowZoom,
    canRotate: settings.allowRotate,
  };

  /* The hint tells the merchant to click the CTA, so it retires once they have
     — leaving it up would point at a button the popup is already covering. */
  const hint = showsPersonalizeModal ? null : resolveHint(settings, device);

  /* Which CTA to outline. The popup covers the stack, so the highlight yields
     to it for the same reason the hint does. Narrowed to the button targets:
     the artwork and option-form targets share this prop but none is a CTA. */
  /* Listed as a set membership rather than a chain of `===`: narrowing would
     otherwise reduce `highlightTarget` after the first few comparisons and
     report the last one as impossible. */
  const isNonButtonTarget = (
    [
      PREVIEW_HIGHLIGHT_ARTWORK,
      PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK,
      PREVIEW_HIGHLIGHT_OPTION_FORM,
      PREVIEW_HIGHLIGHT_SWATCHES,
      PREVIEW_HIGHLIGHT_TOOLTIP,
    ] as PreviewHighlightTarget[]
  ).includes(highlightTarget);

  /* The merchant's chip shape, footprint and selection colour. Applies in both
     layouts, unlike the hover highlights: these are saved settings the
     storefront would honour, not a transient cue. Passed through the
     validate-and-clamp boundary, since it reaches an inline `style`. */
  const chipStyle = swatchStyleToCss(
    settings.swatchType,
    settings.swatchSize,
    settings.swatchCustomSize,
    settings.selectionColor,
    settings.colorOpacity.swatchSelection,
  );

  /* The merchant's option-panel surface — fill, border colour, corner radius.
     Applies in both layouts for the same reason as `chipStyle`. */
  const panelStyle = optionFormStyleToCss(settings);

  /* The shopper-facing tooltip. Applies in both layouts, unlike the hover
     highlights: it is a saved setting the storefront would honour, not a
     transient cue. `null` whenever the type is not `Custom text` or the
     placeholder is blank. */
  const swatchTooltipText = resolveSwatchTooltipText(settings);
  const highlightedButton =
    !showsPersonalizeModal && !isNonButtonTarget
      ? (highlightTarget as ButtonStyleTarget | null)
      : null;

  return (
    <div className={styles.pane} data-device={device}>
      <PreviewPaneHeader device={device} onDeviceChange={setDevice} />

      {/* Owns the pane's remaining height: the frame is capped to it on desktop,
          and a taller phone frame scrolls here rather than in the editor column. */}
      <div className={styles.paneBody}>
        <div className={styles.storefront}>
          <StorefrontHeaderMock />

          <div className={styles.product} data-layout={showsInlineForm ? 'inline-form' : undefined}>
            <ProductArtwork
              zoomMode={zoomMode}
              isSticky={settings.keepArtworkVisible}
              onZoomClick={() => setIsZoomOpen(true)}
              /* What `Save` in the `Edit image` modal publishes: from the first
                 save on, the storefront's product carries the buyer's photo at
                 the placement they committed. */
              savedPhoto={photoEdit.savedPhoto}
              /* And what its `Replace` chose to place that photo on, published
                 by the same `Save`. */
              savedBackgroundUrl={photoEdit.savedBackgroundUrl}
              /* The popup covers the artwork, so an outline under it would point
                 at something the merchant cannot see. */
              isHighlighted={
                highlightTarget === PREVIEW_HIGHLIGHT_ARTWORK && !showsPersonalizeModal
              }
            />

            {/* Product-page layout: the option form takes the right column and
                the CTAs sit under it, so the product copy gives way to the
                editor (`On Product page` design). The modal layout keeps
                the ordinary product copy, since its form is in the popup. */}
            <div
              className={styles.productSide}
              data-layout={showsInlineForm ? 'inline-form' : undefined}
            >
              {showsInlineForm ? (
                <InlinePersonalizeForm
                  isScrollClipped
                  /* No highlight props: the option-styles hover cues trace the
                     modal's form, which is the design's reference frame. The
                     tooltip is passed regardless — it is a saved setting the
                     storefront honours in either layout. */
                  swatchTooltipText={swatchTooltipText}
                  chipStyle={chipStyle}
                  panelStyle={panelStyle}
                  photoEdit={photoEdit}
                  isPhotoRowHighlighted={highlightTarget === PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK}
                  footer={
                    <ProductCtaStack
                      settings={settings}
                      device={device}
                      describedBy={noteId}
                      personalizeLabel={SHOW_PREVIEW_LABEL}
                      highlightedButton={highlightedButton}
                    />
                  }
                />
              ) : (
                <ProductDetails
                  settings={settings}
                  device={device}
                  describedBy={noteId}
                  onPersonalize={() => setIsPersonalizeOpen(true)}
                  highlightedButton={highlightedButton}
                />
              )}
            </div>
          </div>

          {/* Overlays the storefront inside the frame, so the sidebar stays
              reachable while the popup is open. */}
          {showsPersonalizeModal && (
            <PersonalizeModalPreview
              device={device}
              onClose={() => setIsPersonalizeOpen(false)}
              tools={tools}
              photoEdit={photoEdit}
              isPhotoRowHighlighted={highlightTarget === PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK}
              isArtworkHighlighted={highlightTarget === PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK}
              isOptionFormHighlighted={highlightTarget === PREVIEW_HIGHLIGHT_OPTION_FORM}
              areSwatchesHighlighted={highlightTarget === PREVIEW_HIGHLIGHT_SWATCHES}
              areTypeSwatchesHighlighted={highlightTarget === PREVIEW_HIGHLIGHT_TOOLTIP}
              swatchTooltipText={swatchTooltipText}
              chipStyle={chipStyle}
              panelStyle={panelStyle}
            />
          )}

          {/* Dark pill centred 15px above the frame's bottom edge, overlaying the
              storefront (Figma `336:66781`). `role=status` keeps it announced, so
              it serves both sighted and assistive users. */}
          {hint && (
            <p className={styles.hintPill} role='status'>
              {PREVIEW_HINTS[hint]}
            </p>
          )}

          {/* Fills the frame only, leaving the sidebar usable (Figma `159:65304`). */}
          {/* Enlarges what the frame is showing, so it follows the saved photo —
              or, with none, the replaced backdrop — rather than always
              enlarging the sample shot. */}
          <ZoomLightbox
            isOpen={isZoomOpen}
            onOpenChange={setIsZoomOpen}
            photoSrc={photoEdit.savedPhoto?.url ?? photoEdit.savedBackgroundUrl}
          />

          {/* Opened by `Edit` on the filled photo row, which can itself be
              inside the popup — so this outranks it and covers the whole frame
              (Figma `337:75582`). Its visibility is independent of the popup's:
              closing the editor returns the merchant to whatever was beneath. */}
          <EditImageOverlay
            isOpen={photoEdit.isEditOpen}
            device={device}
            src={photoEdit.photoUrl ?? ''}
            transform={photoEdit.transform}
            updateTransform={photoEdit.updateTransform}
            onAction={photoEdit.applyAction}
            onReplaceFile={photoEdit.acceptFile}
            onSave={photoEdit.save}
            onCancel={photoEdit.cancelEdit}
            tools={tools}
            error={photoEdit.error}
          />
        </div>
      </div>

      <p id={noteId} className='sr-only'>
        {DEMO_ONLY_NOTE}
      </p>
    </div>
  );
}
