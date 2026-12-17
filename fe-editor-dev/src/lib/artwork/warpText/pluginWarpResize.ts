import type { TextResizeEdit } from '@makeit-pod/core/artwork/layers/text/commands';
import { planTextBoxResize } from '@makeit-pod/core/artwork/layers/text/resize';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

type Size = { width: number; height: number };

/**
 * The edit for a warp plugin's text whose frame is dragged from `startContent` to `content`
 * (frame sizes without padding). The frame is the measured ink (envelope frame) or the
 * payload's box (payload frame), not the layer box, so the layer box is scaled by the
 * frame's change and the warp plans the rest (font, payload) from the layer as the drag
 * started. Built-in warps have their own live resize and do not come here.
 */
export function planPluginWarpFrameResize({
  layer,
  startContent,
  content,
}: {
  layer: ArtworkTextLayer;
  startContent: Size;
  content: Size;
}): TextResizeEdit {
  const box = {
    width: Math.max(1, (layer.width * content.width) / Math.max(1, startContent.width)),
    height: Math.max(1, (layer.height * content.height) / Math.max(1, startContent.height)),
    rotation: layer.rotation,
  };
  return planTextBoxResize(artworkTextWarps, layer, box) ?? { bounds: box };
}
