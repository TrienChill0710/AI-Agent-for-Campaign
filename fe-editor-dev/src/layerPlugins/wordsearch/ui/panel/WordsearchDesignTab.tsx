'use client';

import type React from 'react';
import { Fragment, useState } from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import TilePickerSection from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';
import { useTilePickerGroup } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';
import { ColorCycleFields, ColorModeTabs } from '../../../shared/ui/SingleMixColorField';
import { wordsearchErrorMessage } from '@makeit-pod/core/artwork/layers/wordsearch/engine/fit-error-message';
import { useWordsearchLayerActions } from '../useWordsearchLayerActions';
import { useWordsearchRegenerate } from '../useWordsearchRegenerate';
import WordsearchColorsSection from './WordsearchColorsSection';
import WordsearchContentSection from './WordsearchContentSection';
import WordsearchGridSection from './WordsearchGridSection';
import {
  type RegenerateErrorState,
  regenerateErrorKey,
  shownRegenerateError,
} from './regenerateErrorKey';
import WordsearchPatternTile from './WordsearchPatternTile';
import WordsearchTextStyleSection from './WordsearchTextStyleSection';
import { WS_HIGHLIGHT_OPTIONS, WS_SHAPE_OPTIONS, WS_STYLE_OPTIONS } from './wordsearchOptions';
import { WordsearchPickerGroup } from './wordsearch-ui.enum';

export default function WordsearchDesignTab(): React.ReactElement | null {
  const { layoutId, layer, patch } = useWordsearchLayerActions();
  const regenerate = useWordsearchRegenerate();
  const { selectedLayoutId, selectedTransformLayer } = useSelectedArtworkTransformLayer(
    layoutId,
    layer,
  );
  const pickerGroup = useTilePickerGroup<WordsearchPickerGroup>('wordsearch', layer?.id);
  const [shapeError, setShapeError] = useState<RegenerateErrorState>();
  if (!layer || !layoutId) return null;
  const config = layer.wordsearch;
  const errorKey = regenerateErrorKey(layer.id, config);

  const picker = (group: WordsearchPickerGroup) => ({
    ...pickerGroup(group),
    renderTile: (tile: string) => <WordsearchPatternTile group={group} value={tile} />,
  });

  const changeShape = (shape: typeof config.shape) => {
    const outcome = regenerate({ shape });
    setShapeError(
      outcome.error
        ? { key: errorKey, message: wordsearchErrorMessage(outcome.error, outcome.words) }
        : undefined,
    );
  };

  return (
    <>
      <ArtworkLayerTransformSection layoutId={selectedLayoutId} layer={selectedTransformLayer} />
      {/* Keyed by layer so per-section state (word draft, pickers) resets on selection. */}
      <Fragment key={layer.id}>
        <AppearancesSection />
        <SectionDivider />
        <WordsearchContentSection key={config.words.join(',')} config={config} />
        <SectionDivider />
        <WordsearchTextStyleSection text={config.text} onChange={(text) => patch({ text })} />
        <SectionDivider />
        <WordsearchGridSection columns={config.columns} rows={config.rows} errorKey={errorKey} />
        <SectionDivider />
        <TilePickerSection
          title='Shape'
          pickerTitle='Choose shape'
          allTitle='All shape'
          options={WS_SHAPE_OPTIONS}
          value={config.shape}
          onChange={changeShape}
          error={shownRegenerateError(shapeError, errorKey)}
          {...picker(WordsearchPickerGroup.SHAPE)}
        />
        <SectionDivider />
        <TilePickerSection
          title='Style'
          pickerTitle='Choose style'
          allTitle='All style'
          options={WS_STYLE_OPTIONS}
          value={config.style}
          onChange={(style) => patch({ style })}
          {...picker(WordsearchPickerGroup.STYLE)}
        />
        <SectionDivider />
        <WordsearchColorsSection
          backgroundColor={config.backgroundColor}
          backgroundOpacity={config.backgroundOpacity}
          textColor={config.textColor}
          onChange={patch}
        />
        <SectionDivider />
        <TilePickerSection
          title='Highlight'
          pickerTitle='Choose highlight'
          allTitle='All highlight'
          options={WS_HIGHLIGHT_OPTIONS}
          value={config.highlight.style}
          onChange={(style) => patch({ highlight: { style } })}
          beforeField={
            <ColorModeTabs
              label='Highlight color mode'
              mode={config.highlight.colorMode}
              onChange={(colorMode) => patch({ highlight: { colorMode } })}
            />
          }
          {...picker(WordsearchPickerGroup.HIGHLIGHT)}
        >
          <ColorCycleFields
            value={{ ...config.highlight, mode: config.highlight.colorMode }}
            onChange={(highlight) => patch({ highlight })}
          />
        </TilePickerSection>
      </Fragment>
    </>
  );
}
