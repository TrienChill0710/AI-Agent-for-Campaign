'use client';

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type React from 'react';
import { useMemo } from 'react';
import BuyerPreviewCard, {
  BuyerPreviewScrollArea,
} from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewFloatingFrame from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewFloatingFrame';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import { resolvePreviewLayers } from '@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import {
  type ArtworkWordcloudLayer,
  WORDCLOUD_KIND,
} from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { useWordcloudBuyerPreviewState } from './useWordcloudBuyerPreviewState';
import WordcloudBuyerWordsFields from './WordcloudBuyerWordsFields';

/**
 * Simulates the storefront (Figma 16554:292399): the buyer's main word and other words stay
 * local to this preview. Personalize off shows the board without inputs.
 */
function WordcloudBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkWordcloudLayer;
}): React.ReactElement {
  const { main, others, previewLayer } = useWordcloudBuyerPreviewState(layer);
  const previewLayers = useMemo(
    () => resolvePreviewLayers(layout, previewLayer),
    [layout, previewLayer],
  );

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />

      {layer.wordcloud.personalize.enabled ? (
        <BuyerPreviewScrollArea>
          <div onPointerDown={stopCanvasPointerDown}>
            <WordcloudBuyerWordsFields main={main} others={others} />
          </div>
        </BuyerPreviewScrollArea>
      ) : null}
    </BuyerPreviewCard>
  );
}

/** The Word Cloud buyer preview, floating beside its board like the QR and Word Search ones. */
export default function WordcloudBuyerPreviewPanel(): React.ReactElement | null {
  const { layoutId, layer } = useSelectedLayerApply(WORDCLOUD_KIND);
  if (!layer) return null;
  return (
    <BuyerPreviewFloatingFrame layoutId={layoutId}>
      {/* Keyed by the toggle too: turning Personalize off drops the buyer's words, so the
          board shows the seller's cloud and a later ON starts empty. */}
      {(layout) => (
        <WordcloudBuyerPreview
          key={`${layer.id}:${layer.wordcloud.personalize.enabled}`}
          layout={layout}
          layer={layer}
        />
      )}
    </BuyerPreviewFloatingFrame>
  );
}
