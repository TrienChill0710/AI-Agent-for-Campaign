'use client';

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { PersonalizationValues } from '@makeit-pod/core/artwork/plugin/api';
import NextImage from 'next/image';
import type React from 'react';
import { useMemo } from 'react';
import { create } from 'zustand';
import BuyerPreviewCard from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewFloatingFrame from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewFloatingFrame';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import {
  MOONPHASE_STYLE_FACET,
  moonphasePersonalization,
  offersStyleChoice,
} from '../../data/personalization';
import type { ArtworkMoonphaseLayer } from '../../data/schema';
import { findMoonStyle } from '../../data/styles';
import { MoonphaseDatePicker } from './MoonphaseDateField';

const STAGE_MARGIN = 0.08;

interface BuyerChoice {
  date?: string;
  style?: string;
}

interface BuyerChoiceState {
  choices: Readonly<Record<string, BuyerChoice>>;
  choose: (layerId: string, choice: BuyerChoice) => void;
}

const useMoonphaseBuyerChoice = create<BuyerChoiceState>((set) => ({
  choices: {},
  choose: (layerId, choice) =>
    set(({ choices }) => ({
      choices: { ...choices, [layerId]: { ...choices[layerId], ...choice } },
    })),
}));

function previewLayout(layout: ArtworkLayoutItem, layer: ArtworkMoonphaseLayer) {
  const margin = Math.max(layer.width, layer.height) * STAGE_MARGIN;
  const placed = { ...layer, xCoordinate: margin, yCoordinate: margin };
  return {
    layout: {
      ...layout,
      width: Math.round(layer.width + margin * 2),
      height: Math.round(layer.height + margin * 2),
      layers: [placed],
    },
    layers: [placed],
  };
}

function StyleOption({
  label,
  src,
  isSelected,
  onPress,
}: {
  label: string;
  src: string | null;
  isSelected: boolean;
  onPress: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onPress}
      className={`size-16 shrink-0 cursor-pointer rounded-lg border-solid bg-(--background-common-surface) p-2 transition-colors ${
        isSelected
          ? 'border-2 border-(--border-neutral-medium-selected)'
          : 'border-1-5 border-(--border-common-card-on-surface) hover:border-(--border-neutral-medium-hover)'
      }`}
    >
      <span className='relative block size-full'>
        {src ? (
          <NextImage src={src} alt='' fill sizes='48px' unoptimized className='object-contain' />
        ) : null}
      </span>
    </button>
  );
}

function MoonphaseBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkMoonphaseLayer;
}): React.ReactElement {
  const { moonphase } = layer;
  const choice = useMoonphaseBuyerChoice((state) => state.choices[layer.id]);
  const choose = useMoonphaseBuyerChoice((state) => state.choose);
  const showStyles = offersStyleChoice(layer);
  const styleId =
    showStyles && choice?.style && moonphase.personalize.styles.includes(choice.style)
      ? choice.style
      : moonphase.style;
  const date = moonphase.personalize.dateEnabled ? (choice?.date ?? null) : null;

  const preview = useMemo(() => {
    const values: PersonalizationValues = {
      ...(date ? { BASELINE: { date } } : {}),
      [MOONPHASE_STYLE_FACET]: { value: styleId },
    };
    const applied = moonphasePersonalization.apply(layer, values) as ArtworkMoonphaseLayer;
    return previewLayout(layout, applied);
  }, [layout, layer, date, styleId]);

  const hasFields = moonphase.personalize.dateEnabled || showStyles;

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={preview.layout} layers={preview.layers} />
      {hasFields ? (
        <div className='flex w-73 shrink-0 flex-col gap-6' onPointerDown={stopCanvasPointerDown}>
          {moonphase.personalize.dateEnabled ? (
            <div className='flex flex-col gap-2'>
              <span className='t12-medium text-(--content-neutral-medium)'>Date</span>
              <MoonphaseDatePicker
                label='Date'
                openOnPress
                value={date ?? moonphase.date}
                onChange={(next) => choose(layer.id, { date: next })}
              />
            </div>
          ) : null}
          {showStyles ? (
            <div className='flex flex-col gap-2'>
              <span className='t12-medium text-(--content-neutral-medium)'>Style</span>
              <div className='flex flex-wrap gap-3'>
                {moonphase.personalize.styles.map((id) => {
                  const style = findMoonStyle(moonphase, id);
                  return style ? (
                    <StyleOption
                      key={id}
                      label={style.name}
                      src={style.thumbnail}
                      isSelected={id === styleId}
                      onPress={() => choose(layer.id, { style: id })}
                    />
                  ) : null;
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </BuyerPreviewCard>
  );
}

export default function MoonphaseBuyerPreviewPanel(): React.ReactElement | null {
  const { layoutId, layer } = useSelectedLayerApply('moonphase');
  if (!layer) return null;
  return (
    <BuyerPreviewFloatingFrame layoutId={layoutId}>
      {(layout) => <MoonphaseBuyerPreview layout={layout} layer={layer} />}
    </BuyerPreviewFloatingFrame>
  );
}
