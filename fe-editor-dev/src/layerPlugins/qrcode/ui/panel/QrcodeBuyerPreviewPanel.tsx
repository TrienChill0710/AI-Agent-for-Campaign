'use client';

import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import BuyerPreviewCard, {
  BuyerPreviewScrollArea,
} from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import { BuyerPreviewOptionHint } from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewOption';
import BuyerPreviewUploadBox from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewUploadBox';
import { resolvePreviewLayers } from '@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers';
import toast from '@/components/system/Toast/Toast';
import { loadImageSize } from '@/lib/artwork/imageCache';
import BuyerPreviewFloatingFrame from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewFloatingFrame';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { qrErrorCorrection } from '@makeit-pod/core/artwork/layers/qrcode/engine/error-correction';
import { canEncodeQrContent } from '@makeit-pod/core/artwork/layers/qrcode/engine/encode-qr-matrix';
import { qrcodePersonalization } from '@makeit-pod/core/artwork/layers/qrcode/personalization';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';
import { useQrcodeLayerActions } from '../useQrcodeLayerActions';
import QrcodeBuyerLinkField from './QrcodeBuyerLinkField';
import { QR_ICON_UPLOAD_ACCEPT } from './qrcodeStyleOptions';

type BuyerPhoto = { url: string; width: number; height: number };

/**
 * The photo with its natural size, so the baker contain-fits it like a seller icon. Null
 * when it does not load or has no size (an SVG with only a viewBox): the baker would drop
 * it and leave an empty hole, so it is refused instead, as the seller upload refuses it.
 */
export async function loadBuyerPhoto(file: File): Promise<BuyerPhoto | null> {
  const url = URL.createObjectURL(file);
  const size = await loadImageSize(url);
  if (size) return { url, ...size };
  URL.revokeObjectURL(url);
  return null;
}

/**
 * Simulates the storefront: the buyer's link and photo stay local to this preview and
 * never touch the layer, the store or undo history. The whole board is drawn with the code
 * in place, in the same card and stage as the text and media previews.
 */
function QrcodeBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkQrcodeLayer;
}): React.ReactElement {
  const [appliedLink, setAppliedLink] = useState<string | null>(null);
  const [photo, setPhoto] = useState<BuyerPhoto | null>(null);

  const photoRequestRef = useRef(0);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);
  // A pick still loading when the preview closes is dropped (and its URL revoked).
  useEffect(
    () => () => {
      photoRequestRef.current += 1;
    },
    [],
  );

  const { personalize } = layer.qrcode;
  const showsLink = personalize.link;
  const showsUpload = personalize.uploadImage;

  // The buyer values applied as the storefront and the print file apply them; until the
  // buyer uploads a photo the code shows the seller's own icon.
  const previewLayer = useMemo(
    () =>
      qrcodePersonalization.apply(layer, {
        BASELINE: appliedLink ? { text: appliedLink } : undefined,
        PERSONALIZATION_UPLOAD: photo
          ? {
              src: photo.url,
              source: { isVector: false, size: { width: photo.width, height: photo.height } },
            }
          : undefined,
      }) as ArtworkQrcodeLayer,
    [layer, appliedLink, photo],
  );

  const previewLayers = useMemo(
    () => resolvePreviewLayers(layout, previewLayer),
    [layout, previewLayer],
  );
  const isEncodable = canEncodeQrContent(
    previewLayer.qrcode.content,
    qrErrorCorrection(previewLayer.qrcode),
  );

  // Only the latest pick may land: a newer pick, a remove or unmounting drops it.
  const pickPhoto = (file: File) => {
    const request = ++photoRequestRef.current;
    void loadBuyerPhoto(file).then((loaded) => {
      if (request !== photoRequestRef.current) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        return;
      }
      if (!loaded) {
        toast.danger('This image could not be read', 'Try another photo.');
        return;
      }
      setPhoto(loaded);
    });
  };

  const removePhoto = () => {
    photoRequestRef.current += 1;
    setPhoto(null);
  };

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />

      <BuyerPreviewScrollArea>
        {/* Saved before the link was checked against buyer logos: say why, never blank. */}
        {isEncodable ? null : (
          <BuyerPreviewOptionHint text='This link is too long for a QR code with a buyer logo. Shorten it in the Design tab.' />
        )}

        {showsLink ? (
          <QrcodeBuyerLinkField
            label='Your link'
            config={layer.qrcode}
            applied={appliedLink}
            onApply={setAppliedLink}
          />
        ) : null}

        {showsUpload ? (
          <BuyerPreviewUploadBox
            label='Upload image'
            src={photo?.url ?? null}
            accept={QR_ICON_UPLOAD_ACCEPT}
            icon={<ImagePlus size={16} className='text-(--content-neutral-medium)' />}
            emptyLabel='Upload photo'
            replaceLabel='Replace image'
            onFile={pickPhoto}
            onRemove={removePhoto}
          />
        ) : null}
      </BuyerPreviewScrollArea>
    </BuyerPreviewCard>
  );
}

/** The QR buyer preview, floating beside its board like the text and media previews. */
export default function QrcodeBuyerPreviewPanel(): React.ReactElement | null {
  const { layoutId, layer } = useQrcodeLayerActions();
  if (!layer) return null;
  return (
    <BuyerPreviewFloatingFrame layoutId={layoutId}>
      {(layout) => <QrcodeBuyerPreview key={layer.id} layout={layout} layer={layer} />}
    </BuyerPreviewFloatingFrame>
  );
}
