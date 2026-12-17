'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkContentKey } from '@makeit-pod/core/artwork/pages/artworkPages';
import { resolveDraftKey, saveDraft, readDraftDocument } from '@/lib/artwork/artworkDraftStorage';
import { getDefaultSetupResolution } from '@/lib/artwork/setupArtwork';
import { debounce } from '@/utils/debounce';

const AUTOSAVE_DELAY_MS = 3500;

export function useArtworkDraftAutoSave(
  artworkId: string | number | null,
  name: string,
  dpi = getDefaultSetupResolution(),
  isDpiDirty = false,
) {
  const draftKey = resolveDraftKey(artworkId);
  const nameRef = useRef(name);
  const dpiRef = useRef({ dpi, isDpiDirty });
  const lastWrittenKeyRef = useRef<string | null>(null);

  const { writeDraft, scheduleSave } = useMemo(() => {
    const write = () => {
      // Only unsaved pages go into the draft; the key is computed here (debounced),
      // never on the render path.
      const snapshot = readDraftDocument();
      const contentKey = artworkContentKey(snapshot);
      const { dpi: currentDpi, isDpiDirty: hasUnsavedDpi } = dpiRef.current;
      const key = `${contentKey}|${currentDpi}`;
      if (key === lastWrittenKeyRef.current) return;
      // Skip content the server (or a restored draft) already holds: a draft
      // for it is useless and, if written after a real save's clear, would
      // resurrect the recovery modal on the next visit. Only autosave content
      // the server does NOT have yet.
      if (!hasUnsavedDpi && contentKey === useArtworkEditorStore.getState().persistedContentKey) {
        return;
      }
      lastWrittenKeyRef.current = key;
      void saveDraft(draftKey, nameRef.current, snapshot, contentKey, { dpi: currentDpi });
    };
    return { writeDraft: write, scheduleSave: debounce(write, AUTOSAVE_DELAY_MS) };
  }, [draftKey]);

  useEffect(() => {
    const unsubscribe = useArtworkEditorStore.subscribe((next, prev) => {
      // Content edits change `layoutItems`; a save / page delete changes the dirty set.
      if (next.layoutItems === prev.layoutItems && next.dirtyPageIds === prev.dirtyPageIds) return;
      // Everything saved → forget the last written key so a repeat of the same edit writes again.
      if (next.dirtyPageIds.length === 0) lastWrittenKeyRef.current = null;
      scheduleSave();
    });
    return () => {
      unsubscribe();
      scheduleSave.cancel();
      // Leaving the editor (e.g. back to the artwork list) within the autosave delay
      // must not drop the last edits from the draft (#660). Flush the 100ms auto-commit
      // first, as a real save does: an edit that recent has not marked its page dirty.
      useArtworkEditorStore.getState().commitCanvas();
      writeDraft();
    };
  }, [scheduleSave, writeDraft]);

  useEffect(() => {
    nameRef.current = name;
    scheduleSave();
  }, [name, scheduleSave]);

  useEffect(() => {
    dpiRef.current = { dpi, isDpiDirty };
    scheduleSave();
  }, [dpi, isDpiDirty, scheduleSave]);
}
