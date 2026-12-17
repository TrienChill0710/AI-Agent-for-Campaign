import {
  type BakeContext,
  contentGroupNode,
  type LayerBaker,
  layerGroupNode,
  type RenderNode,
} from '@makeit-pod/core/artwork/plugin/api';
import { mediaPathOf, mediaTypeFromUrl } from '@makeit-pod/core/artwork/bake/assets';
import { moonPhaseIndexOf } from './engine/moonphase-date';
import type { ArtworkMoonphaseLayer, MoonphaseConfig } from './schema';
import { builtInPhasePath, builtInPhaseSrc, isBuiltInStyleId } from './styles';

interface PhaseSource {
  key: string;
  src: string;
  width: number | undefined;
  height: number | undefined;
}

function phaseAsset(
  config: MoonphaseConfig,
  index: number,
  { assets }: BakeContext,
): PhaseSource | null {
  const { style } = config;
  if (isBuiltInStyleId(style)) {
    const src = builtInPhaseSrc(style, index);
    const key = assets.add(
      { scope: 'media', path: builtInPhasePath(style, index), mediaType: 'image/webp' },
      src,
    );
    return { key, src, width: undefined, height: undefined };
  }
  const image = config.customStyles.find((custom) => custom.id === style)?.images[index];
  const path = image ? mediaPathOf(image.src) : null;
  if (!image || !path) return null;
  const mediaType = mediaTypeFromUrl(image.src);
  return {
    key: assets.add({ scope: 'media', path, ...(mediaType ? { mediaType } : {}) }, image.src),
    src: image.src,
    width: image.width,
    height: image.height,
  };
}

export const bakeMoonphaseLayer: LayerBaker<ArtworkMoonphaseLayer> = (layer, context) => {
  const { moonphase: config, width, height } = layer;
  const index = moonPhaseIndexOf(config.date);
  const source = phaseAsset(config, index, context);
  if (!source) {
    context.omitted.push({ layerId: layer.id, reason: 'moonphase image is not a stored image' });
    return layerGroupNode(layer, [contentGroupNode([])]);
  }
  const fit =
    source.width && source.height
      ? Math.min(width / source.width, height / source.height)
      : undefined;
  const w = fit && source.width ? source.width * fit : width;
  const h = fit && source.height ? source.height * fit : height;
  const image: RenderNode = {
    kind: 'image',
    transform: [1, 0, 0, 1, (width - w) / 2, (height - h) / 2],
    opacity: 1,
    composite: 'source-over',
    assetId: source.key,
    width: w,
    height: h,
  };
  return layerGroupNode(layer, [contentGroupNode([image])]);
};
