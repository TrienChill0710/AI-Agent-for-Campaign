'use client';

import { useCallback } from 'react';
import { focusBoardIntoView } from '@/stores/artwork/boardFocus';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  getSpecialTextPreset,
  type SpecialTextPresetId,
} from '@makeit-pod/core/artwork/layers/text/specialTextPresets';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import {
  getDefaultTextInkPerPx,
  getDefaultTextWidthPerPx,
  insertTextLayer,
  measureDefaultText,
} from '@/lib/artwork/textInsertion';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { PLAIN_TEXT_PRESET } from '@makeit-pod/core/artwork/insertion/textInsertion';
import type { TextInsertPreset } from '@makeit-pod/core/artwork/layers/text/specialTextPresets';
import type {
  ArtworkTextWaveWarpPayload,
  WaveTextPreset,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  ARCH_DEFAULT_AMOUNT,
  archFrameHeight,
} from '@/hooks/artwork/editor/warpText/archTransform';

import { requestTextEdit } from '@/lib/artwork/textEditRequest';

type Params = {
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
  cancelTextPlacement: () => void;
  beginTextPlacement: () => void;
  viewportSize: { width: number; height: number };
};

/**
 * Owns the text-insertion family (plain / circle / distort / wave / wrap) and the text tool
 * activation. Boxes are sized by the same viewport-target system as every other layer
 * (25% of the viewport's shorter side), with each warp preset keeping its own aspect ratio
 * and proportional font. Five near-identical handlers collapse into one preset-driven flow.
 */
export function useArtworkTextInsertion({
  resolveInsertTargetBoard,
  cancelTextPlacement,
  beginTextPlacement,
  viewportSize,
}: Params) {
  const insertText = useCallback(
    (preset: TextInsertPreset) => {
      cancelTextPlacement();
      const board = resolveInsertTargetBoard();
      if (!board) return;

      const { camera, visibleRect } = focusBoardIntoView(viewportSize, board);

      const storeBoard = useArtworkEditorStore
        .getState()
        .layoutItems.find((b) => b.id === board.id);
      const existingCount = (storeBoard?.layers ?? []).filter(
        (layer) => isArtworkTextLayer(layer) && layer.warp.type === preset.warpType,
      ).length;

      const layerId = insertTextLayer({
        board,
        viewport: viewportSize,
        camera,
        preset,
        visibleRect,
        existingCount,
      });
      if (layerId && preset.warpType === 'circle') requestTextEdit(layerId);
    },
    [cancelTextPlacement, resolveInsertTargetBoard, viewportSize],
  );

  const addPlainText = useCallback(() => insertText(PLAIN_TEXT_PRESET), [insertText]);
  const addSpecialText = useCallback(
    (id: SpecialTextPresetId) => {
      const preset = getSpecialTextPreset(artworkTextWarps, id);
      if (!preset) return;
      const ink = id === 'distort' ? getDefaultTextInkPerPx() : null;
      if (!ink) {
        insertText(preset);
        return;
      }
      insertText({
        ...preset,
        aspect: ink.width / ink.height,
        fit: { ...preset.fit, fontRatio: 1 / ink.width },
        buildWarp: (box) => ({
          type: 'distort',
          payload: { ...defaultDistortPoints(box.width, box.height), mode: 'transform' },
        }),
      });
    },
    [insertText],
  );
  const insertWavePresetText = useCallback(
    (wavePreset: WaveTextPreset, widthPerPx: number | null) => {
      const preset = getSpecialTextPreset(artworkTextWarps, 'wave');
      if (!preset) return;
      const fontRatio = widthPerPx ? 1 / widthPerPx : preset.fit.fontRatio;
      const sampleWidth = 1000;
      const aspect =
        sampleWidth /
        archFrameHeight(
          { preset: wavePreset, curve: ARCH_DEFAULT_AMOUNT, mode: 'normal' },
          sampleWidth,
          sampleWidth * fontRatio,
        );
      insertText({
        ...preset,
        aspect,
        fit: { ...preset.fit, fontRatio },
        buildWarp: (box) => {
          const base = preset.buildWarp(box).payload as ArtworkTextWaveWarpPayload;
          const payload: ArtworkTextWaveWarpPayload = {
            ...base,
            preset: wavePreset,
            curve: ARCH_DEFAULT_AMOUNT,
            mode: 'transform',
            heightScale: 1,
          };
          return { type: 'wave', payload };
        },
      });
    },
    [insertText],
  );
  const addWavePresetText = useCallback(
    (wavePreset: WaveTextPreset) => {
      const widthPerPx = getDefaultTextWidthPerPx();
      if (widthPerPx !== null) {
        insertWavePresetText(wavePreset, widthPerPx);
        return;
      }
      // Upright text is sized so the default text spans its path, which needs the measure.
      measureDefaultText().then(
        () => insertWavePresetText(wavePreset, getDefaultTextWidthPerPx()),
        () => insertWavePresetText(wavePreset, null),
      );
    },
    [insertWavePresetText],
  );
  const addCircleText = useCallback(() => addSpecialText('circle'), [addSpecialText]);
  const addDistortText = useCallback(() => addSpecialText('distort'), [addSpecialText]);
  const addWaveText = useCallback(() => addSpecialText('wave'), [addSpecialText]);
  const addWrapText = useCallback(() => addSpecialText('wrap'), [addSpecialText]);

  return {
    addPlainText,
    addCircleText,
    addDistortText,
    addWaveText,
    addWrapText,
    addSpecialText,
    addWavePresetText,
    activateTextTool: beginTextPlacement,
  };
}
