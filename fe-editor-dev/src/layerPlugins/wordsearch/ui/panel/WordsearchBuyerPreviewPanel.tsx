'use client';

import type React from 'react';
import { useMemo } from 'react';
import BuyerPreviewCard, {
  BuyerPreviewScrollArea,
} from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import { resolvePreviewLayers } from '@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers';
import BuyerPreviewFloatingFrame from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewFloatingFrame';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import { useWordsearchLayerActions } from '../useWordsearchLayerActions';
import { useWordsearchBuyerPreviewState } from './useWordsearchBuyerPreviewState';
import WordsearchBuyerWordsField from './WordsearchBuyerWordsField';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';

/**
 * Simulates the storefront: the buyer's words stay local to this preview and never touch
 * the layer, the store or undo history. Personalize off shows the board without an input.
 */
function WordsearchBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkWordsearchLayer;
}): React.ReactElement {
  const { draft, previewLayer, error } = useWordsearchBuyerPreviewState(layer);
  const previewLayers = useMemo(
    () => resolvePreviewLayers(layout, previewLayer),
    [layout, previewLayer],
  );

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={layout} layers={previewLayers} />

      {layer.wordsearch.personalize.enabled ? (
        <BuyerPreviewScrollArea>
          <div className='flex flex-col gap-2' onPointerDown={stopCanvasPointerDown}>
            <span className='t12-medium text-(--content-neutral-medium)'>
              Enter Words for Puzzle
            </span>
            <WordsearchBuyerWordsField
              draft={draft}
              ariaLabel='Enter Words for Puzzle'
              error={error}
            />
          </div>
        </BuyerPreviewScrollArea>
      ) : null}
    </BuyerPreviewCard>
  );
}

/** The Word Search buyer preview, floating beside its board like the QR and text previews. */
export default function WordsearchBuyerPreviewPanel(): React.ReactElement | null {
  const { layoutId, layer } = useWordsearchLayerActions();
  if (!layer) return null;
  return (
    <BuyerPreviewFloatingFrame layoutId={layoutId}>
      {/* Keyed by the toggle too: turning Personalize off drops the buyer's words and grid,
          so the board shows the seller's static layer and a later ON starts empty. */}
      {(layout) => (
        <WordsearchBuyerPreview
          key={`${layer.id}:${layer.wordsearch.personalize.enabled}`}
          layout={layout}
          layer={layer}
        />
      )}
    </BuyerPreviewFloatingFrame>
  );
}
