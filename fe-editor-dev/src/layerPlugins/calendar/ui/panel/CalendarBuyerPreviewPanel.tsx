'use client';

import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type React from 'react';
import { useEffect, useMemo } from 'react';
import { StarMapDateField } from '@/components/artwork/editor/panels/starmap/StarMapBuyerFields';
import BuyerPreviewCard from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewCard';
import BuyerPreviewFloatingFrame from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewFloatingFrame';
import BuyerPreviewLayoutStage from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { calendarLayersOfLink } from '../../data/commands';
import { calendarPersonalization } from '../../data/personalization';
import { type ArtworkCalendarLayer, isArtworkCalendarLayer } from '../../data/schema';
import { useCalendarBuyerDateStore } from './calendarBuyerDateStore';

const STAGE_MARGIN = 0.08;

type Layer = SelectableArtworkLayer;

const contains = (node: Layer, id: string): boolean =>
  node.id === id ||
  (isArtworkObjectLayer(node) && node.layers.some((child) => contains(child, id)));

function boundsOf({ xCoordinate: x, yCoordinate: y, width: w, height: h, rotation }: Layer) {
  const rad = ((rotation ?? 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const bw = w * cos + h * sin;
  const bh = w * sin + h * cos;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return { left: cx - bw / 2, top: cy - bh / 2, right: cx + bw / 2, bottom: cy + bh / 2 };
}

export function calendarPreviewLayout(
  layout: ArtworkLayoutItem,
  layer: ArtworkCalendarLayer,
  buyerDate: string | null,
): { layout: ArtworkLayoutItem; layers: Layer[] } {
  const tree = (layout.layers ?? []).filter(isSelectableArtworkLayer);
  const linked = new Set(
    calendarLayersOfLink(tree, layer.id, layer.calendar.linkId).map((part) => part.id),
  );
  const apply = (node: Layer): Layer => {
    if (buyerDate && isArtworkCalendarLayer(node) && linked.has(node.id)) {
      return calendarPersonalization.apply(node, { BASELINE: { date: buyerDate } });
    }
    return isArtworkObjectLayer(node) ? { ...node, layers: node.layers.map(apply) } : node;
  };

  const shown = tree.filter((node) => linked.has(node.id) || contains(node, layer.id));
  const boxes = shown.map(boundsOf);
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const width = Math.max(...boxes.map((box) => box.right)) - left;
  const height = Math.max(...boxes.map((box) => box.bottom)) - top;
  const margin = Math.max(width, height) * STAGE_MARGIN;
  const layers = shown.map((node) => ({
    ...apply(node),
    xCoordinate: node.xCoordinate - left + margin,
    yCoordinate: node.yCoordinate - top + margin,
  }));

  return {
    layout: {
      ...layout,
      width: Math.round(width + margin * 2),
      height: Math.round(height + margin * 2),
      layers,
    },
    layers,
  };
}

function CalendarBuyerPreview({
  layout,
  layer,
}: {
  layout: ArtworkLayoutItem;
  layer: ArtworkCalendarLayer;
}): React.ReactElement {
  const { linkId, personalize } = layer.calendar;
  const buyerDate = useCalendarBuyerDateStore((state) => state.dates[linkId] ?? null);
  const setDate = useCalendarBuyerDateStore((state) => state.setDate);
  useEffect(() => {
    if (!personalize.enabled) setDate(linkId, null);
  }, [personalize.enabled, linkId, setDate]);
  const preview = useMemo(
    () => calendarPreviewLayout(layout, layer, buyerDate),
    [layout, layer, buyerDate],
  );

  return (
    <BuyerPreviewCard>
      <BuyerPreviewLayoutStage layout={preview.layout} layers={preview.layers} />

      {layer.calendar.personalize.enabled ? (
        <div className='flex w-73 shrink-0 flex-col gap-3' onPointerDown={stopCanvasPointerDown}>
          <StarMapDateField
            value={buyerDate}
            onChange={(date) => setDate(linkId, date)}
            displayFormat='DD/MM/YYYY'
            placeholder='dd/mm/yyyy'
            focusDate={layer.calendar.date}
          />
        </div>
      ) : null}
    </BuyerPreviewCard>
  );
}

export default function CalendarBuyerPreviewPanel(): React.ReactElement | null {
  const { layoutId, layer } = useSelectedLayerApply('calendar');
  if (!layer) return null;
  return (
    <BuyerPreviewFloatingFrame layoutId={layoutId}>
      {(layout) => <CalendarBuyerPreview layout={layout} layer={layer} />}
    </BuyerPreviewFloatingFrame>
  );
}
