'use client';

import { Check, X } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import pillowPreview from '@/assets/images/storefront-settings/pillow-preview.png';
import InlinePersonalizeForm from '@/components/storefront-settings/preview/InlinePersonalizeForm';
import { CartDesktopEditorLayout } from '@/enums/storefront-cart-settings.enum';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import { resolveCartLabel } from '@/lib/storefront-settings/resolve-cart-label-with-default-fallback';
import styles from '@/styles/storefront-settings/cart-editor-preview.module.css';
import type { CartPageSettings } from '@/types/storefront-cart-settings.types';
import { staticImageSrc } from '@/utils/static-image-src.util';
import HighlightRingFrame from './HighlightRingFrame';

const pillowSrc = staticImageSrc(pillowPreview);

export interface CartEditorPreviewProps {
  settings: CartPageSettings;
  device: PreviewDevice;
  onClose: () => void;
  /** Traces the Save button while the `Save button label` field is hovered. */
  isSaveButtonHighlighted?: boolean;
}

/**
 * The shopper's "Edit personalization" editor, opened from the cart line item.
 *
 * One body (artwork + the shared personalization form) in the shell the
 * device's layout setting picks: desktop Modal / Side drawer, mobile Modal /
 * Bottom sheet. Title and Save copy come from `Text & labels`, so edits there
 * read back live. Save only dismisses — this is a preview, nothing is stored.
 */
export default function CartEditorPreview({
  settings,
  device,
  onClose,
  isSaveButtonHighlighted = false,
}: CartEditorPreviewProps) {
  const isMobile = device === PreviewDevice.MOBILE;
  const variant = isMobile ? settings.mobileEditorLayout : settings.desktopEditorLayout;
  const isDrawer = !isMobile && variant === CartDesktopEditorLayout.SIDE_DRAWER;

  const editorTitle = resolveCartLabel(settings, 'editorTitle');
  const saveLabel = resolveCartLabel(settings, 'saveButtonLabel');

  const panelRef = useRef<HTMLDivElement>(null);

  /* Focus moves into the editor on open and back to whatever opened it (the
     edit link) on close. Not a focus trap: the settings beside the preview stay
     usable while the editor is shown, so the dialog is not `aria-modal`. */
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => opener?.focus();
  }, []);

  /* Escape closes only from inside the editor — typing in a sidebar field, or
     answering the leave-page dialog, must not dismiss it. */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onClose();
  };

  /* Drawer: a 36px button leading the title. Modals: a 48px button pinned to
     the panel's top-right corner. */
  const closeButton = (
    <button
      type='button'
      className={isDrawer ? styles.drawerCloseButton : styles.closeButton}
      onClick={onClose}
      aria-label='Close editor'
    >
      <X size={isDrawer ? 20 : 24} aria-hidden />
    </button>
  );

  const saveButton = (
    <HighlightRingFrame isHighlighted={isSaveButtonHighlighted} className={styles.saveFrame}>
      <button type='button' className={styles.saveButton} onClick={onClose}>
        {!isMobile && <Check size={20} aria-hidden />}
        {saveLabel}
      </button>
    </HighlightRingFrame>
  );

  return (
    <div
      className={styles.overlay}
      data-variant={variant}
      data-device={device}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={panelRef}
        className={styles.panel}
        role='dialog'
        aria-label={editorTitle}
        tabIndex={-1}
      >
        <div className={styles.header}>
          {isDrawer && closeButton}
          <span className={styles.title}>{editorTitle}</span>
          {isDrawer && (
            <HighlightRingFrame
              isHighlighted={isSaveButtonHighlighted}
              className={styles.headerSaveFrame}
            >
              <button type='button' className={styles.headerSave} onClick={onClose}>
                {saveLabel}
              </button>
            </HighlightRingFrame>
          )}
        </div>

        {!isDrawer && closeButton}

        <div className={styles.body}>
          <div className={styles.artwork}>
            {/* biome-ignore lint/performance/noImgElement: static mock asset; next/image breaks the preview under tests (see ProductArtwork) */}
            <img className={styles.artworkImage} src={pillowSrc} alt='' />
          </div>

          <div className={styles.formColumn}>
            {/* Desktop modal: Save sits inside the form panel, under the
                fields. Mobile: below the panel. Drawer: in the header. */}
            <InlinePersonalizeForm
              isScrollClipped={!isMobile}
              footer={!isMobile && !isDrawer ? saveButton : undefined}
            />
            {isMobile && saveButton}
          </div>
        </div>
      </div>
    </div>
  );
}
