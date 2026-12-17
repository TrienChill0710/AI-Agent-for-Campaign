import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { isSessionOnlySrc } from '@makeit-pod/core/shared/mediaPath';
import { type BakedContentResult, createBakedContentCache } from '@/lib/artwork/bakedContentCache';
import {
  type BakedLayerContent,
  bakeLayerContent,
  sessionSourceAlias,
} from '@/lib/artwork/bakedLayerSpec';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { bakeQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/bake';
import { QR_UNIT_SIZE } from '@makeit-pod/core/artwork/layers/qrcode/engine/build-qr-geometry';
import { QrIconKind } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';

/** QR codes need no catalog or font; uploaded icons carry their own natural size. */
const editorQrcodeServices: BakeServices = {
  fontEngine,
  imageSize: () => null,
};

/**
 * A buyer-preview photo is a `blob:` URL the baker cannot draw: bake it under a session
 * alias, which `bakeLayerContent` loads back from the real URL.
 */
function withSessionIconAlias(layer: ArtworkQrcodeLayer): ArtworkQrcodeLayer {
  const { icon } = layer.qrcode;
  if (icon?.kind !== QrIconKind.UPLOAD || !isSessionOnlySrc(icon.src)) return layer;
  return {
    ...layer,
    qrcode: { ...layer.qrcode, icon: { ...icon, src: sessionSourceAlias(icon.src) } },
  };
}

/**
 * The QR code as the render server draws it, in a `QR_UNIT_SIZE` square. The code is
 * square and scales uniformly, so the canvas draws this square contain-fit in the box.
 * Null when baking omits the layer (content too long to encode).
 */
export function bakeQrcodeContent(layer: ArtworkQrcodeLayer): Promise<BakedLayerContent | null> {
  return bakeLayerContent(withSessionIconAlias(layer), bakeQrcodeLayer, editorQrcodeServices, {
    width: QR_UNIT_SIZE,
    height: QR_UNIT_SIZE,
  });
}

export const qrcodeContentCache = createBakedContentCache();

export function qrcodeContentKey(qrcode: ArtworkQrcodeLayer['qrcode']): string {
  return JSON.stringify({ ...qrcode, personalize: undefined });
}

export function loadQrcodeContent(layer: ArtworkQrcodeLayer): Promise<BakedContentResult> {
  return qrcodeContentCache.load(qrcodeContentKey(layer.qrcode), async () => ({
    content: await bakeQrcodeContent(layer),
  }));
}
