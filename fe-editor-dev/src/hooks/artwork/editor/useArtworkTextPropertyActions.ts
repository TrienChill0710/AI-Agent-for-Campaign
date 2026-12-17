'use client';

import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSelectedArtworkTextLayer } from '@/hooks/artwork/editor/useSelectedArtworkTextLayer';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import {
  forEachSelectionTarget,
  resolveBroadcastIds,
} from '@makeit-pod/core/artwork/queries/selection';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

export function useArtworkTextPropertyActions() {
  const { selectedLayoutId, selectedTextLayer } = useSelectedArtworkTextLayer();
  const { commonKind, ids, layers, layoutOf } = useArtworkPropertySelection();
  const actions = useArtworkEditorStore(
    useShallow((state) => ({
      updateTextContent: state.updateTextContent,
      updateTextFont: state.updateTextFont,
      updateTextLayout: state.updateTextLayout,
      updateTextBounds: state.updateTextBounds,
      updateTextFill: state.updateTextFill,
      updateTextStroke: state.updateTextStroke,
      updateTextShadow: state.updateTextShadow,
      updateTextPattern: state.updateTextPattern,
      updateTextWarp: state.updateTextWarp,
    })),
  );

  const targetIds = useMemo(
    () => resolveBroadcastIds(commonKind, 'text', ids, selectedTextLayer?.id ?? null),
    [commonKind, ids, selectedTextLayer],
  );

  const targetLayers = useMemo<ArtworkTextLayer[]>(() => {
    if (commonKind === 'text' && layers.length > 0) return layers as ArtworkTextLayer[];
    return selectedTextLayer ? [selectedTextLayer] : [];
  }, [commonKind, layers, selectedTextLayer]);

  const broadcast = useCallback(
    <P>(action: (layoutId: string, layerId: string, patch: P) => void, patch: P) => {
      forEachSelectionTarget(targetIds, layoutOf, selectedLayoutId, (layoutId, id) =>
        action(layoutId, id, patch),
      );
    },
    [layoutOf, selectedLayoutId, targetIds],
  );

  const updateTextContent = useCallback(
    (patch: Parameters<typeof actions.updateTextContent>[2]) =>
      broadcast(actions.updateTextContent, patch),
    [actions, broadcast],
  );

  const updateTextFont = useCallback(
    (patch: Parameters<typeof actions.updateTextFont>[2]) =>
      broadcast(actions.updateTextFont, patch),
    [actions, broadcast],
  );

  const updateTextLayout = useCallback(
    (patch: Parameters<typeof actions.updateTextLayout>[2]) =>
      broadcast(actions.updateTextLayout, patch),
    [actions, broadcast],
  );

  const updateTextBounds = useCallback(
    (patch: Parameters<typeof actions.updateTextBounds>[2]) =>
      broadcast(actions.updateTextBounds, patch),
    [actions, broadcast],
  );

  const updateTextFill = useCallback(
    (patch: Parameters<typeof actions.updateTextFill>[2]) =>
      broadcast(actions.updateTextFill, patch),
    [actions, broadcast],
  );

  const updateTextStroke = useCallback(
    (patch: Parameters<typeof actions.updateTextStroke>[2]) =>
      broadcast(actions.updateTextStroke, patch),
    [actions, broadcast],
  );

  const updateTextShadow = useCallback(
    (patch: Parameters<typeof actions.updateTextShadow>[2]) =>
      broadcast(actions.updateTextShadow, patch),
    [actions, broadcast],
  );

  const updateTextPattern = useCallback(
    (patch: Parameters<typeof actions.updateTextPattern>[2]) =>
      broadcast(actions.updateTextPattern, patch),
    [actions, broadcast],
  );

  const updateTextWarp = useCallback(
    (warp: ArtworkTextWarp) => broadcast(actions.updateTextWarp, warp),
    [actions, broadcast],
  );

  return {
    selectedLayoutId,
    selectedTextLayer,
    targetIds,
    targetLayers,
    layoutOf,
    updateTextContent,
    updateTextFont,
    updateTextLayout,
    updateTextBounds,
    updateTextFill,
    updateTextStroke,
    updateTextShadow,
    updateTextPattern,
    updateTextWarp,
  };
}
