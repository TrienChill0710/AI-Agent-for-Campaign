'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { enterEditTransform, wavePayloadOf } from '@/hooks/artwork/editor/warpText/archTransform';
import type {
  ArtworkTextWrapKnots,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  getWrapOutlineWidth,
  scaleWrapPayloadByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import {
  isDistortPointsDefault,
  scaleDistortPointsXToWidth,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { getScaleTextEditMetrics } from '@/lib/artwork/textEngine/layout/scaleTextEffectiveFontSize';
import type { ScaleTextEditMetrics } from '@makeit-pod/core/artwork/layers/text/scaleTextEditMetrics';
import { caretIndexFromPoint } from '@/lib/artwork/textEngine/utils/caretIndexFromPoint';
import { hasActiveTextAffixes } from '@makeit-pod/core/artwork/layers/text/textAffix';
import { onTextEditRequest } from '@/lib/artwork/textEditRequest';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';
import { fitDistortTextareaHeight } from '@/lib/artwork/warpText/distort/distortTextarea';
import { useDistortEditSize } from '@/hooks/artwork/editor/useDistortEditSize';
import {
  createWaveWidthFit,
  type WaveWidthFit,
} from '@/hooks/artwork/editor/warpText/waveWidthFit';
import {
  autosizePlainText,
  findEditingTextLayerInLayouts,
  getTextEditChangeHandler,
  isArchWarp,
} from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';

type UseArtworkTextEditingArgs = {
  /** Single board — kept for backward compat. When `allLayouts` is provided, it takes priority. */
  board: ArtworkLayoutItem;
  /** All layouts — when provided, the hook searches across all layouts for the editing layer. */
  allLayouts?: readonly ArtworkLayoutItem[];
  primarySelectedLayerId: string | null;
  /** Shared signal so a layer edit/select doesn't also trigger a board click. */
  suppressNextBoardClickRef: React.MutableRefObject<boolean>;
  /** Latest pointer position, used to place the caret where the user double-clicked. */
  lastMousePos: React.MutableRefObject<{ x: number; y: number }>;
  /** Auto-save + exit Adjust Handle Mode before entering Typing Mode (distort / wave / wrap). */
  onExitTransformBeforeEdit: (id: string) => void;
  onExitWaveTransformBeforeEdit: (id: string) => void;
  onExitWrapTransformBeforeEdit: (id: string) => void;
};

/**
 * Owns the inline text-edit lifecycle for a board: which layer is being typed into, the
 * textarea ref, the distort live size, caret placement on edit start, and commit/cleanup on
 * edit end. The `<textarea>` itself is rendered by `ArtworkBoardEditTextarea`.
 */
export function useArtworkTextEditing({
  board,
  allLayouts,
  primarySelectedLayerId,
  suppressNextBoardClickRef,
  lastMousePos,
  onExitTransformBeforeEdit,
  onExitWaveTransformBeforeEdit,
  onExitWrapTransformBeforeEdit,
}: UseArtworkTextEditingArgs) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editClickPos = useRef<{ x: number; y: number } | null>(null);
  const waveFitRef = useRef<WaveWidthFit | null>(null);

  const [editingTextLayerId, setEditingTextLayerId] = useState<string | null>(null);
  const [meshEditFrameShift, setMeshEditFrameShift] = useState({ x: 0, y: 0 });
  const [caretIndex, setCaretIndex] = useState<number | null>(null);
  const [selectionEnd, setSelectionEnd] = useState<number | null>(null);
  const [scaleTextMetrics, setScaleTextMetrics] = useState<ScaleTextEditMetrics | null>(null);
  const scaleTextTokenRef = useRef(0);

  // meshEditFrameShift changes every frame during a mesh warp drag, busting the useMemo
  // identity and cascading re-renders through canvasStage → chrome → boardCard. Keep it
  // in a ref + getter so the returned object identity stays stable across those frames.
  // caretIndex is NOT ref-backed: it changes only on discrete caret events (click/arrow/
  // type), and it must rebuild the object so the Konva caret re-renders. A ref-backed
  // getter here silently failed in production builds (the value read during render didn't
  // reliably propagate through memo boundaries without an unrelated store update).
  const meshEditFrameShiftRef = useRef(meshEditFrameShift);
  meshEditFrameShiftRef.current = meshEditFrameShift;

  // allLayouts is read imperatively in callbacks now (via useArtworkEditorStore.getState()).
  // allLayers is computed for useDistortEditSize, which reads it via an internal ref — so
  // the array identity doesn't need to be stable. We intentionally omit it from any deps.
  const allLayers = allLayouts ? allLayouts.flatMap((l) => l.layers ?? []) : board.layers;

  const refreshScaleTextSize = useCallback((layer: ArtworkTextLayer, text: string) => {
    if (layer.warp.type !== 'none' || layer.layout.mode !== 'scale-text') {
      setScaleTextMetrics(null);
      return;
    }
    scaleTextTokenRef.current += 1;
    const token = scaleTextTokenRef.current;
    const measuredText = hasActiveTextAffixes(layer)
      ? `${layer.content.prefix ?? ''}${text}${layer.content.suffix ?? ''}`
      : text;
    void getScaleTextEditMetrics({
      ...layer,
      content: { ...layer.content, text: measuredText },
    }).then((metrics) => {
      if (scaleTextTokenRef.current === token) setScaleTextMetrics(metrics);
    });
  }, []);

  const { distortEditSize, setDistortEditSize } = useDistortEditSize(editingTextLayerId, allLayers);
  const distortEditSizeRef = useRef(distortEditSize);
  distortEditSizeRef.current = distortEditSize;

  const draftRef = useRef<{ id: string; text: string } | null>(null);

  const handleEditEnd = useCallback(() => {
    if (!editingTextLayerId) return;
    const storeLayouts = useArtworkEditorStore.getState().layoutItems ?? [];
    const found = findEditingTextLayerInLayouts(storeLayouts, editingTextLayerId);
    const draft = draftRef.current?.id === editingTextLayerId ? draftRef.current.text : null;
    draftRef.current = null;
    waveFitRef.current?.cancel();
    waveFitRef.current = null;
    if (!found) {
      setEditingTextLayerId(null);
      setDistortEditSize(null);
      return;
    }
    const rawText = textareaRef.current?.value ?? draft ?? found.layer.content.text;
    const { layer: textLayer, layout: editingLayout } = found;
    const store = useArtworkEditorStore.getState();

    if (rawText.trim() === '') {
      store.removeLayer(editingLayout.id, editingTextLayerId);
      store.commitCanvas();
      setEditingTextLayerId(null);
      setDistortEditSize(null);
      return;
    }

    store.updateTextContent(editingLayout.id, editingTextLayerId, { text: rawText });

    if (textLayer.warp.type === 'distort') {
      if (!isDistortPointsDefault(textLayer.warp.payload)) {
        store.updateTextWarp(editingLayout.id, editingTextLayerId, {
          type: 'distort',
          payload: scaleDistortPointsXToWidth(textLayer.warp.payload, textLayer.width),
        });
      }
    }

    if (textLayer.warp.type === 'wrap') {
      const wrapPayload = textLayer.warp.payload as ArtworkTextWrapWarpPayload;
      if (wrapPayload.customKnots || wrapPayload.uploadedShape?.knots) {
        const knots = (wrapPayload.customKnots ??
          wrapPayload.uploadedShape?.knots) as ArtworkTextWrapKnots;
        const outlineWidth = getWrapOutlineWidth(knots);
        const scaleX = textLayer.width / Math.max(1, outlineWidth);
        store.updateTextWarp(editingLayout.id, editingTextLayerId, {
          type: 'wrap',
          payload: scaleWrapPayloadByRatio(wrapPayload, scaleX, 1),
        });
      }
    }

    store.commitCanvas();
    setEditingTextLayerId(null);
    setDistortEditSize(null);
  }, [editingTextLayerId, setDistortEditSize]);

  // Keep the fallback board in a ref so `handleTextareaChange` identity stays stable
  // regardless of `board` reference changes (which happen on every selection/pan frame).
  const fallbackBoardRef = useRef(board);
  fallbackBoardRef.current = board;

  const handleTextareaChange = useCallback(
    (layer: ArtworkTextLayer): React.ChangeEventHandler<HTMLTextAreaElement> =>
      (event) => {
        // Read layouts from the store imperatively so this callback's identity stays stable
        // regardless of `allLayouts`/`board` reference changes.
        const storeLayouts = useArtworkEditorStore.getState().layoutItems ?? [];
        const found = findEditingTextLayerInLayouts(storeLayouts, layer.id);
        const ownerLayout = found?.layout ?? storeLayouts[0] ?? fallbackBoardRef.current;
        draftRef.current = { id: String(layer.id), text: event.target.value };

        if (editModelOf(layer.warp.type) === 'box') {
          if (isArchWarp(layer)) return;
          const clampedHeight = fitDistortTextareaHeight(event.target, layer, ownerLayout.height);
          setDistortEditSize({ width: layer.width, height: clampedHeight });
          return;
        }
        if (layer.warp.type === 'none') {
          useArtworkEditorStore
            .getState()
            .updateTextContent(ownerLayout.id, layer.id, { text: event.target.value });
          autosizePlainText(event.target, layer);
          refreshScaleTextSize(layer, event.target.value);
          setCaretIndex(event.target.selectionStart);
          setSelectionEnd(event.target.selectionEnd);
          return;
        }
        if (layer.warp.type === 'wave' && found) {
          if (waveFitRef.current?.id !== String(layer.id)) {
            waveFitRef.current = createWaveWidthFit(ownerLayout.id, found.layer);
          }
          waveFitRef.current.update(event.target.value);
        }
        getTextEditChangeHandler(ownerLayout.id, layer)?.(event);
      },
    [setDistortEditSize, refreshScaleTextSize],
  );

  // Keep meshWarp callbacks in refs so handleLayerEditStart identity stays stable
  // even when meshWarp object changes (which happens on every board/selection change).
  const onExitTransformBeforeEditRef = useRef(onExitTransformBeforeEdit);
  onExitTransformBeforeEditRef.current = onExitTransformBeforeEdit;
  const onExitWaveTransformBeforeEditRef = useRef(onExitWaveTransformBeforeEdit);
  onExitWaveTransformBeforeEditRef.current = onExitWaveTransformBeforeEdit;
  const onExitWrapTransformBeforeEditRef = useRef(onExitWrapTransformBeforeEdit);
  onExitWrapTransformBeforeEditRef.current = onExitWrapTransformBeforeEdit;

  const resumeArchTransformRef = useRef<string | null>(null);

  const handleLayerEditStart = useCallback(
    (id: string) => {
      const editing = findEditingTextLayerInLayouts(
        useArtworkEditorStore.getState().layoutItems ?? [],
        id,
      );
      const wave = editing ? wavePayloadOf(editing.layer) : null;
      resumeArchTransformRef.current = wave ? id : null;
      suppressNextBoardClickRef.current = true;
      editClickPos.current = { x: lastMousePos.current.x, y: lastMousePos.current.y };
      setMeshEditFrameShift({ x: 0, y: 0 });
      onExitTransformBeforeEditRef.current(id);
      onExitWaveTransformBeforeEditRef.current(id);
      onExitWrapTransformBeforeEditRef.current(id);
      setEditingTextLayerId(id);
    },
    [suppressNextBoardClickRef, lastMousePos],
  );

  useEffect(
    () =>
      onTextEditRequest((id) => {
        const store = useArtworkEditorStore.getState();
        const found = findEditingTextLayerInLayouts(store.layoutItems ?? [], id);
        if (!found) return;
        if (found.layer.warp.type === 'circle') {
          store.updateTextContent(found.layout.id, id, { text: '' });
        }
        handleLayerEditStart(id);
      }),
    [handleLayerEditStart],
  );

  useEffect(() => {
    if (editingTextLayerId) return;
    const id = resumeArchTransformRef.current;
    resumeArchTransformRef.current = null;
    if (!id) return;
    const store = useArtworkEditorStore.getState();
    if (store.selectedLayers.length !== 1 || store.selectedLayers[0].id !== id) return;
    const found = findEditingTextLayerInLayouts(store.layoutItems ?? [], id);
    if (found) enterEditTransform({ layoutId: found.layout.id, layer: found.layer });
  }, [editingTextLayerId]);

  useEffect(() => {
    if (!editingTextLayerId) {
      setScaleTextMetrics(null);
      return;
    }
    const storeLayouts = useArtworkEditorStore.getState().layoutItems ?? [];
    const found = findEditingTextLayerInLayouts(storeLayouts, editingTextLayerId);
    if (!found) return;
    const { layer } = found;
    refreshScaleTextSize(layer, layer.content.text);
    const el = textareaRef.current;
    if (el && layer.warp.type === 'none') autosizePlainText(el, layer);
  }, [editingTextLayerId, refreshScaleTextSize]);

  useEffect(() => {
    if (!editingTextLayerId || scaleTextMetrics == null) return;
    const el = textareaRef.current;
    if (!el) return;
    const storeLayouts = useArtworkEditorStore.getState().layoutItems ?? [];
    const found = findEditingTextLayerInLayouts(storeLayouts, editingTextLayerId);
    if (found && found.layer.warp.type === 'none') autosizePlainText(el, found.layer);
  }, [editingTextLayerId, scaleTextMetrics]);

  useEffect(() => {
    if (!editingTextLayerId) {
      setCaretIndex(null);
      setSelectionEnd(null);
      return;
    }
    const sync = () => {
      if (editClickPos.current) return;
      const el = textareaRef.current;
      if (el && document.activeElement === el) {
        setCaretIndex(el.selectionStart);
        setSelectionEnd(el.selectionEnd);
      }
    };
    sync();
    document.addEventListener('selectionchange', sync);
    return () => document.removeEventListener('selectionchange', sync);
  }, [editingTextLayerId]);

  // End editing when the edited layer is no longer the selected layer.
  useEffect(() => {
    if (editingTextLayerId && primarySelectedLayerId !== editingTextLayerId) handleEditEnd();
  }, [editingTextLayerId, primarySelectedLayerId, handleEditEnd]);

  // Focus the textarea on edit start and drop the caret at the double-click point.
  useEffect(() => {
    if (!editingTextLayerId || !textareaRef.current || !editClickPos.current) return;
    const textarea = textareaRef.current;
    textarea.focus();

    const storeLayouts = useArtworkEditorStore.getState().layoutItems ?? [];
    const found = findEditingTextLayerInLayouts(storeLayouts, editingTextLayerId);
    const awaitingScaleTextMetrics =
      found != null &&
      found.layer.warp.type === 'none' &&
      found.layer.layout.mode === 'scale-text' &&
      scaleTextMetrics == null;
    if (awaitingScaleTextMetrics) return;

    const { x, y } = editClickPos.current;
    editClickPos.current = null;
    if (found?.layer.warp.type === 'wave') {
      const end = textarea.value.length;
      textarea.setSelectionRange(end, end);
      setCaretIndex(end);
      setSelectionEnd(end);
      return;
    }
    if (found && (isArchWarp(found.layer) || found.layer.warp.type === 'circle')) {
      textarea.setSelectionRange(0, textarea.value.length);
      setCaretIndex(0);
      setSelectionEnd(textarea.value.length);
      return;
    }
    const hasAffixes = found != null && hasActiveTextAffixes(found.layer);
    const prefix = hasAffixes ? (found.layer.content.prefix ?? '') : '';
    const suffix = hasAffixes ? (found.layer.content.suffix ?? '') : '';
    const measureValue = hasAffixes ? `${prefix}${textarea.value}${suffix}` : undefined;
    const hitIndex = caretIndexFromPoint(textarea, x, y, measureValue);
    const offset =
      hitIndex == null
        ? textarea.value.length
        : Math.min(Math.max(hitIndex - prefix.length, 0), textarea.value.length);
    textarea.setSelectionRange(offset, offset);
    setCaretIndex(offset);
    setSelectionEnd(offset);
  }, [editingTextLayerId, scaleTextMetrics]);

  return useMemo(() => {
    return {
      textareaRef,
      editingTextLayerId,
      setEditingTextLayerId,
      get distortEditSize() {
        return distortEditSizeRef.current;
      },
      setDistortEditSize,
      // NOT ref-backed (same rationale as caretIndex): it resolves asynchronously
      // after edit start, and a ref getter doesn't rebuild this object, so the
      // memoized ArtworkBoardCard never re-renders the textarea with the new size.
      scaleTextMetrics,
      caretIndex,
      selectionEnd,
      get meshEditFrameShift() {
        return meshEditFrameShiftRef.current;
      },
      setMeshEditFrameShift,
      handleEditEnd,
      handleTextareaChange,
      handleLayerEditStart,
    };
  }, [
    editingTextLayerId,
    caretIndex,
    selectionEnd,
    scaleTextMetrics,
    setDistortEditSize,
    handleEditEnd,
    handleTextareaChange,
    handleLayerEditStart,
  ]);
}
