'use client';

import { useMemo } from 'react';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  type CalendarConfigPatch,
  type CalendarLinkedPatch,
  calendarLayersOfLink,
  calendarLinkOf,
  patchCalendarConfig,
  patchCalendarGrid,
} from '../data/commands';
import { type ArtworkCalendarLayer, isArtworkCalendarLayer } from '../data/schema';
import { CalComponent } from '../data/engine/calendar.enum';

function patchCalendarLink(
  layoutId: string,
  layer: ArtworkCalendarLayer,
  change: CalendarLinkedPatch,
) {
  const store = useArtworkEditorStore.getState();
  const layout = store.layoutItems.find((item) => item.id === layoutId);
  const tree = (layout?.layers ?? []).filter(isSelectableArtworkLayer);
  const parts = calendarLayersOfLink(tree, layer.id, layer.calendar.linkId).filter(
    (part) => part.calendar.component !== CalComponent.LINE,
  );
  for (const linked of parts) {
    store.updateLayer(layoutId, linked.id, (current: ArtworkCalendarLayer) =>
      patchCalendarConfig(current, change),
    );
  }
}

export function useCalendarLayerActions() {
  const { layoutId, layer, apply } = useSelectedLayerApply('calendar');

  return useMemo(
    () => ({
      layoutId,
      layer,
      patch: ({ date, personalize, ...own }: CalendarConfigPatch) => {
        if (Object.keys(own).length) apply((current) => patchCalendarConfig(current, own));
        if ((date !== undefined || personalize !== undefined) && layoutId && layer) {
          patchCalendarLink(layoutId, layer, {
            ...(date !== undefined ? { date } : {}),
            ...(personalize !== undefined ? { personalize } : {}),
          });
        }
      },
      patchGrid: (change: Parameters<typeof patchCalendarGrid>[1]) =>
        apply((current) => patchCalendarGrid(current, change)),
    }),
    [layoutId, layer, apply],
  );
}

export function useCalendarUnit() {
  const { selectedLayoutId, layers, isMulti } = useArtworkPropertySelection();
  const isOneGroup = useArtworkEditorStore((state) => state.selectedLayers.length === 1);
  return useMemo(() => {
    const linkId = isMulti ? calendarLinkOf(layers, isOneGroup) : null;
    const first = layers
      .filter(isArtworkCalendarLayer)
      .find((item) => item.calendar.component !== CalComponent.LINE);
    if (!linkId || !first || !selectedLayoutId) return null;
    return {
      layoutId: selectedLayoutId,
      linkId,
      date: first.calendar.date,
      personalizeEnabled: first.calendar.personalize.enabled,
      patch: (change: CalendarLinkedPatch) => patchCalendarLink(selectedLayoutId, first, change),
    };
  }, [selectedLayoutId, layers, isMulti, isOneGroup]);
}
