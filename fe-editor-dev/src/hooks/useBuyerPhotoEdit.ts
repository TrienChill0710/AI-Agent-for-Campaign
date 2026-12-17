'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { EditImageAction } from '@/enums/storefront-settings.enum';
import { validateImageFile } from '@/lib/artwork/imageUploadValidation';
import {
  INITIAL_TRANSFORM,
  type ImageEditTransform,
  reduceTransform,
  useImageEditTransform,
} from '@/hooks/useImageEditTransform';

export interface BuyerPhotoEdit {
  /** Object URL of the buyer's chosen photo, or `null` before the first pick. */
  photoUrl: string | null;
  /** Message from a rejected file, surfaced by whichever UI opened the picker. */
  error: string | null;
  /** Whether the `Edit image` overlay is showing (Figma `337:75582`). */
  isEditOpen: boolean;
  /** The live draft inside the `Edit image` modal, driven by its canvas and toolbar. */
  transform: ImageEditTransform;
  /**
   * The placement the popup's own image panel is showing.
   *
   * The middle stage of the chain. The `Edit image` modal opens from this value,
   * and its `Save` writes back to it — so the popup panel is what the modal
   * edits, not the preview frame directly.
   */
  popupTransform: ImageEditTransform;
  /**
   * The product shot the popup panel's frame is currently painted over.
   *
   * `null` leaves the frame on the bundled sample shot. Set by the panel's
   * `Replace`, and the middle stage for the background exactly as
   * `popupTransform` is for the placement — the panel holds a draft that only
   * its own `Save` publishes.
   */
  backgroundUrl: string | null;
  /** Takes a file picked by the popup panel's `Replace`, as the frame's backdrop. */
  acceptBackgroundFile: (file: File) => void;
  /**
   * Message from a backdrop file the panel's `Replace` rejected.
   *
   * Kept apart from `error`, which the photo upload row renders: the two pickers
   * are different controls in different parts of the popup, and one shared field
   * would report a rejected backdrop next to the photo row that did not fail.
   */
  backgroundError: string | null;
  /**
   * The background as the popup's `Save` last published it, or `null` before
   * that — in which case the storefront keeps the bundled sample shot.
   */
  savedBackgroundUrl: string | null;
  /** Drives the popup panel's own toolbar and drag gestures. */
  applyPopupAction: (action: EditImageAction, stepFactor?: number) => void;
  updatePopupTransform: (update: (current: ImageEditTransform) => ImageEditTransform) => void;
  /**
   * Promotes the popup panel's placement *and* its background to the storefront
   * preview frame.
   *
   * The popup's `Save`. Until it is pressed the preview keeps showing whatever
   * was last published to it, so the panel stays a draft the buyer can abandon.
   */
  savePopup: () => void;
  /**
   * The photo as the popup's `Save` last published it, or `null` before that.
   *
   * What the storefront preview paints onto the product shot. Distinct from
   * `photoUrl` and the two transforms, which are working state: an upload alone
   * must not change the preview, and neither must an uncommitted drag.
   */
  savedPhoto: { url: string; transform: ImageEditTransform } | null;
  applyAction: (action: EditImageAction, stepFactor?: number) => void;
  updateTransform: (update: (current: ImageEditTransform) => ImageEditTransform) => void;
  /** Takes a picked file for either the first upload or an overlay `Replace`. */
  acceptFile: (file: File) => void;
  openEdit: () => void;
  save: () => void;
  cancelEdit: () => void;
}

/**
 * The buyer's photo and its edit state, for the storefront preview.
 *
 * Owned by `StorefrontPreviewPane` rather than the upload row, for two reasons.
 * The `Edit image` overlay covers the whole preview frame, so it is a sibling of
 * the personalize popup and cannot read state held inside it; and the row that
 * opens it renders in both preview layouts, from two different parents.
 *
 * Models the settings chain as three stages, each promoted to the next by its
 * own `Save`, so a placement is only ever published one step at a time:
 *
 *   `Edit image` modal draft  --save-->  popup panel  --savePopup-->  preview
 *      (`transform`)                (`popupTransform`)          (`savedPhoto`)
 *
 * That is what keeps each surface's `Save` meaningful. The modal opens from the
 * popup panel's placement and commits back to it; the popup's own `Save` is what
 * finally reaches the storefront preview. Closing a surface without saving falls
 * back to the stage above it, so an abandoned edit changes nothing downstream.
 *
 * The frame's *background* — the product shot the arrangement sits on, swapped
 * by the popup panel's `Replace` — runs the last two stages of that same chain:
 *
 *   popup panel  --savePopup-->  preview
 *   (`backgroundUrl`)      (`savedBackgroundUrl`)
 *
 * Only two, because the `Edit image` modal has no `Replace` of its own for the
 * backdrop — it edits the photo's placement, so there is no draft above the
 * panel to promote.
 *
 * Preview demo state only, never persisted to settings.
 */
export function useBuyerPhotoEdit(): BuyerPhotoEdit {
  const { transform, applyAction, updateTransform } = useImageEditTransform();

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  /* The popup panel's placement: the middle stage. The `Edit image` modal opens
     at this value and its `Save` writes back here, so closing the modal without
     saving falls back to whatever the panel already showed. */
  const [popupTransform, setPopupTransform] = useState<ImageEditTransform>(INITIAL_TRANSFORM);
  /* The placement published to the storefront preview: the last stage, reached
     only by the popup's own `Save`. */
  const [previewTransform, setPreviewTransform] = useState<ImageEditTransform>(INITIAL_TRANSFORM);
  /* Whether the popup's `Save` has been pressed for the photo now held.

     Tracked separately because `previewTransform` cannot answer it: it starts at
     the origin, so an untouched save and a photo never saved at all would look
     identical — and the preview must show the photo in the first case only. */
  const [isSaved, setIsSaved] = useState(false);
  /* The product shot the popup panel's frame is painted over: the middle stage
     for the background, mirroring `popupTransform` for the placement. `null`
     means the bundled sample shot, which is what the frame starts on. */
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  /* The background published to the storefront preview: the last stage, reached
     only by the popup's own `Save`.

     A separate URL rather than a flag beside `backgroundUrl`, unlike the photo's
     `isSaved`: the panel's `Replace` can swap the draft again after a save, and
     the preview must keep painting what was actually published until the next
     one. Both point at the same string whenever nothing has changed since. */
  const [savedBackgroundUrl, setSavedBackgroundUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /* The panel `Replace`'s own rejection, so it can be shown by the control that
     raised it rather than beside the photo row that did not. */
  const [backgroundError, setBackgroundError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  /* Each object URL is revoked exactly once, from exactly two places: the
     replaced URL inside `acceptFile`'s setter below, and the last one still
     held when this hook unmounts. An effect keyed on `photoUrl` would revoke
     the previous URL a second time on every change. */
  const urlRef = useRef<string | null>(null);
  urlRef.current = photoUrl;

  /* The background needs its own ref for the same reason, but is *not* revoked
     when replaced: the preview may still be painting the outgoing URL, since
     `Replace` only writes the draft and `Save` is what publishes it. Revoking
     on replace would blank the storefront behind the popup. Both are released
     together on unmount, which is when neither surface can read them again. */
  const backgroundUrlRef = useRef<string | null>(null);
  backgroundUrlRef.current = backgroundUrl;
  const savedBackgroundUrlRef = useRef<string | null>(null);
  savedBackgroundUrlRef.current = savedBackgroundUrl;

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      if (backgroundUrlRef.current) URL.revokeObjectURL(backgroundUrlRef.current);
      /* Only when it is a different URL — the two hold the same string whenever
         the draft has been saved and not replaced since, and revoking twice
         would be a double free. */
      if (
        savedBackgroundUrlRef.current &&
        savedBackgroundUrlRef.current !== backgroundUrlRef.current
      )
        URL.revokeObjectURL(savedBackgroundUrlRef.current);
    };
  }, []);

  /* The callbacks below read the live and committed transforms through refs
     rather than closing over them.

     Not a micro-optimisation: reading from render scope would make each action
     correct only when it is the sole state update in its React batch. Two
     dispatched together — `acceptFile` then `save`, say — would have the second
     read the pre-batch value and commit the outgoing photo's pan as the
     incoming one's saved state, silently and with no error. Refs are always the
     latest value, so correctness stops depending on batch boundaries. It also
     keeps the callbacks stable instead of rebuilding them on every drag frame.

     Declared above `acceptFile` because it reads `popupRef` too — a `const` is
     not hoisted, so a later declaration would throw at call time. */
  const transformRef = useRef(transform);
  transformRef.current = transform;
  const popupRef = useRef(popupTransform);
  popupRef.current = popupTransform;

  const acceptFile = useCallback(
    (file: File) => {
      /* The same gate the real artwork upload uses, so the preview rejects
         exactly what the storefront would. */
      const result = validateImageFile(file);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setError(null);
      setPhotoUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return URL.createObjectURL(file);
      });

      /* `popupTransform` deliberately survives: it describes how the popup's
         frame is set up — where the image sits, how big, how turned — which is a
         property of the frame, not of whichever file is currently in it. A buyer
         who arranges the frame and then picks a photo expects that arrangement
         honoured, so resetting here would silently undo their work.

         The modal's own draft is re-seeded from that same surviving value rather
         than from the origin, keeping the chain consistent: the modal always
         opens at the panel's placement, upload or no upload. */
      updateTransform(() => popupRef.current);
      /* The preview stage does go back, because it is the one thing that was
         published about the *outgoing* photo. Load-bearing beyond tidiness: the
         URL it was painting has just been revoked above, so leaving the flag set
         would point an `<img>` at a dead blob. It is republished the moment the
         buyer saves the popup again. */
      setPreviewTransform(INITIAL_TRANSFORM);
      setIsSaved(false);
    },
    [updateTransform],
  );

  /* The popup panel's `Replace`: swaps the product shot its frame is painted
     over, as a draft only.

     Distinct from `acceptFile`, which takes the buyer's *subject* photo from the
     upload row. This one takes the *backdrop* — the item the personalization is
     being placed on — so it leaves the photo and every transform alone: the
     buyer is changing what their arrangement sits on, not the arrangement. */
  const acceptBackgroundFile = useCallback((file: File) => {
    /* The same gate as every other picker here, so the preview rejects exactly
       what the storefront would. */
    const result = validateImageFile(file);
    if (!result.ok) {
      setBackgroundError(result.message);
      return;
    }

    setBackgroundError(null);
    /* The outgoing draft is revoked only when it was never published: if
       `savedBackgroundUrl` still points at it, the preview behind this popup is
       painting it, and freeing it would blank the storefront. A draft the buyer
       replaced without ever saving has no such reader, so releasing it here is
       what stops repeated `Replace` from piling up blobs until unmount. */
    const outgoing = backgroundUrlRef.current;
    if (outgoing && outgoing !== savedBackgroundUrlRef.current) URL.revokeObjectURL(outgoing);

    setBackgroundUrl(URL.createObjectURL(file));
  }, []);

  /* The modal opens at the popup panel's placement — that is the stage above it,
     and the panel is what this modal edits. An edit abandoned last time does not
     reappear as the starting point, because it was never committed here. */
  const openEdit = useCallback(() => {
    updateTransform(() => popupRef.current);
    setIsEditOpen(true);
  }, [updateTransform]);

  /* The modal's `Save`: promotes its draft one stage, to the popup panel.

     Deliberately *not* all the way to the preview. The panel is the surface the
     modal was opened from, so that is what it commits to — reaching past it
     would publish a placement the buyer never approved in the popup, and would
     leave the popup's own `Save` with nothing left to do. */
  const save = useCallback(() => {
    setPopupTransform(transformRef.current);
    setIsEditOpen(false);
  }, []);

  /* Closing without saving restores the stage above, so the draft is discarded
     rather than leaking into the panel. */
  const cancelEdit = useCallback(() => {
    updateTransform(() => popupRef.current);
    setIsEditOpen(false);
  }, [updateTransform]);

  /* The popup panel's own toolbar and drag gestures, writing to the middle
     stage. Separate from `applyAction` / `updateTransform`, which drive the
     modal's draft — one shared pair would make the modal and the panel the same
     surface, and each `Save` would then have nothing distinct to promote. */
  const applyPopupAction = useCallback((action: EditImageAction, stepFactor?: number) => {
    setPopupTransform((current) => reduceTransform(current, action, stepFactor));
  }, []);

  const updatePopupTransform = useCallback(
    (update: (current: ImageEditTransform) => ImageEditTransform) => {
      setPopupTransform(update);
    },
    [],
  );

  /* The popup's `Save`: publishes the panel's placement *and* its background to
     the storefront preview. The last stage of the chain, and the only one the
     product shot outside the popup ever reads.

     Both in one step because they are one act to the buyer: the panel shows a
     product with their photo arranged on it, and `Save` is them accepting that
     whole picture. Publishing the placement while leaving the backdrop behind
     would put the preview in a state the panel never showed. */
  const savePopup = useCallback(() => {
    setPreviewTransform(popupRef.current);
    /* The backdrop this one replaces stops being read the moment the new one is
       published, and nothing else holds it — the draft has moved on — so it is
       released here. Guarded against publishing the same URL twice, which a
       `Save` with no `Replace` since the last one does. */
    const outgoing = savedBackgroundUrlRef.current;
    if (outgoing && outgoing !== backgroundUrlRef.current) URL.revokeObjectURL(outgoing);

    setSavedBackgroundUrl(backgroundUrlRef.current);
    setIsSaved(true);
  }, []);

  return {
    photoUrl,
    error,
    isEditOpen,
    transform,
    popupTransform,
    backgroundUrl,
    acceptBackgroundFile,
    backgroundError,
    savedBackgroundUrl,
    applyPopupAction,
    updatePopupTransform,
    savePopup,
    /* Composed here rather than stored as its own state: url, transform and flag
       are already the source of truth, and a fourth copy would be one more thing
       to keep in step with a replace. */
    savedPhoto: isSaved && photoUrl ? { url: photoUrl, transform: previewTransform } : null,
    applyAction,
    updateTransform,
    acceptFile,
    openEdit,
    save,
    cancelEdit,
  };
}
