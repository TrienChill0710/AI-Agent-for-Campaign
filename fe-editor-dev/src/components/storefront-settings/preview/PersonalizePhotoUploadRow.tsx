'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ImageUpIcon from '@/assets/icons/image-up.svg';
import type { BuyerPhotoEdit } from '@/hooks/useBuyerPhotoEdit';
import { ACCEPTED_IMAGE_STRING, validateImageFile } from '@/lib/artwork/imageUploadValidation';
import styles from '@/styles/storefront-settings/inline-personalize-form.module.css';

const UPLOAD_PLACEHOLDER = 'Choose and upload photo';
const UPLOAD_BUTTON = 'Select photos';
/* Once a photo is in place the row switches to its chosen state: the thumbnail
   alone, with `Edit` in place of the picker's own label. No prompt beside it —
   a photo has been chosen, so text still asking for one would contradict the
   thumbnail sitting next to it. */
const EDIT_BUTTON = 'Edit';

export interface PersonalizePhotoUploadRowProps {
  /**
   * The shared photo state, owned by `StorefrontPreviewPane`.
   *
   * Optional because the row renders inside `InlinePersonalizeForm`, which is
   * also mounted on its own in tests. Without it the row still picks and shows
   * a photo from local state — it simply has no overlay to open, so `Edit`
   * falls back to reopening the picker.
   */
  photoEdit?: BuyerPhotoEdit;
  /**
   * Traces the row with the shared rotating gradient while the `Preview with
   * upload image` rows are hovered — this row is what that section governs.
   */
  isHighlighted?: boolean;
}

/**
 * The buyer's photo picker inside the preview (Figma `336:76628`).
 *
 * A real picker rather than a stand-in: the merchant is judging what a buyer
 * will experience, and a dead drop zone shows nothing about that. The file is
 * held only as an object URL for the thumbnail — it is never uploaded, and it
 * is revoked as soon as it is replaced or the owner unmounts, so a merchant who
 * opens the popup repeatedly does not leak blobs.
 *
 * Validation is the same `validateImageFile` the artwork editor uses, so the
 * preview rejects exactly what the real upload path would.
 */
export default function PersonalizePhotoUploadRow({
  photoEdit,
  isHighlighted = false,
}: PersonalizePhotoUploadRowProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  /* One resolution point for both sources, so the JSX below never branches on
     which one is in play. */
  const photoUrl = photoEdit ? photoEdit.photoUrl : localUrl;
  const error = photoEdit ? photoEdit.error : localError;

  /* Only the local fallback needs cleanup here — when `photoEdit` owns the URL,
     it revokes on its own unmount, which outlives this row. */
  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      /* Cleared so picking the same file twice still fires a change event. */
      event.target.value = '';
      if (!file) return;

      if (photoEdit) {
        photoEdit.acceptFile(file);
        return;
      }

      const result = validateImageFile(file);
      if (!result.ok) {
        setLocalError(result.message);
        return;
      }

      setLocalError(null);
      setLocalUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return URL.createObjectURL(file);
      });
    },
    [photoEdit],
  );

  /* Picking the first photo only fills the row — the design reaches the editor
     from `Edit`, so an upload must not open the overlay by itself. */
  const openPicker = () => inputRef.current?.click();
  const handleButtonClick = photoUrl && photoEdit ? photoEdit.openEdit : openPicker;

  return (
    <>
      <input
        ref={inputRef}
        type='file'
        accept={ACCEPTED_IMAGE_STRING}
        className='sr-only'
        onChange={handleFileChange}
        data-testid='personalize-photo-input'
      />

      {/* Solid-bordered once a photo is in: the dashed frame reads as an empty
          drop target, which the row no longer is. */}
      <div
        className={[
          isHighlighted ? styles.uploadRowHighlighted : styles.uploadRow,
          photoUrl && styles.uploadRowFilled,
        ]
          .filter(Boolean)
          .join(' ')}
        data-testid='personalize-photo-row'
        data-highlighted={isHighlighted ? 'true' : undefined}
      >
        {photoUrl ? (
          <span className={styles.uploadPreview}>
            <img src={photoUrl} alt='' className={styles.uploadThumb} />
          </span>
        ) : (
          <span className={styles.uploadPlaceholder}>{UPLOAD_PLACEHOLDER}</span>
        )}

        {/* One control throughout — only its label and target change, so the
            chosen state does not remount it and drop focus mid-interaction.
            Empty: opens the picker. Filled: opens the `Edit image` overlay,
            which carries its own `Replace` for swapping the photo. */}
        <button
          type='button'
          className={photoUrl ? styles.uploadEditButton : styles.uploadButton}
          onClick={handleButtonClick}
          data-testid='personalize-photo-button'
        >
          {!photoUrl && <ImageUpIcon width={20} height={20} aria-hidden />}
          {photoUrl ? EDIT_BUTTON : UPLOAD_BUTTON}
        </button>
      </div>

      {/* `role=alert` so a rejected file is announced, not only shown. */}
      {error && (
        <span className={styles.uploadError} role='alert'>
          {error}
        </span>
      )}
    </>
  );
}
