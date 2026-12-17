import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  clampHeightScale,
  getWaveMeshMinMax,
  scaleWavePayloadByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { findEditingTextLayerInLayouts } from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { applyLayoutCorrection, useArtworkEditorStore } from '@/stores/artworkEditorStore';

export type WaveWidthFit = {
  id: string;
  update: (text: string) => void;
  /** Drops any measurement still in flight; call when editing ends. */
  cancel: () => void;
};

/** The layer as editing started. Every fit scales from it, so typing back restores it exactly. */
type WaveFitStart = {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  payload: ArtworkTextWaveWarpPayload;
};

async function textAdvance(layer: ArtworkTextLayer, text: string): Promise<number> {
  if (text === '') return 0;
  const layout = await fontEngine.layoutText({
    font: { family: layer.font.family, weight: layer.font.weight },
    fontSize: layer.font.size,
    text,
    letterSpacing: layer.layout.letterSpacing,
    lineHeight: layer.layout.lineHeight,
    mode: 'fix-box',
    align: 'start',
  });
  return Math.max(0, ...layout.lines.map((line) => line.advanceWidth ?? line.width));
}

function meshHeight(payload: ArtworkTextWaveWarpPayload, width: number, fontSize: number): number {
  const mesh = getWaveMeshMinMax(payload, width, fontSize);
  return Math.max(1, mesh.maxY - mesh.minY);
}

/** Payload and height for `width`, scaled from the start (the start itself at its own width). */
function fitFromStart(start: WaveFitStart, width: number) {
  if (width === start.width) return { payload: start.payload, height: start.height };
  const ratio = width / Math.max(1, start.width);
  const rescaled = scaleWavePayloadByRatio(start.payload, ratio, ratio, { x: 'left', y: 'top' });
  const payload = rescaled.customKnots
    ? rescaled
    : {
        ...rescaled,
        heightScale: clampHeightScale(clampHeightScale(start.payload.heightScale) * ratio),
      };
  const height = Math.max(
    1,
    Math.round(
      (start.height * meshHeight(payload, width, start.fontSize)) /
        meshHeight(start.payload, start.width, start.fontSize),
    ),
  );
  return { payload, height };
}

function resizeToWidth(layoutId: string, layerId: string, start: WaveFitStart, width: number) {
  const store = useArtworkEditorStore.getState();
  const found = findEditingTextLayerInLayouts(store.layoutItems ?? [], layerId);
  if (!found || found.layer.warp.type !== 'wave') return;
  const layer = found.layer;
  if (width === layer.width) return;
  const { payload, height } = fitFromStart(start, width);
  applyLayoutCorrection(() =>
    store.resizeTextLayer(layoutId, layerId, {
      bounds: { width, height, rotation: layer.rotation },
      position: {
        x: start.x + (start.width - width) / 2,
        y: start.y + (start.height - height) / 2,
      },
      warp: { type: 'wave', payload },
    }),
  );
}

export function createWaveWidthFit(layoutId: string, layer: ArtworkTextLayer): WaveWidthFit {
  const start: WaveFitStart = {
    x: layer.xCoordinate,
    y: layer.yCoordinate,
    width: layer.width,
    height: layer.height,
    fontSize: layer.font.size,
    payload: layer.warp.payload as ArtworkTextWaveWarpPayload,
  };
  const startAdvance = textAdvance(layer, layer.content.text);
  let latest = 0;

  return {
    id: String(layer.id),
    update(text) {
      const ticket = ++latest;
      Promise.all([startAdvance, textAdvance(layer, text)])
        .then(([base, next]) => {
          if (ticket !== latest || !(base > 0) || !(next > 0)) return;
          // Text measuring as it started gets the starting width back, even a fractional one.
          const width =
            next === base
              ? start.width
              : Math.max(start.fontSize, Math.round((start.width * next) / base));
          resizeToWidth(layoutId, String(layer.id), start, width);
        })
        .catch(() => {});
    },
    cancel() {
      latest++;
    },
  };
}
