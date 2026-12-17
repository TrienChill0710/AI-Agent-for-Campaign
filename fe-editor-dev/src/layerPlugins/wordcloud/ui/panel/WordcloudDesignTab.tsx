'use client';

import type React from 'react';
import { useMemo } from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import PanelInlineError from '@/components/artwork/editor/panels/shared/PanelInlineError';
import TilePickerSection from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';
import { useTilePickerGroup } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import { patchWordcloudPaint } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import { isLayoutCurrent } from '@makeit-pod/core/artwork/layers/wordcloud/engine/resolve-layout';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import {
  type ArtworkWordcloudLayer,
  WORDCLOUD_KIND,
} from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { useWordcloudRelayout } from '../useWordcloudRelayout';
import { useBatchedRelayout } from './useBatchedRelayout';
import WordcloudColorsSection from './WordcloudColorsSection';
import WordcloudContentSection from './WordcloudContentSection';
import { WcPickerGroup, WcThumbFolder } from '../wordcloud-ui.enum';
import WordcloudThumbTile from './WordcloudThumbTile';
import WordcloudShapeSection from './WordcloudShapeSection';
import WordcloudWordSettingSection from './WordcloudWordSettingSection';
import { WC_DIRECTION_OPTIONS, WC_MESSAGES, WC_WARP_OPTIONS } from './wordcloud-panel-options';

/** The saved layout is current and misses a main word: it did not fit (user 2026-12-05). */
const mainWordMissing = (config: WordcloudConfig) => {
  if (!isLayoutCurrent(config)) return false;
  const placed = new Set(config.layout.placements.map(([index]) => index));
  return config.mainWords.some((_, index) => !placed.has(index));
};

/**
 * One layer's sections. Keyed by layer id by the tab: relayout state (pending edits, request
 * order), word drafts and pickers all belong to that layer, so selecting another one starts
 * fresh (a batch still waiting is sent to the layer it was made on).
 */
function WordcloudLayerSections({
  layer,
  apply,
}: {
  layer: ArtworkWordcloudLayer;
  apply: (command: (layer: ArtworkWordcloudLayer) => ArtworkWordcloudLayer) => void;
}): React.ReactElement {
  const { relayout } = useWordcloudRelayout();
  const { schedule, now, pending, failed } = useBatchedRelayout(relayout);
  const picker = useTilePickerGroup<WcPickerGroup>(WORDCLOUD_KIND, layer.id);
  const config = layer.wordcloud;
  // Layout edits not on the layer yet show at once (the layer gets them with their layout).
  const shown = { ...config, ...pending };
  // Hashes the whole config: once per config, not every render.
  const missingMain = useMemo(() => mainWordMissing(config), [config]);
  const notice = failed ? WC_MESSAGES.layoutFailed : missingMain ? WC_MESSAGES.mainNotFit : null;

  return (
    <>
      <AppearancesSection />
      <SectionDivider />
      <WordcloudContentSection
        key={JSON.stringify([config.mainWords, config.words])}
        config={config}
        relayout={now}
      />
      <div className='px-4'>
        <PanelInlineError message={notice} />
      </div>
      <SectionDivider />
      <WordcloudWordSettingSection config={shown} onChange={schedule} />
      <SectionDivider />
      <WordcloudShapeSection
        config={shown}
        onChange={schedule}
        picker={picker(WcPickerGroup.SHAPE)}
      />
      <SectionDivider />
      <TilePickerSection
        title='Direction'
        pickerTitle='Choose direction'
        allTitle='All direction'
        options={WC_DIRECTION_OPTIONS}
        value={shown.direction}
        onChange={(direction) => schedule({ direction })}
        renderTile={(direction) => (
          <WordcloudThumbTile folder={WcThumbFolder.DIRECTION} value={direction} />
        )}
        {...picker(WcPickerGroup.DIRECTION)}
      />
      <SectionDivider />
      <TilePickerSection
        title='Word warp'
        pickerTitle='Choose warp'
        allTitle='All patterns'
        options={WC_WARP_OPTIONS}
        value={shown.warp}
        onChange={(warp) => schedule({ warp })}
        renderTile={(warp) => <WordcloudThumbTile folder={WcThumbFolder.WARP} value={warp} />}
        {...picker(WcPickerGroup.WARP)}
      />
      <SectionDivider />
      <WordcloudColorsSection
        config={config}
        onChange={(patch) => apply((current) => patchWordcloudPaint(current, patch))}
      />
    </>
  );
}

export default function WordcloudDesignTab(): React.ReactElement | null {
  const { layoutId, layer, apply } = useSelectedLayerApply(WORDCLOUD_KIND);
  const { selectedLayoutId, selectedTransformLayer } = useSelectedArtworkTransformLayer(
    layoutId,
    layer,
  );
  if (!layer || !layoutId) return null;

  return (
    <>
      <ArtworkLayerTransformSection layoutId={selectedLayoutId} layer={selectedTransformLayer} />
      <WordcloudLayerSections key={layer.id} layer={layer} apply={apply} />
    </>
  );
}
