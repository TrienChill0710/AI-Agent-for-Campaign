import { planTextBoxResize } from '@makeit-pod/core/artwork/layers/text/resize';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { getCircleWarpResize } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleResize';
import { scaleDistortPointsByRatio } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import {
  clampHeightScale as clampWrapHeightScale,
  scaleWrapPayloadByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import {
  clampHeightScale,
  scaleWavePayloadByRatio,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { buildWrapPresetKnots } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';

import { artworkTextWarps } from '@/lib/artwork/layerSet';

const TOP_LEFT = { x: 'left' as const, y: 'top' as const };

export type WarpResizeEdit = {
  /** A warp plugin's planned box, when it differs from the typed size. */
  bounds?: { width: number; height: number; rotation: number };
  warp?: ArtworkTextWarp;
  font?: { size: number };
};

/** Build the warp/font patch for a text-layer resize, branching on warp type.
 *  Shared by the width and height input handlers so both axes use identical logic.
 *  Plain text needs no patch — the box changes, the layout mode stays as the user set it. */
export function buildWarpResizeEdit(
  layer: ArtworkTextLayer,
  nextWidth: number,
  nextHeight: number,
): WarpResizeEdit {
  if (layer.warp.type === 'circle') {
    const { payload, fontSize } = getCircleWarpResize(
      layer.warp.payload,
      layer.font.size,
      nextWidth,
      nextHeight,
    );
    return { warp: { type: 'circle', payload }, font: { size: fontSize } };
  }

  if (layer.warp.type === 'distort') {
    const scaleX = nextWidth / Math.max(1, layer.width);
    const scaleY = nextHeight / Math.max(1, layer.height);
    return {
      warp: {
        type: 'distort',
        payload: scaleDistortPointsByRatio(layer.warp.payload, scaleX, scaleY, TOP_LEFT),
      },
    };
  }

  if (layer.warp.type === 'wave') {
    const scaleX = nextWidth / Math.max(1, layer.width);
    const scaleY = nextHeight / Math.max(1, layer.height);
    return {
      font: { size: Math.max(1, layer.font.size * scaleX) },
      warp: {
        type: 'wave',
        payload: {
          ...(layer.warp.payload.customKnots
            ? scaleWavePayloadByRatio(layer.warp.payload, scaleX, scaleX, TOP_LEFT)
            : layer.warp.payload),
          heightScale: clampHeightScale(
            (clampHeightScale(layer.warp.payload.heightScale) * scaleY) / Math.max(0.0001, scaleX),
          ),
        },
      },
    };
  }

  if (layer.warp.type === 'wrap') {
    const scaleX = nextWidth / Math.max(1, layer.width);
    const scaleY = nextHeight / Math.max(1, layer.height);
    const widthChanged = Math.abs(scaleX - 1) > 1e-6;
    return {
      warp: {
        type: 'wrap',
        payload: {
          ...(widthChanged
            ? layer.warp.payload.customKnots || layer.warp.payload.uploadedShape
              ? scaleWrapPayloadByRatio(layer.warp.payload, scaleX, 1, TOP_LEFT)
              : {
                  ...layer.warp.payload,
                  customKnots: buildWrapPresetKnots(
                    layer.warp.payload.preset,
                    nextWidth,
                    layer.font.size,
                  ),
                }
            : layer.warp.payload),
          heightScale: clampWrapHeightScale(
            clampWrapHeightScale(layer.warp.payload.heightScale) * scaleY,
          ),
        },
      },
    };
  }

  // A warp plugin plans its own resize; plain text needs no patch.
  const plan = planTextBoxResize(artworkTextWarps, layer, {
    width: nextWidth,
    height: nextHeight,
    rotation: layer.rotation,
  });
  if (!plan) return {};
  return {
    ...(plan.bounds ? { bounds: plan.bounds } : {}),
    ...(plan.font?.size != null ? { font: { size: plan.font.size } } : {}),
    ...(plan.warp ? { warp: plan.warp } : {}),
  };
}
